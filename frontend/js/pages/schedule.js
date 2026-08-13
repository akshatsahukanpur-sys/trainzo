/* ————————— Train Schedule Page ————————— */
/* Stitch prototype replica: dark navy glassmorphism */

window.RailPages = window.RailPages || {};

window.RailPages.schedule = function (app) {
  const params = new URLSearchParams(window.location.hash.replace(/^#\/schedule\?/, ''));
  const trainNumber = params.get('train') || '';

  let html = '';
  html += '<div class="pri-tools">';

  // Hero
  html += '<section class="pri-hero">';
  html += '<div class="pri-eyebrow blue"><svg width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.6" viewBox="0 0 24 24"><path d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 012.25-2.25h13.5A2.25 2.25 0 0121 7.5v11.25m-18 0A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75m-18 0v-7.5A2.25 2.25 0 015.25 9h13.5A2.25 2.25 0 0121 11.25v7.5" stroke-linecap="round" stroke-linejoin="round"/></svg> Train Schedule</div>';
  html += '<h1>Train Schedule</h1>';
  html += '<p>Get complete timetable for any train</p>';
  html += '</section>';

  // Search card
  html += '<section class="pri-card glass pri-search" style="max-width:720px;margin:0 auto 24px;">';
  html += '<label class="pri-label" for="schedule-input">Train Number</label>';
  html += '<div class="pri-row">';
  html += '<input class="pri-input" id="schedule-input" type="text" placeholder="e.g. 12301" value="' + esc(trainNumber) + '" style="flex:1 1 280px;min-width:220px;">';
  html += '<button class="pri-btn blue" id="schedule-btn" type="button">Get Schedule</button>';
  html += '</div>';
  html += '<p class="pri-try">Try: <a href="#/schedule?train=12951">12951</a> (Mumbai Rajdhani) · <a href="#/schedule?train=12301">12301</a> (Howrah Rajdhani)</p>';
  html += '</section>';

  html += '<div id="schedule-result" style="max-width:880px;margin:0 auto;"></div>';
  html += '</div>';

  app.innerHTML = html;

  const resultEl = app.querySelector('#schedule-result');

  const go = () => {
    const val = app.querySelector('#schedule-input').value.trim();
    if (!val) return;
    if (!/^\d{5}$/.test(val)) {
      window.RailComponents.Toast.error('Please enter a valid 5-digit train number');
      return;
    }
    window.RailAPI.addHistory(val, 'train').catch(() => {});
    window.RailRouter.navigate('/schedule?train=' + val);
  };

  app.querySelector('#schedule-input').addEventListener('keydown', (e) => { if (e.key === 'Enter') go(); });
  app.querySelector('#schedule-btn').addEventListener('click', go);

  if (trainNumber) loadSchedule(trainNumber, resultEl);
};

let currentScheduleReq = null;

async function loadSchedule(trainNumber, resultEl) {
  currentScheduleReq = trainNumber;
  resultEl.innerHTML =
    '<div class="pri-skeleton" style="height:170px;margin-bottom:18px;"></div>' +
    '<div class="pri-skeleton" style="height:380px;"></div>';
  try {
    const data = await window.RailAPI.getSchedule(trainNumber);
    if (currentScheduleReq !== trainNumber) return;
    const schedule = data.schedule;
    resultEl.innerHTML = renderSchedule(schedule);
  } catch (e) {
    resultEl.innerHTML = '<div class="pri-card" style="padding:26px;"><div class="pri-error">⚠ ' + esc(e.message) + '</div></div>';
  }
}

function renderSchedule(s) {
  const route = s.route || [];
  const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const runDays = (s.runDays && s.runDays.length) ? s.runDays : [];
  const totalDist = (() => {
    const last = route.filter((r) => r.dist !== null && r.dist !== undefined).pop();
    return last && last.dist ? last.dist : null;
  })();
  const stops = route.length;

  let html = '';

  // Overview card
  html += '<section class="pri-card glass pri-card-inner" style="margin-bottom:22px;">';
  html += '<div class="pri-card-head" style="border-bottom:none;padding-bottom:14px;">';
  html += '<div>';
  html += '<h2>' + esc(s.trainName) + '</h2>';
  html += '<p class="pri-sub">Train #' + esc(s.trainNumber) + ' • ' + esc((s.type || 'Train').replace(/^./, (c) => c.toUpperCase())) + '</p>';
  html += '</div>';
  html += '<div style="display:flex;gap:6px;flex-wrap:wrap;">';
  if (runDays.length) {
    days.forEach((d, i) => {
      if (runDays[i]) html += '<span class="pri-chip orange-solid">' + d + '</span>';
    });
  } else {
    html += '<span class="pri-chip gray">Runs daily</span>';
  }
  html += '</div>';
  html += '</div>';

  html += '<div class="pri-grid3" style="margin-top:18px;gap:12px;">';
  html += '<div class="pri-stat"><div class="t">Distance</div><div class="v">' + (totalDist ? esc(totalDist) + ' km' : '—') + '</div></div>';
  html += '<div class="pri-stat"><div class="t">Duration</div><div class="v">' + esc(s.duration || '—') + '</div></div>';
  html += '<div class="pri-stat"><div class="t">Stops</div><div class="v">' + stops + '</div></div>';
  html += '</div>';
  html += '</section>';

  // Route table
  html += '<section class="pri-card" style="overflow:hidden;">';
  html += '<div class="pri-scroll">';
  html += '<table class="pri-table">';
  html += '<thead><tr><th style="border-radius:0;">#</th><th>Station</th><th>Arrival</th><th>Departure</th><th>Day</th><th>Dist.</th><th>Halt</th></tr></thead>';
  html += '<tbody>';
  route.forEach((stop, i) => {
    const isOrigin = i === 0;
    const isDest = i === route.length - 1;
    const dayLabel = stop.day ? 'D' + stop.day : '—';
    html += '<tr>';
    html += '<td class="muted">' + (i + 1) + '</td>';
    html += '<td><span class="stn">' + esc(stop.station || stop.station_name || '') + '</span> <span class="code">' + esc(stop.code || stop.station_code || '') + '</span></td>';
    html += '<td class="time">' + esc(window.RailComponents.formatTime(stop.arr)) + (isOrigin ? ' <span class="pri-chip gray">Origin</span>' : '') + '</td>';
    html += '<td class="time">' + esc(window.RailComponents.formatTime(stop.dep)) + (isDest ? ' <span class="pri-chip gray">Dest</span>' : '') + '</td>';
    html += '<td><span class="pri-day">' + dayLabel + '</span></td>';
    html += '<td class="muted">' + (stop.dist !== null && stop.dist !== undefined ? esc(stop.dist) + ' km' : '—') + '</td>';
    html += '<td class="muted">' + esc(stop.halt || '—') + '</td>';
    html += '</tr>';
  });
  html += '</tbody>';
  html += '</table>';
  html += '</div>';
  html += '</section>';

  return html;
}