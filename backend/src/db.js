const Database = require('better-sqlite3');
const path = require('path');

const DB_PATH = path.join(__dirname, '..', 'data', 'app.db');
let db;

function connectDB() {
  try {
    db = new Database(DB_PATH);
    db.pragma('journal_mode = WAL');
    db.pragma('foreign_keys = ON');
    console.log('SQLite connected at', DB_PATH);
    runMigrations(db);
    return db;
  } catch (err) {
    console.error('SQLite connection error:', err.message);
    process.exit(1);
  }
}

function runMigrations(database) {
  const cols = database.prepare('PRAGMA table_info(users)').all();
  const hasMobile = cols.some((c) => c.name === 'mobile');
  const emailCol = cols.find((c) => c.name === 'email');

  if (!hasMobile || (emailCol && emailCol.notnull === 1)) {
    // Rebuild the users table so `mobile` exists and `email` can be NULL
    // (mobile-only sign-ups have no email address).
    database.prepare('CREATE TABLE IF NOT EXISTS users_new (\n' +
      '  id INTEGER PRIMARY KEY AUTOINCREMENT,\n' +
      '  email TEXT,\n' +
      '  name TEXT NOT NULL,\n' +
      '  password_hash TEXT NOT NULL,\n' +
      '  mobile TEXT,\n' +
      '  created_at TEXT NOT NULL DEFAULT (datetime(\'now\'))\n' +
      ')').run();
    database.prepare('INSERT INTO users_new (id, email, name, password_hash, mobile, created_at) SELECT id, email, name, password_hash, mobile, created_at FROM users').run();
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
