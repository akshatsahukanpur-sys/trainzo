/* ————————— Trainzo Dashboard Page ————————— */

window.RailPages = window.RailPages || {};

function esc(str) {
  const d = document.createElement('div');
  d.textContent = str === null || str === undefined ? '' : String(str);
  return d.innerHTML;
}

function formatTime(str) {
  return str || '-';
}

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

function statusBadge(status, statusText) {
  const cls = { ontime: 'badge-success', minor: 'badge-warning', major: 'badge-danger', neutral: 'badge-neutral' }[status] || 'badge-neutral';
  const icons = { ontime: '✓', minor: '◷', major: '✕', neutral: '–' };
  const labels = { ontime: 'On time', minor: statusText || 'Minor delay', major: statusText || 'Major delay', neutral: statusText || 'Unknown' };
  return '<span class="badge ' + cls + '"><span style="margin-right:4px;">' + (icons[status] || icons.neutral) + '</span> ' + esc(labels[status]) + '</span>';
}

window.RailPages.dashboard = function (app) {
  const user = window.RailAPI.userStore.get();
  if (!user) { window.RailRouter.navigate('/login'); return; }

  const initials = (user.name || user.email || user.mobile || 'U').split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);

  let html = '';
  html += '<div class="dashboard-page">';

  // Page Header with personal greeting
  html += '<div class="dashboard-header">';
  html += '<div class="dashboard-title-wrap">';
  html += '<h1>Dashboard</h1>';
  html += '<p class="dashboard-subtitle">Welcome back, ' + esc(user.name || 'Traveler') + '</p>';
  html += '</div>';
  html += '<div class="dashboard-date" id="dashboard-date"></div>';
  html += '</div>';

  // Saved Train Card (largest) with live data
  html += '<div class="glass-card saved-train-hero">';
  html += '<div class="saved-train-hero-inner" id="next-train-card">';
  html += '<div class="saved-train-hero-main">';
  html += '<div>';
  html += '<div class="saved-train-hero-label" id="next-train-name">Loading…</div>';
  html += '<div class="saved-train-hero-meta" id="next-train-meta">Loading…</span>';
  html += '</div>';
  html += '<span class="badge badge-success" id="next-train-status">On Time</span>';
  html += '</div>';
  html += '<div class="mini-timeline" id="next-train-timeline"></div>';
  html += '<div class="current-position-callout" id="next-train-callout" style="display:none;">';
  html += '<div class="callout-content">';
  html += '<span class="callout-icon">🚂</span>';
  html += '<div>';
  html += '<div class="callout-station" id="callout-station">—</div>';
  html += '<div class="callout-eta" id="callout-eta">—</div>';
  html += '</div>';
  html += '</div>';
  html += '</div>';
  html += '</div>';
  html += '<button class="btn btn-primary" id="view-full-status-btn">View Full Status</button>';
  html += '</div>';

  // Quick Action Cards
  html += '<div class="grid grid-2" style="margin-top: var(--sp-4);">';
  html += '<div class="glass-card action-card" onclick="window.RailRouter.navigate(\'/pnr\')">';
  html += '<div class="action-icon-wrap"><svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="6" width="20" height="12" rx="2"/><path d="M6 12h4m-4 4h8"/></svg></div>';
  html += '<div class="action-content"><h3>Check PNR</h3><p>Enter your 10-digit PNR number to see reservation status.</p></div>';
  html += '</div>';
  html += '<div class="glass-card action-card" onclick="window.RailRouter.navigate(\'/live\')">';
  html += '<div class="action-icon-wrap"><svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7l9-5 9 5v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M7 10h10"/><path d="M7 14h10"/></svg></div>';
  html += '<div class="action-content"><h3>Live Status</h3><p>Track any train live with real-time updates.</p></div>';
  html += '</div>';
  html += '</div>';

  // Recent Searches + Profile
  html += '<div class="grid grid-2" style="margin-top: var(--sp-4);">';
  html += '<div class="glass-card">' +
    '<div class="section-header"><div class="section-title">Recent Searches</div><a href="#" class="section-subtitle view-all-hist" id="view-all-searches">View all →</a></div>' +
    '<div class="history-list" id="history-list" style="max-height: 300px; overflow-y: auto;">' +
      '<div class="skeleton" style="height: 44px; width: 100%; margin-bottom: var(--sp-2);"></div>' +
      '<div class="skeleton" style="height: 44px; width: 100%; margin-bottom: var(--sp-2);"></div>' +
      '<div class="skeleton" style="height: 44px; width: 100%;"></div>' +
    '</div>' +
  '</div>';

  html += '<div class="glass-card profile-card">';
  html += '<div class="profile-card-header">';
  html += '<div class="avatar-circle">' + esc(initials) + '</div>';
  html += '<div class="profile-info">';
  html += '<div class="profile-name" id="profile-name">' + esc(user.name || 'Traveler') + '</div>';
  html += '<div class="profile-email" id="profile-email">' + esc(user.email || user.mobile || '') + '</div>';
  html += '</div>';
  html += '</div>';
  html += '<div class="profile-stats">';
  html += '<div class="stat-item"><span class="stat-value" id="saved-count">0</span><span class="stat-label">Saved</span></div>';
  html += '<div class="stat-item"><span class="stat-value" id="history-count">0</span><span class="stat-label">Searches</span></div>';
  html += '</div>';
  html += '<div class="profile-actions">';
  html += '<button class="btn btn-ghost btn-sm" onclick="window.RailRouter.navigate(\'/login\')">Log out</button>';
  html += '</div>';
  html += '</div>';
  html += '</div>';

  // Saved Trains horizontal
  html += '<div class="glass-card" style="margin-top: var(--sp-4);">';
  html += '<div class="section-header"><div class="section-title">Your Saved Trains</div><span class="section-subtitle" id="saved-count-text">0 trains</span></div>';
  html += '<div class="saved-trains-scroll" id="saved-trains-scroll" style="display: flex; gap: var(--sp-3); overflow-x: auto; padding: var(--sp-2) 0; scroll-snap-type: x mandatory;">';
  html += '<div class="skeleton" style="width: 200px; height: 80px; flex-shrink: 0; border-radius: var(--r-lg); scroll-snap-align: start;"></div>';
  html += '<div class="skeleton" style="width: 200px; height: 80px; flex-shrink: 0; border-radius: var(--r-lg); scroll-snap-align: start;"></div>';
  html += '</div>';
  html += '</div>';

  html += '</div>';

  app.innerHTML = html;

  // Update date display
  const dateEl = document.getElementById('dashboard-date');
  if (dateEl) {
    const now = new Date();
    dateEl.textContent = now.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'short', day: 'numeric' });
  }

  // Load real data from backend
  Promise.all([
    window.RailAPI.getSavedTrains().catch(() => ({ trains: [] })),
    window.RailAPI.getHistory().catch(() => ({ history: [] }))
  ]).then(([savedData, historyData]) => {
    const savedTrains = savedData.trains || [];
    const history = historyData.history || [];

    // Update profile stats
    document.getElementById('saved-count').textContent = savedTrains.length;
    document.getElementById('history-count').textContent = history.length;
    document.getElementById('saved-count-text').textContent = savedTrains.length + ' train' + (savedTrains.length !== 1 ? 's' : '');

    // Next Saved Train Card - real data
    const nextTrainName = document.getElementById('next-train-name');
    const nextTrainMeta = document.getElementById('next-train-meta');
    const nextTrainStatus = document.getElementById('next-train-status');
    const nextTrainTimeline = document.getElementById('next-train-timeline');
    const nextTrainCallout = document.getElementById('next-train-callout');
    const calloutStation = document.getElementById('callout-station');
    const calloutEta = document.getElementById('callout-eta');

    if (savedTrains.length === 0) {
      nextTrainName.textContent = 'No saved trains';
      nextTrainMeta.textContent = 'Save trains from Live Status or Schedule pages';
      nextTrainStatus.textContent = '—';
      nextTrainStatus.className = 'badge badge-neutral';
      nextTrainTimeline.innerHTML = '';
      nextTrainCallout.style.display = 'none';
    } else {
      const train = savedTrains[0];
      const trainNumber = train.number || train.trainNumber;
      nextTrainName.textContent = train.name || train.trainName || trainNumber;
      nextTrainMeta.textContent = trainNumber + ' · ' + (train.from || '—') + ' → ' + (train.to || '—');
      nextTrainStatus.textContent = 'On Time';
      nextTrainStatus.className = 'badge badge-success';

      // Fetch live data for saved train
      window.RailAPI.getLiveStatus(trainNumber).then((liveData) => {
        const live = liveData.live;
        if (live) {
          const statusClass = live.status === 'ontime' ? 'badge-success' : live.status === 'minor' ? 'badge-warning' : 'badge-danger';
          nextTrainStatus.textContent = live.statusText || 'On time';
          nextTrainStatus.className = 'badge ' + statusClass;

          // Build timeline
          const route = live.route || [];
          if (route.length > 0) {
            const dots = route.map((stop, i) => {
              const cls = stop.status === 'done' ? 'done' : (stop.status === 'here' ? 'current' : '');
              return '<div class="dot ' + cls + '"></div>';
            }).join('');
            const progress = route.map((stop, i) => {
              const cls = stop.status === 'done' ? 'done' : (stop.status === 'here' ? 'current' : '');
              return '<div class="dot ' + cls + '" style="width:' + (cls === 'current' ? '14px' : '10px') + ';height:' + (cls === 'current' ? '14px' : '10px') + ';"></div>';
            }).join('');
            const labels = route.map(s => '<span>' + esc(s.code || s.station_code || '') + '</span>').join('');
            nextTrainTimeline.innerHTML =
              '<div class="timeline-labels">' + labels + '</div>' +
              '<div class="timeline-track">' + progress + '</div>';

            // Find current station
            const currentStop = route.find(s => s.status === 'here') || route[route.length - 1];
            if (currentStop) {
              nextTrainCallout.style.display = 'block';
              calloutStation.textContent = (currentStop.station || currentStop.station_name || '—') + ' (' + esc(currentStop.code || currentStop.station_code || '') + ')';
              calloutEta.textContent = live.delayMinutes && live.delayMinutes > 0 ? 'Delayed ' + live.delayMinutes + 'm' : 'On time';
            }
          }
        }
      }).catch(() => {
        // Keep default state
      });
    }

    // View Full Status button
    document.getElementById('view-full-status-btn')?.addEventListener('click', () => {
      if (savedTrains.length > 0) {
        const trainNumber = savedTrains[0].number || savedTrains[0].trainNumber;
        window.RailRouter.navigate('/live?train=' + trainNumber);
      }
    });

    // Recent Searches
    const historyList = document.getElementById('history-list');
    if (history.length === 0) {
      historyList.innerHTML = '<div class="empty-state">No recent searches yet. Search for trains, PNR or stations to get started.</div>';
    } else {
      historyList.innerHTML = '<div class="history-list-items">' + history.slice(0, 6).map((h) => {
        const icon = h.type === 'train' ? '🚂' : h.type === 'pnr' ? '🎫' : '📍';
        const timeAgo = formatRelativeTime(h.at);
        return '<button class="history-item" onclick="openHistorySearch(\'' + esc(h.query) + '\',\'' + esc(h.type) + '\')">' +
          '<span class="history-item-icon">' + icon + '</span>' +
          '<div class="history-item-content"><div class="history-item-query">' + esc(h.query) + '</div><div class="history-item-meta">' + esc(h.type.toUpperCase()) + ' · ' + timeAgo + '</div></div>' +
        '</button>';
      }).join('') + '</div>';
    }

    // View all searches link
    document.getElementById('view-all-searches')?.addEventListener('click', (e) => {
      e.preventDefault();
      window.RailComponents.Toast.info('Full history view coming soon');
    });

    // Saved Trains horizontal scroll
    const savedScroll = document.getElementById('saved-trains-scroll');
    if (savedTrains.length === 0) {
      savedScroll.innerHTML = '<div class="empty-state" style="width: 100%; text-align: center;">No saved trains yet. Save trains from Live Status or Schedule pages.</div>';
    } else {
      savedScroll.innerHTML = savedTrains.map((t) =>
        '<div class="saved-train-mini-card">' +
          '<div class="saved-train-mini-head">' +
            '<div><div class="saved-train-mini-title">' + esc(t.number || t.trainNumber) + '</div><div class="saved-train-mini-sub">' + esc(t.name || t.trainName || '') + '</div></div>' +
            '<span class="badge badge-success">Running</span>' +
          '</div>' +
          '<div class="saved-train-mini-route">' + esc(t.from || '') + ' → ' + esc(t.to || '') + '</div>' +
          '<button class="btn btn-ghost btn-icon saved-remove" onclick="removeSavedTrain(\'' + esc(t.number) + '\')" style="width: 32px; height: 32px;" aria-label="Remove">✕</button>' +
        '</div>'
      ).join('');
    }
  });

  // Auto-refresh saved train live data every 60 seconds
  let refreshInterval = setInterval(() => {
    const user = window.RailAPI.userStore.get();
    if (user && window.RailRouter.current === 'dashboard') {
      window.RailAPI.getSavedTrains().then((data) => {
        const savedTrains = data.trains || [];
        if (savedTrains.length > 0) {
          const trainNumber = savedTrains[0].number || savedTrains[0].trainNumber;
          window.RailAPI.getLiveStatus(trainNumber).then((liveData) => {
            const live = liveData.live;
            if (live && live.statusText) {
              const statusEl = document.getElementById('next-train-status');
              if (statusEl) {
                const statusClass = live.status === 'ontime' ? 'badge-success' : live.status === 'minor' ? 'badge-warning' : 'badge-danger';
                statusEl.textContent = live.statusText;
                statusEl.className = 'badge ' + statusClass;
              }
              const etaEl = document.getElementById('callout-eta');
              if (etaEl && live.delayMinutes && live.delayMinutes > 0) {
                etaEl.textContent = 'Delayed ' + live.delayMinutes + 'm';
              }
            }
          }).catch(() => {});
        }
      }).catch(() => {});
    }
  }, 60000);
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