const http = require('http');

const body = JSON.stringify({ email: 'akshatsahukanpur@gmail.com', purpose: 'register' });

const req = http.request({
  hostname: 'localhost',
  port: 4000,
  path: '/api/otp/send',
  method: 'POST',
  headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(body) }
}, (res) => {
  let data = '';
  res.on('data', (chunk) => data += chunk);
  res.on('end', () => console.log('Status:', res.statusCode, '\nBody:', data));
});

req.on('error', (e) => console.error('Error:', e.message));
req.write(body);
req.end();
