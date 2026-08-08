/* ————————— Trains Between Stations Page ————————— */

window.RailPages = window.RailPages || {};

window.RailPages.betweenStations = function (app) {
  let html = '';
  html += '<div class="page">';
  html += '<div class="page-header"><h1>Trains Between Stations</h1><p>Find trains for your route</p></div>';

  html += '<div class="glass-card" style="padding:var(--sp-5);max-width:640px;margin:0 auto var(--sp-6);">';
  html += '<div style="display:flex;gap:var(--sp-3);align-items:flex-end;flex-wrap:wrap;">';
  html += '<div style="flex:1;min-width:140px;">';
  html += '<label style="font-size:var(--text-xs);color:var(--text-muted);display:block;margin-bottom:var(--sp-1);">From</label>';
  html += '<input type="text" id="from-input" class="input" placeholder="From station" autocomplete="off">';
  html += '<div class="from-dropdown dropdown" style="display:none;"></div>';
  html += '</div>';
  html += '<button id="swap-btn" class="btn btn-ghost btn-icon" aria-label="Swap stations" style="margin-bottom:0;">⇄</button>';
  html += '<div style="flex:1;min-width:140px;">';
  html += '<label style="font-size:var(--text-xs);color:var(--text-muted);display:block;margin-bottom:var(--sp-1);">To</label>';
  html += '<input type="text" id="to-input" class="input" placeholder="To station" autocomplete="off">';
  html += '<div class="to-dropdown dropdown" style="display:none;"></div>';
  html += '</div>';
  html += '<div style="flex:1;min-width:140px;">';
  html += '<label style="font-size:var(--text-xs);color:var(--text-muted);display:block;margin-bottom:var(--sp-1);">Date</label>';
  html += '<input type="date" id="date-input" class="input" value="' + new Date().toISOString().slice(0, 10) + '">';
  html += '</div>';
  html += '</div>';
  html += '<button id="search-btn" class="btn btn-primary w-full" style="margin-top:var(--sp-4);">Search Trains</button>';
  html += '</div>';

  html += '<div class="between-result" style="max-width:800px;margin:0 auto;"></div>';
  html += '</div>';

  app.innerHTML = html;

  const fromInput = app.querySelector('#from-input');
  const toInput = app.querySelector('#to-input');
  const dateInput = app.querySelector('#date-input');
  const searchBtn = app.querySelector('#search-btn');
  const swapBtn = app.querySelector('#swap-btn');
  const resultEl = app.querySelector('.between-result');

  function attachAutocomplete(input, dropdown) {
    let debounce;
    input.addEventListener('input', () => {
      const q = input.value.trim();
      dropdown.innerHTML = '';
      if (!q) { dropdown.style.display = 'none'; return; }
      clearTimeout(debounce);
      debounce = setTimeout(() => {
        window.RailAPI.searchStations(q).then((data) => {
          const stations = data.stations || [];
          if (stations.length === 0) { dropdown.style.display = 'none'; return; }
          dropdown.innerHTML = stations.slice(0, 5).map((s) =>
            '<div class="dropdown-item" data-value="' + esc(s.code) + '">' + esc(s.name) + ' (' + esc(s.code) + ')</div>'
          ).join('');
          dropdown.style.display = 'block';
        });
      }, 200);
    });
    dropdown.addEventListener('click', (e) => {
      const item = e.target.closest('.dropdown-item');
      if (item) { input.value = item.dataset.value; dropdown.style.display = 'none'; }
    });
    document.addEventListener('click', (e) => {
      if (!dropdown.contains(e.target) && e.target !== input) dropdown.style.display = 'none';
    });
  }

  attachAutocomplete(fromInput, app.querySelector('.from-dropdown'));
  attachAutocomplete(toInput, app.querySelector('.to-dropdown'));

  swapBtn.addEventListener('click', () => {
    const tmp = fromInput.value;
    fromInput.value = toInput.value;
    toInput.value = tmp;
  });

  searchBtn.addEventListener('click', () => {
    const from = fromInput.value.trim();
    const to = toInput.value.trim();
    const date = dateInput.value;
    if (!from || !to) { window.RailComponents.Toast.error('Please enter both stations'); return; }
    window.RailAPI.addHistory(from + ' → ' + to, 'between').catch(() => {});
    loadBetween(from, to, date, resultEl);
  });
};

async function loadBetween(from, to, date, resultEl) {
  resultEl.innerHTML = '<div class="skeleton" style="height:120px;margin-bottom:var(--sp-3);"></div><div class="skeleton" style="height:120px;margin-bottom:var(--sp-3);"></div><div class="skeleton" style="height:120px;"></div>';
  try {
    const data = await window.RailAPI.getBetweenStations(from, to, date);
    const trains = data.trains || [];

    if (trains.length === 0) {
      resultEl.innerHTML = '<div class="glass-card" style="padding:var(--sp-6);text-align:center;color:var(--text-muted);">No trains found between these stations.</div>';
      return;
    }

    resultEl.innerHTML = window.RailComponents.TrainCardList.render(trains, (t) => '/live?train=' + t.trainNumber);
  } catch (e) {
    resultEl.innerHTML = '<div class="glass-card" style="padding:var(--sp-5);text-align:center;color:var(--danger);">⚠ ' + esc(e.message) + '</div>';
  }
}
