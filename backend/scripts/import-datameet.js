const fs = require('fs');
const path = require('path');
const { Station, TrainSchedule, TrainRouteStation } = require('../src/models');

const DEFAULT_DIR = 'C:/Users/Akshat sahu/AppData/Local/Temp/opencode/datameet';
const DIR = process.argv[2] || process.env.DATAMEET_DATA_DIR || DEFAULT_DIR;

const stationsFile = path.join(DIR, 'stations.json');
const trainsFile = path.join(DIR, 'trains.json');
const schedulesFile = path.join(DIR, 'schedules.json');

for (const f of [stationsFile, trainsFile, schedulesFile]) {
  if (!fs.existsSync(f)) {
    console.error('Missing file: ' + f);
    console.error('Download from https://github.com/datameet/railways (stations.json, trains.json, schedules.json).');
    process.exit(1);
  }
}

function toMinutes(h, m) { return (h || 0) * 60 + (m || 0); }

function classCodes(p) {
  const out = [];
  if (p.sleeper) out.push('SL');
  if (p.third_ac) out.push('3A');
  if (p.second_ac) out.push('2A');
  if (p.first_ac) out.push('1A');
  if (p.chair_car) out.push('CC');
  if (p.first_class) out.push('FC');
  return out;
}

function classifyType(raw) {
  const t = String(raw || '').toUpperCase();
  if (/SUP|RAJ|EXP|SHATABDI|DURONTO|SAMPARK|TEJAS|VANDE|GARIB/.test(t)) return 'express';
  return 'mail';
}

function fmtDuration(h, m) {
  const mins = toMinutes(h, m);
  const hh = Math.floor(mins / 60);
  const mm = mins % 60;
  return hh > 0 ? hh + 'h ' + String(mm).padStart(2, '0') + 'm' : mm + 'm';
}

function parseTime(t) {
  if (!t || t === 'None') return null;
  const m = /^(\d{1,2}):(\d{2})(?::\d{2})?$/.exec(String(t).trim());
  if (!m) return null;
  return m[1] + ':' + m[2];
}

function haltMins(arr, dep) {
  if (!arr || !dep) return null;
  const a = arr.split(':').map(Number);
  const d = dep.split(':').map(Number);
  let diff = (d[0] * 60 + d[1]) - (a[0] * 60 + a[1]);
  if (diff < 0) diff += 1440;
  return diff;
}

async function main() {
  console.log('Loading stations…');
  const stationsGeo = JSON.parse(fs.readFileSync(stationsFile, 'utf8'));
  const stationProps = stationsGeo.features.map((f) => f.properties).filter((p) => p && p.code && p.name);

  console.log('Loading trains…');
  const trainsGeo = JSON.parse(fs.readFileSync(trainsFile, 'utf8'));
  const trainProps = {};
  for (const f of trainsGeo.features) {
    const p = f.properties;
    if (p && p.number) trainProps[String(p.number)] = p;
  }

  console.log('Loading schedules…');
  const schedules = JSON.parse(fs.readFileSync(schedulesFile, 'utf8'));

  console.log('Grouping stops by train…');
  const byTrain = new Map();
  for (const stop of schedules) {
    const num = String(stop.train_number);
    let list = byTrain.get(num);
    if (!list) { list = []; byTrain.set(num, list); }
    list.push(stop);
  }

  console.log('Clearing existing data…');
  await Station.deleteMany({});
  await TrainSchedule.deleteMany({});
  await TrainRouteStation.deleteMany({});

  console.log('Inserting stations…');
  await Station.insertMany(stationProps.map((p) => ({ code: p.code.toUpperCase(), name: p.name })));

  console.log('Inserting trains and route stations…');
  let inserted = 0;
  const trainDocs = [];
  const routeStations = [];

  for (const [number, stops] of byTrain) {
    const meta = trainProps[number] || {};
    const ordered = stops.slice().sort((a, b) => (a.id || 0) - (b.id || 0));
    const first = ordered[0];
    const last = ordered[ordered.length - 1];

    const route = ordered.map((s) => {
      const arr = parseTime(s.arrival);
      const dep = parseTime(s.departure);
      const halt = haltMins(arr, dep);
      return {
        station: s.station_name,
        code: s.station_code,
        day: s.day || 1,
        arr,
        dep,
        halt: halt === null ? '-' : halt === 0 ? '-' : halt + 'm',
        dist: null,
      };
    });

    const classes = classCodes(meta);
    trainDocs.push({
      trainNumber: number,
      trainName: meta.name || ordered[0].train_name,
      type: classifyType(meta.type),
      fromCode: first.station_code,
      toCode: last.station_code,
      departure: first.departure ? parseTime(first.departure) : null,
      arrival: last.arrival ? parseTime(last.arrival) : null,
      duration: fmtDuration(meta.duration_h, meta.duration_m),
      runDays: [true, true, true, true, true, true, true],
      classes,
      route,
    });

    ordered.forEach((s, idx) => {
      routeStations.push({
        trainNumber: number,
        stopIndex: idx,
        stationCode: s.station_code,
        stationName: s.station_name,
        stationNameLower: String(s.station_name).toLowerCase(),
        arr: parseTime(s.arrival),
        dep: parseTime(s.departure),
      });
    });

    inserted++;
  }

  await TrainSchedule.insertMany(trainDocs);
  await TrainRouteStation.insertMany(routeStations);

  console.log(`Imported ${stationProps.length} stations, ${inserted} trains (${routeStations.length} route stations)`);
  console.log('Done.');
}

main().catch((err) => {
  console.error('Import error:', err.message);
  process.exit(1);
});
