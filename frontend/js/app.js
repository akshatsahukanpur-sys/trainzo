/* ————————— Trainzo App Entry: Stitch glass-nav chrome + Init ————————— */

function esc(str) {
  const d = document.createElement('div');
  d.textContent = str === null || str === undefined ? '' : String(str);
  return d.innerHTML;
}

/* --- Theme --- */
function getTheme() { try { return localStorage.getItem('trainzo-theme') || 'dark'; } catch { return 'dark'; } }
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

const NAV_ITEMS = [
  { label: 'PNR Status', path: '/pnr', page: 'pnr' },
  { label: 'Schedule', path: '/schedule', page: 'schedule' },
  { label: 'Routes', path: '/between', page: 'betweenStations' },
  { label: 'Live Status', path: '/live', page: 'liveStatus' },
  { label: 'Dashboard', path: '/dashboard', page: 'dashboard' }
];

const SUN_ICON =
  '<svg class="nav-ico" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" stroke-linecap="round" stroke-linejoin="round" stroke-width="2"></path></svg>';
const BURGER_ICON =
  '<svg class="nav-ico" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M4 6h16M4 12h16M4 18h16" stroke-linecap="round" stroke-linejoin="round" stroke-width="2"></path></svg>';

const LOGO = 'css/logo.png';

function glassNavLogo() {
  return '<img src="' + LOGO + '" alt="Trainzo">';
}

function trainLogoMark() {
  return '<svg class="nav-mark" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" stroke-linecap="round" stroke-linejoin="round" stroke-width="2"></path></svg>';
}

function renderTopbar() {
  const topbarEl = document.getElementById('topbar');
  if (!topbarEl) return;
  topbarEl.classList.add('topbar');

  const current = window.RailRouter.current || 'landing';

  const navHtml = NAV_ITEMS.map(function (item) {
    const active = current === item.page ? ' class="nav-link is-active"' : ' class="nav-link"';
    return '<a' + active + ' onclick="window.RailRouter.navigate(\'' + item.path + '\');return false;" href="#' + item.path + '">' + item.label + '</a>';
  }).join('');

  topbarEl.innerHTML =
    '<header class="gnav">' +
      '<div class="gnav-inner">' +
        '<a class="gnav-logo" onclick="window.RailRouter.navigate(\'/\');return false;" href="#/">' + glassNavLogo() + '</a>' +
        '<nav class="gnav-nav">' + navHtml + '</nav>' +
        '<div class="gnav-actions">' +
          '<a class="gnav-login" onclick="window.RailRouter.navigate(\'/login\');return false;" href="#/login">Login</a>' +
          '<a class="gnav-signup" onclick="window.RailRouter.navigate(\'/signup\');return false;" href="#/signup">Sign Up</a>' +
        '</div>' +
        '<button class="gnav-burger" id="gnav-burger" type="button" aria-label="Menu">' + BURGER_ICON + '</button>' +
      '</div>' +
      '<div class="gnav-mobile" id="gnav-mobile">' +
        navHtml +
        '<div class="gnav-mobile-auth">' +
          '<a class="gnav-login" onclick="window.RailRouter.navigate(\'/login\');return false;" href="#/login">Login</a>' +
          '<a class="gnav-signup" onclick="window.RailRouter.navigate(\'/signup\');return false;" href="#/signup">Sign Up</a>' +
        '</div>' +
      '</div>' +
    '</header>';

  const burger = document.getElementById('gnav-burger');
  const mobile = document.getElementById('gnav-mobile');
  if (burger && mobile) {
    burger.addEventListener('click', () => {
      const open = mobile.classList.toggle('is-open');
      burger.innerHTML = open
        ? '<svg class="nav-ico" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18" stroke-linecap="round" stroke-linejoin="round" stroke-width="2"></path></svg>'
        : BURGER_ICON;
    });
  }
}

function renderFooter() {
  const footerEl = document.getElementById('site-footer-container');
  if (!footerEl) return;

  const links = [
    { label: 'Home', path: '/' },
    { label: 'PNR Status', path: '/pnr' },
    { label: 'Schedule', path: '/schedule' },
    { label: 'Routes', path: '/between' },
    { label: 'Live Status', path: '/live' }
  ];

  footerEl.innerHTML =
    '<footer class="gnav-footer">' +
      '<div class="gnav-footer-inner">' +
        '<div class="gnav-footer-logo">' +
          '<span class="gnav-footer-mark">' + glassNavLogo() + '</span>' +
          '<span class="gnav-footer-brand">Trainzo</span>' +
        '</div>' +
        '<nav class="gnav-footer-nav">' +
          links.map(function (l) {
            return '<a onclick="window.RailRouter.navigate(\'' + l.path + '\');return false;" href="#' + l.path + '">' + l.label + '</a>';
          }).join('') +
        '</nav>' +
        '<div class="gnav-footer-legal">' +
          '<a href="#" onclick="return false;">Privacy</a><a href="#" onclick="return false;">Terms</a>' +
          '<span>© ' + new Date().getFullYear() + ' Trainzo</span>' +
        '</div>' +
      '</div>' +
    '</footer>';
}

function initApp() {
  try {
    applyTheme();
    window.app = { go(path) { window.RailRouter.navigate(path); } };
    window.RailRouter.init();
    renderFooter();
  } catch (e) {
    console.error('Init error:', e);
    var app = document.getElementById('app');
    if (app) {
      app.innerHTML = '<div style="padding:40px;text-align:center;color:#dc2626;">' +
        '<h2>Loading error</h2><p>' + (e.message || 'Unknown error') + '</p>' +
        '<button onclick="location.reload()" style="margin-top:16px;padding:8px 16px;background:#e05200;color:#fff;border:none;border-radius:6px;cursor:pointer;">Reload</button>' +
        '</div>';
    }
  }
}

if (document.readyState === 'loading') {
  window.addEventListener('DOMContentLoaded', initApp);
} else {
  initApp();
}