/* ————————— Routes page — Stitch replica (routes.html, train route map) ————————— */

window.RailPages = window.RailPages || {};

window.RailPages.betweenStations = function (app) {
  const params = new URLSearchParams(window.location.hash.replace(/^#\/between\?/, ''));
  const fromCode = params.get('from') || '';
  const toCode = params.get('to') || '';

  let html = '';
  html += '<div class="rt2-page">';
  html += '<div class="rt2-main">';

  html += '<div class="rt2-hero">';
  html += '<div class="rt2-eyebrow">' +
    '<svg fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7"/></svg>' +
    'Route Finder</div>';
  html += '<h1 class="rt2-h1">Train Routes</h1>';
  html += '<p class="rt2-sub">View complete route map and all stations for any train</p>';
  html += '</div>';

  // From ⇄ To station search
  html += '<div class="rt2-card rt2-search">';
  html += '<h3 class="rt2-map-title" style="margin-bottom:6px;">Find Trains Between Stations</h3>';
  html += '<p class="rt2-field-hint">Enter a station name or code to see direct trains between any two stations.</p>';
  html += '<div class="rt2-between-grid">';
  html += '<div class="rt2-field">';
  html += '<label for="rt2-from">From station</label>';
  html += '<div class="rt2-auto-wrap">';
  html += '<input class="rt2-input" id="rt2-from" type="text" placeholder="e.g. New Delhi / NDLS" autocomplete="off" value="' + esc(fromCode) + '">';
  html += '<div class="rt2-suggest" id="rt2-from-list"></div>';
  html += '</div>';
  html += '</div>';
  html += '<button type="button" class="rt2-swap" id="rt2-swap" title="Swap stations" aria-label="Swap stations"><svg fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="18" height="18"><path d="M7 16V4m0 0L3 8m4-4l4 4M17 8v12m0 0l4-4m-4 4l-4-4"/></svg></button>';
  html += '<div class="rt2-field">';
  html += '<label for="rt2-to">To station</label>';
  html += '<div class="rt2-auto-wrap">';
  html += '<input class="rt2-input" id="rt2-to" type="text" placeholder="e.g. Mumbai Central / BCT" autocomplete="off" value="' + esc(toCode) + '">';
  html += '<div class="rt2-suggest" id="rt2-to-list"></div>';
  html += '</div>';
  html += '</div>';
  html += '</div>';
  html += '<div class="rt2-between-foot">';
  html += '<div class="rt2-field" style="flex:0 0 190px;">';
  html += '<label for="rt2-date">Date</label>';
  html += '<input class="rt2-input" id="rt2-date" type="date" value="' + todayIso() + '">';
  html += '</div>';
  html += '<button class="rt2-btn" id="rt2-search-btn">Search Trains ' + '<svg fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="16" height="16"><path d="M21 21l-4.35-4.35M17 11a6 6 0 11-12 0 6 6 0 0112 0z"/></svg>' + '</button>';
  html += '</div>';
  html += '</div>';

  html += '<div id="rt2-between-result" style="margin-bottom:40px;"></div>';

  html += '</div>';
  html += '</div>';

  app.innerHTML = html;

  initBetweenStations(app);
};

function todayIso() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
}

function initBetweenStations(app) {
  const fromInput = app.querySelector('#rt2-from');
  const toInput = app.querySelector('#rt2-to');
  const swapBtn = app.querySelector('#rt2-swap');
  const dateInput = app.querySelector('#rt2-date');
  const searchBtn = app.querySelector('#rt2-search-btn');
  const resultEl = app.querySelector('#rt2-between-result');

  if (!fromInput || !toInput || !searchBtn) return;
  const selFrom = { code: '', name: '', given: '' };
  const selTo = { code: '', name: '', given: '' };

  setupAutocomplete(fromInput, app.querySelector('#rt2-from-list'), selFrom);
  setupAutocomplete(toInput, app.querySelector('#rt2-to-list'), selTo);

  if (swapBtn) {
    swapBtn.addEventListener('click', () => {
      const fv = fromInput.value; const tv = toInput.value;
      const fc = selFrom.code; const tc = selTo.code;
      const fn = selFrom.name; const tn = selTo.name;
      fromInput.value = tv;
      toInput.value = fv;
      selFrom.code = tc; selFrom.name = tn;
      selTo.code = fc; selTo.name = fn;
    });
  }

  function doSearch() {
    const from = (selFrom.code || (fromInput.value.trim().toUpperCase().match(/[A-Z0-9]{2,6}/) || [''])[0]).toUpperCase();
    const to = (selTo.code || (toInput.value.trim().toUpperCase().match(/[A-Z0-9]{2,6}/) || [''])[0]).toUpperCase();
    if (!from || !to) {
      window.RailComponents.Toast.error('Please select valid From and To stations');
      return;
    }
    window.RailRouter.navigate('/between?from=' + from + '&to=' + to + '&date=' + (dateInput.value || todayIso()));
  }

  searchBtn.addEventListener('click', doSearch);
  [fromInput, toInput].forEach((i) => i.addEventListener('keydown', (e) => { if (e.key === 'Enter') doSearch(); }));

  const params = new URLSearchParams(window.location.hash.replace(/^#\/between\?/, ''));
  if (params.get('from') && params.get('to')) {
    loadBetweenStations(params.get('from'), params.get('to'), params.get('date') || todayIso(), resultEl);
  }
}

function setupAutocomplete(input, listEl, sel) {
  let timer = null;
  input.addEventListener('input', () => {
    clearTimeout(timer);
    const q = input.value.trim();
    const hasCode = /^[A-Z0-9]{2,6}$/.test(q) && q.length >= 2;
    const isPlainCode = input.dataset.state === 'code' && input.dataset.code === q;
    if (!q) { listEl.innerHTML = ''; listEl.style.display = 'none'; return; }
    timer = setTimeout(async () => {
      if (isPlainCode) {
        sel.code = q;
        return;
      }
      try {
        const res = await window.RailAPI.searchStations(q);
        const stations = res.stations || [];
        if (!stations.length) {
          listEl.innerHTML = '<div class="rt2-suggest-empty">No stations found</div>';
          listEl.style.display = 'block';
          return;
        }
        listEl.innerHTML = stations.slice(0, 7).map((s) =>
          '<button type="button" class="rt2-suggest-item" data-code="' + esc(s.code) + '" data-name="' + esc(s.name) + '">' +
            '<span class="nm">' + esc(s.name) + '</span>' +
            '<span class="cd">' + esc(s.code) + '</span>' +
          '</button>'
        ).join('');
        listEl.style.display = 'block';
        listEl.querySelectorAll('.rt2-suggest-item').forEach((item) => {
          item.addEventListener('click', () => {
            input.value = item.dataset.name + ' (' + item.dataset.code + ')';
            sel.code = item.dataset.code;
            sel.name = item.dataset.name;
            input.dataset.state = 'code';
            input.dataset.code = item.dataset.code;
            listEl.innerHTML = '';
            listEl.style.display = 'none';
          });
        });
      } catch (e) {
        listEl.innerHTML = '';
        listEl.style.display = 'none';
      }
    }, 220);
  });

  input.addEventListener('blur', () => {
    setTimeout(() => { listEl.innerHTML = ''; listEl.style.display = 'none'; }, 180);
  });
}

async function loadBetweenStations(from, to, date, resultEl) {
  resultEl.innerHTML =
    '<div class="rt2-skeleton" style="margin-top:8px;"></div>' +
    '<div class="rt2-loading-info"></div>';
  try {
    const data = await window.RailAPI.getBetweenStations(from, to, date);
    resultEl.innerHTML = renderBetweenTrains(data.trains || []);
  } catch (e) {
    resultEl.innerHTML = '<div class="rt2-card" style="padding:24px;text-align:center;color:#f87171;">⚠ ' + esc(e.message) + '</div>';
  }
}

function renderBetweenTrains(trains) {
  if (!trains.length) {
    return '<div class="rt2-card" style="padding:24px;text-align:center;color:#9ca3af;">No direct trains found between these stations.</div>';
  }
  let html = '';
  html += '<div class="rt2-card">';
  html += '<h3 class="rt2-map-title" style="margin-bottom:2px;">' + trains.length + ' Direct Train' + (trains.length > 1 ? 's' : '') + ' Found</h3>';
  html += '<p class="rt2-field-hint">Results between the selected stations on the chosen date.</p>';
  trains.forEach((t) => {
    const onTime = t.status === 'ontime';
    html += '<div class="rt2-between-train" onclick="window.RailRouter.navigate(\'/live?train=' + esc(t.trainNumber) + '\')">';
    html += '<div class="rt2-bt-left">';
    html += '<div class="rt2-bt-name">' + esc(t.trainName || ('Train ' + t.trainNumber)) + '</div>';
    html += '<div class="rt2-bt-meta">' + esc(t.trainNumber) + (t.type ? ' • ' + esc(t.type) : '') + '</div>';
    html += '</div>';
    html += '<div class="rt2-bt-mid">';
    html += '<span class="rt2-bt-code">' + esc(t.fromCode || t.from || '') + '</span>';
    html += '<span class="rt2-bt-times">' + esc(t.departure || '--:--') + ' → ' + esc(t.arrival || '--:--') + '</span>';
    html += '<span class="rt2-bt-code">' + esc(t.toCode || t.to || '') + '</span>';
    html += '</div>';
    html += '<span class="rt2-bt-status ' + (onTime ? 'ok' : 'warn') + '">' +
      '<span class="rt2-bt-dot"></span>' + esc(onTime ? 'On time' : (t.delayMinutes ? 'Delayed ' + t.delayMinutes + 'm' : 'On time')) + '</span>';
    html += '</div>';
  });
  html += '</div>';
  return html;
}