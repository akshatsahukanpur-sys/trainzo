/* ————————— Landing / Home page — Stitch replica (landing.html) ————————— */

window.RailPages = window.RailPages || {};

window.RailPages.landing = function (app) {
  let html = '';
  html += '<div class="lg-page">';
  html += '<div class="lg-glow-1"></div>';
  html += '<div class="lg-glow-2"></div>';
  html += '<main class="lg-main">';
  html += buildHero();
  html += buildFeatures();
  html += buildSteps();
  html += buildStats();
  html += buildCta();
  html += '</main>';
  html += '</div>';
  app.innerHTML = html;
  loadHeroLive(app);
};

const HERO_TRAIN = '12951';

async function loadHeroLive(app) {
  const hero = app.querySelector('.lg-hero-card');
  if (!hero) return;
  try {
    const res = await window.RailAPI.getLiveStatus(HERO_TRAIN);
    const live = res.live;
    if (!live) return;
    const route = live.route || [];
    const total = route.length;
    let doneCount = 0;
    let hereIndex = -1;
    route.forEach((s, i) => {
      if (s.status === 'done') doneCount++;
      if (s.status === 'here') hereIndex = i;
    });
    const pct = total ? Math.min(100, Math.round(((doneCount + (hereIndex >= 0 ? 1 : 0)) / total) * 100)) : 0;
    const here = hereIndex >= 0 ? route[hereIndex] : null;
    const origin = route[0];
    const dest = route[total - 1];
    const delay = Number(live.delayMinutes) || 0;
    const isLate = delay > 0;

    setText(app, 'lg-train-name', live.trainName || live.trainNumber || HERO_TRAIN);

    if (origin && dest && origin.code && dest.code) {
      setHTML(app, 'lg-train-stations',
        esc(origin.code) + ' <svg fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M14 5l7 7m0 0l-7 7m7-7H3" stroke-linecap="round" stroke-linejoin="round" stroke-width="2"/></svg> ' + esc(dest.code));
      setText(app, 'lg-label-from', origin.station || origin.code);
      setText(app, 'lg-label-to', dest.station || dest.code);
    }

    const chip = hero.querySelector('#lg-ontime');
    if (chip) {
      chip.classList.remove('is-late');
      if (isLate) chip.classList.add('is-late');
      chip.innerHTML = '<span class="lg-ontime-dot"></span> ' + (isLate ? ('DELAYED ' + delay + ' min') : 'ON TIME');
    }

    const fill = hero.querySelector('#lg-track-fill');
    if (fill) fill.style.width = pct + '%';
    setText(app, 'lg-meta-pct', pct + '% complete');

    if (origin && origin.dep) setText(app, 'lg-meta-dep', 'Departed ' + origin.dep);
    if (dest && dest.arr) setText(app, 'lg-meta-arr', 'Arrives ' + dest.arr);

    if (here) {
      setText(app, 'lg-tile-current', here.station || here.code);
      setText(app, 'lg-tile-platform', here.platform || here.pf || '—');
    }
    setText(app, 'lg-tile-delay', (isLate ? delay : 0) + ' min');

    const updated = live.cachedAt ? new Date(Number(live.cachedAt)).toLocaleTimeString() : null;
    if (updated) setText(app, 'lg-float-sub', 'Refreshed ' + updated);
  } catch (e) {
    console.warn('Hero live fetch failed:', e.message);
  }
}

function setText(app, id, val) {
  const el = app.querySelector('#' + id);
  if (el) el.textContent = val;
}

function setHTML(app, id, val) {
  const el = app.querySelector('#' + id);
  if (el) el.innerHTML = val;
}

function lgIcon(body, size) {
  size = size || 20;
  return '<svg fill="none" stroke="currentColor" viewBox="0 0 24 24" width="' + size + '" height="' + size + '"><path d="' + body + '" stroke-linecap="round" stroke-linejoin="round" stroke-width="2"></path></svg>';
}

/* ————————— Hero ————————— */

