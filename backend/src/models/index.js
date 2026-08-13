/* ————————— SQLite Models Layer ————————— */

const { getDB } = require('../db');

// Users
const User = {
  create({ email, name, passwordHash, mobile }) {
    const db = getDB();
    const stmt = db.prepare('INSERT INTO users (email, name, password_hash, mobile, created_at) VALUES (?, ?, ?, ?, ?)');
    const result = stmt.run(email, name, passwordHash, mobile || null, new Date().toISOString());
    return { id: result.lastInsertRowid, email, name, mobile: mobile || null };
  },
  findByEmail(email) {
    const db = getDB();
    return db.prepare('SELECT * FROM users WHERE email = ?').get(email.toLowerCase());
  },
  findByMobile(mobile) {
    const db = getDB();
    return db.prepare('SELECT * FROM users WHERE mobile = ?').get(mobile);
  },
  findByEmailOrMobile(identifier) {
    const db = getDB();
    const norm = identifier.toLowerCase().trim();
    return db.prepare('SELECT * FROM users WHERE email = ? OR mobile = ?').get(norm, identifier.trim());
  },
  findById(id) {
    const db = getDB();
    return db.prepare('SELECT * FROM users WHERE id = ?').get(id);
  },
  updateName(id, name) {
    const db = getDB();
    db.prepare('UPDATE users SET name = ? WHERE id = ?').run(name, id);
    return db.prepare('SELECT * FROM users WHERE id = ?').get(id);
  }
};

// Stations
const Station = {
  search(q) {
    const db = getDB();
    const like = q.toLowerCase();
    return db.prepare('SELECT code, name FROM stations WHERE LOWER(name) LIKE ? OR LOWER(code) LIKE ? LIMIT 8').all('%' + like + '%', '%' + like + '%');
  }
};

// Train Schedules
const TrainSchedule = {
  search(q) {
    const db = getDB();
    return db.prepare('SELECT * FROM trainschedules WHERE train_number LIKE ? OR LOWER(train_name) LIKE ? LIMIT 8').all(q + '%', '%' + q.toLowerCase() + '%');
  },
  findByNumber(trainNumber) {
    const db = getDB();
    return db.prepare('SELECT * FROM trainschedules WHERE train_number = ?').get(trainNumber);
  },
  count() {
    const db = getDB();
    return db.prepare('SELECT count(*) as c FROM trainschedules').get().c;
  },
  findOneByIndex(index) {
    const db = getDB();
    return db.prepare('SELECT * FROM trainschedules LIMIT 1 OFFSET ?').get(index);
  }
};

// Train Route Stations
const TrainRouteStation = {
  count() {
    const db = getDB();
    return db.prepare('SELECT count(*) as c FROM train_route_stations').get().c;
  },
  findBetweenStations(from, to) {
     const db = getDB();
     const f = from.toUpperCase();
     const t = to.toUpperCase();
     return db.prepare(`
       SELECT t1.train_number, t1.station_code as from_code, t1.station_name as from_name,
              t2.station_code as to_code, t2.station_name as to_name,
              t1.dep as departure, t2.arr as arrival
       FROM train_route_stations t1
       JOIN train_route_stations t2 ON t1.train_number = t2.train_number
       WHERE (t1.station_code = ? OR t1.station_name_lower = ?)
         AND (t2.station_code = ? OR t2.station_name_lower = ?)
         AND t2.stop_index > t1.stop_index
       ORDER BY t1.dep
     `).all(f, from.toLowerCase(), t, to.toLowerCase());
   },
   searchStations(q) {
     const db = getDB();
     return db.prepare(`
       SELECT DISTINCT station_name, station_code
       FROM train_route_stations
       WHERE station_code = ? OR station_name_lower LIKE ?
       LIMIT 10
     `).all(q, `%${q.toLowerCase()}%`);
   }
};

// Live Status Cache
const LiveStatusCache = {
  findOne(trainNumber) {
    const db = getDB();
    return db.prepare('SELECT * FROM live_status_cache WHERE train_number = ?').get(trainNumber);
  },
  upsert(data) {
    const db = getDB();
    db.prepare(`INSERT OR REPLACE INTO live_status_cache (train_number, status, status_text, current, route, fetched_at)
      VALUES (?, ?, ?, ?, ?, ?)`).run(data.train_number, data.status, data.status_text, data.current, data.route, data.fetched_at);
  }
};

