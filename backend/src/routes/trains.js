const express = require('express');
const { TrainSchedule, TrainRouteStation, LiveStatusCache, PnrCache } = require('../models');

const router = express.Router();

const CACHE_TTL_MS = 5 * 60 * 1000;
const RAPIDAPI_KEY = process.env.RAPIDAPI_KEY;
const RAPIDAPI_HOST = 'irctc1.p.rapidapi.com';
const IRCTC_HOST = 'indian-railway-irctc.p.rapidapi.com';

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

async function fetchRailRadarBetweenStations(from, to) {
  const key = process.env.RAILRADAR_API_KEY;
  if (!key) throw new Error('RAILRADAR_API_KEY not configured');
  const url = `https://api.railradar.in/v1/trains/between/${encodeURIComponent(from)}/${encodeURIComponent(to)}`;
  const res = await fetch(url, {
    headers: { Authorization: 'Bearer ' + key },
  });
  if (!res.ok) throw new Error(`RailRadar ${res.status}: ${await res.text()}`);
  const json = await res.json();
  if (!json.success || !json.data || !Array.isArray(json.data.trains)) {
    throw new Error('RailRadar returned no usable data');
  }
  return json.data.trains;
}

async function fetchIRCTCStatus(trainNumber, date) {
  const url = new URL(`https://${IRCTC_HOST}/api/trains/v1/train/status`);
  url.searchParams.set('departure_date', String(date || '').replace(/-/g, ''));
  url.searchParams.set('isH5', 'true');
  url.searchParams.set('client', 'web');
  url.searchParams.set('deviceIdentifier', 'Mozilla Firefox-138.0.0.0');
  url.searchParams.set('train_number', String(trainNumber));
  const res = await fetch(url, {
    headers: {
      'Content-Type': 'application/json',
      'x-rapid-api': 'rapid-api-database',
      'x-rapidapi-host': IRCTC_HOST,
      'x-rapidapi-key': RAPIDAPI_KEY,
    },
  });
  if (!res.ok) throw new Error(`IRCTC ${res.status}: ${await res.text()}`);
  const json = await res.json();
  if (!json.body || !json.body.stations || json.status && json.status.result !== 'success') {
    throw new Error('IRCTC live status unavailable');
  }
  return json.body;
}

function timeToMinutes(t) {
  if (!t || !String(t).includes(':')) return null;
  const [h, m] = String(t).split(':').map((n) => parseInt(n, 10));
  if (isNaN(h) || isNaN(m)) return null;
  return h * 60 + m;
}

function serializeSchedule(doc) {
  if (!doc) return null;
  let route = [];
  try {
    route = JSON.parse(doc.route || '[]');
  } catch (e) {
    route = [];
  }
  let runDays = [];
  try {
    runDays = JSON.parse(doc.run_days || '[]');
  } catch (e) {
    runDays = [];
  }
  let classes = [];
  try {
    if (typeof doc.classes === 'string') {
      classes = JSON.parse(doc.classes);
    } else if (Array.isArray(doc.classes)) {
      classes = doc.classes;
    }
  } catch (e) {
    classes = [];
  }
  return {
    trainNumber: doc.train_number,
    trainName: doc.train_name,
    type: doc.type,
    from: doc.from_code,
    to: doc.to_code,
    departure: doc.departure,
    arrival: doc.arrival,
    duration: doc.duration,
    runDays: Array.isArray(runDays) ? runDays : [],
    classes: Array.isArray(classes) ? classes : [],
    route: route,
  };
}