function buildHero() {
  let h = '';
  h += '<section class="lg-hero">';
  h += '<div class="lg-badge lg-glass-card"><span class="lg-badge-dot"></span><span class="lg-badge-text">LIVE RAILWAY TRACKING — INDIA</span></div>';
  h += '<h1 class="lg-h1">Track Every <span class="lg-gradient">Journey</span><br>In Real Time.</h1>';
  h += '<p class="lg-sub">PNR status, live train location, schedules, and route maps — all in one place. Faster and more accurate than any other railway tracking app.</p>';
  h += '<div class="lg-cta-row">';
  h += '<button class="lg-btn-accent" onclick="window.RailRouter.navigate(\'/live\')">' + lgIcon('M13 10V3L4 14h7v7l9-11h-7z', 20) + ' Start Tracking Free</button>';
  h += '<button class="lg-btn-glass" onclick="window.RailRouter.navigate(\'/pnr\')">Check PNR Status ' + lgIcon('M9 5l7 7-7 7', 20) + '</button>';
  h += '</div>';

  h += '<div class="lg-hero-card lg-glass-card">';
  h += '<div class="lg-float">';
  h += '<div class="lg-float-row"><span class="lg-float-dot"></span><span class="lg-float-title">Live Updates</span></div>';
  h += '<span class="lg-float-sub" id="lg-float-sub">Refreshed 30s ago</span>';
  h += '</div>';
  h += '<div class="lg-train-head">';
  h += '<div class="lg-train-id">';
  h += '<div class="lg-train-avatar"><img src="css/logo.png" alt="Trainzo"></div>';
  h += '<div>';
  h += '<h3 class="lg-train-name" id="lg-train-name">12951 — Mumbai Rajdhani <svg fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6v6m-9 3L21 3" stroke-linecap="round" stroke-linejoin="round" stroke-width="2"/></svg></h3>';
  h += '<p class="lg-train-stations" id="lg-train-stations">NDLS <svg fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M14 5l7 7m0 0l-7 7m7-7H3" stroke-linecap="round" stroke-linejoin="round" stroke-width="2"/></svg> CSTM</p>';
  h += '</div>';
  h += '</div>';
  h += '<span class="lg-ontime" id="lg-ontime"><span class="lg-ontime-dot"></span> ON TIME</span>';
  h += '</div>';
  h += '<div class="lg-hero-mb">';
  h += '<div class="lg-labels"><span id="lg-label-from">New Delhi</span><span id="lg-label-to">Mumbai CST</span></div>';
  h += '<div class="lg-track"><div class="lg-track-fill" id="lg-track-fill"></div></div>';
  h += '<div class="lg-track-meta"><span id="lg-meta-dep">Departed 06:00</span><span class="lg-accent" id="lg-meta-pct">62% complete</span><span id="lg-meta-arr">Arrives 23:55</span></div>';
  h += '</div>';
  h += '<div class="lg-grid3">';
  h += '<div class="lg-tile"><p class="lg-tile-label">Current Station</p><p class="lg-tile-value" id="lg-tile-current">Vadodara Jn</p></div>';
  h += '<div class="lg-tile"><p class="lg-tile-label">Delay</p><p class="lg-tile-value" id="lg-tile-delay">0 min</p></div>';
  h += '<div class="lg-tile"><p class="lg-tile-label">Platform</p><p class="lg-tile-value" id="lg-tile-platform">4</p></div>';
  h += '</div>';
  h += '</div>';
  h += '</section>';
  return h;
}

/* ————————— Features ————————— */

