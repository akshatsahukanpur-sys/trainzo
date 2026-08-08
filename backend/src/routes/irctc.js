const express = require('express');
const LiveStatusCache = require('../models/LiveStatusCache');

const router = express.Router();

const RAPIDAPI_KEY = process.env.RAPIDAPI_KEY;
const RAPIDAPI_HOST = 'irctc1.p.rapidapi.com';
const CACHE_TTL_MS = 5 * 60 * 1000;

async function fetchFromRapidAPI(path, params) {
  const url = new URL(`https://${RAPIDAPI_HOST}${path}`);
  for (const [k, v] of Object.entries(params || {})) url.searchParams.set(k, v);

  const res = await fetch(url, {
    headers: {
      'x-rapidapi-key': RAPIDAPI_KEY,
      'x-rapidapi-host': RAPIDAPI_HOST,
    },
  });

  if (!res.ok) throw new Error(`RapidAPI ${res.status}: ${await res.text()}`);
  return res.json();
}

router.get('/live-station', async (req, res) => {
  const { station, hours } = req.query;
  if (!station) return res.status(400).json({ error: 'station query param required' });

  const cacheKey = `livestation:${station.toUpperCase()}`;
  const cached = await LiveStatusCache.findOne({ trainNumber: cacheKey });
  if (cached && Date.now() - cached.fetchedAt < CACHE_TTL_MS) {
    return res.json({ data: cached.route, source: 'cache' });
  }

  try {
    const data = await fetchFromRapidAPI('/api/v1/getLiveStation', {
      station,
      hours: hours || '2',
    });

    await LiveStatusCache.findOneAndUpdate(
      { trainNumber: cacheKey },
      {
        trainNumber: cacheKey,
        status: 'live',
        statusText: 'Live Station Data',
        current: data,
        route: data,
        fetchedAt: Date.now(),
      },
      { upsert: true }
    );

    res.json({ data, source: 'live' });
  } catch (err) {
    console.error('RapidAPI error:', err.message);
    res.status(502).json({ error: 'Failed to fetch live station data' });
  }
});

router.get('/live-train', async (req, res) => {
  const { trainNo, startDate } = req.query;
  if (!trainNo) return res.status(400).json({ error: 'trainNo query param required' });

  const cacheKey = `livetrain:${trainNo}`;
  const cached = await LiveStatusCache.findOne({ trainNumber: cacheKey });
  if (cached && Date.now() - cached.fetchedAt < CACHE_TTL_MS) {
    return res.json({ data: cached.route, source: 'cache' });
  }

  try {
    const data = await fetchFromRapidAPI('/api/v1/liveTrainStatus', {
      trainNo,
      startDate: startDate || new Date().toISOString().slice(0, 10),
    });

    await LiveStatusCache.findOneAndUpdate(
      { trainNumber: cacheKey },
      {
        trainNumber: cacheKey,
        status: 'live',
        statusText: 'Live Train Status',
        current: data,
        route: data,
        fetchedAt: Date.now(),
      },
      { upsert: true }
    );

    res.json({ data, source: 'live' });
  } catch (err) {
    console.error('RapidAPI error:', err.message);
    res.status(502).json({ error: 'Failed to fetch live train data' });
  }
});

router.get('/train-between-stations', async (req, res) => {
  const { from, to, date } = req.query;
  if (!from || !to) return res.status(400).json({ error: 'from and to query params required' });

  const cacheKey = `between:${from}-${to}-${date || 'today'}`;
  const cached = await LiveStatusCache.findOne({ trainNumber: cacheKey });
  if (cached && Date.now() - cached.fetchedAt < CACHE_TTL_MS) {
    return res.json({ data: cached.route, source: 'cache' });
  }

  try {
    const data = await fetchFromRapidAPI('/api/v1/trainsBetweenStations', {
      fromStationCode: from.toUpperCase(),
      toStationCode: to.toUpperCase(),
      dateOfJourney: date || new Date().toISOString().slice(0, 10),
    });

    await LiveStatusCache.findOneAndUpdate(
      { trainNumber: cacheKey },
      {
        trainNumber: cacheKey,
        status: 'search',
        statusText: 'Trains Between Stations',
        current: data,
        route: data,
        fetchedAt: Date.now(),
      },
      { upsert: true }
    );

    res.json({ data, source: 'live' });
  } catch (err) {
    console.error('RapidAPI error:', err.message);
    res.status(502).json({ error: 'Failed to fetch train search' });
  }
});

router.get('/pnr-status', async (req, res) => {
  const { pnr } = req.query;
  if (!pnr || !/^\d{10}$/.test(pnr)) {
    return res.status(400).json({ error: 'Valid 10-digit PNR required' });
  }

  const cacheKey = `pnr:${pnr}`;
  const cached = await LiveStatusCache.findOne({ trainNumber: cacheKey });
  if (cached && Date.now() - cached.fetchedAt < CACHE_TTL_MS) {
    return res.json({ data: cached.route, source: 'cache' });
  }

  try {
    const data = await fetchFromRapidAPI('/api/v1/getPNRStatus', { pnrNumber: pnr });

    await LiveStatusCache.findOneAndUpdate(
      { trainNumber: cacheKey },
      {
        trainNumber: cacheKey,
        status: 'pnr',
        statusText: 'PNR Status',
        current: data,
        route: data,
        fetchedAt: Date.now(),
      },
      { upsert: true }
    );

    res.json({ data, source: 'live' });
  } catch (err) {
    console.error('RapidAPI error:', err.message);
    res.status(502).json({ error: 'Failed to fetch PNR status' });
  }
});

router.get('/train-schedule', async (req, res) => {
  const { trainNo } = req.query;
  if (!trainNo) return res.status(400).json({ error: 'trainNo query param required' });

  const cacheKey = `schedule:${trainNo}`;
  const cached = await LiveStatusCache.findOne({ trainNumber: cacheKey });
  if (cached && Date.now() - cached.fetchedAt < CACHE_TTL_MS) {
    return res.json({ data: cached.route, source: 'cache' });
  }

  try {
    const data = await fetchFromRapidAPI('/api/v1/getTrainSchedule', { trainNo });

    await LiveStatusCache.findOneAndUpdate(
      { trainNumber: cacheKey },
      {
        trainNumber: cacheKey,
        status: 'schedule',
        statusText: 'Train Schedule',
        current: data,
        route: data,
        fetchedAt: Date.now(),
      },
      { upsert: true }
    );

    res.json({ data, source: 'live' });
  } catch (err) {
    console.error('RapidAPI error:', err.message);
    res.status(502).json({ error: 'Failed to fetch train schedule' });
  }
});

module.exports = router;
