# design.md — RailTrack UI/UX Design Spec
### Mapped directly to `RailTrack_PRD_Free_API_v2.md` — every page below ties to a specific PRD feature, endpoint, and DB collection

Design language: **"Transit Flow"** — calm neutral base, one kinetic accent color, glass used only on live/real-time elements, token-based theming with full dark mode. Full token reference in Section 1; page-by-page specs in Section 2 follow the PRD's exact feature list and API contract so nothing built is undesigned and nothing designed is unbuildable.

---

## 1. Design Tokens

```css
:root {
  --surface-canvas: #F6F7F9;
  --surface-card: #FFFFFF;
  --surface-raised: #FFFFFF;
  --border-hairline: #E4E6EA;
  --border-strong: #CBD0D8;
  --text-primary: #14161A;
  --text-secondary: #5B5F6B;
  --text-muted: #9AA0AA;

  --signal: #3562E8;          /* the ONLY saturated accent — means "live/interactive" */
  --signal-soft: #EAF0FE;
  --signal-glass: rgba(53, 98, 232, 0.08);

  --status-ontime: #1E9E63;      --status-ontime-bg: #E9F7EF;
  --status-minor-delay: #B98900; --status-minor-delay-bg: #FCF3DA;
  --status-major-delay: #D1392B; --status-major-delay-bg: #FBE9E7;
  --status-neutral: #9AA0AA;

  --font-sans: 'Inter', system-ui, sans-serif;
  --text-xs:12px; --text-sm:13px; --text-base:15px; --text-md:16px; --text-lg:20px; --text-xl:24px; --text-2xl:30px;
  --weight-regular:400; --weight-medium:500; --weight-semibold:600;

  --space-1:4px; --space-2:8px; --space-3:12px; --space-4:16px; --space-5:24px; --space-6:32px; --space-7:48px;
  --radius-sm:8px; --radius-md:14px; --radius-lg:20px; --radius-pill:999px;

  --dur-instant:100ms; --dur-fast:180ms; --dur-base:260ms; --dur-slow:420ms;
  --ease-standard: cubic-bezier(0.2,0.8,0.2,1);
}

[data-theme="dark"] {
  --surface-canvas:#0D0E11; --surface-card:#17181C; --surface-raised:#1E1F24;
  --border-hairline:#26272C; --border-strong:#34363D;
  --text-primary:#F1F2F4; --text-secondary:#A6AAB2; --text-muted:#6C7078;
  --signal:#6B8CF0; --signal-soft:#1B2438; --signal-glass: rgba(107,140,240,0.12);
  --status-ontime:#3FC482; --status-ontime-bg:#123422;
  --status-minor-delay:#E0AC3B; --status-minor-delay-bg:#3A2E12;
  --status-major-delay:#ED6C5F; --status-major-delay-bg:#3A1815;
  --status-neutral:#6C7078;
}
```

Rules that hold across every page below:
- Numerals (times, train/PNR numbers) use `font-variant-numeric: tabular-nums`.
- Status is always color + icon + text — never color alone.
- `prefers-reduced-motion: reduce` disables all pulse/hover/stagger animation.
- Tap targets ≥ 44×44px on mobile; full keyboard path on every form.

---

## 2. Page-by-Page Spec (1:1 with PRD Sections 5, 8, 10)

### 2.1 Landing Page
**PRD tie-in:** entry point to all 4 public endpoints (`/api/trains/*`), no auth required (Section 5, 8).

- Hero: `--text-2xl/semibold` headline + `--text-base` subhead, centered, max-width 560px
- **Smart search bar** (`--radius-lg`, `--surface-raised`, `--border-hairline`): single input whose leading icon changes live as the user types —
  - default: search icon
  - 10 digits detected → ticket icon (routes to PNR flow, `GET /api/trains/pnr/:pnr`)
  - 5 digits detected → train icon (routes to Live Status, `GET /api/trains/live-status/:trainNumber`)
  - text matching a station name → map-pin icon (routes to Between Stations, `GET /api/trains/between-stations`)
- Below the bar: 4 pill tabs (Live status · PNR · Schedule · Between stations) — `--radius-pill`, inactive = `--surface-card` + `--border-hairline`, active = `--signal-soft` bg + `--signal` text
- If logged in: recent-search chips pulled from `GET /api/user/history`, tappable, re-runs that exact query

### 2.2 Signup / Login / OTP / Forgot Password
**PRD tie-in:** `/api/auth/signup`, `/verify-otp`, `/login`, `/forgot-password`, `/reset-password` (Section 5.1, 8).

- Single centered card, max-width 400px, `--radius-md`, `--surface-card`, `1px solid --border-hairline`
- Inputs: 44px height, `--radius-sm`, focus state = `--signal` border + `--signal-glass` ring
- **OTP screen:** 6 individual boxes (`--radius-sm`), auto-advance on type, paste-fill support, active box gets `--signal` border, filled box gets `--surface-raised` bg for at-a-glance progress
- Countdown timer text (`--text-secondary`) above a "Resend OTP" ghost-button that's disabled/greyed until timer hits 0 — ties to PRD's rate-limited resend rule (max 3/10min)
- Error states inline under the field (`--status-major-delay` text + icon), never a popup alert
- Primary button: filled `--signal`, full width, `--radius-sm` — one primary button per screen only

