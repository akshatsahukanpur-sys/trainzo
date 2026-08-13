/* ————————— Live Train Status Page ————————— */
/* Stitch prototype replica: dark navy glassmorphism */

window.RailPages = window.RailPages || {};

window.RailPages.liveStatus = function (app) {
  const params = new URLSearchParams(window.location.hash.replace(/^#\/live\?/, ''));
  const trainNumber = params.get('train') || '';
  const dateValue = params.get('date') || new Date().toISOString().slice(0, 10);

  let html = '';
  html += '<div class="pri-tools">';

  // Hero
  html += '<section class="pri-hero">';
  html += '<div class="pri-eyebrow green"><span class="pri-dot pulse"></span> Live Tracking</div>';
  html += '<h1>Live Train Status</h1>';
  html += '<p>Real-time location and delay information for any train</p>';
  html += '</section>';

  // Search card
  html += '<section class="pri-card pri-search">';
  html += '<form id="live-form" class="pri-row" style="align-items:flex-end;">';
  html += '<div style="flex:1 1 280px;min-width:220px;">';
  html += '<label class="pri-label" for="live-train-input">Train Number</label>';
  html += '<input class="pri-input" id="live-train-input" type="text" placeholder="Enter Train Number (e.g., 12301)" value="' + esc(trainNumber) + '">';
  html += '</div>';
  html += '<div style="flex:0 0 180px;">';
  html += '<label class="pri-label" for="live-date-input">Travel Date</label>';
  html += '<input class="pri-input" id="live-date-input" type="date" value="' + esc(dateValue) + '" style="min-width:170px;">';
  html += '</div>';
  html += '<button class="pri-btn green" type="submit">Track Now</button>';
  html += '</form>';
  html += '<p class="pri-try">Try: <a href="#/live?train=12951">12951</a> (Mumbai Rajdhani) · <a href="#/live?train=12301">12301</a> (Howrah Rajdhani)</p>';
  html += '</section>';

  // Results
  html += '<div id="live-result"></div>';
  html += '</div>';

  app.innerHTML = html;

  const resultEl = app.querySelector('#live-result');

  app.querySelector('#live-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const val = app.querySelector('#live-train-input').value.trim();
    if (!val) return;
    if (!/^\d{5}$/.test(val)) {
      window.RailComponents.Toast.error('Please enter a valid 5-digit train number');
      return;
    }
    window.RailAPI.addHistory(val, 'train').catch(() => {});
    window.RailRouter.navigate('/live?train=' + val + '&date=' + dateValue);
  });

  if (trainNumber) loadLiveStatus(trainNumber, dateValue, resultEl);
};

let currentLiveReq = null;

async function loadLiveStatus(trainNumber, date, resultEl) {
  currentLiveReq = trainNumber + '|' + date;
  resultEl.innerHTML =
    '<div class="pri-skeleton" style="height:180px;margin-bottom:18px;"></div>' +
    '<div class="pri-skeleton" style="height:300px;"></div>';
  try {
    const data = await window.RailAPI.getLiveStatus(trainNumber, date);
    if (currentLiveReq !== trainNumber + '|' + date) return;
    const live = data.live;
    resultEl.innerHTML = renderLive(live);
  } catch (e) {
    resultEl.innerHTML = '<div class="pri-card" style="padding:26px;"><div class="pri-error">⚠ ' + esc(e.message) + '</div></div>';
  }
}

function renderLive(live) {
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
  const next = route.find((s) => !s.status || s.status === 'upcoming') || null;
  const origin = route[0];
  const dest = route[total - 1];
  const delay = Number(live.delayMinutes) || 0;
  const isLate = delay > 0;
  const expectedArr = (here && here.arr) ? here.arr : (dest && dest.arr ? dest.arr : '--:--');
  const expectedDay = here && here.day ? (Number(here.day) > 1 ? ' (+' + (Number(here.day) - 1) + ' day)' : '') : (dest && dest.day && Number(dest.day) > 1 ? ' (+' + (Number(dest.day) - 1) + ' day)' : '');
  const updated = live.cachedAt ? new Date(Number(live.cachedAt)).toLocaleTimeString() : new Date().toLocaleTimeString();

  let html = '';

  // Overview card
  html += '<section class="pri-card pri-card-inner">';
  html += '<div class="pri-card-head">';
  html += '<div>';
  html += '<h2>' + esc(live.trainName) + '</h2>';
  html += '<p class="pri-sub">Train #' + esc(live.trainNumber) + ' · ' + esc(live.date) + '</p>';
  html += '</div>';
  html += '<span class="pri-chip green"><span class="pulse"></span> ' + esc(isLate ? 'RUNNING' : 'LIVE') + '</span>';
  html += '</div>';

  // Status grid
  html += '<div class="pri-grid3">';
  html += '<div class="pri-stat">';
  html += '<div class="t">Current Station</div>';
  html += '<div class="v">' + esc(here ? here.station : '—') + '</div>';
  html += '<div class="s orange">' + esc(here && here.code ? here.code : '') + '</div>';
  html += '</div>';
  html += '<div class="pri-stat delay">';
  html += '<div class="t">Delay</div>';
  html += isLate
    ? '<div class="big">+' + delay + '</div><div class="small">minutes late</div>'
    : '<div class="v green" style="font-size:20px;">On time</div><div class="s">0 min</div>';
  html += '</div>';
  html += '<div class="pri-stat">';
  html += '<div class="t">Next Station</div>';
  html += '<div class="v">' + esc(next ? next.station : '—') + '</div>';
  html += '<div class="s green">' + esc(next && next.code ? next.code : '') + '</div>';
  html += '</div>';
  html += '</div>';

  // Progress
  html += '<div class="pri-progress">';
  html += '<div class="pri-progress-labels"><span>' + esc(origin ? origin.station + ' (' + origin.code + ')' : 'Origin') + '</span><b>' + pct + '%</b><span>' + esc(dest ? dest.station + ' (' + dest.code + ')' : 'Dest') + '</span></div>';
  html += '<div class="pri-track"><div class="pri-fill" style="width:' + pct + '%;"></div>';
  html += '<div class="pri-marker" style="left:' + pct + '%;"><svg fill="none" height="10" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" viewBox="0 0 24 24" width="10" xmlns="http://www.w3.org/2000/svg"><rect height="16" rx="2" ry="2" width="16" x="4" y="3"></rect><path d="M4 11h16"></path><path d="M12 3v8"></path></svg></div>';
  html += '</div>';
  html += '<div class="pri-card-foot" style="border-top:none;margin-top:14px;padding-top:0;">';
  html += '<span>Expected Arrival: <strong>' + esc(expectedArr) + '</strong>' + esc(expectedDay) + '</span>';
  html += '<span>Last updated: <strong>' + esc(updated) + '</strong></span>';
  html += '</div>';
  html += '</div>';
  html += '</section>';

  // Station timeline
  html += '<section class="pri-card" style="margin-top:22px;overflow:hidden;">';
  html += '<div class="pri-card-inner pri-card-tight" style="border-bottom:1px solid var(--pri-line);padding:20px 24px;"><h3 style="font-size:19px;font-weight:700;color:#fff;margin:0;letter-spacing:-0.01em;">Station-wise Status</h3></div>';
  if (total === 0) {
    html += '<div class="pri-empty">No route data</div>';
  } else {
    html += '<ul class="pri-station-list">';
    route.forEach((stop, i) => {
      const isHere = stop.status === 'here';
      const isDone = stop.status === 'done';
      const cls = isHere ? 'here' : isDone ? 'done' : 'next';
      html += '<li class="pri-station ' + cls + '">';
      html += '<div class="pri-dot"></div>';
      html += '<div class="pri-station-inner">';
      html += '<div class="pri-station-left">';
      html += '<span class="name">' + esc(stop.station || stop.station_name || '') + '</span>';
      html += '<span class="cd">' + esc(stop.code || stop.station_code || '') + '</span>';
      if (isHere) html += '<span class="pri-here-tag">HERE</span>';
      html += '</div>';
      html += '<div class="pri-station-right">';
      if (stop.arr) {
        html += '<div class="arr">Arr: ' + esc(stop.arr) + '</div>';
      } else if (stop.dep) {
        html += '<div class="arr">Dep: ' + esc(stop.dep) + '</div>';
      } else {
        html += '<div class="arr" style="color:var(--pri-muted);">Arr: --</div>';
      }
      if (isHere && isLate) html += '<div class="dly">+' + delay + ' min</div>';
      html += '</div>';
      html += '</div>';
      html += '</li>';
    });
    html += '</ul>';
  }
  html += '</section>';

  return html;
}
