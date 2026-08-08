# Trainzo — Frontend Design System & Build Spec

> Purpose: this document is a complete, self-contained spec for an AI coding agent (or a human dev) to rebuild the Trainzo frontend pixel-faithful to the reference mockup, with a few deliberate elevations (spacing, motion, accessibility, empty/error states) layered on top. Follow it top to bottom: tokens → shared components → pages, in the order listed in "Build Order."

---

## 1. Product summary

Trainzo is an Indian Railways companion site: live train running status, PNR status, train schedules, and "trains between stations" search — plus a logged-in dashboard with saved trains and recent searches.

**Stack (assumed):** React (Vite), React Router, Tailwind CSS, MERN backend (Node/Express/MongoDB) per project notes. All components below are written as Tailwind utility + token names so they map directly to a `tailwind.config.js` theme extension.

**Auth gating (important — this differs slightly from a flat mockup grid):**
- Public, no login required: Home, Live Train Status, PNR Status, Train Schedule, Trains Between Stations.
- Login required: Dashboard, Saved Trains, Recent Searches, Profile.
- **First-run / entry flow:** a visitor with no session lands on **Login** (with a clear "Continue without login" / "Browse as guest" link to Home) — see §7 User Flow. This satisfies "login comes before the other pages" while not trapping casual lookups behind a wall, which the reference mockup implies (search tools are public, personalization is not).

---

## 2. Design tokens

### 2.1 Color

Named, semantic, 6 core + status ramp. Use CSS variables so theming/dark-mode is a future no-op.

```css
:root {
  /* Brand */
  --color-navy-950: #0A1830;   /* header / footer bg, deepest surface */
  --color-navy-900: #0D1F3D;   /* secondary dark surface (gradient partner) */
  --color-emerald-600: #0E8F5B; /* primary brand / CTA green */
  --color-emerald-700: #0B7549; /* CTA hover/active */
  --color-emerald-50:  #E9F8F0; /* tinted bg for icons/chips on light */

  /* Neutrals */
  --color-ink-900: #0F172A;    /* primary text */
  --color-ink-600: #475569;    /* secondary text */
  --color-ink-400: #94A3B8;    /* placeholder/disabled text */
  --color-line-200: #E2E8F0;   /* borders/dividers */
  --color-surface-0: #FFFFFF;  /* card / page bg */
  --color-surface-50: #F6F9FC; /* alternating section bg */
  --color-surface-100: #EEF2F7;/* table header / input bg */

  /* Status */
  --color-success-bg: #DCFCE7; --color-success-fg: #15803D; /* On Time / CNF */
  --color-warning-bg: #FEF3C7; --color-warning-fg: #B45309; /* WL / delay */
  --color-caution-bg: #FFE8D6; --color-caution-fg: #C2410C; /* RAC */
  --color-danger-bg:  #FEE2E2; --color-danger-fg:  #B91C1C; /* Cancelled */
  --color-info-bg:    #DBEAFE; --color-info-fg:    #1D4ED8; /* Running/live */
}
```

### 2.2 Typography

Two-role system: a geometric grotesk for the wordmark/headings, Inter for everything else (data-dense tables need a workhorse face, not a display face).

| Role | Font | Weight | Size / Line height | Usage |
|---|---|---|---|---|
| Wordmark | Poppins | 700 | 20px / 1 | "TRAINZO" logo text |
| Display | Poppins | 600 | 32–40px / 1.15 | Hero H1 |
| H2 | Poppins | 600 | 22–24px / 1.3 | Section titles ("Live Train Status") |
| H3 | Inter | 600 | 16–18px / 1.4 | Card titles, train names |
| Body | Inter | 400 | 14–15px / 1.5 | Paragraphs, table cells |
| Label/Caption | Inter | 500 | 12–13px / 1.4 | Field labels, table headers, timestamps |
| Mono-ish data | Inter | 500, tabular-nums | 13–14px | Times, PNR digits, train numbers |

Rule: **numbers always use `font-variant-numeric: tabular-nums`** so times/tables/countdowns don't jitter.

### 2.3 Spacing, radius, elevation

