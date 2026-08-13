const Database = require('better-sqlite3');
const fs = require('fs');
const path = require('path');

const DATA_DIR = path.join(__dirname, '..', 'data');
const DB_PATH = path.join(DATA_DIR, 'app.db');
let db;

function initSchema(database) {
  database.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT,
      name TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      mobile TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE UNIQUE INDEX IF NOT EXISTS idx_users_email ON users(email) WHERE email IS NOT NULL;
    CREATE UNIQUE INDEX IF NOT EXISTS idx_users_mobile ON users(mobile) WHERE mobile IS NOT NULL;

    CREATE TABLE IF NOT EXISTS stations (
      code TEXT PRIMARY KEY,
      name TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS trainschedules (
      train_number TEXT PRIMARY KEY,
      train_name TEXT,
      type TEXT,
      from_code TEXT,
      to_code TEXT,
      departure TEXT,
      arrival TEXT,
      duration TEXT,
      run_days TEXT,
      classes TEXT,
      route TEXT
    );

    CREATE TABLE IF NOT EXISTS train_route_stations (
      train_number TEXT NOT NULL,
      stop_index INTEGER NOT NULL,
      station_code TEXT,
      station_name TEXT,
      station_name_lower TEXT,
      arr TEXT,
      dep TEXT,
      PRIMARY KEY (train_number, stop_index)
    );

    CREATE TABLE IF NOT EXISTS live_status_cache (
      train_number TEXT PRIMARY KEY,
      status TEXT,
      status_text TEXT,
      current TEXT,
      route TEXT,
      fetched_at INTEGER
    );

    CREATE TABLE IF NOT EXISTS pnr_cache (
      pnr TEXT PRIMARY KEY,
      data TEXT,
      fetched_at INTEGER
    );

    CREATE TABLE IF NOT EXISTS user_history (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      query TEXT NOT NULL,
      type TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS saved_trains (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      train_number TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(user_id, train_number)
    );

    CREATE TABLE IF NOT EXISTS saved_pnrs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      pnr TEXT NOT NULL,
      data TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(user_id, pnr)
    );
  `);
}

function seedDemoIfEmpty(database) {
  const count = database.prepare('SELECT count(*) AS c FROM trainschedules').get().c;
  if (count > 0) return;

  const { STATIONS, TRAINS } = require('./seed');
  const insertStation = database.prepare('INSERT OR IGNORE INTO stations (code, name) VALUES (?, ?)');
  const insertTrain = database.prepare(`
    INSERT INTO trainschedules
      (train_number, train_name, type, from_code, to_code, departure, arrival, duration, run_days, classes, route)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const insertStop = database.prepare(`
    INSERT INTO train_route_stations
      (train_number, stop_index, station_code, station_name, station_name_lower, arr, dep)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);

  const seedAll = database.transaction(() => {
    for (const [code, name] of STATIONS) {
      insertStation.run(code, name);
    }
    for (const t of TRAINS) {
      insertTrain.run(
        t.number,
        t.name,
        t.type,
        t.from,
        t.to,
        t.dep,
        t.arr,
        t.dur,
        JSON.stringify(t.days),
        JSON.stringify(t.classes),
        JSON.stringify(t.route)
      );
      t.route.forEach((stop, idx) => {
        insertStop.run(
          t.number,
          idx,
          stop.code,
          stop.station,
          stop.station.toLowerCase(),
          stop.arr,
          stop.dep
        );
      });
    }
  });

  seedAll();
  console.log(`Seeded demo dataset: ${STATIONS.length} stations, ${TRAINS.length} trains`);
}

function connectDB() {
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    db = new Database(DB_PATH);
    db.pragma('journal_mode = WAL');
    db.pragma('foreign_keys = ON');
    initSchema(db);
    runMigrations(db);
    seedDemoIfEmpty(db);
    console.log('SQLite connected at', DB_PATH);
    return db;
  } catch (err) {
    console.error('SQLite connection error:', err.message);
    process.exit(1);
  }
}

function runMigrations(database) {
  const cols = database.prepare('PRAGMA table_info(users)').all();
  if (cols.length === 0) return;

  const hasMobile = cols.some((c) => c.name === 'mobile');
  const emailCol = cols.find((c) => c.name === 'email');

  if (!hasMobile || (emailCol && emailCol.notnull === 1)) {
    database.prepare('CREATE TABLE IF NOT EXISTS users_new (\n' +
      '  id INTEGER PRIMARY KEY AUTOINCREMENT,\n' +
      '  email TEXT,\n' +
      '  name TEXT NOT NULL,\n' +
      '  password_hash TEXT NOT NULL,\n' +
      '  mobile TEXT,\n' +
      '  created_at TEXT NOT NULL DEFAULT (datetime(\'now\'))\n' +
      ')').run();
    const sourceCols = hasMobile ? 'id, email, name, password_hash, mobile, created_at' : 'id, email, name, password_hash, created_at';
    database.prepare('INSERT INTO users_new (id, email, name, password_hash, mobile, created_at) SELECT ' + sourceCols + ' FROM users').run();
    database.prepare('DROP TABLE users').run();
    database.prepare('ALTER TABLE users_new RENAME TO users').run();
    database.prepare('CREATE UNIQUE INDEX IF NOT EXISTS idx_users_email ON users(email) WHERE email IS NOT NULL').run();
    database.prepare('CREATE UNIQUE INDEX IF NOT EXISTS idx_users_mobile ON users(mobile) WHERE mobile IS NOT NULL').run();
    console.log('Migration: rebuilt users table with nullable email + mobile column');
  }
}

function getDB() {
  if (!db) connectDB();
  return db;
}

module.exports = { connectDB, getDB };
