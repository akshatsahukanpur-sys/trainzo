/* ————————— PNR Status Page ————————— */
/* Stitch prototype replica: dark navy glassmorphism */

window.RailPages = window.RailPages || {};

window.RailPages.pnr = function (app) {
  const params = new URLSearchParams(window.location.hash.replace(/^#\/pnr\?/, ''));
  const pnrValue = params.get('pnr') || '';

  let html = '';
  html += '<div class="pri-tools">';

  // Hero
  html += '<section class="pri-hero">';
  html += '<div class="pri-eyebrow orange" style="text-transform:none;letter-spacing:0.03em;"><svg width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M15 5v2m0 4v2m0 4v2M5 5a2 2 0 00-2 2v3a2 2 0 110 4v3a2 2 0 002 2h14a2 2 0 002-2v-3a2 2 0 110-4V7a2 2 0 00-2-2H5z" stroke-linecap="round" stroke-linejoin="round"/></svg> PNR Status</div>';
  html += '<h1>Check PNR Status</h1>';
  html += '<p>Enter your 10-digit PNR number to check booking status</p>';
  html += '</section>';

  // Input card
  html += '<section class="pri-card pri-search" style="max-width:720px;margin:0 auto 24px;">';
  html += '<label class="pri-label" for="pnr-input">PNR Number</label>';
  html += '<div class="pri-row">';
  html += '<input class="pri-input" id="pnr-input" type="text" placeholder="Enter 10-digit PNR number" maxlength="10" value="' + esc(pnrValue) + '" style="flex:1 1 280px;min-width:220px;">';
  html += '<button class="pri-btn orange" id="pnr-btn" type="button">Check Status</button>';
  html += '</div>';
  html += '<p class="pri-try">Try PNR: <a href="#/pnr?pnr=1234567890">1234567890</a> for demo</p>';
  html += '</section>';

  html += '<div id="pnr-result" style="max-width:820px;margin:0 auto;"></div>';
  html += '</div>';

  app.innerHTML = html;

  const input = app.querySelector('#pnr-input');
  const btn = app.querySelector('#pnr-btn');
  const resultEl = app.querySelector('#pnr-result');

  input.addEventListener('input', (e) => {
    e.target.value = e.target.value.replace(/\D/g, '').slice(0, 10);
  });

  btn.addEventListener('click', () => {
    const val = input.value.trim();
    if (/^\d{10}$/.test(val)) {
      window.RailAPI.addHistory(val, 'pnr').catch(() => {});
      window.RailRouter.navigate('/pnr?pnr=' + val);
    } else {
      window.RailComponents.Toast.error('Please enter a valid 10-digit PNR number');
    }
  });

  if (pnrValue && /^\d{10}$/.test(pnrValue)) loadPnr(pnrValue, resultEl);
};

let currentPnr = null;

async function loadPnr(pnr, resultEl) {
  currentPnr = pnr;
  resultEl.innerHTML =
    '<div class="pri-skeleton" style="height:150px;margin-bottom:18px;"></div>' +
    '<div class="pri-skeleton" style="height:220px;margin-bottom:18px;"></div>' +
    '<div class="pri-skeleton" style="height:180px;"></div>';
  try {
    const data = await window.RailAPI.getPnr(pnr);
    if (currentPnr !== pnr) return;
    const pnrData = data.pnr;

    // Enrich journey with schedule so we get station names + running times (like the prototype)
    let schedule = null;
    try {
      const s = await window.RailAPI.getSchedule(pnrData.trainNumber);
      schedule = s.schedule || null;
    } catch (e) { schedule = null; }

    resultEl.innerHTML = renderPnr(pnrData, schedule);
    initPnrSaveButton(resultEl, pnrData);
  } catch (e) {
    resultEl.innerHTML = '<div class="pri-card" style="padding:26px;"><div class="pri-error">⚠ ' + esc(e.message) + '</div></div>';
  }
}

function initPnrSaveButton(root, pnrData) {
  const btn = root.querySelector('#save-pnr-btn');
  if (!btn) return;
  const user = window.RailAPI.userStore.get();
  if (!user) {
    btn.innerHTML = 'Login to save PNR';
    btn.classList.add('disabled');
    btn.addEventListener('click', () => window.RailRouter.navigate('/login'));
    return;
  }

  const snapshot = {
    pnr: pnrData.pnr,
    trainNumber: pnrData.trainNumber,
    trainName: pnrData.trainName,
    from: pnrData.from,
    to: pnrData.to,
    date: pnrData.date,
    class: pnrData.class,
    chartPrepared: pnrData.chartPrepared,
    passengers: (pnrData.passengers || []).map((p) => ({
      name: p.name,
      fromStatus: p.fromStatus,
      toStatus: p.toStatus,
    })),
    savedAt: Date.now(),
  };

  const setSaved = () => {
    btn.innerHTML = '<svg width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M5 13l4 4L19 7" stroke-linecap="round" stroke-linejoin="round"/></svg> Saved to dashboard';
    btn.classList.add('saved');
    btn.setAttribute('data-saved', 'true');
  };

  window.RailAPI.getSavedPnrs().then((res) => {
    const already = (res.pnrs || []).some((s) => String(s.pnr) === String(pnrData.pnr));
    if (already) setSaved();
  }).catch(() => {});

  btn.addEventListener('click', () => {
    if (btn.getAttribute('data-saved') === 'true') {
      window.RailAPI.deleteSavedPnr(pnrData.pnr).then(() => {
        btn.innerHTML = '<svg width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M19 21l-7-5-7 5V5a2 2 0 012-2h10a2 2 0 012 2z" stroke-linecap="round" stroke-linejoin="round"/></svg> Save PNR';
        btn.classList.remove('saved');
        btn.removeAttribute('data-saved');
        window.RailComponents.Toast.success('PNR removed from saved');
      }).catch((e) => window.RailComponents.Toast.error(e.message || 'Failed to remove'));
      return;
    }
    window.RailAPI.savePnr(pnrData.pnr, snapshot).then(() => {
      setSaved();
      window.RailComponents.Toast.success('PNR saved — view it under Saved on your dashboard');
    }).catch((e) => window.RailComponents.Toast.error(e.message || 'Failed to save PNR'));
  });
}

function splitCode(str) {
  if (!str) return { code: '', name: '' };
  const m = String(str).match(/\(([A-Z0-9]+)\)/);
  return { code: m ? m[1] : '', name: String(str).replace(/\s*\(.*\)/, '') || String(str) };
}

function pnrStatusPill(fromStatus, toStatus) {
  const text = String(fromStatus || '').toUpperCase();
  const to = String(toStatus || '').toUpperCase();
  if (/CNF|CONFIRM|CONFIRMED/.test(text) || /CNF|CONFIRM|CONFIRMED/.test(to)) {
    return '<span class="pri-chip green">Confirmed</span>';
  }
  if (/^RAC/.test(text) || /RAC/.test(text)) {
    return '<span class="pri-chip amber">' + esc(text) + '</span>';
  }
  if (/^WL/.test(text) || /WAIT/.test(text) || /WL/.test(text)) {
    return '<span class="pri-chip amber">' + esc(text) + '</span>';
  }
  return '<span class="pri-chip blue">' + esc(text || '—') + '</span>';
}

function renderPnr(p, schedule) {
  const fromInfo = p.from ? splitCode(p.from) : { code: '', name: '' };
  const toInfo = p.to ? splitCode(p.to) : { code: '', name: '' };

  // Try to enrich names/codes + times from schedule
  if (schedule && schedule.route) {
    const fromStop = schedule.route.find((s) => (s.code || '') === fromInfo.code);
    if (fromStop) { fromInfo.name = fromStop.station || fromInfo.name; if (!fromInfo.code) fromInfo.code = fromStop.code; }
    const toStop = schedule.route.find((s) => (s.code || '') === toInfo.code);
    if (toStop) { toInfo.name = toStop.station || toInfo.name; if (!toInfo.code) toInfo.code = toStop.code; }
  }
  const depTime = (schedule && schedule.departure) || (schedule && schedule.route && schedule.route[0] && schedule.route[0].dep) || '--:--';
  const arrTime = (schedule && schedule.arrival) || (schedule && schedule.route && schedule.route[schedule.route.length - 1] && schedule.route[schedule.route.length - 1].arr) || '--:--';
  const arrPlus = (schedule && schedule.route && schedule.route[schedule.route.length - 1] && Number(schedule.route[schedule.route.length - 1].day) > 1) ? ' (+1)' : '';

  let html = '';

  // Journey details card
  html += '<section class="pri-card pri-card-inner" style="margin-bottom:22px;position:relative;">';
  html += '<div class="pri-topline"></div>';
  html += '<div class="pri-card-head" style="border-bottom:none;padding-bottom:16px;">';
  html += '<div>';
  html += '<h2>' + esc(p.trainName) + '</h2>';
  html += '<p class="pri-sub">Train #' + esc(p.trainNumber) + ' • PNR: ' + esc(p.pnr) + '</p>';
  html += '</div>';
  html += '<div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;justify-content:flex-end;">';
  html += '<button type="button" class="pri-btn outline" id="save-pnr-btn" style="padding:8px 14px;font-size:13px;"><svg width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M19 21l-7-5-7 5V5a2 2 0 012-2h10a2 2 0 012 2z" stroke-linecap="round" stroke-linejoin="round"/></svg> Save PNR</button>';
  html += (p.chartPrepared
    ? '<span class="pri-chip blue">Chart Prepared</span>'
    : '<span class="pri-chip amber">Chart Not Prepared</span>');
  html += '</div>';
  html += '</div>';

  html += '<div class="pri-journey">';
  html += '<div class="end"><div class="time">' + esc(depTime) + '</div><div class="code">' + esc(fromInfo.code || '—') + '</div><div class="city">' + esc(fromInfo.name || '—') + '</div></div>';
  html += '<div class="mid"><svg width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M14 5l7 7m0 0l-7 7m7-7H3"/></svg><div class="date">' + esc(p.date) + '</div></div>';
  html += '<div class="end"><div class="time">' + esc(arrTime) + '<span style="font-size:15px;font-weight:500;color:var(--pri-muted);">' + esc(arrPlus) + '</span></div><div class="code">' + esc(toInfo.code || '—') + '</div><div class="city">' + esc(toInfo.name || '—') + '</div></div>';
  html += '</div>';

  html += '<div style="margin-top:18px;"><span class="pri-chip gray">' + esc(p.class || '3A') + '</span></div>';
  html += '</section>';

  // Passenger status card
  html += '<section class="pri-card pri-card-inner">';
  html += '<h3 style="font-size:19px;font-weight:700;color:#fff;margin:0 0 20px;letter-spacing:-0.01em;">Passenger Status</h3>';
  const passengers = p.passengers || [];
  if (passengers.length === 0) {
    html += '<div class="pri-empty">No passenger data available</div>';
  } else {
    passengers.forEach((pax, i) => {
      const coach = String(pax.toStatus || '').match(/^[A-Z]{1,3}\s*\d+/);
      html += '<div class="pri-pax">';
      html += '<div class="pri-pax-left">';
      html += '<div class="pri-pax-no">' + (i + 1) + '</div>';
      html += '<div class="who"><b>' + esc(pax.name || 'Passenger ' + (i + 1)) + '</b>';
      html += '<div>' + (coach ? 'Coach ' + esc(coach[0]) : '') + '</div>';
      html += '</div>';
      html += '</div>';
      html += pnrStatusPill(pax.fromStatus, pax.toStatus);
      html += '</div>';
    });
  }
  html += '</section>';

  return html;
}