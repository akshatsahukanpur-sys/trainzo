/* ————————— Train Schedule Page ————————— */

window.RailPages = window.RailPages || {};

window.RailPages.schedule = function (app) {
  const params = new URLSearchParams(window.location.hash.replace(/^#\/schedule\?/, ''));
  const trainNumber = params.get('train') || '';

  let html = '';
  html += '<div class="page">';
  html += '<div class="page-header"><h1>Train Schedule</h1><p>View complete timetable for any train</p></div>';

  html += '<div style="max-width:480px;margin:0 auto var(--sp-6);">';
  html += '<div class="search-bar">';
  html += '<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>';
  html += '<input type="text" id="schedule-input" placeholder="Enter train number (e.g. 12951)" value="' + esc(trainNumber) + '">';
  html += '</div>';
  html += '</div>';

  html += '<div class="schedule-result" style="max-width:800px;margin:0 auto;"></div>';
  html += '</div>';

  app.innerHTML = html;

  const resultEl = app.querySelector('.schedule-result');

  document.getElementById('schedule-input')?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && e.target.value.trim()) {
      window.RailRouter.navigate('/schedule?train=' + e.target.value.trim());
    }
  });

  if (trainNumber) loadSchedule(trainNumber, resultEl);
};

let currentScheduleReq = null;

async function loadSchedule(trainNumber, resultEl) {
  currentScheduleReq = trainNumber;
  resultEl.innerHTML = '<div class="skeleton" style="height:200px;margin-bottom:var(--sp-3);"></div><div class="skeleton" style="height:120px;"></div>';
  try {
    const data = await window.RailAPI.getSchedule(trainNumber);
    if (currentScheduleReq !== trainNumber) return;
    const schedule = data.schedule;

    let html = '';
    html += '<div class="glass-card" style="padding:var(--sp-5);">';
    html += '<div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:var(--sp-3);margin-bottom:var(--sp-4);">';
    html += '<div>';
    html += '<div style="font-size:var(--text-lg);font-weight:var(--weight-semibold);color:var(--text-primary);">' + esc(schedule.trainNumber) + ' — ' + esc(schedule.trainName) + '</div>';
    html += '<div style="font-size:var(--text-sm);color:var(--text-muted);">' + esc(schedule.from) + ' → ' + esc(schedule.to) + '</div>';
    html += '</div>';
    html += '<span class="badge badge-neutral">– ' + esc(schedule.type || 'Train') + '</span>';
    html += '</div>';

    html += '<table class="data-table"><thead><tr><th>Station</th><th>Code</th><th>Arr</th><th>Dep</th><th>Halt</th><th>Distance</th></tr></thead><tbody>';
    (schedule.route || []).forEach((stop, i) => {
      const isSource = i === 0;
      const rowStyle = isSource ? ' style="background:var(--accent-soft);"' : '';
      html += '<tr' + rowStyle + '>';
      html += '<td>' + esc(stop.station || stop.station_name || '') + '</td>';
      html += '<td>' + esc(stop.code || stop.station_code || '') + '</td>';
      html += '<td>' + esc(window.RailComponents.formatTime(stop.arr)) + '</td>';
      html += '<td>' + esc(window.RailComponents.formatTime(stop.dep)) + '</td>';
      html += '<td>' + esc(stop.halt || '-') + '</td>';
      html += '<td>' + esc(stop.dist !== undefined ? stop.dist + ' km' : '-') + '</td>';
      html += '</tr>';
    });
    html += '</tbody></table>';
    html += '</div>';

    resultEl.innerHTML = html;
  } catch (e) {
    resultEl.innerHTML = '<div class="glass-card" style="padding:var(--sp-5);text-align:center;color:var(--danger);">⚠ ' + esc(e.message) + '</div>';
  }
}