```
spacing scale (px): 4, 8, 12, 16, 20, 24, 32, 40, 56, 72, 96
radius: sm=6px (inputs, chips) · md=10px (buttons) · lg=14px (cards) · xl=20px (hero panel, modals) · full (avatars, OTP boxes optional)
shadow-card:   0 1px 2px rgba(15,23,42,.04), 0 4px 12px rgba(15,23,42,.06)
shadow-raised: 0 8px 24px rgba(15,23,42,.10)   /* dropdowns, popovers, dashboard hover */
shadow-focus:  0 0 0 3px rgba(14,143,91,.25)   /* focus ring, matches emerald */
```

### 2.4 Grid & breakpoints

- Max content width: `1280px`, gutters `24px` (`16px` on mobile).
- Breakpoints: `sm 480 / md 768 / lg 1024 / xl 1280`.
- Header height: `64px` desktop, `56px` mobile, sticky, `z-40`.
- 12-col grid for lookup pages: sidebar/summary cards typically span 4/8 or 3/9.

### 2.5 Motion (elevation over the source mockup)

- Page/section reveal: fade+rise 8px, 200ms ease-out, stagger 40ms between cards.
- Status pill and "currently here" node: soft pulse (2.4s ease-in-out infinite, scale 1→1.08, opacity ring) — only on the *live/running* node, never more than one animated element on screen at once.
- Buttons: 120ms background/transform transition, `active:scale-[0.98]`.
- Respect `prefers-reduced-motion`: disable pulse/stagger, keep instant state changes.

---

## 3. Shared components

Each entry: purpose → structure → states → a11y note.

### 3.1 `Navbar`
- Left: logo mark (train glyph, emerald) + wordmark "TRAINZO" (bold, ink-900), on `navy-950` bg the wordmark and links are white/`slate-200`.
- Center-right: nav links — Live Status · PNR Status · Train Schedule · Between Stations. Active link gets a `2px` emerald underline + emerald text (see 3rd screenshot: "PNR Status" active).
- On sub-pages a small chevron-down sits after the logo — this is a **route switcher dropdown** (quick-jump between the 4 tools without going back to Home). Implement as a `Menu` popover.
- Right (logged in only): avatar chip; (logged out): "Log in" ghost button + "Sign up" solid emerald button.
- States: default / active-link / scrolled (adds `shadow-card` + slight opacity bg blur) / mobile (collapses to hamburger → full-height drawer).
- A11y: `<nav aria-label="Primary">`, current page `aria-current="page"`, drawer traps focus.

### 3.2 `Button`
Variants: `primary` (emerald-600 bg, white text, hover emerald-700), `secondary` (white bg, `line-200` border, ink-900 text), `ghost` (transparent, ink-600 text, hover surface-100), `danger` (danger-fg text on danger-bg, for destructive/logout).
Sizes: `sm` (h-9, text-sm), `md` (h-11, text-sm), `lg` (h-12, text-base) — mockup's search/CTA buttons are `md`.
All buttons: `radius-md`, `font-medium`, disabled = `opacity-50 cursor-not-allowed`, loading = spinner replaces label, width preserved (no layout shift).

### 3.3 `Input` / `Combobox` / `DatePicker`
- Label above field (Label style), leading icon slot (train icon, PNR icon, calendar icon, pin icon — matches mockup exactly).
- Height `44px`, `radius-sm`, border `line-200`, focus → `shadow-focus` + border emerald-600.
- `Combobox` (station picker "From/To"): typeahead, shows station name + code chip (e.g. "New Delhi (NDLS)"), swap icon button between From/To fields (mockup shows a ⇄ swap icon).
- `DatePicker`: text input with calendar icon, opens a small calendar popover; default value = today.

### 3.4 `StatusPill`
Pill, `radius-full`, `text-xs font-medium`, padding `2px 10px`. Maps 1:1 to §2.1 status colors:
`On Time`→success · `Running`→info (with a small pulsing dot) · `Delayed Xm`→warning · `CNF`→success · `WL n`→warning · `RAC n`→caution · `Cancelled`→danger.

