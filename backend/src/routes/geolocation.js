const express = require('express');

const router = express.Router();

const API_KEY = process.env.IPGEO_API_KEY;
const CACHE_TTL_MS = 30 * 60 * 1000;

const cache = new Map();

async function fetchGeo(ip) {
  const url = new URL('https://api.ipgeolocation.io/ipgeo');
  url.searchParams.set('apiKey', API_KEY);
  url.searchParams.set('fields', 'ip,city,state_prov,country_name,country_code2,latitude,longitude,time_zone,isp,organization');
  if (ip) url.searchParams.set('ip', ip);

  const res = await fetch(url);
  if (!res.ok) {
    const err = await res.text();
    throw new Error(`IP Geolocation API ${res.status}: ${err}`);
  }
  return res.json();
}

router.get('/', async (req, res) => {
  const ip = req.query.ip || req.headers['x-forwarded-for']?.split(',')[0]?.trim() || req.ip;

  const cacheKey = ip;
  const cached = cache.get(cacheKey);
  if (cached && Date.now() - cached.time < CACHE_TTL_MS) {
    return res.json({ ...cached.data, source: 'cache' });
  }

  try {
    const data = await fetchGeo(ip === '::1' || ip === '127.0.0.1' || ip.startsWith('192.168.') || ip.startsWith('10.') || ip.startsWith('172.') ? undefined : ip);

    cache.set(cacheKey, { data, time: Date.now() });

    res.json({ ...data, source: 'live' });
  } catch (err) {
    console.error('IP Geolocation error:', err.message);
    res.status(502).json({ error: 'Failed to fetch geolocation' });
  }
});

router.get('/nearby-stations', async (req, res) => {
  try {
    const geo = await fetchGeo(undefined);

    if (!geo.latitude || !geo.longitude) {
      return res.status(400).json({ error: 'Could not determine location' });
    }

    const { Station, TrainRouteStation } = require('../models');

    const lat = parseFloat(geo.latitude);
    const lng = parseFloat(geo.longitude);

    const nearby = await TrainRouteStation.aggregate([
      { $match: { stationNameLower: { $regex: new RegExp(geo.city || geo.state_prov || '', 'i') } } },
      { $group: { _id: '$stationCode', name: { $first: '$stationName' }, code: { $first: '$stationCode' } } },
      { $limit: 10 },
    ]);

    const byCity = nearby.length > 0 ? nearby : await Station.find({
      name: { $regex: new RegExp(geo.city || geo.state_prov || '', 'i') },
    }).limit(10);

    res.json({
      location: {
        ip: geo.ip,
        city: geo.city,
        state: geo.state_prov,
        country: geo.country_name,
        lat,
        lng,
        timezone: geo.time_zone?.name,
      },
      nearbyStations: byCity.map((s) => ({ code: s.code, name: s.name })),
    });
  } catch (err) {
    console.error('Nearby stations error:', err.message);
    res.status(500).json({ error: 'Failed to find nearby stations' });
  }
});

router.get('/nearby-trains', async (req, res) => {
  try {
    const geo = await fetchGeo(req.query.ip);

    const { Station, TrainSchedule, TrainRouteStation } = require('../models');

    const cityName = (geo.city || '').toLowerCase();
    const stateName = (geo.state_prov || '').toLowerCase();

    let stationCodes = [];
    let stationNames = [];

    if (cityName) {
      const stations = await Station.find({ name: { $regex: cityName, $options: 'i' } }).limit(20);
      stationCodes = stations.map((s) => s.code);
      stationNames = stations.map((s) => s.name);
    }

    if (stationCodes.length === 0 && stateName) {
      const stations = await Station.find({ name: { $regex: stateName, $options: 'i' } }).limit(20);
      stationCodes = stations.map((s) => s.code);
      stationNames = stations.map((s) => s.name);
    }

    const routeStations = await TrainRouteStation.find({
      $or: [
        { stationCode: { $in: stationCodes } },
        { stationNameLower: { $regex: cityName || stateName, $options: 'i' } },
      ],
    }).distinct('trainNumber');

    const trains = await TrainSchedule.find({ trainNumber: { $in: routeStations } })
      .select('trainNumber trainName type fromCode toCode departure arrival duration runDays classes')
      .limit(50);

    const now = new Date();
    const dayIndex = now.getDay();
    const currentMinutes = now.getHours() * 60 + now.getMinutes();

    const enriched = trains.map((t) => {
      const todayRuns = t.runDays?.[dayIndex] || false;
      let nextDeparture = null;
      let minsUntil = null;

      if (todayRuns && t.departure) {
        const parts = t.departure.split(':');
        const depMinutes = parseInt(parts[0]) * 60 + parseInt(parts[1]);
        minsUntil = depMinutes - currentMinutes;
        if (minsUntil >= 0 && minsUntil <= 180) {
          nextDeparture = t.departure;
        }
      }

      return {
        trainNumber: t.trainNumber,
        trainName: t.trainName,
        type: t.type,
        from: t.fromCode,
        to: t.toCode,
        departure: t.departure,
        arrival: t.arrival,
        duration: t.duration,
        runsToday: todayRuns,
        nextDeparture,
        minsUntilDeparture: minsUntil,
        classes: t.classes,
      };
    });

    enriched.sort((a, b) => {
      if (a.minsUntilDeparture === null && b.minsUntilDeparture === null) return 0;
      if (a.minsUntilDeparture === null) return 1;
      if (b.minsUntilDeparture === null) return -1;
      return a.minsUntilDeparture - b.minsUntilDeparture;
    });

    res.json({
      location: {
        ip: geo.ip,
        city: geo.city,
        state: geo.state_prov,
        country: geo.country_name,
        timezone: geo.time_zone?.name,
      },
      stationsFound: stationNames.slice(0, 10),
      totalTrains: enriched.length,
      trains: enriched,
    });
  } catch (err) {
    console.error('Nearby trains error:', err.message);
    res.status(500).json({ error: 'Failed to find nearby trains' });
  }
});

router.get('/trains-from-city', async (req, res) => {
  try {
    const { city, state, limit } = req.query;
    if (!city && !state) {
      return res.status(400).json({ error: 'city or state query param required' });
    }

    const { Station, TrainSchedule, TrainRouteStation } = require('../models');

    const searchTerm = city || state;
    const stations = await Station.find({ name: { $regex: searchTerm, $options: 'i' } }).limit(30);
    const stationCodes = stations.map((s) => s.code);

    const routeStations = await TrainRouteStation.find({
      stationCode: { $in: stationCodes },
    }).distinct('trainNumber');

    const trains = await TrainSchedule.find({ trainNumber: { $in: routeStations } })
      .select('trainNumber trainName type fromCode toCode departure arrival duration runDays classes route')
      .limit(parseInt(limit) || 50);

    res.json({
      city: searchTerm,
      stationsFound: stations.length,
      trains: trains.map((t) => ({
        trainNumber: t.trainNumber,
        trainName: t.trainName,
        type: t.type,
        from: t.fromCode,
        to: t.toCode,
        departure: t.departure,
        arrival: t.arrival,
        duration: t.duration,
        runDays: t.runDays,
        classes: t.classes,
        totalStops: t.route?.length || 0,
      })),
    });
  } catch (err) {
    console.error('Trains from city error:', err.message);
    res.status(500).json({ error: 'Failed to fetch trains' });
  }
});

module.exports = router;
