# Trainzo — Deployment Guide

Trainzo has two deployable parts:
- **Backend** — Node.js Express + SQLite. CANNOT run on Vercel (uses native `better-sqlite3`, needs a persistent filesystem). Deploy it to **Railway**, **Render**, or any Node host.
- **Frontend** — Static HTML/JS/CSS. Deploy to **Vercel** (or any static host).

---

## Step 1 — Deploy the Backend (Railway / Render / Fly)

Pick one free host for the backend:

### Railway (recommended, easy)
1. Push this repo to GitHub.
2. Go to [railway.app](https://railway.app) → "New Project" → "Deploy from GitHub repo".
3. Set **Root Directory** to `backend`.
4. Set these env vars in Railway (from `backend/.env`):
   - `PORT=4000`
   - `JWT_SECRET=<long-random-string>`
   - `JWT_EXPIRES_IN=7d`
   - `SMTP_HOST=smtp.brevo.com`
   - `SMTP_PORT=587`
   - `SMTP_SECURE=false`
   - `SMTP_USER=<your-brevo-login>`
   - `SMTP_PASS=<your-brevo-smtp-key>`
   - `FROM_EMAIL=<verified-brevo-sender>`
   - `FROM_NAME=Trainzo`
   - `RAPIDAPI_KEY=<your-key>`
5. Deploy. Railway gives you a URL like `https://trainzo-backend.up.railway.app`.

### Render
1. Create a **Web Service**, pick the repo, Root Directory `backend`, build `npm install`, start `node server.js`.

### Note about the database
`backend/data/app.db` is **not** version-controlled by default. On Railway/Render you either:
- generate the DB at startup (tables are auto-created by `db.js`), or
- use the included `npm run import-govin` / `npm run import-datameet` scripts to load train data on first boot.

---

## Step 2 — Point the frontend at your backend

Open `frontend/js/config.js` and set:

```js
window.TRAINZO_API_BASE = 'https://trainzo-backend.up.railway.app';
```

Leave it `''` only if your backend serves the frontend on the same origin.

> CORS is permissive in the backend (`origin: true` in dev), so any frontend origin is fine.

---

## Step 3 — Deploy the Frontend to Vercel

### Option A — Vercel CLI (fastest)
```bash
npm i -g vercel
cd frontend
vercel login
vercel deploy
```
Then link the production project:
```bash
vercel --prod
```

### Option B — Vercel Dashboard
1. Go to [vercel.com/new].
2. Import the repo (or drag-and-drop the `frontend` folder).
3. Output directory: `/` (root). `vercel.json` is already included.

---

## Step 4 — Verify

- Open `https://<your-app>.vercel.app/` → login page is reachable.
- Login with an email and check you receive the OTP email from Brevo.
- Live status / PNR / Schedule calls should hit your Railway backend.

---

## Local development (unchanged)
```bash
cd backend && npm start     # serves frontend + API on http://localhost:4000
```
The `API_BASE` logic in `frontend/js/api.js` already points any `localhost` origin at `http://localhost:4000`.