// PNR Cache
const PnrCache = {
  findOne(pnr) {
    const db = getDB();
    return db.prepare('SELECT * FROM pnr_cache WHERE pnr = ?').get(pnr);
  },
  upsert(pnr, data) {
    const db = getDB();
    db.prepare('INSERT OR REPLACE INTO pnr_cache (pnr, data, fetched_at) VALUES (?, ?, ?)').run(pnr, data, Date.now());
  }
};

// User History
const UserHistory = {
  find(userId) {
    const db = getDB();
    return db.prepare('SELECT * FROM user_history WHERE user_id = ? ORDER BY id DESC LIMIT 20').all(userId);
  },
  create({ userId, query, type }) {
    const db = getDB();
    db.prepare('INSERT INTO user_history (user_id, query, type, created_at) VALUES (?, ?, ?, ?)').run(userId, query.slice(0, 200), type || 'search', new Date().toISOString());
  },
  deleteOne({ id, userId }) {
    const db = getDB();
    return db.prepare('DELETE FROM user_history WHERE id = ? AND user_id = ?').run(id, userId);
  }
};

// Saved Trains
const SavedTrain = {
  find(userId) {
    const db = getDB();
    return db.prepare('SELECT * FROM saved_trains WHERE user_id = ? ORDER BY id DESC').all(userId);
  },
  create({ userId, trainNumber }) {
    const db = getDB();
    db.prepare('INSERT OR IGNORE INTO saved_trains (user_id, train_number, created_at) VALUES (?, ?, ?)').run(userId, trainNumber, new Date().toISOString());
  },
  deleteOne({ userId, trainNumber }) {
    const db = getDB();
    return db.prepare('DELETE FROM saved_trains WHERE user_id = ? AND train_number = ?').run(userId, trainNumber);
  }
};

// Saved PNRs
const SavedPnr = {
  find(userId) {
    const db = getDB();
    return db.prepare('SELECT * FROM saved_pnrs WHERE user_id = ? ORDER BY id DESC').all(userId);
  },
  create({ userId, pnr, data }) {
    const db = getDB();
    db.prepare('INSERT OR REPLACE INTO saved_pnrs (user_id, pnr, data, created_at) VALUES (?, ?, ?, ?)').run(userId, pnr, data, new Date().toISOString());
  },
  deleteOne({ userId, pnr }) {
    const db = getDB();
    return db.prepare('DELETE FROM saved_pnrs WHERE user_id = ? AND pnr = ?').run(userId, pnr);
  }
};

// OTPs - in-memory store since we need fast access
const OtpStore = {};

const Otp = {
  create({ identifier, code, purpose, expiresAt }) {
    const key = (identifier || '').toLowerCase().trim() + ':' + (purpose || 'login');
    OtpStore[key] = { identifier, code, purpose, expiresAt, used: false, createdAt: new Date() };
  },
  findValid({ identifier, code, purpose }) {
    const key = (identifier || '').toLowerCase().trim() + ':' + (purpose || 'login');
    const otp = OtpStore[key];
    if (!otp) return null;
    if (otp.used) return null;
    if (otp.expiresAt < new Date()) return null;
    if (otp.code !== code) return null;
    return otp;
  },
  findRecent({ identifier, purpose }) {
    const key = (identifier || '').toLowerCase().trim() + ':' + (purpose || 'login');
    const otp = OtpStore[key];
    if (!otp) return null;
    if (otp.used) return null;
    if (otp.createdAt > new Date(Date.now() - 60 * 1000)) return otp;
    return null;
  },
  markUsed({ identifier, purpose }) {
    const key = (identifier || '').toLowerCase().trim() + ':' + (purpose || 'login');
    const otp = OtpStore[key];
    if (otp) otp.used = true;
  }
};

module.exports = {
  User,
  Station,
  TrainSchedule,
  TrainRouteStation,
  LiveStatusCache,
  PnrCache,
  UserHistory,
  SavedTrain,
  SavedPnr,
  Otp
};