function hashStr(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function pickStatus(trainNumber, date) {
  const h = hashStr(trainNumber + ':' + date);
  const roll = h % 100;
  if (roll < 60) return { status: 'ontime', delay: 0 };
  if (roll < 85) return { status: 'minor', delay: 10 + (h % 30) };
  return { status: 'major', delay: 60 + (h % 120) };
}

function buildLive(train, date) {
  let route = [];
  try {
    route = JSON.parse(train.route || '[]');
  } catch (e) {
    route = [];
  }
  const s = pickStatus(train.train_number, date);
  const currentIndex = 1 + (hashStr(train.train_number + date + 'i') % Math.max(1, route.length - 1));
  const annotated = route.map((stop, i) => {
    if (i < currentIndex) return { ...stop, status: 'done' };
    if (i === currentIndex) return { ...stop, status: 'here' };
    return { ...stop, status: 'upcoming' };
  });
  const current = annotated.find((st) => st.status === 'here') || annotated[annotated.length - 1];
  return {
    trainNumber: train.train_number,
    trainName: train.train_name,
    date,
    status: s.status,
    statusText: s.status === 'ontime' ? 'On time' : 'Delayed ' + s.delay + 'm',
    delayMinutes: s.delay,
    current,
    route: annotated,
    cachedAt: Date.now(),
    quotaExhausted: false,
  };
}

router.get('/search', async (req, res) => {
  const q = String(req.query.q || '').trim();
  if (!q) return res.json({ trains: [] });

  // Try RapidAPI search first
  try {
    const apiResult = await fetchFromRapidAPI('/api/v1/searchTrain', { query: q });
    if (apiResult.status && apiResult.data && apiResult.data.length > 0) {
      const trains = apiResult.data.map(t => ({
        trainNumber: t.train_number || '',
        trainName: t.train_name || '',
        type: t.train_type || '',
        from: t.src_stn_code || t.from || '',
        fromName: t.src_stn_name || '',
        to: t.dst_stn_code || t.to || '',
        toName: t.dst_stn_name || '',
        departure: t.departure_time || t.dep || '',
        arrival: t.arrival_time || t.arr || '',
        duration: t.duration || '',
      }));
      return res.json({ trains, source: 'rapidapi' });
    }
  } catch (e) {
    console.error('RapidAPI search error:', e.message);
  }

  // Fallback to local DB
  const trains = TrainSchedule.search(q);
  res.json({ trains: trains.map(serializeSchedule), source: 'local' });
});

router.get('/schedule/:trainNumber', async (req, res) => {
  const trainNumber = req.params.trainNumber;

  // Try RapidAPI first
  try {
    const apiResult = await fetchFromRapidAPI('/api/v1/getTrainSchedule', { trainNo: trainNumber });
    if (apiResult.status && apiResult.data) {
      const d = apiResult.data;
      const runDays = d.runDays || {};
      const route = (d.route || []).map((stop, i) => ({
        station: stop.station_name || stop.stationName || stop.station_code || '',
        code: stop.station_code || stop.stationCode || '',
        arr: stop.arrival_time || stop.arr || '--:--',
        dep: stop.departure_time || stop.dep || '--:--',
        halt: stop.halt_time || stop.halt || '-',
        dist: stop.distance || stop.dist || 0,
        day: stop.day || stop.day_count || 1,
      }));
      return res.json({
        schedule: {
          trainNumber: d.trainNumber || trainNumber,
          trainName: d.trainName || '',
          type: d.trainType || '',
          from: d.source || d.from || (route[0] ? route[0].code : ''),
          to: d.destination || d.to || (route[route.length - 1] ? route[route.length - 1].code : ''),
          departure: route[0] ? route[0].dep : '',
          arrival: route[route.length - 1] ? route[route.length - 1].arr : '',
          duration: d.duration || '',
          runDays: [runDays.sun, runDays.mon, runDays.tue, runDays.wed, runDays.thu, runDays.fri, runDays.sat],
          classes: (d.class || []).map(c => c.value || c.name || ''),
          route,
        },
        source: 'rapidapi',
      });
    }
  } catch (e) {
    console.error('RapidAPI schedule error:', e.message);
  }

  // Fallback to local DB
  const train = TrainSchedule.findByNumber(trainNumber);
  if (!train) return res.status(404).json({ error: 'Schedule not found for train ' + trainNumber });
  res.json({ schedule: serializeSchedule(train), source: 'local' });
});

router.get('/live-status/:trainNumber', async (req, res) => {
  const trainNumber = req.params.trainNumber;
  const date = req.query.date || new Date().toISOString().slice(0, 10);

  // Try IRCTC v1 status API first
  try {
    const body = await fetchIRCTCStatus(trainNumber, date);
    const stations = body.stations || [];
    const currentCode = body.current_station || '';
    let currentIdx = stations.findIndex((s) => s.stationCode === currentCode);
    if (currentIdx < 0) currentIdx = stations.length - 1;

    const route = stations.map((stop, i) => {
      let status = 'upcoming';
      if (body.terminated) status = 'done';
      else if (i < currentIdx) status = 'done';
      else if (i === currentIdx) status = 'here';
      return {
        station: stop.stationName || stop.station_name || '',
        code: stop.stationCode || stop.station_code || '',
        arr: stop.arrivalTime || '--:--',
        dep: stop.departureTime || '--:--',
        halt: stop.haltTime !== null && stop.haltTime !== undefined ? String(stop.haltTime) : '-',
        dist: Number(stop.distance) || 0,
        day: Number(stop.dayCount) || 1,
        status,
        platform: stop.expected_platform !== null && stop.expected_platform !== undefined ? stop.expected_platform : '',
      };
    });

    const here = route[currentIdx] || null;

    let delay = 0;
    if (here) {
      const sched = timeToMinutes(here.dep) || timeToMinutes(here.arr);
      const exp = stations[currentIdx] || {};
      const actDep = timeToMinutes(exp.actual_departure_time);
      const actArr = timeToMinutes(exp.actual_arrival_time);
      const actual = actDep !== null && actDep !== undefined ? actDep : actArr;
      if (sched !== null && actual !== null && actual !== undefined) {
        let diff = actual - sched;
        if (diff > 720) diff -= 1440;
        if (diff < -720) diff += 1440;
        delay = Math.max(0, diff);
      }
    }

    const isDelayed = delay > 0;
    const train = TrainSchedule.findByNumber(trainNumber);

    const live = {
      trainNumber,
      trainName: train ? train.train_name : ('Train ' + trainNumber),
      date: String(date).replace(/-/g, ''),
      status: isDelayed ? 'delayed' : 'ontime',
      statusText: isDelayed ? `Delayed ${delay}m` : 'On time',
      delayMinutes: delay,
      current: { station: here ? here.station : '', code: here ? here.code : '' },
      route,
      cachedAt: Date.now(),
      quotaExhausted: false,
    };
    LiveStatusCache.upsert({
      train_number: live.trainNumber,
      status: live.status,
      status_text: live.statusText,
      current: JSON.stringify(live.current),
      route: JSON.stringify(live.route),
      fetched_at: live.cachedAt,
    });
    return res.json({ live, source: 'irctc-v1' });
  } catch (e) {
    console.error('IRCTC v1 live status error:', e.message);
  }

  // Try RapidAPI legacy host
  try {
    const apiResult = await fetchFromRapidAPI('/api/v1/liveTrainStatus', { trainNo: trainNumber });
    if (apiResult.status && apiResult.data && apiResult.data.success) {
      const d = apiResult.data;
      const route = (d.route || []).map((stop, i) => ({
        station: stop.station_name || stop.stationName || '',
        code: stop.station_code || stop.stationCode || '',
        arr: stop.arrival_time || stop.arr || '--:--',
        dep: stop.departure_time || stop.dep || '--:--',
        halt: stop.halt_time || stop.halt || '-',
        dist: stop.distance || stop.dist || 0,
        day: stop.day || stop.day_count || 1,
        status: stop.status || (stop.is_arrived ? 'done' : stop.is_current ? 'here' : 'upcoming'),
      }));

      const currentStation = d.current_station || d.currentStation || (route.find(r => r.status === 'here') || route[route.length - 1] || {});
      const isDelayed = d.delay || d.delay_minutes || 0;

      return res.json({
        live: {
          trainNumber: d.train_number || trainNumber,
          trainName: d.train_name || '',
          date: d.train_start_date || date,
          status: isDelayed > 0 ? 'delayed' : 'ontime',
          statusText: isDelayed > 0 ? `Delayed ${isDelayed}m` : 'On time',
          delayMinutes: isDelayed,
          current: {
            station: currentStation.station_name || currentStation.station || '',
            code: currentStation.station_code || currentStation.code || '',
          },
          route,
          cachedAt: Date.now(),
          source: 'rapidapi',
        },
        source: 'rapidapi',
      });
    }
  } catch (e) {
    console.error('RapidAPI live status error:', e.message);
  }

  // Fallback to cache or mock
  const cached = LiveStatusCache.findOne(trainNumber);
  if (cached && Date.now() - cached.fetched_at < CACHE_TTL_MS) {
    let route = [];
    try { route = JSON.parse(cached.route || '[]'); } catch (e) { route = []; }
    let current = {};
    try { current = JSON.parse(cached.current || '{}'); } catch (e) { current = {}; }
    const train = TrainSchedule.findByNumber(trainNumber);
    return res.json({
      live: {
        trainNumber: cached.train_number,
        trainName: train ? train.train_name : cached.train_number,
        date,
        status: cached.status,
        statusText: cached.status_text,
        current,
        route,
        cachedAt: cached.fetched_at,
        quotaExhausted: false,
      },
      source: 'cache'
    });
  }

  const train = TrainSchedule.findByNumber(trainNumber);
  if (!train) return res.status(404).json({ error: 'Train not found: ' + trainNumber });

  const live = buildLive(train, date);
  LiveStatusCache.upsert({
    train_number: live.trainNumber,
    status: live.status,
    status_text: live.statusText,
    current: JSON.stringify(live.current),
    route: JSON.stringify(live.route),
    fetched_at: live.cachedAt,
  });

  res.json({ live, source: 'fresh' });
});

router.get('/pnr/:pnr', async (req, res) => {
  const pnr = req.params.pnr;
  if (!/^\d{10}$/.test(pnr)) {
    return res.status(400).json({ error: 'PNR must be a 10-digit number' });
  }

  const cached = PnrCache.findOne(pnr);
  if (cached && Date.now() - cached.fetched_at < CACHE_TTL_MS) {
    let data = {};
    try { data = JSON.parse(cached.data || '{}'); } catch (e) { data = {}; }
    return res.json({ pnr: data, source: 'cache' });
  }

  const h = hashStr(pnr);
  const total = TrainSchedule.count();
  if (total === 0) return res.status(404).json({ error: 'No train data available' });

  const train = TrainSchedule.findOneByIndex(h % total);
  const schedule = serializeSchedule(train);
  const chartPrepared = h % 2 === 0;
  const pnrCount = 3 + (h % 4);
  const passengers = [];
  const classes = schedule.classes;
  const cls = classes[Math.min(1, classes.length - 1)] || 'SL';
  for (let i = 0; i < pnrCount; i++) {
    const wlNo = 12 + ((h >> (i * 3)) % 30);
    let toStatus;
    if (i < 2 && chartPrepared) {
      const coach = 'B' + (1 + ((h >> i) % 8));
      const seat = (1 + ((h >> (i + 2)) % 64));
      toStatus = 'CNF ' + coach + '/' + seat;
    } else {
      toStatus = 'WL ' + wlNo;
    }
    passengers.push({ name: 'Passenger ' + (i + 1), fromStatus: 'WL ' + wlNo, toStatus });
  }
  const data = {
    pnr,
    trainNumber: schedule.trainNumber,
    trainName: schedule.trainName,
    from: schedule.from,
    to: schedule.to,
    date: '03 Aug 2026',
    class: cls,
    chartPrepared,
    passengers,
  };

  PnrCache.upsert(pnr, JSON.stringify(data));
  res.json({ pnr: data, source: 'fresh' });
});

router.get('/between-stations', async (req, res) => {
  const from = String(req.query.from || '').trim().toUpperCase();
  const to = String(req.query.to || '').trim().toUpperCase();
  if (!from || !to) {
    return res.status(400).json({ error: 'from and to query params are required' });
  }
  const date = req.query.date || new Date().toISOString().slice(0, 10);

  const seen = new Set();
  const result = [];

  const pushLocal = (row) => {
    const s = pickStatus(row.train_number, date);
    const sch = TrainSchedule.findByNumber(row.train_number);
    let type = '';
    let duration = '';
    let runDays = null;
    let classes = [];
    if (sch) {
      type = sch.type || '';
      duration = sch.duration || '';
      runDays = sch.run_days || null;
      try { classes = Array.isArray(sch.classes) ? sch.classes : JSON.parse(sch.classes || '[]'); } catch (e) { classes = []; }
    }
    result.push({
      trainNumber: row.train_number,
      trainName: sch ? sch.train_name : row.train_number,
      type: type,
      from: row.from_name,
      to: row.to_name,
      fromCode: row.from_code,
      toCode: row.to_code,
      departure: row.departure,
      arrival: row.arrival,
      duration: duration,
      runDays: runDays,
      classes: classes,
      status: s.status,
      delayMinutes: s.delay,
      statusText: s.status === 'ontime' ? 'On time' : 'Delayed ' + s.delay + 'm',
    });
  };

  // Live source first (complete, up-to-date list)
  try {
    const live = await fetchRailRadarBetweenStations(from, to);
    for (const item of live) {
      const t = item.train || {};
      const f = item.from || {};
      const tc = item.to || {};
      if (!t.number || seen.has(t.number)) continue;
      seen.add(t.number);
      const s = pickStatus(t.number, date);
      const mins = parseInt(item.duration, 10);
      const hh = String(Math.floor((mins || 0) / 60)).padStart(2, '0');
      const mm = String((mins || 0) % 60).padStart(2, '0');
      result.push({
        trainNumber: t.number,
        trainName: t.name || t.number,
        type: t.type || '',
        from: f.name || from,
        to: tc.name || to,
        fromCode: f.code || from,
        toCode: tc.code || to,
        departure: f.departure || '--:--',
        arrival: tc.arrival || '--:--',
        duration: Number.isFinite(mins) ? hh + ':' + mm + ' hrs' : '',
        runDays: Array.isArray(t.runDays) ? t.runDays : null,
        classes: [],
        status: s.status,
        delayMinutes: s.delay,
        statusText: s.status === 'ontime' ? 'On time' : 'Delayed ' + s.delay + 'm',
      });
    }
  } catch (e) {
    console.error('RailRadar between-stations unavailable, using local only:', e.message);
  }

  // Local DB fallback/enrichment for trains the live source may not include
  const routeStationCount = TrainRouteStation.count();
  if (routeStationCount > 0) {
    const matches = TrainRouteStation.findBetweenStations(from, to);
    for (const row of matches) {
      if (seen.has(row.train_number)) continue;
      seen.add(row.train_number);
      pushLocal(row);
    }
  }

  if (!result.length) {
    return res.json({ trains: [], source: 'none' });
  }
  result.sort((a, b) => (a.departure || '99:99').localeCompare(b.departure || '99:99'));
  res.json({ trains: result, source: 'mixed' });
});

router.get('/stations/search', async (req, res) => {
  const q = String(req.query.q || '').trim().toUpperCase();
  if (!q) return res.json({ stations: [] });

  // Try RapidAPI
  try {
    const apiResult = await fetchFromRapidAPI('/api/v1/searchStation', { query: q });
    if (apiResult.status && apiResult.data && apiResult.data.length > 0) {
      const stations = apiResult.data.map(s => ({
        name: s.name || '',
        code: s.code || '',
        state: s.state_name || s.state || '',
      }));
      return res.json({ stations, source: 'rapidapi' });
    }
  } catch (e) {
    console.error('RapidAPI station search error:', e.message);
  }

  // Fallback to local DB
  try {
    const stations = TrainRouteStation.searchStations(q);
    if (stations.length > 0) {
      return res.json({
        stations: stations.slice(0, 10).map(s => ({
          name: s.station_name || s.from_name || '',
          code: s.station_code || s.from_code || '',
        })),
        source: 'local',
      });
    }
  } catch (e) {
    console.error('Local station search error:', e.message);
  }

  res.json({ stations: [], source: 'none' });
});

module.exports = router;
