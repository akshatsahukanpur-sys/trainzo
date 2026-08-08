const http = require('http');

function req(method, path, body) {
  return new Promise((resolve) => {
    const data = body ? JSON.stringify(body) : null;
    const opts = { hostname: 'localhost', port: 4000, path, method, headers: {} };
    if (data) opts.headers['Content-Type'] = 'application/json';
    const r = http.request(opts, (res) => {
      let b = ''; res.on('data', (c) => b += c); res.on('end', () => resolve({ status: res.statusCode, body: b.slice(0, 300) }));
    });
    r.on('error', (e) => resolve({ error: e.message }));
    if (data) r.write(data);
    r.end();
  });
}

(async () => {
  console.log('GET  /health ->', await req('GET', '/health'));
  console.log('GET  /api/trains/search?q=129 ->', await req('GET', '/api/trains/search?q=129'));
  console.log('GET  /api/trains/schedule/19023 ->', await req('GET', '/api/trains/schedule/19023'));
  console.log('GET  /api/trains/live-status/12951 ->', await req('GET', '/api/trains/live-status/12951'));
  console.log('GET  /api/trains/pnr/1234567890 ->', await req('GET', '/api/trains/pnr/1234567890'));
  console.log('GET  /api/trains/between-stations?from=BCT&to=NDLS ->', await req('GET', '/api/trains/between-stations?from=BCT&to=NDLS'));
  console.log('GET  /api/stations/search?q=delhi ->', await req('GET', '/api/stations/search?q=delhi'));
})();
