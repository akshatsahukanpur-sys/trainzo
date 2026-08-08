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

  // CORS: permissive in dev, locked down to CLIENT_URL in production
  const isProd = process.env.NODE_ENV === 'production';
  const clientUrl = process.env.CLIENT_URL || 'http://localhost:3000';
  app.use(cors({
    origin: isProd ? clientUrl : true,
    credentials: true,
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
