const express = require('express');
const bcrypt = require('bcryptjs');
const { User } = require('../models');
const { signToken, requireAuth } = require('../middleware/auth');

const router = express.Router();

function isEmail(val) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val);
}

function isMobile(val) {
  return /^\+?\d{10,15}$/.test(val.replace(/\s/g, ''));
}

router.post('/register', async (req, res) => {
  const { name, email, mobile, password } = req.body || {};

  if (!name || !password) {
    return res.status(400).json({ error: 'name and password are required' });
  }
  if (!email && !mobile) {
    return res.status(400).json({ error: 'email or mobile is required' });
  }
  if (typeof password !== 'string' || password.length < 6) {
    return res.status(400).json({ error: 'password must be at least 6 characters' });
  }

  const userData = { name: name.trim(), passwordHash: bcrypt.hashSync(password, 10) };

  if (email) {
    userData.email = email.toLowerCase().trim();
    const existing = User.findByEmail(userData.email);
    if (existing) return res.status(409).json({ error: 'Email already registered' });
  }

  if (mobile) {
    const normMobile = mobile.replace(/\s/g, '');
    if (!isMobile(normMobile)) return res.status(400).json({ error: 'Invalid mobile number' });
    userData.mobile = normMobile;
    const existing = User.findByMobile(normMobile);
    if (existing) return res.status(409).json({ error: 'Mobile already registered' });
  }

  const user = User.create(userData);
  const payload = { id: user.id, email: user.email, mobile: user.mobile };
  res.status(201).json({ user: { id: user.id, email: user.email, name: user.name, mobile: user.mobile }, token: signToken(payload) });
});

router.post('/login', async (req, res) => {
  const { email, mobile, password } = req.body || {};

  if (!email && !mobile) {
    return res.status(400).json({ error: 'email or mobile is required' });
  }
  if (!password) {
    return res.status(400).json({ error: 'password is required' });
  }

  let user;
  if (email) {
    user = User.findByEmail(email.toLowerCase().trim());
  } else if (mobile) {
    user = User.findByMobile(mobile.replace(/\s/g, ''));
  }

  if (!user || !bcrypt.compareSync(password, user.password_hash)) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }

  const payload = { id: user.id, email: user.email, mobile: user.mobile };
  res.json({ user: { id: user.id, email: user.email, name: user.name, mobile: user.mobile }, token: signToken(payload) });
});

router.get('/me', requireAuth, async (req, res) => {
  const user = User.findById(req.user.id);
  if (!user) return res.status(404).json({ error: 'User not found' });
  res.json({ user: { id: user.id, email: user.email, name: user.name, mobile: user.mobile, created_at: user.created_at } });
});

module.exports = router;
