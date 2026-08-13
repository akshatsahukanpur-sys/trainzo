/* ————————— Shared Component Builders (Dark Theme) ————————— */

const Toast = {
  show(message, type = 'info', duration = 3000) {
    const container = document.getElementById('toast-container');
    if (!container) return;
    const toast = document.createElement('div');
    toast.className = 'toast toast-' + type;
    const icons = { success: '✓', error: '✕', info: 'ℹ' };
    toast.innerHTML = '<span style="margin-right:var(--sp-2);font-weight:var(--weight-bold);">' + (icons[type] || icons.info) + '</span>' + message;
    Object.assign(toast.style, {
      background: type === 'error' ? 'var(--danger-bg)' : type === 'success' ? 'var(--success-bg)' : 'var(--bg-card-solid)',
      color: type === 'error' ? 'var(--danger)' : type === 'success' ? 'var(--success)' : 'var(--text-primary)',
      border: '1px solid ' + (type === 'error' ? 'var(--danger)' : type === 'success' ? 'var(--success)' : 'var(--border-default)'),
      borderRadius: 'var(--r-md)', padding: 'var(--sp-3) var(--sp-4)',
      boxShadow: 'var(--shadow-lg)', fontSize: 'var(--text-sm)', fontWeight: 'var(--weight-medium)',
      display: 'flex', alignItems: 'center',
      opacity: '0', transition: 'opacity var(--dur-fast) var(--ease)'
    });
    container.appendChild(toast);
    requestAnimationFrame(() => { toast.style.opacity = '1'; });
    setTimeout(() => {
      toast.style.opacity = '0';
      toast.addEventListener('transitionend', () => toast.remove());
    }, duration);
  },
  error(msg) { Toast.show(msg, 'error'); },
  success(msg) { Toast.show(msg, 'success'); },
  info(msg) { Toast.show(msg, 'info'); }
};

if (typeof window.esc !== 'function') {
  window.esc = function(str) {
    const d = document.createElement('div');
    d.textContent = str === null || str === undefined ? '' : String(str);
    return d.innerHTML;
  };
}
var esc = window.esc;

function formatTime(str) { return str || '-'; }

function renderStatusBadge(status, statusText) {
  const cls = { ontime: 'badge-success', minor: 'badge-warning', major: 'badge-danger', neutral: 'badge-neutral' }[status] || 'badge-neutral';
  const icons = { ontime: '✓', minor: '◷', major: '✕', neutral: '–' };
  const labels = { ontime: 'On time', minor: statusText || 'Minor delay', major: statusText || 'Major delay', neutral: statusText || 'Unknown' };
  return '<span class="badge ' + cls + '"><span style="margin-right:4px;">' + (icons[status] || icons.neutral) + '</span> ' + esc(labels[status]) + '</span>';
}

