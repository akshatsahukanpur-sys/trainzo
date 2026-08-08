/* ————————— Trainzo App Entry: Sidebar + Topbar + Init ————————— */

function esc(str) {
  const d = document.createElement('div');
  d.textContent = str === null || str === undefined ? '' : String(str);
  return d.innerHTML;
}

/* --- Theme --- */
function getTheme() { try { return localStorage.getItem('trainzo-theme') || 'light'; } catch { return 'light'; } }
function setTheme(theme) {
  try { localStorage.setItem('trainzo-theme', theme); } catch {}
  document.documentElement.setAttribute('data-theme', theme);
}
function toggleTheme() {
  const next = getTheme() === 'dark' ? 'light' : 'dark';
  setTheme(next);
  return next;
}
function applyTheme() { setTheme(getTheme()); }

function renderSidebar() {
  const current = window.RailRouter.current || 'landing';
  const user = window.RailAPI.userStore.get();

  const navItems = [
    { page: 'landing', label: 'Home', icon: '<path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/>' },
    { page: 'liveStatus', label: 'Live Status', icon: '<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>' },
    { page: 'pnr', label: 'PNR', icon: '<rect x="2" y="6" width="20" height="12" rx="2"/><path d="M6 12h4m-4 4h8"/>' },
    { page: 'schedule', label: 'Schedule', icon: '<rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>' },
    { page: 'betweenStations', label: 'Routes', icon: '<path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13a7 7 0 0 0-7-7z"/><circle cx="12" cy="9" r="2.5"/>' },
  ];

  if (user) {
    navItems.push({ page: 'dashboard', label: 'Dashboard', icon: '<rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/>' });
  }

  let navHtml = '';
  navItems.forEach((item) => {
    const active = current === item.page ? ' active' : '';
    navHtml += '<button class="sidebar-nav-item' + active + '" onclick="window.RailRouter.navigate(\'/' + (item.page === 'landing' ? '' : item.page === 'liveStatus' ? 'live' : item.page === 'pnr' ? 'pnr' : item.page === 'schedule' ? 'schedule' : item.page === 'betweenStations' ? 'between' : 'dashboard') + '\')">' +
      '<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + item.icon + '</svg>' +
      '<span>' + item.label + '</span>' +
    '</button>';
  });

  const theme = getTheme();
  const sunIcon = '<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg>';
  const moonIcon = '<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>';

  const html = '<div class="sidebar">' +
     '<div class="sidebar-logo"><img src="css/image.png" alt="Trainzo"><span>Trainzo</span></div>' +
    '<nav class="sidebar-nav">' + navHtml + '</nav>' +
    '<div class="sidebar-footer">' +
      '<button class="sidebar-nav-item theme-toggle" id="theme-toggle" title="Toggle light/dark mode">' +
        '<span class="theme-icon">' + (theme === 'dark' ? moonIcon : sunIcon) + '</span>' +
        '<span>' + (theme === 'dark' ? 'Dark mode' : 'Light mode') + '</span>' +
      '</button>' +
      (user
        ? '<button class="sidebar-nav-item" onclick="window.RailAPI.tokenStore.clear();window.RailAPI.userStore.set(null);window.RailRouter.navigate(\'/\')">' +
          '<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>' +
          '<span>Log out</span></button>'
        : '<button class="sidebar-nav-item" onclick="window.RailRouter.navigate(\'/login\')">' +
          '<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1 2 2h-4"/><polyline points="10 17 15 12 10 7"/><line x1="15" y1="12" x2="3" y2="12"/></svg>' +
          '<span>Log in</span></button>') +
    '</div>' +
  '</div>';

  const container = document.getElementById('sidebar-container');
  if (container) {
    container.innerHTML = html;
    const btn = container.querySelector('#theme-toggle');
    if (btn) btn.addEventListener('click', () => {
      const next = toggleTheme();
      const iconSpan = btn.querySelector('.theme-icon');
      const labelSpan = btn.querySelector('span:not(.theme-icon)');
      const sunIcon = '<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg>';
      const moonIcon = '<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>';
      if (iconSpan) iconSpan.innerHTML = next === 'dark' ? moonIcon : sunIcon;
      if (labelSpan) labelSpan.textContent = next === 'dark' ? 'Dark mode' : 'Light mode';
    });
  }
}