### 3.5 `RouteTimeline` (the horizontal station stepper)
This is the signature component from the Live Status screenshot — treat it as the page's "signature element" (per elevation notes in §8).
- Structure: a horizontal track (`2px` line, `line-200`), stations plotted as evenly spaced circular nodes.
- Node states: `departed` (filled emerald circle + check), `current` (larger ring, emerald fill, soft pulse, elevated shadow), `upcoming` (hollow circle, `ink-400` border).
- Above each node: station code (bold) + scheduled/actual time; below: "Departed / Currently Here / Upcoming" caption.
- Below the whole track: a floating info card pinned under the current node — station full name, ETA, platform (mockup: "Nagpur (NGP) · ETA 23:40 · Platform 5").
- Responsive: horizontal scroll-snap on mobile instead of wrapping.
- A11y: the whole timeline is also represented as a plain `<ol>` for screen readers (visually hidden), since spatial position isn't meaningful to non-sighted users.

### 3.6 `DataTable`
Used for: All Stations table, Train Schedule table, PNR passenger table.
- Header row: `surface-100` bg, `label` typography, sticky on scroll for long tables.
- Row states: zebra optional (mockup uses none — keep flat, rely on header contrast + borders `line-200`).
- Delay/status cells render a `StatusPill` or colored text (mockup colors delay text amber, status text green — keep both, pill for status column, colored text for numeric delay).
- Empty state: centered icon + "No data yet" + one-line hint, never a bare blank table.

### 3.7 `Card`
`surface-0` bg, `radius-lg`, `shadow-card`, `padding-24`. Variant `interactive` adds `hover:shadow-raised hover:-translate-y-0.5 transition`.

### 3.8 `QuickActionCard` (Live Status / PNR / Schedule / Between Stations tiles on Home)
Icon in a tinted rounded square (`emerald-50` bg, icon `emerald-600`, other three tiles reuse the same shape with their own tint — pink/rose for PNR, blue for Schedule, violet for Between Stations, matching mockup), title, one-line description. Whole card is a link; `interactive` Card hover.

### 3.9 `Chip` (Popular Searches)
Small pill, `surface-100` bg, `ink-600` text, hover `surface-50`→border emerald, click fills the relevant search field and submits.

### 3.10 `TrustStrip`
4-up icon+title+caption row ("Live & Fast Updates", "Trusted by Commuters", "Secure & Private", "Easy to Use") — plain, no cards, just icon left / text right, on `surface-50` band.

### 3.11 `OtpInput`
6 separate boxes (`44×52px`, `radius-sm`, border `line-200`, `text-lg font-semibold text-center`), auto-advance focus on input, backspace moves focus back, paste splits digits across boxes. Resend timer shown as "Resend OTP in 00:28" (ink-600, becomes an emerald link at 0:00).

### 3.12 `AuthCard`
Centered card, max-width `420px`, on a full-bleed `surface-50` (or subtle navy gradient) page bg. Contains: back link (top-left, "← Back to home" / "← Back"), centered title (H2), centered one-line subtext, form, primary button (full width), footer line with a link ("Don't have an account? Sign up").

### 3.13 `DashboardWidget`
Generic container for the four dashboard blocks (Next Saved Train / Recent Searches / Saved Trains / Profile). Header row = title + optional "View all" link (emerald, right-aligned). Body varies per widget (see §6.7).

---

## 4. Iconography & imagery

- Icon set: outline style, `1.5px` stroke, 20–24px box (Lucide icon set is a good match: `train`, `map-pin`, `calendar`, `search`, `ticket`, `route`, `layout-dashboard`, `user`, `shield-check`, `zap`, `smartphone`).
- Hero illustration: stylized bullet-train graphic on the Home hero, right-aligned, over a soft radial glow — keep it simple/flat, not photographic, to match the clean vector mockup.
- Avatar: initials-in-circle (emerald-50 bg, emerald-700 text) when no photo, as in mockup ("RK").

---

## 5. Build order (do this sequence)

1. Tailwind theme (`tailwind.config.js`) with tokens from §2 + Inter/Poppins loaded.
2. Shared components §3 in isolation (Storybook-style page or just a `/dev/components` route) — get Button, Input, StatusPill, Card, DataTable, OtpInput right before touching pages.
3. `AuthLayout` + Login → Sign Up → Verify OTP → Forgot Password (§6.1–6.4). This is the entry gate; get routing/guards working here first.
4. `AppLayout` (Navbar + footer) wrapping the public tools.
5. Home (§6.5) → Live Train Status (§6.6a) → PNR Status (§6.6b) → Train Schedule (§6.6c) → Between Stations (§6.6d).
6. Dashboard (§6.7) behind the auth guard.
7. Responsive pass, then motion pass (§2.5), then a11y pass (focus rings, aria labels, reduced-motion).