### 2.3 Live Train Status Page
**PRD tie-in:** `GET /api/trains/live-status/:trainNumber?date=` → `LiveStatusCache` (Section 6.5, 8).

- Sticky search bar at top (train number + date picker), same shape-shifting bar as landing page but pinned on scroll
- **Result header:** train number + name (`--text-lg/semibold`), status badge next to it — pill shaped, colored via `--status-ontime` / `--status-minor-delay` / `--status-major-delay` tokens, text always states the actual delay ("On time" / "Delayed 45m" / "Cancelled") never just a color
- **Live timeline (signature component):** horizontal row of station dots — completed segments filled `--signal`, current position = larger dot sitting on a small frosted glass card (`backdrop-filter: blur(12px)`, `--signal-glass` bg) showing station name + ETA, with a slow 2s pulsing ring (disabled under reduced-motion) — this is the **only** place glassmorphism/pulse appears in the whole product
- Below timeline: collapsible full station table (collapsed by default on mobile, `--text-sm`, sticky header on scroll, tabular-nums for all times) — matches the raw `route[]` array structure from the PRD's `trainschedules`/cache schema
- Caption at bottom: `"Last updated X min ago"` in `--text-muted` — surfaces the PRD's cache-first strategy honestly to the user
- If quota exhausted (PRD Section 12/15 fallback): a calm inline banner, `--status-minor-delay-bg`, "Live data temporarily unavailable — showing last known status" — never a hard error page

### 2.4 PNR Status Page
**PRD tie-in:** `GET /api/trains/pnr/:pnr` → `PnrCache` (Section 6.6, 8).

- Single centered big input (PNR is a quick one-shot lookup, no need for the multi-tab layout here)
- Result card (`--radius-md`, `--surface-card`): train/route/date header row, then one row per passenger — booking status → current status shown as a compact transition ("WL 12" → "CNF B2/34"), status color-coded via the same status tokens as 2.3
- Chart status shown as its own small pill: "Chart not prepared" (`--status-minor-delay-bg`) or "Chart prepared" (`--status-ontime-bg`)
- Copy-result button (ghost, icon-only, `aria-label="Copy PNR result"`) — small checkmark morph + toast on tap, ties to the "share/copy result" feature in the features doc

### 2.5 Train Schedule Page
**PRD tie-in:** `GET /api/trains/schedule/:trainNumber` — served entirely from local `trainschedules` collection, zero external calls (Section 6.4, 11).

- Search input with station-style autocomplete backed by `GET /api/stations/search`
- Result: clean table — Station | Day | Arr | Dep | Halt | Distance — `--border-hairline` row dividers, sticky header, tabular-nums throughout
- Source and destination rows get a subtle `--signal-soft` background to anchor the route at a glance
- No live/glass treatment anywhere on this page — it's static data, and the design deliberately keeps it visually "quiet" so glass/pulse stays meaningful only on the Live Status page

### 2.6 Trains Between Stations Page
**PRD tie-in:** `GET /api/trains/between-stations?from=&to=&date=` — local DB query across `trainschedules.route[]` (Section 6.4, 8).

- Two autocomplete inputs (From / To) with a swap icon button between them (`--signal` on hover), optional date picker
- Filter chip row above results: departure time-of-day, train type — `--radius-pill`, same active/inactive treatment as landing page tabs
- Results as a **card list**, not a dense table: each card shows departure–arrival time large (`--text-lg`, tabular-nums), duration, running-days as 7 small dots (M T W T F S S, filled = runs that day), and class pills (`--text-xs`, `--surface-raised` bg)
- Cards lift 2px on hover (`--dur-fast`, desktop only) — the one hover-elevation pattern used across the whole app for anything representing a selectable train option
- Note line under results (per PRD Section 15 known limitation): "Seat availability isn't available — check IRCTC directly" as a muted, non-alarming caption with an external link icon

### 2.7 Dashboard
**PRD tie-in:** `GET /api/user/history`, `POST/DELETE /api/user/save-train`, `PUT /api/user/profile` (Section 5.6, 8).

- **Bento-grid layout:** one larger card (next/most-recent saved train with a live mini-status preview reusing the 2.3 timeline component at small scale), smaller cards for recent searches list and profile settings
- Saved train cards: swipe-to-remove on mobile, small "x" ghost button on desktop
- Recent search list: icon indicates type (ticket/train/map-pin, matching the smart-bar icon logic from 2.1) + timestamp in `--text-muted`

---

## 3. Component Reuse Map

| Component | Used on | Notes |
|---|---|---|
| Smart search bar | Landing, Live Status, Schedule, Between Stations | Same shape, same icon-morph logic everywhere |
| Status badge (pill) | Live Status, PNR, Between Stations (running days) | Only place status color tokens appear |
| Live timeline + glass card | Live Status, Dashboard (mini) | Only place glass/pulse motion appears |
| Result card w/ hover-lift | Between Stations, Dashboard saved-train | Only place hover-elevation appears |
| OTP box row | Signup, Forgot Password | Identical component, different `purpose` param sent to backend |

Keeping this table small and enforced is what keeps "Transit Flow" from drifting into a generic template as more screens get added later.

---

*Companion documents: `RailTrack_PRD_Free_API_v2.md` (backend/data spec this file maps to) and `RailTrack_Features_and_UIUX_Design.md` (full feature list).*