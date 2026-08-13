/* ————————— Trainzo Dashboard Page ————————— */
/* Stitch prototype replica: dark navy glassmorphism */

window.RailPages = window.RailPages || {};

function esc(str) {
  const d = document.createElement('div');
  d.textContent = str === null || str === undefined ? '' : String(str);
  return d.innerHTML;
}

function formatTime(str) { return str || '-'; }

function formatRelativeTime(ts) {
  if (!ts) return '';
  const d = new Date(Number(ts));
  if (isNaN(d.getTime())) return '';
  const diff = Date.now() - d.getTime();
  const mins = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);
  if (mins < 1) return 'just now';
  if (mins < 60) return mins + ' min' + (mins > 1 ? 's' : '') + ' ago';
  if (hours < 24) return hours + ' hour' + (hours > 1 ? 's' : '') + ' ago';
  return days + ' day' + (days > 1 ? 's' : '') + ' ago';
}

function splitCode(str) {
  if (!str) return { code: '', name: '' };
  const m = String(str).match(/\(([A-Z0-9]+)\)/);
  return { code: m ? m[1] : '', name: String(str).replace(/\s*\(.*\)/, '') || String(str) };
}

function historyTag(type) {  const map = {
    pnr: '<span class="pri-hist-tag red">PNR</span>',
    train: '<span class="pri-hist-tag green">LIVE</span>',
    station: '<span class="pri-hist-tag blue">STN</span>'
  };
  return map[type] || '<span class="pri-hist-tag orange">SRCH</span>';
}

