/* ————————— PNR Status Page ————————— */

window.RailPages = window.RailPages || {};

window.RailPages.pnr = function (app) {
  const params = new URLSearchParams(window.location.hash.replace(/^#\/pnr\?/, ''));
  const pnrValue = params.get('pnr') || '';

  let html = '';
  html += '<div class="page">';
  html += '<div class="page-header"><h1>PNR Status</h1><p>Check your booking status instantly</p></div>';

  html += '<div style="max-width:480px;margin:0 auto var(--sp-6);">';
  html += '<div class="glass-card" style="padding:var(--sp-5);">';
  html += '<div class="search-bar" style="margin-bottom:var(--sp-4);">';
  html += '<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="6" width="20" height="12" rx="2"/><path d="M6 12h4m-4 4h8"/></svg>';
  html += '<input type="text" id="pnr-input" placeholder="Enter 10-digit PNR number" maxlength="10" value="' + esc(pnrValue) + '">';
  html += '</div>';
  html += '<button class="btn btn-primary w-full" id="pnr-btn">Check PNR Status</button>';
  html += '</div>';
  html += '</div>';

  html += '<div class="pnr-result" style="max-width:640px;margin:0 auto;"></div>';
  html += '</div>';

  app.innerHTML = html;

  const input = app.querySelector('#pnr-input');
  const btn = app.querySelector('#pnr-btn');
  const resultEl = app.querySelector('.pnr-result');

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
  resultEl.innerHTML = '<div class="skeleton" style="height:160px;margin-bottom:var(--sp-3);"></div><div class="skeleton" style="height:80px;"></div>';
  try {
    const data = await window.RailAPI.getPnr(pnr);
    if (currentPnr !== pnr) return;
    const pnrData = data.pnr;

    let html = '';
    html += '<div class="glass-card" style="padding:var(--sp-5);">';
    html += '<div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:var(--sp-3);margin-bottom:var(--sp-4);">';
    html += '<div>';
    html += '<div style="font-size:var(--text-xs);color:var(--text-muted);">PNR ' + esc(pnrData.pnr) + '</div>';
    html += '<div style="font-size:var(--text-md);font-weight:var(--weight-semibold);color:var(--text-primary);">' + esc(pnrData.trainNumber) + ' — ' + esc(pnrData.trainName) + '</div>';
    html += '<div style="font-size:var(--text-sm);color:var(--text-muted);">' + esc(pnrData.from) + ' → ' + esc(pnrData.to) + ' · ' + esc(pnrData.date) + '</div>';
    html += '</div>';
    html += '<span class="badge ' + (pnrData.chartPrepared ? 'badge-success' : 'badge-warning') + '">' + (pnrData.chartPrepared ? '✓ Chart prepared' : '◷ Chart not prepared') + '</span>';
    html += '</div>';

    html += '<table class="data-table"><thead><tr><th>Passenger</th><th>Booking Status</th><th>Current Status</th></tr></thead><tbody>';
    pnrData.passengers.forEach((p) => {
      html += '<tr><td>' + esc(p.name) + '</td><td>' + esc(p.fromStatus) + '</td><td>' + esc(p.toStatus) + '</td></tr>';
    });
    html += '</tbody></table>';

    html += '<div style="display:flex;justify-content:space-between;align-items:center;margin-top:var(--sp-4);padding-top:var(--sp-4);border-top:1px solid var(--border-subtle);">';
    html += '<div style="font-size:var(--text-sm);color:var(--text-muted);">Class: ' + esc(pnrData.class) + '</div>';
    html += '<button class="btn btn-ghost btn-icon" aria-label="Copy" onclick="navigator.clipboard.writeText(\'' + esc(pnrData.pnr) + ' - ' + esc(pnrData.trainNumber) + ' ' + esc(pnrData.trainName) + '\').then(()=>{window.RailComponents.Toast.success(\'Copied!\')})">📋</button>';
    html += '</div>';
    html += '</div>';

    resultEl.innerHTML = html;
  } catch (e) {
    resultEl.innerHTML = '<div class="glass-card" style="padding:var(--sp-5);text-align:center;color:var(--danger);">⚠ ' + esc(e.message) + '</div>';
  }
}
