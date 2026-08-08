/* ————————— Landing / Dashboard page ————————— */

window.RailPages = window.RailPages || {};

function esc(str) {
  const d = document.createElement('div');
  d.textContent = str === null || str === undefined ? '' : String(str);
  return d.innerHTML;
}

window.RailPages.landing = async function (app) {
  const user = window.RailAPI.userStore.get();

  let html = '';
  html += '<div class="page">';

  html += '<section class="hero-panel">';
  html += '<p class="eyebrow" style="grid-column:1/-1;text-align:center;">Rail travel made effortless</p>';
  html += '<div class="hero-copy" style="text-align:center;align-items:center;">';
  html += '<h1>Live tracks. Real-time PNR.<br>Smarter journeys.</h1>';
  html += '<p class="hero-text">Trainzo brings live status updates, route search, and reservation tracking into a single modern experience.</p>';
  html += '<div class="hero-actions">';
  html += '<button class="btn btn-signal" onclick="window.RailRouter.navigate(\'/live\')"><span>Live status</span></button>';
  html += '<button class="btn btn-ghost" onclick="window.RailRouter.navigate(\'/pnr\')"><span>Check PNR</span></button>';
  if (!user) {
    html += '<button class="btn btn-primary" onclick="window.RailRouter.navigate(\'/signup\')" style="margin-left: var(--space-2);"><span>Sign up</span></button>';
  } else {
    html += '<button class="btn btn-ghost" onclick="window.RailAPI.logout()"><span>Logout</span></button>';
  }
  html += '</div>';
  html += '</div>';

  html += '<div class="hero-panel-card glass-card">';
  html += '<div class="section-header" style="margin-bottom:var(--sp-4);"><div><div class="section-title">Welcome ' + esc(user ? (user.name || 'Traveler') : 'Traveller') + '</div><div class="section-subtitle">All your train essentials right at your fingertips.</div></div></div>';
  html += '<div class="grid grid-2" style="gap:var(--sp-3);">';
  html += '<div class="stat-card">';
  html += '<div class="stat-icon" style="background:var(--accent-soft);color:var(--accent);">';
  html += '<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7l9-5 9 5v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M7 10h10"/><path d="M7 14h10"/></svg>';
  html += '</div>';
  html += '<div class="stat-value" id="stat-journeys">10K+</div>';
  html += '<div class="stat-label">Trains in database</div>';
  html += '<div class="stat-trend up">Real-time data</div>';
  html += '</div>';
  html += '<div class="stat-card">';
  html += '<div class="stat-icon" style="background:var(--success-bg);color:var(--success);">';
  html += '<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0z"/><path d="M8 12l2 2 4-4"/></svg>';
  html += '</div>';
  html += '<div class="stat-value">87%</div>';
  html += '<div class="stat-label">On-time performance</div>';
  html += '<div class="stat-trend up">Industry average</div>';
  html += '</div>';
  html += '</div>';
  html += '</div>';
  html += '</section>';

  html += '<div class="section-header" style="margin-top:var(--sp-6);text-align:center;"><div><div class="section-title">Quick actions</div><div class="section-subtitle">Start your next journey fast.</div></div></div>';
  html += '<div class="quick-actions" style="justify-content:center;">';

  html += '<button class="quick-action-card" onclick="window.RailRouter.navigate(\'/live\')">';
  html += '<div class="card-icon" style="background:rgba(69, 113, 255, 0.14);color:var(--accent);">';
  html += '<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2C8.13 2 5 5.13 5 9c0 4.45 6 11 7 12s7-7.55 7-12c0-3.87-3.13-7-7-7z"/><circle cx="12" cy="9" r="2.5"/></svg>';
  html += '</div>';
  html += '<h3>Live status</h3><p>Track your train in real time.</p>';
  html += '</button>';

  html += '<button class="quick-action-card" onclick="window.RailRouter.navigate(\'/pnr\')">';
  html += '<div class="card-icon" style="background:rgba(44, 186, 125, 0.14);color:var(--success);">';
  html += '<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="6" width="20" height="12" rx="2"/><path d="M6 12h4m-4 4h8"/></svg>';
  html += '</div>';
  html += '<h3>PNR status</h3><p>Check reservation and seat details instantly.</p>';
  html += '</button>';

  html += '<button class="quick-action-card" onclick="window.RailRouter.navigate(\'/schedule\')">';
  html += '<div class="card-icon" style="background:rgba(238, 180, 43, 0.14);color:var(--warning);">';
  html += '<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>';
  html += '</div>';
  html += '<h3>Schedule</h3><p>Find trains and departure times.</p>';
  html += '</button>';

  html += '<button class="quick-action-card" onclick="window.RailRouter.navigate(\'/between\')">';
  html += '<div class="card-icon" style="background:rgba(72, 107, 255, 0.14);color:var(--accent);">';
  html += '<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13a7 7 0 0 0-7-7z"/><circle cx="12" cy="9" r="2.5"/></svg>';
  html += '</div>';
  html += '<h3>Routes</h3><p>Search trains between stations.</p>';
  html += '</button>';

  html += '</div>';

  html += '<div class="section-header" style="margin-top:var(--sp-6);text-align:center;"><div><div class="section-title">Popular routes</div><div class="section-subtitle">Explore the routes travelers check most.</div></div></div>';
  html += '<div class="grid grid-4" style="justify-items:center;">';
  const routes = [
    { label: 'Mumbai - Delhi', desc: 'Premium and express trains' },
    { label: 'Chennai - Bengaluru', desc: 'Daily connectivity and updates' },
    { label: 'Kolkata - Howrah', desc: 'Local and long distance routes' },
    { label: 'Hyderabad - Vijayawada', desc: 'Fast and reliable timings' }
  ];
  routes.forEach((route) => {
    html += '<div class="glass-card" style="padding:var(--sp-5);text-align:center;width:100%;">';
    html += '<div class="section-title" style="margin-bottom:var(--sp-2);justify-content:center;">' + esc(route.label) + '</div>';
    html += '<div style="color:var(--text-secondary);">' + esc(route.desc) + '</div>';
    html += '</div>';
  });
  html += '</div>';

  html += '</div>';
  app.innerHTML = html;

  // Fetch train count from backend
  fetchStats();
};

async function fetchStats() {
  try {
    const res = await window.RailAPI.searchTrains('12');
    const el = document.getElementById('stat-journeys');
    if (el) el.textContent = res.trains && res.trains.length > 0 ? res.trains.length + 'K+' : '10K+';
  } catch (e) {
    const el = document.getElementById('stat-journeys');
    if (el) el.textContent = '10K+';
  }
}