window.RailPages.dashboard = function (app) {
  const user = window.RailAPI.userStore.get();
  if (!user) { window.RailRouter.navigate('/login'); return; }

  const first = (user.name || 'Traveler').split(' ')[0];

  let html = '';
  html += '<div class="pri-tools">';

  // Hero
  html += '<section class="pri-dash-hero">';
  html += '<div class="pri-dash-hero-inner">';
  html += '<div>';
  html += '<p class="greet">Welcome back,</p>';
  html += '<h1>' + esc(first) + '</h1>';
  html += '<p class="sub">Track your journeys, check PNR status, and more</p>';
  html += '</div>';
  html += '<div class="pri-dash-row" style="gap:14px;">';
  html += '<div class="pri-dash-stat"><div class="num" id="hero-trips">0</div><div class="lbl">Trips Tracked</div></div>';
  html += '<div class="pri-dash-stat"><div class="num" id="hero-saved">0</div><div class="lbl">Saved Trains</div></div>';
  html += '</div>';
  html += '</div>';
  html += '</section>';

  // Tabs (decorative, Overview active)
  html += '<div class="pri-tabs" role="tablist">';
  html += '<span class="active">Overview</span>';
  html += '<span id="tab-searches">Searches</span>';
  html += '<span id="tab-saved">Saved</span>';
  html += '</div>';

  // Next saved train live card
  html += '<div class="pri-train-hero" style="margin-bottom:26px;">';
  html += '<div>';
  html += '<div class="kind">Next Trip</div>';
  html += '<div class="name" id="next-train-name">Loading…</div>';
  html += '<div class="meta" id="next-train-meta">Loading…</div>';
  html += '<div style="margin-top:12px;display:flex;gap:8px;flex-wrap:wrap;"><span class="pri-chip green" id="next-train-status"><span class="pulse"></span> On Time</span></div>';
  html += '</div>';
  html += '<div style="min-width:150px;">';
  html += '<div id="next-train-timeline" style="width:100%;max-width:260px;margin:0 auto 12px;"></div>';
  html += '<div id="next-train-callout" style="display:none;font-size:13px;color:var(--pri-muted);text-align:center;margin-bottom:10px;"><b id="callout-station" style="color:#fff;">—</b><br><span id="callout-eta">—</span></div>';
  html += '<button class="pri-btn blue" id="view-full-status-btn" style="width:100%;">View Full Status</button>';
  html += '</div>';
  html += '</div>';

  // Quick Actions
  html += '<div class="pri-section-title">Quick Actions</div>';
  html += '<div class="pri-grid4">';
  html += '<button class="pri-quick" onclick="window.RailRouter.navigate(\'/pnr\')"><span class="ic" style="color:#ef4444;"><svg width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><rect x="6" y="2" width="12" height="20" rx="2"/><path d="M9 6h6M9 10.5h6M9 15h6"/></svg></span><h3>Check PNR</h3><p>Get booking status</p></button>';
  html += '<button class="pri-quick" onclick="window.RailRouter.navigate(\'/live\')"><span class="ic" style="color:#22c55e;"><svg width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"/><path d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"/></svg></span><h3>Live Status</h3><p>Track your train</p></button>';
  html += '<button class="pri-quick" onclick="window.RailRouter.navigate(\'/schedule\')"><span class="ic" style="color:#3b82f6;"><svg width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"/></svg></span><h3>Schedule</h3><p>View timetable</p></button>';
  html += '<button class="pri-quick" onclick="window.RailRouter.navigate(\'/between\')"><span class="ic" style="color:#ff5a1f;"><svg width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7"/></svg></span><h3>Routes</h3><p>Find train routes</p></button>';
  html += '</div>';

  // Your Stats
  html += '<div class="pri-section-title">Your Stats</div>';
  html += '<div class="pri-grid4">';
  html += '<div class="pri-quick" style="cursor:default;"><span class="ic" style="color:#f59e0b;"><svg width="20" height="20" fill="currentColor" viewBox="0 0 20 20"><path d="M2 6a2 2 0 012-2h12a2 2 0 012 2v2a2 2 0 100 4v2a2 2 0 01-2 2H4a2 2 0 01-2-2v-2a2 2 0 100-4V6z"/></svg></span><div style="font-size:24px;font-weight:800;color:#fff;margin-bottom:2px;" id="stat-pnr">0</div><p>PNR Checks</p></div>';
  html += '<div class="pri-quick" style="cursor:default;"><span class="ic" style="color:#ec4899;"><svg width="20" height="20" fill="currentColor" viewBox="0 0 20 20"><path clip-rule="evenodd" d="M5.05 4.05a7 7 0 119.9 9.9L10 18.9l-4.95-4.95a7 7 0 010-9.9zM10 11a2 2 0 100-4 2 2 0 000 4z" fill-rule="evenodd"/></svg></span><div style="font-size:24px;font-weight:800;color:#fff;margin-bottom:2px;" id="stat-live">0</div><p>Live Tracks</p></div>';
  html += '<div class="pri-quick" style="cursor:default;"><span class="ic" style="color:#93c5fd;"><svg width="20" height="20" fill="currentColor" viewBox="0 0 20 20"><path clip-rule="evenodd" d="M6 2a1 1 0 00-1 1v1H4a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V6a2 2 0 00-2-2h-1V3a1 1 0 10-2 0v1H7V3a1 1 0 00-1-1zm0 5a1 1 0 000 2h8a1 1 0 100-2H6z" fill-rule="evenodd"/></svg></span><div style="font-size:24px;font-weight:800;color:#fff;margin-bottom:2px;" id="stat-sched">0</div><p>Schedules Viewed</p></div>';
  html += '<div class="pri-quick" style="cursor:default;"><span class="ic" style="color:#93c5fd;"><svg width="20" height="20" fill="currentColor" viewBox="0 0 20 20"><path clip-rule="evenodd" d="M12 1.586l-4 4v12.828l4-4V1.586zM3.707 3.293A1 1 0 002 4v10a1 1 0 00.293.707L6 18.414V5.586L3.707 3.293zM17.707 5.293L14 1.586v12.828l2.293 2.293A1 1 0 0018 16V6a1 1 0 00-.293-.707z" fill-rule="evenodd"/></svg></span><div style="font-size:24px;font-weight:800;color:#fff;margin-bottom:2px;" id="stat-routes">0</div><p>Routes Explored</p></div>';
  html += '</div>';

  // Recent Searches
  html += '<div style="display:flex;align-items:center;justify-content:space-between;margin:26px 0 14px;">';
  html += '<div class="pri-section-title" style="margin:0;">Recent Searches</div>';
  html += '<a href="#" id="view-all-searches" style="font-size:14px;font-weight:600;color:var(--pri-orange);text-decoration:none;">View all</a>';
  html += '</div>';
  html += '<div id="history-list">';
  html += '<div class="pri-skeleton" style="height:56px;margin-bottom:12px;"></div>';
  html += '<div class="pri-skeleton" style="height:56px;margin-bottom:12px;"></div>';
  html += '<div class="pri-skeleton" style="height:56px;"></div>';
  html += '</div>';

  // Saved PNRs
  html += '<div class="pri-section-title" id="saved-pnr-title" style="margin:28px 0 14px;">Saved PNRs</div>';
  html += '<div id="saved-pnr-list"></div>';

  // Profile
  html += '<div class="pri-card pri-card-inner" style="margin-top:28px;display:flex;align-items:center;justify-content:space-between;gap:16px;flex-wrap:wrap;">';
  html += '<div style="display:flex;align-items:center;gap:14px;">';
  html += '<div class="pri-pax-no" style="width:44px;height:44px;font-size:16px;">' + esc((user.name || 'U').substring(0, 1).toUpperCase()) + '</div>';
  html += '<div><div style="font-weight:700;color:#fff;font-size:16px;" id="profile-name">' + esc(user.name || 'Traveler') + '</div><div style="font-size:13px;color:var(--pri-muted);" id="profile-email">' + esc(user.email || user.mobile || '') + '</div></div>';
  html += '</div>';
  html += '<button class="pri-btn orange" onclick="window.RailAPI.logout().then(()=>window.RailRouter.navigate(\'/login\'))">Log out</button>';
  html += '</div>';

  html += '</div>';

  app.innerHTML = html;

  // Tabs click behavior (scroll)
  document.getElementById('tab-searches')?.addEventListener('click', () => {
    document.getElementById('history-list')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  });
  document.getElementById('tab-saved')?.addEventListener('click', () => {
    const el = document.getElementById('saved-pnr-title');
    (el && el.style.display !== 'none' ? el : document.getElementById('next-train-name'))?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  });

  // Load real data
  Promise.all([
    window.RailAPI.getSavedTrains().catch(() => ({ trains: [] })),
    window.RailAPI.getHistory().catch(() => ({ history: [] })),
    window.RailAPI.getSavedPnrs().catch(() => ({ pnrs: [] }))
  ]).then(([savedData, historyData, savedPnrData]) => {
    const savedTrains = savedData.trains || [];
    const history = historyData.history || [];
    const savedPnrs = savedPnrData.pnrs || [];

    const pnrCount = history.filter((h) => h.type === 'pnr').length;
    const trainCount = history.filter((h) => h.type === 'train').length;
    const stationCount = history.filter((h) => h.type === 'station').length;
    document.getElementById('hero-trips').textContent = history.length;
    document.getElementById('hero-saved').textContent = savedTrains.length + savedPnrs.length;
    document.getElementById('stat-pnr').textContent = pnrCount;
    document.getElementById('stat-live').textContent = trainCount;
    document.getElementById('stat-sched').textContent = trainCount;
    document.getElementById('stat-routes').textContent = stationCount;

    renderSavedPnrs(app, savedPnrs);

    // Next saved train
    const nextName = document.getElementById('next-train-name');
    const nextMeta = document.getElementById('next-train-meta');
    const nextStatus = document.getElementById('next-train-status');
    const timelineEl = document.getElementById('next-train-timeline');
    const callout = document.getElementById('next-train-callout');

    if (savedTrains.length === 0) {
      nextName.textContent = 'No saved trains';
      nextMeta.textContent = 'Save trains from Live Status or Schedule pages';
      nextStatus.innerHTML = '—';
      nextStatus.className = 'pri-chip gray';
      timelineEl.innerHTML = '';
      callout.style.display = 'none';
    } else {
      const train = savedTrains[0];
      const trainNumber = train.number || train.trainNumber;
      nextName.textContent = train.name || train.trainName || trainNumber;
      nextMeta.textContent = trainNumber + ' · ' + (train.from || '—') + ' → ' + (train.to || '—');
      nextStatus.innerHTML = '<span class="pulse"></span> On Time';

      window.RailAPI.getLiveStatus(trainNumber).then((liveData) => {
        const live = liveData.live;
        if (!live) return;
        const route = live.route || [];
        const total = route.length;
        let doneCount = 0; let hereIndex = -1;
        route.forEach((s, i) => { if (s.status === 'done') doneCount++; if (s.status === 'here') hereIndex = i; });
        const pct = total ? Math.min(100, Math.round(((doneCount + (hereIndex >= 0 ? 1 : 0)) / total) * 100)) : 0;
        const here = hereIndex >= 0 ? route[hereIndex] : null;
        const origin = route[0];
        const dest = route[total - 1];
        const delay = Number(live.delayMinutes) || 0;

        nextStatus.innerHTML = '<span class="pulse"></span> ' + esc(live.statusText || 'On time');
        nextStatus.className = 'pri-chip ' + (delay > 0 ? 'red' : 'green');

        timelineEl.innerHTML =
          '<div class="pri-progress-labels"><span>' + esc(origin ? origin.code : '') + '</span><b>' + pct + '%</b><span>' + esc(dest ? dest.code : '') + '</span></div>' +
          '<div class="pri-track"><div class="pri-fill" style="width:' + pct + '%;"></div>' +
          '<div class="pri-marker" style="left:' + pct + '%;"></div></div>';

        if (here) {
          callout.style.display = 'block';
          document.getElementById('callout-station').textContent = here.station + ' (' + (here.code || '') + ')';
          document.getElementById('callout-eta').textContent = delay > 0 ? 'Delayed ' + delay + 'm' : 'On time';
        }
      }).catch(() => {});
    }

    // View Full Status
    document.getElementById('view-full-status-btn')?.addEventListener('click', () => {
      if (savedTrains.length > 0) {
        const trainNumber = savedTrains[0].number || savedTrains[0].trainNumber;
        window.RailRouter.navigate('/live?train=' + trainNumber);
      }
    });

    // History
    const historyList = document.getElementById('history-list');
    if (history.length === 0) {
      historyList.innerHTML = '<div class="pri-empty">No recent searches yet. Search for trains, PNR or stations to get started.</div>';
    } else {
      historyList.innerHTML = '<div>' + history.slice(0, 6).map((h) =>
        '<button class="pri-hist" onclick="openHistorySearch(\'' + esc(h.query) + '\',\'' + esc(h.type) + '\')">' +
          '<div style="display:flex;align-items:center;gap:14px;min-width:0;">' + historyTag(h.type) +
          '<div style="min-width:0;"><div class="q">' + esc(h.type === 'pnr' ? 'PNR: ' : 'Train: ') + esc(h.query) + '</div>' +
          '<div class="s">' + esc(h.type.toUpperCase() + ' search') + '</div></div></div>' +
          '<span class="ago">' + esc(formatRelativeTime(h.at)) + '</span>' +
        '</button>'
      ).join('') + '</div>';
    }

    document.getElementById('view-all-searches')?.addEventListener('click', (e) => {
      e.preventDefault();
      window.RailComponents.Toast.info('Full history view coming soon');
    });
  });

  // Auto-refresh nice-to-have (kept minimal so the page is stable)
  let refreshInterval = setInterval(() => {
    const user = window.RailAPI.userStore.get();
    if (user && window.RailRouter.current === 'dashboard') {
      window.RailAPI.getSavedTrains().then((data) => {
        const savedTrains = data.trains || [];
        if (savedTrains.length > 0) {
          const trainNumber = savedTrains[0].number || savedTrains[0].trainNumber;
          window.RailAPI.getLiveStatus(trainNumber).then((liveData) => {
            const live = liveData.live;
            if (!live) return;
            const delay = Number(live.delayMinutes) || 0;
            const statusEl = document.getElementById('next-train-status');
            if (statusEl) {
              statusEl.innerHTML = '<span class="pulse"></span> ' + esc(live.statusText || 'On time');
              statusEl.className = 'pri-chip ' + (delay > 0 ? 'red' : 'green');
            }
            const etaEl = document.getElementById('callout-eta');
            if (etaEl) etaEl.textContent = delay > 0 ? 'Delayed ' + delay + 'm' : 'On time';
          }).catch(() => {});
        }
      }).catch(() => {});
    }
  }, 60000);
};

