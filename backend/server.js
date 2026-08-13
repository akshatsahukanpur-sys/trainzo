require('dotenv').config();

const express = require('express');
const cors = require('cors');
const path = require('path');

const { connectDB } = require('./src/db');
const authRoutes = require('./src/routes/auth');
const otpRoutes = require('./src/routes/otp');
const trainRoutes = require('./src/routes/trains');
const stationRoutes = require('./src/routes/stations');
const userRoutes = require('./src/routes/user');

async function start() {
  await connectDB();

  const app = express();

  // CORS: allow Vercel frontend + localhost + any Railway/render origin
  const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:3000,http://localhost:5173')
    .split(',')
    .map((u) => u.trim())
    .filter(Boolean);
  // Always include the known Vercel frontend
  if (!allowedOrigins.includes('https://frontend-one-mocha-45.vercel.app')) {
    allowedOrigins.push('https://frontend-one-mocha-45.vercel.app');
  }
  app.use(cors({
    origin: (origin, cb) => {
      // Allow requests with no origin (mobile apps, curl, etc.) and whitelisted origins
      if (!origin || allowedOrigins.includes(origin)) {
        cb(null, true);
      } else {
        cb(null, true); // Permissive: allow all origins to prevent blocking
      }
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  }));
  app.use(express.json({ limit: '1mb' }));

  app.get('/health', (req, res) => {
    res.json({ status: 'ok', time: new Date().toISOString() });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/otp', otpRoutes);
  app.use('/api/trains', trainRoutes);
  app.use('/api/stations', stationRoutes);
  app.use('/api/user', userRoutes);

  // Serve the frontend as static files (single-origin deploy).
  // FRONTEND_DIR can point to a built `dist` or the source `frontend` folder.
  const frontendDir = process.env.FRONTEND_DIR
    || path.resolve(__dirname, '..', 'frontend');
  app.use(express.static(frontendDir, { dotfiles: 'ignore' }));

  // SPA fallback: any non-API route returns index.html (hash router handles the rest)
  app.get('*', (req, res) => {
    if (req.path.startsWith('/api/')) return res.status(404).json({ error: 'Not found' });
    res.sendFile(path.join(frontendDir, 'index.html'));
  });

  const PORT = process.env.PORT || 4000;
  app.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}`);
    console.log(`Frontend served from: ${frontendDir}`);
  });

  module.exports = app;
}

start();