function el(tag, attrs, children) {
  const node = document.createElement(tag);
  for (const k in attrs) {
    if (k === 'class') node.className = attrs[k];
    else if (k === 'html') node.innerHTML = attrs[k];
    else if (k === 'text') node.textContent = attrs[k];
    else if (attrs[k] !== null && attrs[k] !== undefined) node.setAttribute(k, attrs[k]);
  }
  if (children) {
    if (typeof children === 'string') node.innerHTML += children;
    else if (Array.isArray(children)) children.forEach((c) => { if (c) node.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
    else if (children.nodeType) node.appendChild(children);
  }
  return node;
}

const SmartSearchBar = {
  create(opts) {
    const onSearch = opts.onSearch || function () {};
    let iconMode = opts.iconMode || 'search';
    const wrap = el('div', { class: 'search-bar' });
    const icon = el('span', { html: this.iconHtml(iconMode), 'aria-hidden': 'true', style: 'display:flex;color:var(--text-muted);' });
    const input = el('input', { type: 'text', placeholder: opts.placeholder || 'Search trains, PNR, stations...', 'aria-label': 'Search', autocomplete: 'off' });
    wrap.appendChild(icon); wrap.appendChild(input);

    let debounce;
    input.addEventListener('input', (e) => {
      const val = e.target.value.trim();
      const newMode = this.detectMode(val);
      if (newMode !== iconMode) { iconMode = newMode; icon.innerHTML = this.iconHtml(newMode); }
      clearTimeout(debounce);
      debounce = setTimeout(() => this.fetchSuggestions(val, opts, (sugs) => this.showDropdown(wrap, sugs, input, opts)), 250);
    });
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { clearTimeout(debounce); this.hideDropdown(); const val = e.target.value.trim(); if (val) onSearch(val, this.detectMode(val)); }
      else if (e.key === 'Escape') this.hideDropdown();
    });
    document.addEventListener('click', (e) => { if (!wrap.contains(e.target)) this.hideDropdown(); });
    return wrap;
  },
  detectMode(val) {
    if (/^\d{10}$/.test(val)) return 'pnr';
    if (/^\d{5}$/.test(val)) return 'train';
    return 'search';
  },
  iconHtml(mode) {
    const icons = {
      search: '<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>',
      pnr: '<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="6" width="20" height="12" rx="2"/><path d="M6 12h4m-4 4h8"/></svg>',
      train: '<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="3" width="16" height="14" rx="2"/><path d="M4 11h16"/><path d="M8 15v2"/><path d="M16 15v2"/></svg>',
      station: '<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13a7 7 0 0 0-7-7z"/><circle cx="12" cy="9" r="2.5"/></svg>'
    };
    return icons[mode] || icons.search;
  },
  currentDropdown: null,
  async fetchSuggestions(val, opts, callback) {
    if (!val || val.length < 1) { callback([]); return; }
    try {
      if (/^\d{10}$/.test(val)) { callback([{ type: 'pnr', label: 'PNR: ' + val, value: val }]); return; }
      if (/^\d{5}$/.test(val)) { callback([{ type: 'train', label: val, value: val }]); return; }
      let sugs = [];
      if (val.length >= 2) {
        const [trainData, stationData] = await Promise.all([
          window.RailAPI.searchTrains(val), window.RailAPI.searchStations(val)
        ]);
        sugs = (trainData.trains || []).slice(0, 4).map((t) => ({ type: 'train', label: t.trainNumber + ' - ' + t.trainName, value: t.trainNumber }));
        sugs = sugs.concat((stationData.stations || []).slice(0, 3).map((s) => ({ type: 'station', label: s.name + ' (' + s.code + ')', value: s.code })));
      }
      callback(sugs);
    } catch (e) { callback([]); }
  },
  showDropdown(wrap, suggestions, input, opts) {
    this.hideDropdown();
    if (!suggestions || suggestions.length === 0) return;
    const dropdown = el('div', { class: 'dropdown' });
    suggestions.forEach((s) => {
      const item = el('div', { class: 'dropdown-item', html: '<strong>' + esc(s.label.split(' - ')[0]) + '</strong> ' + esc(s.label.includes(' - ') ? s.label.split(' - ')[1] : '') });
      item.addEventListener('click', (e) => { e.stopPropagation(); input.value = s.value; this.hideDropdown(); window.RailAPI.addHistory(s.value, s.type).catch(() => {}); opts.onSearch(s.value, s.type); });
      dropdown.appendChild(item);
    });
    if (input.parentNode) input.parentNode.insertBefore(dropdown, input.nextSibling);
    this.currentDropdown = dropdown;
  },
  hideDropdown() {
    if (this.currentDropdown && this.currentDropdown.parentNode) this.currentDropdown.parentNode.removeChild(this.currentDropdown);
    this.currentDropdown = null;
  }
};

const LiveTimeline = {
  render(live) {
    const route = live.route || [];
    if (!route || route.length === 0) return '<div class="timeline"><p style="color:var(--text-muted);">No route data</p></div>';
    const dots = route.map((stop) => {
      const cls = stop.status === 'done' ? 'done' : (stop.status === 'here' ? 'current' : '');
      return '<div class="dot ' + cls + '"></div>';
    }).join('');
    let html = '<div class="timeline">';
    html += '<div class="track">' + dots + '</div>';
    html += '</div>';
    return html;
  }
};

const TrainCardList = {
  render(trains, onCardClick) {
    if (!trains || trains.length === 0) return '<div style="text-align:center;padding:var(--sp-6);color:var(--text-muted);">No trains found for this route.</div>';
    return trains.map((t) => {
      const badge = renderStatusBadge(t.status || 'neutral', t.statusText || t.status_text);
      const trainNumber = t.trainNumber || t.train_number || '';
      const trainName = t.trainName || t.train_name || '';
      const departure = t.departure || t.dep || '--:--';
      const arrival = t.arrival || t.arr || '--:--';
      return '<div class="train-card" onclick="' + (onCardClick ? 'window.app.go(\'' + onCardClick(t) + '\')' : '') + '">' +
        '<div><div style="font-size:var(--text-md);font-weight:var(--weight-semibold);color:var(--text-primary);">' + esc(formatTime(departure)) + ' → ' + esc(formatTime(arrival)) + '</div>' +
        '<div style="font-size:var(--text-sm);color:var(--text-muted);">' + esc(trainNumber) + ' · ' + esc(trainName) + '</div></div>' +
        '<div style="text-align:right;">' + badge + '</div>'
      '</div>';
    }).join('') + '<div style="margin-top:var(--sp-3);font-size:var(--text-xs);color:var(--text-muted);">Seat availability not available — <a href="https://www.irctc.co.in" target="_blank" style="color:var(--accent);">check IRCTC</a></div>';
  }
};

const AuthForm = { render: () => {} };

window.RailComponents = { Toast, SmartSearchBar, LiveTimeline, TrainCardList, el, esc, formatTime, renderStatusBadge };
