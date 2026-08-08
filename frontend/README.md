# RailTrack Frontend

A Tailwind-free, vanilla-JS single-page application (SPA) for the RailTrack train-information system.

## Structure

```
frontend/
├── index.html          # HTML shell (topbar + main + toast)
├── css/
│   └── style.css       # All styles, design tokens (Transit Flow theme)
├── js/
│   ├── api.js          # API client (connects to backend on :4000)
│   ├── components.js   # Shared components (smart search, timeline, badges, forms)
│   ├── router.js       # Hash-based client-side router
│   ├── app.js          # Entry: topbar, theme, init
│   └── pages/
│       ├── landing.js
│       ├── auth.js
│       ├── liveStatus.js
│       ├── pnr.js
│       ├── schedule.js
│       ├── betweenStations.js
│       └── dashboard.js
├── assets/
│   └── logo.png
└── server.js           # Static file server (port 3000)
```

## Running

```bash
# Terminal 1 — Backend
cd backend
node server.js          # listens on :4000

# Terminal 2 — Frontend
cd frontend
node server.js          # listens on :3000
```

Open http://localhost:3000

## Design

Built to the "Transit Flow" design language in `design.md` — calm neutral base, one kinetic accent (`--signal`), glass only on live/real-time elements, full dark mode, tabular numerals, accessible.
