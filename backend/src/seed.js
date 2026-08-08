const { Station, TrainSchedule, TrainRouteStation } = require('./models');

const STATIONS = [
  ['NDLS', 'New Delhi'], ['MAS', 'Chennai Central'], ['BCT', 'Mumbai Central'],
  ['HWH', 'Howrah Junction'], ['SBC', 'Bengaluru City'], ['LKO', 'Lucknow'],
  ['PNBE', 'Patna Junction'], ['ADI', 'Ahmedabad'], ['SC', 'Secunderabad'],
  ['BBS', 'Bhubaneswar'], ['JP', 'Jaipur'], ['CNB', 'Kanpur Central'],
  ['GZB', 'Ghaziabad'], ['AGC', 'Agra Cantt'], ['JHS', 'Jhansi'],
  ['BPL', 'Bhopal'], ['NGP', 'Nagpur'], ['BZA', 'Vijayawada'],
  ['VSKP', 'Visakhapatnam'], ['TVC', 'Thiruvananthapuram'], ['ASR', 'Amritsar'],
  ['DLI', 'Delhi Junction'], ['MUM', 'Mumbai'], ['CCU', 'Kolkata'],
  ['KOCHI', 'Kochi'], ['PUNE', 'Pune'], ['SUR', 'Surat'], ['GWL', 'Gwalior'],
  ['AGA', 'Agra Fort'], ['TLY', 'Tiruchirappalli'], ['CRL', 'Chennai Egmore'],
];