---

## 6. Page specs

### 6.1 Login (`/login`) — entry point
- `AuthLayout`. Title "Login", subtext "Welcome back! Please login to continue."
- Fields: Mobile Number (10-digit, numeric input, +91 prefix chip inside the field), Password (with show/hide eye toggle), "Remember me" checkbox + "Forgot Password?" link inline right.
- Primary button "Login" (full width, emerald).
- Footer: "Don't have an account? Sign up" → `/signup`.
- Add (elevation): a subtle "Browse without login" text link under the button — routes to `/` — so the tools stay reachable, per §1.

### 6.2 Sign Up (`/signup`)
- Fields: Full Name, Mobile Number → button "Send OTP" (not a generic submit — naming the actual next step, per writing guidance) → routes to Verify OTP.
- Footer: "Already have an account? Login".

### 6.3 Verify OTP (`/verify-otp`)
- Subtext: "Enter the 6-digit code sent to +91 98765 43210" (interpolate real number).
- `OtpInput` (§3.11), "Resend OTP in 00:28" countdown, button "Verify & Continue".
- On success → Dashboard (signup path) or back to the action that required auth (login path, via `redirectTo` query param).

### 6.4 Forgot Password (`/forgot-password`)
- Field: Mobile Number → button "Send OTP" → Verify OTP (reset variant) → new-password step (not in mockup but required for completeness: add a 5th auth screen "Set New Password" with password + confirm password fields, same `AuthCard` shell).
- Footer: "Remember your password? Login".

### 6.5 Home (`/`)
- **Hero** (on `navy-950`/`navy-900` gradient band): H1 "Smarter Journeys / Start with **Trainzo**" (brand word in emerald), one-line subcopy, big search input with leading search icon + placeholder "Search train number, PNR, or station name" + "Search" button, three small format hints below it ("10 digits → PNR Status" etc. — keep these, they teach the smart-search behavior), hero train illustration right side.
- **Quick actions**: 4 `QuickActionCard`s (Live Status, PNR Status, Train Schedule, Between Stations).
- **Popular Searches**: label + `Chip` row + "View all →" link.
- **TrustStrip** band.
- Footer (not in mockup crop, but standard): brand blurb, link columns (Product/Company/Legal), socials, copyright — on `navy-950`.

### 6.6 Lookup pages (shared layout: `Navbar` with active link + dropdown, page title + one-line subtext, then a search card, then results)

**a) Live Train Status (`/live-status`)**
- Search card: Train Number/Name combobox + Date picker + "Check Status" button, inline (mockup layout exactly).
- Results header: train name + number, route (NDLS → MMCT), `StatusPill` ("On Time") top-right + small caption "Running on time".
- `RouteTimeline` (§3.5).
- "All Stations" `DataTable`: Station | Day | Scheduled | Actual | Delay | Status | Platform.

**b) PNR Status (`/pnr-status`)**
- Search card: PNR number input (10-digit) + "Check PNR" button.
- Result header: PNR number, train name/number/date/route, `StatusPill` "Chart Prepared" top-right.
- Passenger `DataTable`: # | Passenger | Booking Status | Current Status | Coach/Berth. Booking status in amber (WL n), current status: green CNF / amber RAC.
- "Chart Status" row with a small green dot + "Chart Prepared" + "Updated 2 mins ago" timestamp.
- Actions: "Copy Result" (secondary button) / "Share Result" (secondary button).
- Info banner (blue-tinted): "Make sure to carry a valid ID proof while travelling."

**c) Train Schedule (`/train-schedule`)**
- Search card: Train Number/Name input + "Get Schedule" button.
- Result header: train name + number + route.
- Full `DataTable`: Station | Day | Arr. | Dep. | Halt | Distance.
- Footnote: "Source: Offline Schedule · Timings are subject to change."

