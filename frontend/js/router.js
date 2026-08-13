/* ————————— Simple hash-based router ————————— */

const routes = [
  { path: '/', component: 'landing' },
  { path: '/live', component: 'liveStatus' },
  { path: '/pnr', component: 'pnr' },
  { path: '/schedule', component: 'schedule' },
  { path: '/between', component: 'betweenStations' },
  { path: '/dashboard', component: 'dashboard' },
  { path: '/login', component: 'login' },
  { path: '/signup', component: 'signup' },
  { path: '/forgot', component: 'forgot' },
  { path: '/otp', component: 'otp' }
];

const publicRoutes = ['login', 'signup', 'forgot', 'otp', 'landing', 'liveStatus', 'pnr', 'schedule', 'betweenStations'];

function matchRoute(hash) {
  const clean = (hash || window.location.hash || '/').replace(/^#/, '');
  const parts = clean.split('?');
  const path = parts[0] || '/';
  for (const route of routes) {
    if (path === route.path) return route.component;
    const params = path.match(new RegExp('^' + route.path.replace(/:\w+/g, '([^/]+)') + '$'));
    if (params) return route.component;
  }
  return 'landing';
}

function checkAuth(component) {
  if (publicRoutes.includes(component)) return true;
  const user = window.RailAPI.userStore.get();
  const token = window.RailAPI.tokenStore.get();
  return !!(user && token);
}

function requireAuth(component) {
  if (checkAuth(component)) return;
  window.location.hash = '/signup';
}

window.RailRouter = {
  current: null,
  render(component) {
    try {
      requireAuth(component);
      if (!checkAuth(component)) return;

      const app = document.getElementById('app');
      if (!app) return;

      const isAuth = ['login', 'signup', 'forgot', 'otp'].includes(component);
      app.innerHTML = '<div id="page-content"></div>';

      if (isAuth) {
        document.body.classList.add('auth-mode');
      } else {
        document.body.classList.remove('auth-mode');
      }

      this.current = component;

      const topbarEl = document.getElementById('topbar');
      if (topbarEl) {
        if (isAuth) {
          topbarEl.innerHTML = '';
          topbarEl.classList.add('hidden');
        } else {
          topbarEl.classList.remove('hidden');
          renderTopbar();
        }
      }

      const pageContent = document.getElementById('page-content');

      if (window.RailPages && window.RailPages[component]) {
        var result = window.RailPages[component](pageContent);
        // If the page returns a promise (async), handle errors
        if (result && typeof result.then === 'function') {
          result.catch(function(e) {
            console.error('Page error:', e);
            pageContent.innerHTML = '<div class="page"><p style="color:#dc2626;">Error loading page: ' + (e.message || 'Unknown error') + '</p></div>';
          });
        }
      } else {
        pageContent.innerHTML = '<div class="page"><p class="text-muted">Page not found</p></div>';
      }
    } catch (e) {
      console.error('Render error:', e);
      var app = document.getElementById('app');
      if (app) {
        app.innerHTML = '<div style="padding:40px;text-align:center;color:#dc2626;">' +
          '<h2>Page error</h2><p>' + (e.message || 'Unknown error') + '</p>' +
          '<button onclick="location.reload()" style="margin-top:16px;padding:8px 16px;background:#1e8e5c;color:#fff;border:none;border-radius:6px;cursor:pointer;">Reload</button>' +
          '</div>';
      }
    }
  },
  navigate(path) {
    if (!path.startsWith('/')) path = '/' + path;
    window.location.hash = path;
  },
  init() {
    window.addEventListener('hashchange', () => {
      const component = matchRoute(window.location.hash);
      this.render(component);
    });
    const component = matchRoute(window.location.hash);
    this.render(component);
  }
};
