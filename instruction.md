# PRD v2.0 — RailTrack (Free-Data Edition)
## MERN Stack Indian Railway Tracking Website — Build Spec for AI-Assisted Development

| | |
|---|---|
| **Owner** | Akshat |
| **Version** | 2.0 (Free-API / Full Build Spec) |
| **Date** | August 2, 2026 |
| **Purpose** | Complete enough for an AI coding agent (Claude Code etc.) to scaffold the entire app: DB, backend, frontend, auth, and data integration |

---

## ⚠️ 1. Important Reality Check on "Free" Railway Data

  Before anything else — this needs to be said clearly so the app is built correctly the first time:

> **There is no official, unlimited, free API from Indian Railways/IRCTC for live status or PNR status.** Every working option is one of these:

| Source | What it gives | Cost | Limitation |
|---|---|---|---|
| **datameet/railways (GitHub)** | Static station list + full train schedules (all trains, all stops, timings) as JSON/GeoJSON | 100% free, no key, no limit | **Static only** — no live delay/PNR data. Updates infrequently (community-maintained). |
| **data.gov.in "Indian Railways Time Table"** | Official static timetable dataset (Govt of India Open Data) | 100% free, no key | Static only, same limitation as above |
| **IRCTC1 API (RapidAPI, by IRCTCAPI)** | Live train status, PNR status, seat availability, trains between stations, fare | **Free tier exists** (typically 20–500 requests/month depending on current plan) | Free tier is call-limited — will run out if used carelessly. This is the only realistic source for *live* status + PNR without paying. |
| **NTES scraping (enquiry.indianrail.gov.in)** | Live status, unofficial | Free | Fragile (breaks on site changes), against ToS for production use — **use only for personal/learning projects, not recommended to rely on** |

### 1.1 Design Decision (this PRD's strategy)
To make the app **fully functional using only free resources**, the architecture below uses a **hybrid model**:

1. **Train Schedule** + **Trains Between Stations** → served from **our own MongoDB**, pre-seeded once from the free **datameet/railways** / data.gov.in static dataset. This is instant, unlimited, and costs nothing forever — no external API call needed at runtime.
2. **Live Running Status** + **PNR Status** → call the **free tier of IRCTC1 (RapidAPI)** on demand, but:
   - **Cache every response in MongoDB for 5–10 minutes** (keyed by train number+date or PNR) so repeated lookups of the same train/PNR don't burn quota.
   - Track monthly call count in DB; if quota is close to exhausted, show a friendly "live data temporarily unavailable, showing last known status" fallback instead of erroring.
   - Design the integration behind an internal abstraction (`railwayProvider.js`) so the key/provider can be swapped later (e.g. to a paid plan) without touching any route or frontend code.

This is the most honest way to say "fully free": static data is genuinely free & unlimited; live data is free **within a quota**, which the system is built to protect and gracefully degrade around.

---

## 2. Product Goals (unchanged from v1, restated)

Build a MERN website where a user can:
1. Sign up / log in via **email + OTP + password**
2. Check **live train running status**
3. Check **PNR status**
4. View a **train's full schedule**
5. Search **trains between two stations**
6. Save favorite trains & view search history

---

## 3. Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React.js (Vite), React Router v6, Axios, Context API, Tailwind CSS |
| Backend | Node.js, Express.js |
| Database | MongoDB (Atlas free tier — 512MB, sufficient for this project) via Mongoose |
| Auth | JWT (access + refresh tokens), bcrypt, Nodemailer for OTP emails |
| External Data | RapidAPI **IRCTC1** (free tier) for live/PNR; **datameet/railways** dataset seeded locally for schedules/routes |
| Email (free) | Gmail SMTP via Nodemailer (free) or Brevo/Sendinblue free tier (300 emails/day free) — recommended over Gmail for deliverability |
| Hosting (all free tiers) | Frontend: Vercel (free) · Backend: Render free web service · DB: MongoDB Atlas free (M0) |

---

## 4. Free Resource Signup Checklist (do these first)

| # | Service | Why | Link |
|---|---|---|---|
| 1 | MongoDB Atlas account (M0 free cluster) | Database | mongodb.com/cloud/atlas |
| 2 | RapidAPI account → subscribe to **IRCTC1** API on **free plan** | Live status + PNR | rapidapi.com/IRCTCAPI/api/irctc1 |
| 3 | Brevo (Sendinblue) account, free plan | OTP emails (300/day free) | brevo.com |
| 4 | GitHub account | Clone `datameet/railways` for seed data | github.com/datameet/railways |
| 5 | Vercel account | Deploy frontend free | vercel.com |
| 6 | Render account | Deploy backend free | render.com |

