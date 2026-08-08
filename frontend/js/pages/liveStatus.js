/* ————————— Live Train Status Page ————————— */

window.RailPages = window.RailPages || {};

window.RailPages.liveStatus = function (app) {
  const params = new URLSearchParams(window.location.hash.replace(/^#\/live\?/, ''));
  const trainNumber = params.get('train') || '';
  const dateValue = params.get('date') || new Date().toISOString().slice(0, 10);

  let html = '';
  html += '<div class="page">';
  html += '<div class="page-header"><h1>Live Train Status</h1><p>Real-time tracking for any train</p></div>';

  html += '<div style="max-width:560px;margin-bottom:var(--sp-5);">';
  html += '<div class="search-bar">';
  html += '<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>';
  html += '<input type="text" id="live-train-input" placeholder="Enter train number (e.g. 12951)" value="' + esc(trainNumber) + '">';
  html += '<input type="date" id="live-date-input" value="' + esc(dateValue) + '" style="background:var(--bg-elevated);border:1px solid var(--border-default);border-radius:var(--r-sm);color:var(--text-primary);padding:var(--sp-1) var(--sp-2);font-family:inherit;font-size:var(--text-sm);">';
  html += '</div>';
  html += '</div>';

  html += '<div class="status-result"></div>';
  html += '</div>';

  app.innerHTML = html;

  const resultEl = app.querySelector('.status-result');

  document.getElementById('live-train-input')?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && e.target.value.trim()) {
      window.RailRouter.navigate('/live?train=' + e.target.value.trim() + '&date=' + dateValue);
    }
  });

  if (trainNumber) loadLiveStatus(trainNumber, dateValue, resultEl);
};

let currentLiveReq = null;

async function loadLiveStatus(trainNumber, date, resultEl) {
  currentLiveReq = trainNumber + '|' + date;
  resultEl.innerHTML = '<div class="skeleton" style="height:200px;margin-bottom:var(--sp-3);"></div><div class="skeleton" style="height:120px;"></div>';
  try {
    const data = await window.RailAPI.getLiveStatus(trainNumber, date);
    if (currentLiveReq !== trainNumber + '|' + date) return;
    const live = data.live;

    let html = '';
    html += '<div class="glass-card" style="padding:var(--sp-5);margin-bottom:var(--sp-4);">';
    html += '<div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:var(--sp-3);">';
    html += '<div>';
    html += '<div style="font-size:var(--text-lg);font-weight:var(--weight-semibold);color:var(--text-primary);">' + esc(live.trainNumber) + ' — ' + esc(live.trainName) + '</div>';
    html += '<div style="font-size:var(--text-sm);color:var(--text-muted);margin-top:var(--sp-1);">' + esc(live.date) + '</div>';
    html += '</div>';
    html += window.RailComponents.renderStatusBadge(live.status, live.statusText);
    html += '</div>';

    if (live.route && live.route.length > 0) {
      html += '<div style="margin-top:var(--sp-5);">';
      html += '<div style="font-size:var(--text-sm);font-weight:var(--weight-medium);color:var(--text-secondary);margin-bottom:var(--sp-3);">JOURNEY PROGRESS</div>';
      html += window.RailComponents.LiveTimeline.render(live);
      html += '</div>';
    }

    html += '<div style="margin-top:var(--sp-3);font-size:var(--text-xs);color:var(--text-muted);text-align:center;">Last updated: ' + new Date(live.cachedAt || Date.now()).toLocaleTimeString() + '</div>';
    html += '</div>';

    if (live.route && live.route.length > 0) {
      html += '<div class="glass-card" style="padding:var(--sp-5);">';
      html += '<div style="font-size:var(--text-sm);font-weight:var(--weight-medium);color:var(--text-secondary);margin-bottom:var(--sp-3);">STATION DETAILS</div>';
      html += '<table class="data-table"><thead><tr><th>#</th><th>Station</th><th>Code</th><th>Arrival</th><th>Departure</th><th>Halt</th></tr></thead><tbody>';
      live.route.forEach((stop, i) => {
        const isCurrent = stop.status === 'here';
        const rowStyle = isCurrent ? ' style="background:var(--accent-soft);color:var(--text-primary);"' : '';
        html += '<tr' + rowStyle + '>';
        html += '<td>' + (i + 1) + '</td>';
        html += '<td>' + esc(stop.station || stop.station_name || '') + '</td>';
        html += '<td>' + esc(stop.code || stop.station_code || '') + '</td>';
        html += '<td>' + esc(window.RailComponents.formatTime(stop.arr)) + '</td>';
        html += '<td>' + esc(window.RailComponents.formatTime(stop.dep)) + '</td>';
        html += '<td>' + esc(stop.halt || '-') + '</td>';
        html += '</tr>';
      });
      html += '</tbody></table>';
      html += '</div>';
    }

    resultEl.innerHTML = html;
  } catch (e) {
    resultEl.innerHTML = '<div class="glass-card" style="padding:var(--sp-5);text-align:center;color:var(--danger);">⚠ ' + esc(e.message) + '</div>';
  }
}
