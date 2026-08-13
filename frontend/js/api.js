/* ————————— Frontend API Client ————————— */

const API_BASE = (function () {
  // 1. Explicit override injected at deploy time (e.g. Vercel) via config.js
  if (typeof window !== 'undefined' && window.TRAINZO_API_BASE) {
    return window.TRAINZO_API_BASE;
  }
  // 2. Local development -> always talk to the local backend on :4000
  const m = window.location.origin.match(/^http:\/\/localhost:\d+$/);
  if (m) return 'http://localhost:4000';
  // 3. Single-origin deploy -> backend serves frontend too
  return window.location.origin;
})();

const tokenStore = {
  get() {
    return localStorage.getItem('token') || '';
  },
  set(token) {
    if (token) localStorage.setItem('token', token);
    else localStorage.removeItem('token');
  },
  clear() {
    localStorage.removeItem('token');
  }
};

const userStore = {
  get() {
    const u = localStorage.getItem('user');
    try { return u ? JSON.parse(u) : null; } catch { return null; }
  },
  set(user) {
    if (user) localStorage.setItem('user', JSON.stringify(user));
    else localStorage.removeItem('user');
  }
};

async function apiFetch(path, options = {}) {
  const headers = Object.assign({ 'Content-Type': 'application/json' }, options.headers || {});
  const token = tokenStore.get();
  if (token) headers['Authorization'] = 'Bearer ' + token;

  const res = await fetch(API_BASE + path, Object.assign({}, options, { headers }));
  let data = null;
  const text = await res.text();
  try { data = text ? JSON.parse(text) : {}; }
  catch { data = { raw: text }; }

  if (!res.ok) {
    const err = new Error(data.error || 'Request failed');
    err.status = res.status;
    err.data = data;
    throw err;
  }
  return data;
}

window.RailAPI = {
  apiFetch,
  tokenStore,
  userStore,
  baseURL: API_BASE,

  health: () => apiFetch('/health'),

  // Auth
  register: (name, email, password) => apiFetch('/api/auth/register', { method: 'POST', body: JSON.stringify({ name, email, password }) }),
  login: (email, password) => apiFetch('/api/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) }),
   me: () => apiFetch('/api/auth/me'),

   logout: () => {
     tokenStore.clear();
     userStore.clear();
     window.dispatchEvent && window.dispatchEvent(new Event('auth:logout'));
     return Promise.resolve({ ok: true });
   },

  // OTP
  sendOtp: (identifier, purpose) => apiFetch('/api/otp/send', { method: 'POST', body: JSON.stringify({ identifier, purpose }) }),
  verifyOtp: (identifier, code, name, purpose) => apiFetch('/api/otp/verify', { method: 'POST', body: JSON.stringify({ identifier, code, name, purpose }) }),

  // Trains
  searchTrains: (q) => apiFetch('/api/trains/search?q=' + encodeURIComponent(q)),
  getSchedule: (trainNumber) => apiFetch('/api/trains/schedule/' + encodeURIComponent(trainNumber)),
  getLiveStatus: (trainNumber, date) => apiFetch('/api/trains/live-status/' + encodeURIComponent(trainNumber) + (date ? '?date=' + date : '')),
  getPnr: (pnr) => apiFetch('/api/trains/pnr/' + encodeURIComponent(pnr)),
  getBetweenStations: (from, to, date) => apiFetch('/api/trains/between-stations?from=' + encodeURIComponent(from) + '&to=' + encodeURIComponent(to) + (date ? '&date=' + date : '')),
  searchStations: (q) => apiFetch('/api/stations/search?q=' + encodeURIComponent(q)),

  // User (protected)
  getHistory: () => apiFetch('/api/user/history'),
  addHistory: (query, type) => apiFetch('/api/user/history', { method: 'POST', body: JSON.stringify({ query, type }) }),
  deleteHistory: (id) => apiFetch('/api/user/history/' + id, { method: 'DELETE' }),
  getSavedTrains: () => apiFetch('/api/user/save-train'),
  saveTrain: (trainNumber) => apiFetch('/api/user/save-train', { method: 'POST', body: JSON.stringify({ trainNumber }) }),
  deleteSavedTrain: (trainNumber) => apiFetch('/api/user/save-train/' + encodeURIComponent(trainNumber), { method: 'DELETE' }),
  getSavedPnrs: () => apiFetch('/api/user/save-pnr'),
  savePnr: (pnr, data) => apiFetch('/api/user/save-pnr', { method: 'POST', body: JSON.stringify({ pnr, data }) }),
  deleteSavedPnr: (pnr) => apiFetch('/api/user/save-pnr/' + encodeURIComponent(pnr), { method: 'DELETE' }),
  updateProfile: (name) => apiFetch('/api/user/profile', { method: 'PUT', body: JSON.stringify({ name }) })
};