> Akshat: once these are created, the API keys/connection strings go into a `.env` file (never committed to git) — layout given in Section 9.

---

## 5. Full Feature List & Behavior

### 5.1 Authentication — Email OTP + Password
- **Signup:** name, email, password → 6-digit OTP emailed → verify within 5 min → account active
- **Login:** email + password → JWT issued (OTP not required every login)
- **Forgot password:** email → OTP → new password
- **Resend OTP:** rate-limited (max 3 per 10 min per email)
- Passwords hashed with bcrypt; JWT access token 15 min, refresh token 7 days in httpOnly cookie
- Account lock after 5 failed logins for 15 minutes

### 5.2 Live Train Running Status
- Input: train number (+ optional date, default today)
- Calls IRCTC1 `getLiveTrainStatus` → cached 5 min in `LiveStatusCache` collection
- Output: current status, last station, delay in minutes, next station ETA, full station-wise actual vs scheduled times

### 5.3 PNR Status
- Input: 10-digit PNR
- Calls IRCTC1 `getPNRStatus` → cached 10 min (PNR status doesn't change that fast) in `PnrCache` collection
- Output: train no/name, date, class, quota, passenger-wise booking & current status, chart status

### 5.4 Train Schedule
- Input: train number
- **Served entirely from local MongoDB `TrainSchedules` collection** (seeded from datameet/railways dataset) — zero external API calls, zero quota usage, instant response
- Output: full station list with day, arrival, departure, halt, distance

### 5.5 Trains Between Stations
- Input: source station code/name, destination station code/name, optional date
- **Served entirely from local MongoDB** by querying `TrainSchedules` for trains whose route includes both stations in the correct order
- Output: list of matching trains with departure/arrival time at those two stations, duration, days of run
- *(Seat availability per class is NOT available for free — that requires the IRCTC booking API, which has no free tier. This is clearly out of scope and should be noted in the UI as "check availability on IRCTC" with a link.)*

### 5.6 User Dashboard
- Recent searches (last 10), saved trains, profile edit, logout

---

## 6. Database Schema (MongoDB / Mongoose)

### 6.1 `users`
```js
{
  name: String,
  email: { type: String, unique: true, required: true },
  password: String,          // bcrypt hash
  isVerified: { type: Boolean, default: false },
  failedLoginAttempts: { type: Number, default: 0 },
  lockUntil: Date,
  createdAt: Date,
  updatedAt: Date
}
```

### 6.2 `otps`
```js
{
  email: String,
  otpHash: String,
  purpose: { type: String, enum: ['signup', 'reset_password'] },
  expiresAt: Date,
  attempts: { type: Number, default: 0 },
  createdAt: Date
}
```

### 6.3 `stations` (seeded once from datameet/railways)
```js
{
  code: { type: String, unique: true },   // e.g. "NDLS"
  name: String,                            // "New Delhi"
  state: String,
  zone: String,
  latitude: Number,
  longitude: Number
}
```

### 6.4 `trainschedules` (seeded once from datameet/railways — this is what powers schedule + between-stations search for free)
```js
{
  trainNumber: { type: String, index: true },
  trainName: String,
  sourceStationCode: String,
  destinationStationCode: String,
  runsOn: [String],           // ['Mon','Tue',...] or all days
  classes: [String],          // ['SL','3A','2A','1A','CC'] etc. — informational only
  route: [
    {
      stationCode: String,
      stationName: String,
      dayOfJourney: Number,     // 1, 2, 3...
      arrivalTime: String,      // "14:35" or "First Station"
      departureTime: String,
      distanceKm: Number,
      haltMinutes: Number,
      sequence: Number          // order in route, used for between-station queries
    }
  ]
}
```
**Index:** compound index on `route.stationCode` to make between-station queries fast.

### 6.5 `livestatuscache`
```js
{
  trainNumber: String,
  date: String,           // "2026-08-02"
  responseData: Object,    // raw normalized response from IRCTC1
  fetchedAt: Date          // TTL index: expire after 5 minutes
}
```

### 6.6 `pnrcache`
```js
{
  pnr: { type: String, unique: true },
  responseData: Object,
  fetchedAt: Date          // TTL index: expire after 10 minutes
}
```

### 6.7 `searchhistory`
```js
{
  userId: ObjectId,
  type: { type: String, enum: ['pnr','live_status','schedule','between_stations'] },
  query: Object,
  createdAt: Date
}
```

### 6.8 `savedtrains`
```js
{
  userId: ObjectId,
  trainNumber: String,
  trainName: String,
  createdAt: Date
}
```

### 6.9 `apiquotatracker` (protects the free RapidAPI quota)
```js
{
  provider: { type: String, default: 'irctc1' },
  month: String,          // "2026-08"
  callsUsed: Number,
  callLimit: Number        // set to whatever the current free plan allows
}
```

---

## 7. Backend Folder Structure

```
server/
├── config/
│   ├── db.js                 // MongoDB connection
│   └── env.js                // loads/validates .env vars
├── models/
│   ├── User.js
│   ├── Otp.js
│   ├── Station.js
│   ├── TrainSchedule.js
│   ├── LiveStatusCache.js
│   ├── PnrCache.js
│   ├── SearchHistory.js
│   ├── SavedTrain.js
│   └── ApiQuotaTracker.js
├── controllers/
│   ├── authController.js
│   ├── trainController.js
│   ├── stationController.js
│   └── userController.js
├── routes/
│   ├── authRoutes.js
│   ├── trainRoutes.js
│   ├── stationRoutes.js
│   └── userRoutes.js
├── services/
│   ├── railwayProvider.js     // abstraction over IRCTC1 (swap-friendly)
│   ├── emailService.js        // Brevo/Nodemailer OTP sending
│   └── quotaService.js        // checks/increments monthly call count
├── middleware/
│   ├── authMiddleware.js       // verifies JWT
│   ├── rateLimiter.js
│   └── errorHandler.js
├── scripts/
│   └── seedData.js             // one-time import of datameet/railways JSON into stations + trainschedules
├── utils/
│   ├── generateOtp.js
│   └── jwt.js
├── .env.example
├── server.js
└── package.json
```

---

## 8. API Endpoints (Backend Contract)

### Auth (`/api/auth`)
| Method | Endpoint | Body | Response |
|---|---|---|---|
| POST | `/signup` | `{name,email,password}` | `{message}` → sends OTP |
| POST | `/verify-otp` | `{email,otp}` | `{message}` → activates account |
| POST | `/resend-otp` | `{email,purpose}` | `{message}` |
| POST | `/login` | `{email,password}` | `{accessToken, user}` + refresh cookie |
| POST | `/forgot-password` | `{email}` | `{message}` → sends OTP |
| POST | `/reset-password` | `{email,otp,newPassword}` | `{message}` |
| POST | `/logout` | — | clears cookie |
| GET | `/me` | — (JWT) | `{user}` |

### Trains (`/api/trains`) — public, no login required
| Method | Endpoint | Response |
|---|---|---|
| GET | `/live-status/:trainNumber?date=YYYY-MM-DD` | Live status object (cached or live) |
| GET | `/pnr/:pnr` | PNR status object |
| GET | `/schedule/:trainNumber` | Full schedule from local DB |
| GET | `/between-stations?from=CODE&to=CODE&date=` | Array of matching trains from local DB |

### Stations (`/api/stations`)
| Method | Endpoint | Response |
|---|---|---|
| GET | `/search?q=` | Autocomplete list of station name/code matches |

### User (`/api/user`) — protected (JWT required)
| Method | Endpoint | Description |
|---|---|---|
| GET | `/history` | Last 10 searches |
| POST | `/save-train` | `{trainNumber, trainName}` |
| DELETE | `/save-train/:id` | remove |
| PUT | `/profile` | update name |

---

## 9. Environment Variables (`.env.example`)

```
# Server
PORT=5000
NODE_ENV=development

# MongoDB
MONGO_URI=your_mongodb_atlas_connection_string

# JWT
JWT_ACCESS_SECRET=change_this_secret
JWT_REFRESH_SECRET=change_this_other_secret
JWT_ACCESS_EXPIRY=15m
JWT_REFRESH_EXPIRY=7d

# RapidAPI - IRCTC1 (free plan)
RAPIDAPI_KEY=your_rapidapi_key
RAPIDAPI_HOST=irctc1.p.rapidapi.com
RAPIDAPI_MONTHLY_LIMIT=500

# Email (Brevo recommended, free 300/day)
BREVO_API_KEY=your_brevo_api_key
EMAIL_FROM=noreply@yourdomain.com

# Frontend URL (for CORS)
CLIENT_URL=http://localhost:5173
```

---

## 10. Frontend Structure (React + Vite)

```
client/
├── src/
│   ├── api/
│   │   └── axiosInstance.js     // base URL + auth header interceptor
│   ├── context/
│   │   └── AuthContext.jsx
│   ├── components/
│   │   ├── Navbar.jsx
│   │   ├── SearchTabs.jsx        // 4 feature tabs on landing page
│   │   ├── OtpInput.jsx
│   │   ├── TrainStatusCard.jsx
│   │   ├── PnrResultCard.jsx
│   │   ├── ScheduleTable.jsx
│   │   └── TrainListItem.jsx
│   ├── pages/
│   │   ├── LandingPage.jsx
│   │   ├── SignupPage.jsx
│   │   ├── LoginPage.jsx
│   │   ├── ForgotPasswordPage.jsx
│   │   ├── LiveStatusPage.jsx
│   │   ├── PnrStatusPage.jsx
│   │   ├── SchedulePage.jsx
│   │   ├── BetweenStationsPage.jsx
│   │   ├── DashboardPage.jsx
│   │   └── NotFoundPage.jsx
│   ├── routes/
│   │   └── ProtectedRoute.jsx
│   ├── App.jsx
│   └── main.jsx
├── .env.example                  // VITE_API_BASE_URL=http://localhost:5000/api
└── package.json
```

---

## 11. Seed Script Logic (`scripts/seedData.js`)

This is the step that makes Schedule + Between-Stations fully free & fast forever:

1. Download/clone `datameet/railways` repo (or the data.gov.in CSV export).
2. Parse `stations.json` → insert into `stations` collection.
3. Parse `trains.json`/schedule GeoJSON → transform each train's stop sequence into the `trainschedules` schema in Section 6.4.
4. Run once: `node scripts/seedData.js` — populates MongoDB permanently. Re-run only if you want to refresh with an updated dataset later.
5. After seeding, **Schedule** and **Between Stations** features never call any external API again.

---

## 12. `railwayProvider.js` Abstraction (for the two quota-limited features)

```js
// services/railwayProvider.js
// Single place that talks to IRCTC1. If quota is low, throws a controlled error
// that controllers turn into a graceful "try again later" response instead of a crash.

async function getLiveStatus(trainNumber, date) {
  // 1. check LiveStatusCache — if fresh (<5 min), return cached
  // 2. check quotaService.hasQuota() — if false, throw QuotaExceededError
  // 3. else call RapidAPI IRCTC1 live status endpoint
  // 4. save to cache, increment quota, return normalized result
}

async function getPnrStatus(pnr) {
  // same pattern, 10-minute cache
}

module.exports = { getLiveStatus, getPnrStatus };
```

**Why this matters for an AI build:** if you ever swap providers (paid API, different free API, or scraping fallback), only this one file changes — routes, controllers, and frontend stay untouched.

---

## 13. Non-Functional Requirements

| Category | Requirement |
|---|---|
| Cost | $0 — every service used has a free tier sufficient for a student project / portfolio-scale traffic |
| Performance | Schedule & Between-Stations: <500ms (local DB only). Live/PNR: <5s (external call) or instant if cached |
| Security | bcrypt passwords, hashed OTPs, JWT httpOnly cookies, rate limiting on auth & OTP routes |
| Resilience | Quota-tracked external calls; cache-first strategy; graceful degradation message when free quota exhausted for the month |
| Responsiveness | Mobile-first Tailwind layout |

---

## 14. Build Roadmap (Suggested Order for an AI Agent / Solo Dev)

| Phase | Tasks |
|---|---|
| **1. Setup** | Init MERN monorepo (client + server folders); MongoDB Atlas connection; `.env` files |
| **2. Seed Data** | Download datameet/railways dataset; write & run `seedData.js`; verify `stations` & `trainschedules` populated |
| **3. Auth** | Build User/Otp models → authController → authRoutes → emailService (Brevo) → test signup/OTP/login/reset via Postman |
| **4. Schedule + Between-Stations** | Build trainController reading only from local DB → routes → test with real train numbers/station codes from seeded data |
| **5. Live Status + PNR** | Sign up for IRCTC1 free plan → build railwayProvider.js + quotaService + caching → wire into trainController → test with a real train number and a real/sample PNR |
| **6. Frontend Auth Flow** | Signup/Login/OTP/Forgot-password pages + AuthContext + protected routes |
| **7. Frontend Feature Pages** | 4 search pages + result components, using axiosInstance to call backend |
| **8. Dashboard** | Search history + saved trains + profile |
| **9. Polish & Deploy** | Responsive QA → deploy backend to Render, frontend to Vercel, DB already on Atlas |

---

## 15. Known Limitations (be upfront about these)

- Live status & PNR accuracy/uptime depend entirely on the free RapidAPI quota and the third-party provider's reliability — this is not official IRCTC data.
- Seat availability by class is **not included** (no free API provides this) — the UI should say so rather than fake it.
- Static schedule data may lag behind real IRCTC schedule changes (new trains, timing revisions) since it depends on community/government dataset refresh frequency — a note in the UI ("schedule data may not reflect the latest changes") is recommended.
- If RapidAPI free-tier limits change or the plan is discontinued, `railwayProvider.js` is the only file that needs updating — this was a deliberate design choice.

---

*End of Document*