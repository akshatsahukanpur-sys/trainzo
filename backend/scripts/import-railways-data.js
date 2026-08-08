require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const fs = require('fs');
const path = require('path');
const readline = require('readline');
const { Station, TrainSchedule, TrainRouteStation } = require('../src/models');

const DEFAULT_DIR = 'C:/Users/Akshat sahu/AppData/Local/Temp/opencode/datameet';
const DIR = process.env.DATAMEET_DATA_DIR || DEFAULT_DIR;

const stationsFile = path.join(DIR, 'stations.json');
const trainsFile = path.join(DIR, 'trains.json');
const schedulesFile = path.join(DIR, 'schedules.json');
const timeTableFile = path.join(DIR, 'isl_wise_train_detail_03082015_v1.csv');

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
  if (!t || t === 'None' || t === '--') return null;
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

async function importDatameet() {
  for (const f of [stationsFile, trainsFile, schedulesFile]) {
    if (!fs.existsSync(f)) {
      console.error('Missing file: ' + f);
      console.error('Download from https://github.com/datameet/railways (stations.json, trains.json, schedules.json).');
      process.exit(1);
    }
  }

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
    const finalClasses = classes.length > 0 ? classes : ['SL', '3A'];
    const trainName = meta.name || ordered[0].train_name || `Train ${number}`;

    trainDocs.push({
      trainNumber: number,
      trainName,
      type: classifyType(meta.type),
      fromCode: first.station_code,
      toCode: last.station_code,
      departure: first.departure ? parseTime(first.departure) : null,
      arrival: last.arrival ? parseTime(last.arrival) : null,
      duration: fmtDuration(meta.duration_h, meta.duration_m),
      runDays: [true, true, true, true, true, true, true],
      classes: finalClasses,
      route,
    });

    ordered.forEach((s, idx) => {
      const sName = s.station_name || s.station_code || `Station ${idx}`;
      const sCode = s.station_code || `S${idx}`;
      routeStations.push({
        trainNumber: number,
        stopIndex: idx,
        stationCode: sCode,
        stationName: sName,
        stationNameLower: String(sName).toLowerCase(),
        arr: parseTime(s.arrival),
        dep: parseTime(s.departure),
      });
    });

    inserted++;
  }

  await TrainSchedule.insertMany(trainDocs);
  await TrainRouteStation.insertMany(routeStations);

  console.log(`Imported ${stationProps.length} stations, ${inserted} trains (${routeStations.length} route stations) from datameet`);
}

async function importGovInTimeTable() {
  if (!fs.existsSync(timeTableFile)) {
    console.error('Missing file: ' + timeTableFile);
    console.error('Download from https://www.kaggle.com/datasets/harsh16/indian-railways-time-table-for-trains-available');
    console.error('Place isl_wise_train_detail_03082015_v1.csv in ' + DIR);
    return false;
  }

  console.log('Reading data.gov.in time table CSV…');

  const fileStream = fs.createReadStream(timeTableFile);
  const rl = readline.createInterface({ input: fileStream, crlfDelay: Infinity });

  let header = null;
  const trainStops = new Map();
  let lineCount = 0;

  for await (const line of rl) {
    lineCount++;
    if (lineCount === 1) {
      header = line.split(',').map((h) => h.trim().replace(/"/g, ''));
      continue;
    }

    const cols = line.split(',').map((c) => c.trim().replace(/"/g, ''));
    if (cols.length < 10) continue;

    const trainNo = cols[0];
    const trainName = cols[1];
    const islNo = parseInt(cols[2]) || 0;
    const stationCode = cols[3];
    const stationName = cols[4];
    const arrivalTime = cols[5];
    const departureTime = cols[6];
    const distance = parseInt(cols[7]) || 0;
    const sourceStationCode = cols[8];
    const sourceStationName = cols[9];

    if (!trainStops.has(trainNo)) {
      trainStops.set(trainNo, { trainName, sourceStationCode, sourceStationName, stops: [] });
    }

    trainStops.get(trainNo).stops.push({
      islNo,
      stationCode,
      stationName,
      arrivalTime,
      departureTime,
      distance,
    });
  }

  console.log(`Parsed ${trainStops.size} trains from CSV`);

  console.log('Clearing existing data…');
  await Station.deleteMany({});
  await TrainSchedule.deleteMany({});
  await TrainRouteStation.deleteMany({});

  console.log('Inserting stations from time table…');
  const stationSet = new Map();
  for (const [, data] of trainStops) {
    for (const stop of data.stops) {
      if (!stationSet.has(stop.stationCode)) {
        stationSet.set(stop.stationCode, stop.stationName);
      }
    }
  }
  await Station.insertMany(
    Array.from(stationSet).map(([code, name]) => ({ code, name }))
  );

  console.log('Inserting trains and route stations…');
  let inserted = 0;
  const trainDocs = [];
  const routeStations = [];

  for (const [trainNo, data] of trainStops) {
    const ordered = data.stops.slice().sort((a, b) => a.islNo - b.islNo);
    const first = ordered[0];
    const last = ordered[ordered.length - 1];

    const route = ordered.map((s) => {
      const arr = parseTime(s.arrivalTime);
      const dep = parseTime(s.departureTime);
      const halt = haltMins(arr, dep);
      return {
        station: s.stationName,
        code: s.stationCode,
        day: 1,
        arr,
        dep,
        halt: halt === null ? '-' : halt === 0 ? '-' : halt + 'm',
        dist: s.distance,
      };
    });

    trainDocs.push({
      trainNumber: trainNo,
      trainName: data.trainName,
      type: 'express',
      fromCode: first.stationCode,
      toCode: last.stationCode,
      departure: parseTime(first.departureTime),
      arrival: parseTime(last.arrivalTime),
      duration: null,
      runDays: [true, true, true, true, true, true, true],
      classes: ['SL', '3A', '2A'],
      route,
    });

    ordered.forEach((s, idx) => {
      routeStations.push({
        trainNumber: trainNo,
        stopIndex: idx,
        stationCode: s.stationCode,
        stationName: s.stationName,
        stationNameLower: s.stationName.toLowerCase(),
        arr: parseTime(s.arrivalTime),
        dep: parseTime(s.departureTime),
      });
    });

    inserted++;
  }

  await TrainSchedule.insertMany(trainDocs);
  await TrainRouteStation.insertMany(routeStations);

  console.log(`Imported ${stationSet.size} stations, ${inserted} trains (${routeStations.length} route stations) from data.gov.in`);
  return true;
}

const mongoose = require('mongoose');

async function main() {
  const args = process.argv.slice(2);
  const source = args[0] || 'datameet';

  const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/train_app';
  await mongoose.connect(MONGODB_URI, { directConnection: true, serverSelectionTimeoutMS: 15000 });
  console.log('MongoDB connected');

  if (source === 'gov-in' || source === 'datagov') {
    const success = await importGovInTimeTable();
    if (!success) process.exit(1);
  } else {
    await importDatameet();
  }

  await mongoose.disconnect();
  console.log('Done.');
}

module.exports = { importDatameet, importGovInTimeTable };

if (require.main === module) {
  main().catch((err) => {
    console.error('Import error:', err.message);
    process.exit(1);
  });
}