function buildFeatures() {
  const features = [
    {
      large: true,
      icon: lgIcon('M13 2L3 14h9l-1 8 10-12h-9l1-8z', 30),
      title: 'Live Train Tracking',
      desc: 'Real-time GPS-based location updates every 30 seconds. Know exactly where your train is right now.',
      to: '/live'
    },
    {
      title: 'PNR Status',
      desc: 'Instant PNR status with coach and seat details.',
      icon: lgIcon('M15 5v2m0 4v2m0 4v2M5 5a2 2 0 00-2 2v3a2 2 0 110 4v3a2 2 0 002 2h14a2 2 0 002-2v-3a2 2 0 110-4V7a2 2 0 00-2-2H5z', 20),
      to: '/pnr'
    },
    {
      title: 'Train Schedule',
      desc: 'Full timetable with all stops and arrival times.',
      icon: lgIcon('M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z', 20),
      to: '/schedule'
    },
    {
      title: 'Route Maps',
      desc: 'Visual route maps with all intermediate stations.',
      icon: lgIcon('M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7', 20),
      to: '/between'
    },
    {
      title: 'Smart Alerts',
      desc: 'Delay notifications and platform change alerts sent to your device instantly.',
      icon: lgIcon('M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9', 20),
      to: '/pnr'
    }
  ];

  let h = '';
  h += '<section class="lg-section">';
  h += '<div class="lg-section-head">';
  h += '<h2 class="lg-section-title">Powerful Railway Tracking Features</h2>';
  h += '<p class="lg-section-sub">From PNR verification to live GPS tracking — Trainzo covers every aspect of your railway journey.</p>';
  h += '</div>';
  h += '<div class="lg-bento">';
  features.forEach((f, i) => {
    h += '<div class="lg-feature lg-glass-card' + (f.large ? ' lg-bento-large' : '') + '" onclick="window.RailRouter.navigate(\'' + f.to + '\')">';
    h += '<div>';
    h += '<div class="' + (f.large ? 'lg-icon-accent' : 'lg-icon-tile') + '">' + f.icon + '</div>';
    h += '<h3 class="lg-f-title' + (f.large ? '' : ' lg-f-title-sm') + '">' + f.title + '</h3>';
    h += '<p class="lg-f-desc' + (f.large ? '' : ' lg-f-desc-sm') + '">' + f.desc + '</p>';
    h += '</div>';
    h += '<div class="lg-f-link' + (f.large ? '' : ' lg-f-link-sm') + '">Try it ' + lgIcon('M17 8l4 4m0 0l-4 4m4-4H3', f.large ? 20 : 16) + '</div>';
    h += '</div>';
  });
  h += '</div>';
  h += '</section>';
  return h;
}

/* ————————— How it works ————————— */

function buildSteps() {
  let h = '';
  h += '<section class="lg-section" style="border-top:1px solid rgba(255,255,255,0.05);">';
  h += '<div class="lg-section-head">';
  h += '<span class="lg-badge" style="margin-bottom:16px;"><span class="lg-badge-text" style="color:var(--lg-accent);">SIMPLE PROCESS</span></span>';
  h += '<h2 class="lg-section-title">Up and Running in 3 Steps</h2>';
  h += '<p class="lg-section-sub">No complex setup. No app download required. Start tracking any train in under a minute.</p>';
  h += '</div>';
  h += '<div class="lg-steps">';

  h += '<div>';
  h += '<h3 class="lg-step-num">01</h3>';
  h += '<div class="lg-step-card lg-glass-card">';
  h += '<input class="lg-step-input" type="email" placeholder="name@email.com">';
  h += '<button class="lg-step-btn" onclick="window.RailRouter.navigate(\'/signup\')">Get Started ' + lgIcon('M17 8l4 4m0 0l-4 4m4-4H3', 16) + '</button>';
  h += '</div>';
  h += '<h4 class="lg-step-title">Create Your Account</h4>';
  h += '<p class="lg-step-desc">Sign up in under 60 seconds with just your email. No credit card, no lengthy forms.</p>';
  h += '<a class="lg-step-link" onclick="window.RailRouter.navigate(\'/signup\')">Sign Up Free ' + lgIcon('M9 5l7 7-7 7', 16) + '</a>';
  h += '</div>';

  h += '<div>';
  h += '<h3 class="lg-step-num">02</h3>';
  h += '<div class="lg-step-card lg-glass-card">';
  h += '<div class="lg-input-wrap">' + lgIcon('M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z', 20) + '<input class="lg-step-input lg-input-pad" type="text" placeholder="Enter PNR: 4521839047"></div>';
  h += '</div>';
  h += '<h4 class="lg-step-title">Enter Train or PNR Number</h4>';
  h += '<p class="lg-step-desc">Type any train number or PNR to instantly pull live data, schedule, or booking status.</p>';
  h += '<a class="lg-step-link" onclick="window.RailRouter.navigate(\'/pnr\')">Check PNR ' + lgIcon('M9 5l7 7-7 7', 16) + '</a>';
  h += '</div>';

  h += '<div>';
  h += '<h3 class="lg-step-num">03</h3>';
  h += '<div class="lg-step-card lg-glass-card">';
  h += '<div class="lg-live-row"><span class="lg-live-dot"></span><span class="lg-live-label">Live — Rajdhani Express</span></div>';
  h += '<div class="lg-mini-track"><div class="lg-mini-fill"></div></div>';
  h += '<div class="lg-mini-meta"><span>NDLS</span><span style="color:var(--lg-accent);">60%</span><span>CSTM</span></div>';
  h += '</div>';
  h += '<h4 class="lg-step-title">Track in Real Time</h4>';
  h += '<p class="lg-step-desc">Get live updates, delay alerts, platform changes, and route maps — all updated every 30 seconds.</p>';
  h += '<a class="lg-step-link" onclick="window.RailRouter.navigate(\'/live\')">See Live Status ' + lgIcon('M9 5l7 7-7 7', 16) + '</a>';
  h += '</div>';

  h += '</div>';
  h += '</section>';
  return h;
}

