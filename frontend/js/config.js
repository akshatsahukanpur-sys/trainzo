/* ————————————————————————————————————————————————————————————————
   Trainzo — Frontend build configuration
   ----------------------------------------------------------------
   Set TRAINZO_API_BASE to the URL of your deployed backend.

   Examples:
     Production backend : https://trainzo-backend.up.railway.app
     Local backend      : http://localhost:4000

   The default (empty string) keeps single-origin behavior, which
   works when the backend serves the frontend from the same host.
   ———————————————————————————————————————————————————————————————— */

// Auto-detect backend URL based on current hostname
(function () {
  var hostname = window.location.hostname;
  // Production Vercel deploy — use Railway backend
  if (hostname === 'frontend-one-mocha-45.vercel.app') {
    window.TRAINZO_API_BASE = 'https://trainzo-backend-production.up.railway.app';
  }
  // Local development — backend runs on :4000
  else if (hostname === 'localhost' || hostname === '127.0.0.1') {
    window.TRAINZO_API_BASE = 'http://localhost:4000';
  }
  // Single-origin deploy (backend serves frontend)
  else {
    window.TRAINZO_API_BASE = window.location.origin;
  }
})();