function pnrStatusLabel(pax) {
  if (!pax) return '—';
  const s = String(pax.toStatus || pax.fromStatus || '');
  if (/CNF|CONFIRM/.test(s)) return { text: 'Confirmed', cls: 'green' };
  if (/^RAC/.test(s)) return { text: s, cls: 'amber' };
  if (/WL|WAIT/.test(s)) return { text: s, cls: 'amber' };
  return { text: s || '—', cls: 'blue' };
}

function renderSavedPnrs(app, savedPnrs) {
  const title = app.querySelector('#saved-pnr-title');
  const list = app.querySelector('#saved-pnr-list');
  if (!title || !list) return;

  if (!savedPnrs.length) {
    title.style.display = 'none';
    list.innerHTML = '';
    return;
  }

  title.style.display = '';
  list.innerHTML = savedPnrs.map((s) => {
    const d = s.data || {};
    const pax = (d.passengers || [])[0] || {};
    const label = pnrStatusLabel(pax);
    const from = d.from ? splitCode(d.from).code || d.from : '—';
    const to = d.to ? splitCode(d.to).code || d.to : '—';
    return '<div class="pri-hist" style="cursor:default;">' +
      '<div style="display:flex;align-items:center;gap:14px;min-width:0;">' +
        '<span class="pri-hist-tag red">PNR</span>' +
        '<div style="min-width:0;">' +
          '<div class="q">' + esc(d.trainName || ('PNR: ' + s.pnr)) + '</div>' +
          '<div class="s">' + esc(s.pnr + ' • ' + from + ' → ' + to + (d.date ? ' • ' + d.date : '')) + '</div>' +
        '</div>' +
      '</div>' +
      '<div style="display:flex;align-items:center;gap:10px;flex-shrink:0;">' +
        '<span class="pri-chip ' + label.cls + '">' + esc(label.text) + '</span>' +
        '<button class="pri-btn outline" style="padding:6px 12px;font-size:12px;" onclick="openSavedPnr(\'' + esc(s.pnr) + '\')">View</button>' +
        '<button class="pri-btn outline" style="padding:6px 12px;font-size:12px;border-color:rgba(239,68,68,0.4);color:#f87171;" onclick="removeSavedPnr(\'' + esc(s.pnr) + '\')">Remove</button>' +
      '</div>' +
    '</div>';
  }).join('');
}

window.openSavedPnr = function (pnr) {
  window.RailRouter.navigate('/pnr?pnr=' + pnr);
};

window.removeSavedPnr = function (pnr) {
  window.RailAPI.deleteSavedPnr(pnr).then(() => {
    window.RailComponents.Toast.success('PNR removed from saved');
    window.RailRouter.render('dashboard');
  }).catch((e) => window.RailComponents.Toast.error(e.message || 'Failed to remove'));
};

window.removeSavedTrain = function (trainNumber) {
  window.RailAPI.deleteSavedTrain(trainNumber).then(() => {
    window.RailComponents.Toast.success('Removed from saved trains');
    window.RailRouter.render('dashboard');
  }).catch((e) => window.RailComponents.Toast.error(e.message || 'Failed to remove'));
};

window.openHistorySearch = function (query, type) {
  if (type === 'pnr') window.RailRouter.navigate('/pnr?pnr=' + query);
  else if (type === 'train') window.RailRouter.navigate('/live?train=' + query);
  else window.RailRouter.navigate('/');
};