/* ————————— Stats & Testimonials ————————— */

function buildStats() {
  const stats = [
    { value: '2.4M+', label: 'Active Users' },
    { value: '14,000+', label: 'Trains Tracked' },
    { value: '99.8%', label: 'Uptime' },
    { value: '30s', label: 'Update Interval' }
  ];
  const quotes = [
    { text: '"Checked my PNR status in 5 seconds. Way faster than the IRCTC website."', name: 'Priya Sharma', role: 'Daily Commuter, Mumbai' },
    { text: '"The live tracking feature saved me from missing my connection at Bhopal Jn."', name: 'Arjun Mehta', role: 'Business Traveler, Delhi' },
    { text: '"Finally an app that shows accurate platform numbers before the train arrives."', name: 'Kavitha Nair', role: 'Frequent Traveler, Bangalore' }
  ];

  let h = '';
  h += '<section class="lg-section" style="border-top:1px solid rgba(255,255,255,0.05);">';
  h += '<div class="lg-section-head">';
  h += '<span class="lg-badge" style="margin-bottom:16px;"><span class="lg-badge-text" style="color:var(--lg-accent);">BY THE NUMBERS</span></span>';
  h += '<h2 class="lg-section-title" style="margin-bottom:48px;">India\'s Most Trusted Railway Tracker</h2>';
  h += '</div>';
  h += '<div class="lg-stats">';
  stats.forEach((s) => {
    h += '<div class="lg-stat lg-glass-card"><p class="lg-stat-value">' + s.value + '</p><p class="lg-stat-label">' + s.label + '</p></div>';
  });
  h += '</div>';
  h += '<div class="lg-quotes">';
  quotes.forEach((q) => {
    h += '<div class="lg-quote lg-glass-card"><p class="lg-quote-text">' + q.text + '</p><div><p class="lg-quote-name">' + q.name + '</p><p class="lg-quote-role">' + q.role + '</p></div></div>';
  });
  h += '</div>';
  h += '</section>';
  return h;
}

/* ————————— CTA ————————— */

function buildCta() {
  let h = '';
  h += '<div class="lg-cta-wrap">';
  h += '<div class="lg-cta-card">';
  h += '<div class="lg-cta-blob lg-cta-blob-a"></div>';
  h += '<div class="lg-cta-blob lg-cta-blob-b"></div>';
  h += '<div class="lg-cta-inner">';
  h += '<div class="lg-cta-logo"><img src="css/logo.png" alt="Trainzo"></div>';
  h += '<h2 class="lg-cta-title">Start Tracking Your Journey Today</h2>';
  h += '<p class="lg-cta-sub">Join 2.4 million travelers who trust Trainzo for accurate, real-time Indian railway information.</p>';
  h += '<div class="lg-cta-btns">';
  h += '<button class="lg-btn-accent" onclick="window.RailRouter.navigate(\'/signup\')">Create Free Account ' + lgIcon('M17 8l4 4m0 0l-4 4m4-4H3', 20) + '</button>';
  h += '<button class="lg-cta-outline" onclick="window.RailRouter.navigate(\'/live\')">Try Live Tracking</button>';
  h += '</div>';
  h += '<p class="lg-cta-note">No credit card required · Free forever for basic tracking</p>';
  h += '</div>';
  h += '</div>';
  h += '</div>';
  return h;
}