const TRAINS = [
  {
    number: '12615', name: 'Grand Trunk Express', type: 'express', from: 'NDLS', to: 'MAS',
    dep: '19:35', arr: '10:30', dur: '38h 55m', days: [true, true, true, true, true, true, true],
    classes: ['SL', '3A', '2A', '1A'],
    route: [
      { station: 'New Delhi', code: 'NDLS', day: 1, arr: null, dep: '19:35', halt: '-', dist: 0 },
      { station: 'Agra Cantt', code: 'AGC', day: 1, arr: '21:50', dep: '21:52', halt: '2m', dist: 195 },
      { station: 'Jhansi', code: 'JHS', day: 2, arr: '00:05', dep: '00:13', halt: '8m', dist: 415 },
      { station: 'Bhopal', code: 'BPL', day: 2, arr: '03:25', dep: '03:33', halt: '8m', dist: 705 },
      { station: 'Nagpur', code: 'NGP', day: 2, arr: '09:25', dep: '09:35', halt: '10m', dist: 1090 },
      { station: 'Vijayawada', code: 'BZA', day: 2, arr: '18:25', dep: '18:40', halt: '15m', dist: 1775 },
      { station: 'Chennai Central', code: 'MAS', day: 3, arr: '10:30', dep: null, halt: '-', dist: 2230 },
    ],
  },
  {
    number: '12002', name: 'Shatabdi Express', type: 'express', from: 'NDLS', to: 'BCT',
    dep: '06:00', arr: '14:00', dur: '8h 00m', days: [true, true, true, true, true, false, false],
    classes: ['CC', 'EC'],
    route: [
      { station: 'New Delhi', code: 'NDLS', day: 1, arr: null, dep: '06:00', halt: '-', dist: 0 },
      { station: 'Agra Cantt', code: 'AGC', day: 1, arr: '07:55', dep: '07:57', halt: '2m', dist: 195 },
      { station: 'Gwalior', code: 'GWL', day: 1, arr: '09:05', dep: '09:07', halt: '2m', dist: 313 },
      { station: 'Jhansi', code: 'JHS', day: 1, arr: '10:15', dep: '10:20', halt: '5m', dist: 415 },
      { station: 'Bhopal', code: 'BPL', day: 1, arr: '12:25', dep: '12:30', halt: '5m', dist: 705 },
      { station: 'Mumbai Central', code: 'BCT', day: 1, arr: '14:00', dep: null, halt: '-', dist: 1385 },
    ],
  },
  {
    number: '12301', name: 'Howrah Rajdhani', type: 'express', from: 'HWH', to: 'NDLS',
    dep: '16:55', arr: '09:57', dur: '17h 02m', days: [true, true, true, true, true, true, true],
    classes: ['3A', '2A', '1A'],
    route: [
      { station: 'Howrah Junction', code: 'HWH', day: 1, arr: null, dep: '16:55', halt: '-', dist: 0 },
      { station: 'Kanpur Central', code: 'CNB', day: 1, arr: '23:15', dep: '23:22', halt: '7m', dist: 1311 },
      { station: 'New Delhi', code: 'NDLS', day: 2, arr: '09:57', dep: null, halt: '-', dist: 1447 },
    ],
  },
  {
    number: '12801', name: 'Purushottam Express', type: 'express', from: 'BCT', to: 'PNBE',
    dep: '20:40', arr: '05:10', dur: '32h 30m', days: [true, true, true, true, true, true, true],
    classes: ['SL', '3A', '2A'],
    route: [
      { station: 'Mumbai Central', code: 'BCT', day: 1, arr: null, dep: '20:40', halt: '-', dist: 0 },
      { station: 'Surat', code: 'SUR', day: 1, arr: '23:35', dep: '23:40', halt: '5m', dist: 263 },
      { station: 'Ahmedabad', code: 'ADI', day: 2, arr: '02:25', dep: '02:35', halt: '10m', dist: 491 },
      { station: 'Jhansi', code: 'JHS', day: 2, arr: '13:35', dep: '13:45', halt: '10m', dist: 1293 },
      { station: 'Kanpur Central', code: 'CNB', day: 2, arr: '18:15', dep: '18:25', halt: '10m', dist: 1632 },
      { station: 'Patna Junction', code: 'PNBE', day: 3, arr: '05:10', dep: null, halt: '-', dist: 2220 },
    ],
  },
  {
    number: '12951', name: 'Mumbai Rajdhani', type: 'express', from: 'BCT', to: 'NDLS',
    dep: '17:00', arr: '08:35', dur: '15h 35m', days: [true, true, true, true, true, true, true],
    classes: ['3A', '2A', '1A'],
    route: [
      { station: 'Mumbai Central', code: 'BCT', day: 1, arr: null, dep: '17:00', halt: '-', dist: 0 },
      { station: 'Surat', code: 'SUR', day: 1, arr: '19:18', dep: '19:20', halt: '2m', dist: 263 },
      { station: 'New Delhi', code: 'NDLS', day: 2, arr: '08:35', dep: null, halt: '-', dist: 1385 },
    ],
  },
  {
    number: '12296', name: 'Sanghamitra Express', type: 'express', from: 'SBC', to: 'PNBE',
    dep: '15:00', arr: '06:20', dur: '39h 20m', days: [false, true, false, true, false, true, true],
    classes: ['SL', '3A', '2A'],
    route: [
      { station: 'Bengaluru City', code: 'SBC', day: 1, arr: null, dep: '15:00', halt: '-', dist: 0 },
      { station: 'Chennai Central', code: 'MAS', day: 1, arr: '21:00', dep: '21:15', halt: '15m', dist: 362 },
      { station: 'Vijayawada', code: 'BZA', day: 2, arr: '07:15', dep: '07:30', halt: '15m', dist: 815 },
      { station: 'Visakhapatnam', code: 'VSKP', day: 2, arr: '14:30', dep: '14:45', halt: '15m', dist: 1190 },
      { station: 'Patna Junction', code: 'PNBE', day: 3, arr: '06:20', dep: null, halt: '-', dist: 2570 },
    ],
  },
  {
    number: '11019', name: 'Konark Express', type: 'mail', from: 'BCT', to: 'BBS',
    dep: '07:15', arr: '19:40', dur: '36h 25m', days: [true, false, true, false, true, false, true],
    classes: ['SL', '3A'],
    route: [
      { station: 'Mumbai Central', code: 'BCT', day: 1, arr: null, dep: '07:15', halt: '-', dist: 0 },
      { station: 'Surat', code: 'SUR', day: 1, arr: '09:50', dep: '09:55', halt: '5m', dist: 263 },
      { station: 'Nagpur', code: 'NGP', day: 1, arr: '21:20', dep: '21:30', halt: '10m', dist: 837 },
      { station: 'Bhubaneswar', code: 'BBS', day: 2, arr: '19:40', dep: null, halt: '-', dist: 1945 },
    ],
  },
  {
    number: '12903', name: 'Golden Temple Mail', type: 'mail', from: 'BCT', to: 'ASR',
    dep: '21:15', arr: '05:20', dur: '32h 05m', days: [true, true, true, true, true, true, true],
    classes: ['SL', '3A', '2A'],
    route: [
      { station: 'Mumbai Central', code: 'BCT', day: 1, arr: null, dep: '21:15', halt: '-', dist: 0 },
      { station: 'Surat', code: 'SUR', day: 1, arr: '23:38', dep: '23:40', halt: '2m', dist: 263 },
      { station: 'Ahmedabad', code: 'ADI', day: 2, arr: '02:25', dep: '02:35', halt: '10m', dist: 491 },
      { station: 'New Delhi', code: 'NDLS', day: 2, arr: '19:50', dep: '20:10', halt: '20m', dist: 1385 },
      { station: 'Amritsar', code: 'ASR', day: 3, arr: '05:20', dep: null, halt: '-', dist: 1943 },
    ],
  },
  {
    number: '12951A', name: 'Chennai Exp', type: 'express', from: 'NDLS', to: 'MAS',
    dep: '22:30', arr: '16:10', dur: '41h 40m', days: [true, true, true, true, true, false, false],
    classes: ['SL', '3A'],
    route: [
      { station: 'New Delhi', code: 'NDLS', day: 1, arr: null, dep: '22:30', halt: '-', dist: 0 },
      { station: 'Nagpur', code: 'NGP', day: 2, arr: '10:40', dep: '10:50', halt: '10m', dist: 1090 },
      { station: 'Chennai Central', code: 'MAS', day: 3, arr: '16:10', dep: null, halt: '-', dist: 2230 },
    ],
  },
];

async function seedIfEmpty() {
  const stationCount = await Station.countDocuments();
  if (stationCount === 0) {
    await Station.insertMany(STATIONS.map(([code, name]) => ({ code, name })));
    console.log(`Seeded ${STATIONS.length} stations`);
  }

  const trainCount = await TrainSchedule.countDocuments();
  if (trainCount === 0) {
    const trainDocs = [];
    const routeStations = [];

    for (const t of TRAINS) {
      trainDocs.push({
        trainNumber: t.number,
        trainName: t.name,
        type: t.type,
        fromCode: t.from,
        toCode: t.to,
        departure: t.dep,
        arrival: t.arr,
        duration: t.dur,
        runDays: t.days,
        classes: t.classes,
        route: t.route,
      });

      t.route.forEach((stop, idx) => {
        routeStations.push({
          trainNumber: t.number,
          stopIndex: idx,
          stationCode: stop.code,
          stationName: stop.station,
          stationNameLower: stop.station.toLowerCase(),
          arr: stop.arr,
          dep: stop.dep,
        });
      });
    }

    await TrainSchedule.insertMany(trainDocs);
    await TrainRouteStation.insertMany(routeStations);
    console.log(`Seeded ${TRAINS.length} trains with ${routeStations.length} route stations`);
  }
}

module.exports = { STATIONS, TRAINS, seedIfEmpty };