**d) Trains Between Stations (`/between-stations`)**
- Search card: From `Combobox` ⇄ swap ⇄ To `Combobox` + Date picker, plus a segmented filter row (All Time / Morning / Afternoon / Evening) + a "Filters" button (opens class/quota filters).
- Results list: one row per train — number+name, dep time/station code, duration + arrival time/station code, running-days mini-week indicator (M T W T F S S, active days filled), available classes as small chips (1A 2A 3A SL), chevron to expand/view seat availability.
- Footnote: "Seat availability isn't available — check IRCTC directly." with an external link to `irctc.co.in`. Keep this disclosure — it's honest about a real data limitation, don't silently drop it.

### 6.7 Dashboard (`/dashboard`, auth-guarded)
- Page greeting: "Welcome back, {firstName}!" inside the section eyebrow, not a separate banner.
- **Next Saved Train** widget: train name+number+date, mini non-interactive `RouteTimeline` (3-stop condensed: origin/current/destination), status caption ("Running on time"), "View Full Status" button.
- **Recent Searches** widget: list rows — icon (train/PNR type), label, relative timestamp ("2 mins ago") — link "View all →".
- **Saved Trains** widget: horizontally scrollable cards — train name/route + `StatusPill`/delay text — link "View all →".
- **Profile** widget: avatar+name+email+phone, then a plain link list: Edit Profile / Saved Trains / Change Password / **Logout** (danger-colored text, confirm dialog before firing).

---

## 7. User flow (routing + guards)

```
Unauthenticated visitor
        │
        ▼
   [ /login ]───────────────► "Browse without login" ──► [ / (Home) ]
        │  no account?                                        │
        ▼                                                      │
   [ /signup ] ──► [ /verify-otp ] ──► [ /dashboard ]           │
        │                                                      │
        ▼                                                      ▼
 [ /forgot-password ] ──► [ /verify-otp ] ──► [/set-new-password]
                                                                 │
Home ──► Live Status / PNR Status / Train Schedule / Between Stations
              (all public — no guard)                           │
Dashboard, Saved Trains, Profile ──── guarded, redirect to /login?redirectTo=... if no session
```

Route guard behavior: hitting a guarded route while logged out → redirect to `/login?redirectTo=/dashboard`; on successful login, push to that `redirectTo`.

---

## 8. What was elevated vs. the reference mockup

Kept faithfully: navbar layout + active-link treatment, the 4-tool IA, PNR/Schedule/Live-Status table structures, the auth screen shell and copy tone, the dashboard 4-widget layout.

Elevated on top:
1. **Named color/type tokens** instead of ad-hoc hex, so theming and dark mode later are additive, not a rewrite.
2. **`RouteTimeline` promoted to the signature component** — given a real current-node pulse, a hidden `<ol>` a11y fallback, and scroll-snap on mobile, instead of being a static SVG.
3. **Guest-access escape hatch on Login** so lookup tools stay reachable without an account, avoiding a hard wall that the rest of the IA (public tool pages) contradicts.
4. **Honest empty/error states** for every table and search result (no bare blank tables), and the IRCTC disclosure footnote kept intentionally rather than treated as filler text.
5. **Motion & focus system** (§2.5, §3 a11y notes) — subtle reveal/stagger, one pulsing element max, visible focus rings, `prefers-reduced-motion` respected.
6. **Set New Password step** added to complete the forgot-password loop (mockup shows OTP but not the reset field itself).

---

## 9. Suggested file structure

```
src/
  components/
    ui/            Button, Input, Combobox, DatePicker, StatusPill, Chip, Card, OtpInput
    layout/        Navbar, AuthLayout, AppLayout, Footer
    domain/        RouteTimeline, DataTable, QuickActionCard, TrustStrip, DashboardWidget
  pages/
    auth/          Login.jsx, SignUp.jsx, VerifyOtp.jsx, ForgotPassword.jsx, SetNewPassword.jsx
    Home.jsx
    LiveStatus.jsx
    PnrStatus.jsx
    TrainSchedule.jsx
    BetweenStations.jsx
    Dashboard.jsx
  lib/             api client, auth guard, formatters (time/date/delay)
  styles/          tailwind.config.js theme extension per §2
```