function renderTopbar() {
  const user = window.RailAPI.userStore.get();
  const topbarEl = document.getElementById('topbar');
  if (!topbarEl) return;
  topbarEl.classList.add('topbar');

  const active = (page) => window.RailRouter.current === page ? ' active' : '';

  topbarEl.innerHTML = '<div class="topbar-inner">' +
    '<div class="brand-row">' +
       '<div class="brand-logo-wrap"><img src="css/image.png" alt="Trainzo"></div>' +
      '<div class="brand-copy"><div class="brand-name">Trainzo</div><div class="brand-tag">Smarter railway journeys</div></div>' +
    '</div>' +
    '<div class="nav-wrap">' +
      '<button class="topnav-link' + active('landing') + '" onclick="window.RailRouter.navigate(\'/\')">Home</button>' +
      '<button class="topnav-link' + active('liveStatus') + '" onclick="window.RailRouter.navigate(\'/live\')">Live</button>' +
      '<button class="topnav-link' + active('pnr') + '" onclick="window.RailRouter.navigate(\'/pnr\')">PNR</button>' +
      '<button class="topnav-link' + active('schedule') + '" onclick="window.RailRouter.navigate(\'/schedule\')">Schedule</button>' +
      '<button class="topnav-link' + active('betweenStations') + '" onclick="window.RailRouter.navigate(\'/between\')">Routes</button>' +
    '</div>' +
    '<div class="topbar-actions">' +
      '<div class="topbar-search">' +
        '<input id="global-search" type="search" placeholder="Search train number, PNR or station" autocomplete="off">' +
        '<button id="global-search-btn" class="btn btn-primary" type="button">Search</button>' +
      '</div>' +
      '<button class="btn btn-ghost" id="theme-toggle-button" type="button">' + (getTheme() === 'dark' ? 'Light Mode' : 'Dark Mode') + '</button>' +
      (user ? '<button class="btn btn-primary" onclick="window.RailRouter.navigate(\'/dashboard\')">' + esc(user.name ? user.name.split(' ')[0] : (user.email || user.mobile || 'Account')) + '</button>' : '<button class="btn btn-primary" onclick="window.RailRouter.navigate(\'/login\')">Login</button>') +
    '</div>' +
  '</div>';

  const searchInput = document.getElementById('global-search');
  const searchButton = document.getElementById('global-search-btn');
  function handleSearch() {
    const value = searchInput ? searchInput.value.trim() : '';
    if (!value) return;
    if (/^\d{10}$/.test(value)) window.RailRouter.navigate('/pnr?pnr=' + value);
    else if (/^\d{5}$/.test(value)) window.RailRouter.navigate('/live?train=' + value);
    else window.RailRouter.navigate('/');
  }

  if (searchButton) searchButton.addEventListener('click', handleSearch);
  if (searchInput) searchInput.addEventListener('keydown', (event) => { if (event.key === 'Enter') handleSearch(); });

  const themeButton = document.getElementById('theme-toggle-button');
  if (themeButton) themeButton.addEventListener('click', () => {
    const next = toggleTheme();
    themeButton.textContent = next === 'dark' ? 'Light Mode' : 'Dark Mode';
  });
}

function initApp() {
  applyTheme();
  window.app = { go(path) { window.RailRouter.navigate(path); } };
  window.RailRouter.init();
  renderSidebar();
}

window.addEventListener('DOMContentLoaded', initApp);
window.addEventListener('hashchange', () => {
  renderSidebar();
});
