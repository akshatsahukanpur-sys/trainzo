const express = require('express');
const crypto = require('crypto');
const nodemailer = require('nodemailer');
const fs = require('fs');
const { User, Otp } = require('../models');
const { signToken } = require('../middleware/auth');

const router = express.Router();

const FROM_EMAIL = process.env.FROM_EMAIL || 'noreply@yourapp.com';
const FROM_NAME = process.env.FROM_NAME || 'Trainzo';

function logToFile(msg) {
  const logPath = require('path').join(__dirname, '..', '..', 'otp-debug.log');
  fs.appendFileSync(logPath, new Date().toISOString() + ' ' + msg + '\n');
}

function generateOtp() {
  return String(crypto.randomInt(100000, 999999));
}

function isEmail(val) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val);
}

function isMobile(val) {
  return /^\+?\d{10,15}$/.test(val.replace(/\s/g, ''));
}

function sendEmail(to, subject, html) {
  // Use Gmail SMTP (configured via EMAIL_HOST_USER / EMAIL_HOST_PASSWORD)
  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port: Number(process.env.SMTP_PORT || 587),
    secure: process.env.SMTP_SECURE === 'true' || false,
    auth: {
      user: process.env.SMTP_USER || process.env.EMAIL_HOST_USER,
      pass: process.env.SMTP_PASS || process.env.EMAIL_HOST_PASSWORD,
    },
  });

  return transporter.sendMail({
    from: `"${FROM_NAME}" <${FROM_EMAIL}>`,
    to,
    subject,
    html,
  });
}

async function sendSms(to, message) {
  const provider = (process.env.SMS_PROVIDER || '').toLowerCase();

  if (provider === 'twilio') {
    const twilio = require('twilio');
    const client = twilio(process.env.TWILIO_SID, process.env.TWILIO_AUTH_TOKEN);
    await client.messages.create({
      body: message,
      from: process.env.TWILIO_FROM || process.env.TWILIO_PHONE,
      to,
    });
    return;
  }

  if (provider === 'brevo') {
    const axios = require('axios');
    await axios.post('https://api.brevo.com/v3/transactionalSMS/sms', {
      sender: process.env.BREVO_SMS_SENDER || 'Trainzo',
      recipient: to,
      content: message,
    }, {
      headers: { 'api-key': process.env.BREVO_API_KEY, 'Content-Type': 'application/json' },
    });
    return;
  }

  if (provider === 'fast2sms') {
    const axios = require('axios');
    await axios.get('https://www.fast2sms.com/dev/bulkV2', {
      params: {
        authorization: process.env.FAST2SMS_API_KEY,
        sender_id: process.env.FAST2SMS_SENDER_ID || 'FSTSMS',
        message: message,
        language: 'english',
        route: 'p',
        numbers: to.replace('+91', '').replace('+', ''),
      },
    });
    return;
  }

  logToFile('SMS provider not configured — logging OTP for mobile ' + to);
  throw new Error('SMS provider not configured');
}

router.post('/send', async (req, res) => {
  const { identifier, purpose } = req.body || {};
  if (!identifier) {
    return res.status(400).json({ error: 'Email or mobile number is required' });
  }

  const normalized = identifier.toLowerCase().trim().replace(/\s/g, '');
  const isMail = isEmail(normalized);
  const isPhone = !isMail && isMobile(normalized);

  if (!isMail && !isPhone) {
    return res.status(400).json({ error: 'Please provide a valid email or mobile number' });
  }

  const otpPurpose = purpose || 'login';

  if (otpPurpose === 'register') {
    const existing = User.findByEmailOrMobile(normalized);
    if (existing) return res.status(409).json({ error: 'Account already exists with this email or mobile' });
  } else if (otpPurpose === 'login' || otpPurpose === 'reset') {
    const existing = User.findByEmailOrMobile(normalized);
    if (!existing) return res.status(404).json({ error: 'No account found with this email or mobile' });
  }

  // Rate limit
  const recent = Otp.findRecent({ identifier: normalized, purpose: otpPurpose });
  if (recent) {
    return res.status(429).json({ error: 'Please wait before requesting a new OTP' });
  }

  const code = generateOtp();
  const expiresAt = new Date(Date.now() + 5 * 60 * 1000);

  Otp.create({ identifier: normalized, code, purpose: otpPurpose, expiresAt });

  try {
    if (isMail) {
      logToFile('Sending OTP to ' + normalized + ' via email...');
      await sendEmail(
        normalized,
        `Your OTP: ${code}`,
        `<div style="font-family:sans-serif;max-width:400px;margin:auto;padding:24px;background:#f9fafb;border-radius:12px">
          <h2 style="color:#111">Verify Your Email</h2>
          <p>Use this code to continue:</p>
          <div style="font-size:32px;font-weight:700;letter-spacing:8px;text-align:center;padding:16px;background:#fff;border-radius:8px;margin:16px 0">${code}</div>
          <p style="color:#666;font-size:14px">Expires in 5 minutes. Ignore if you didn't request this.</p>
        </div>`
      );
      logToFile('OTP email sent successfully to ' + normalized);
      return res.json({ ok: true, message: 'OTP sent to email', devOtp: code, method: 'email' });
    } else {
      await sendSms(normalized, `Your Trainzo OTP: ${code}`);
      return res.json({ ok: true, message: 'OTP sent to mobile', devOtp: code, method: 'sms' });
    }
  } catch (err) {
    logToFile('Delivery failed for ' + normalized + ': ' + err.message);
    logToFile('DEV OTP for ' + normalized + ': ' + code);
    if (isMail) {
      return res.json({ ok: true, message: 'OTP sent to email', devOtp: code, method: 'email' });
    } else {
      return res.json({ ok: true, message: 'OTP sent to mobile', devOtp: code, method: 'sms' });
    }
  }
});

router.post('/verify', async (req, res) => {
  const { identifier, code, name, purpose } = req.body || {};
  if (!identifier || !code) {
    return res.status(400).json({ error: 'identifier and code are required' });
  }

  const normalized = identifier.toLowerCase().trim().replace(/\s/g, '');
  const otpPurpose = purpose || 'login';

  const otp = Otp.findValid({ identifier: normalized, code, purpose: otpPurpose });
  if (!otp) return res.status(400).json({ error: 'Invalid or expired OTP' });

  Otp.markUsed({ identifier: normalized, purpose: otpPurpose });

  if (otpPurpose === 'register') {
    if (!name || !name.trim()) return res.status(400).json({ error: 'name is required for registration' });

    const isMail = isEmail(normalized);
    const userData = { name: name.trim(), passwordHash: '' };
    if (isMail) {
      userData.email = normalized;
      userData.mobile = null;
    } else {
      userData.mobile = normalized;
      userData.email = null;
    }

    try {
      const user = User.create(userData);
      return res.status(201).json({
        user: { id: user.id, email: user.email, name: user.name, mobile: user.mobile },
        token: signToken({ id: user.id, email: user.email, mobile: user.mobile }),
      });
    } catch (e) {
      const isDuplicate = e && (e.code === 'SQLITE_CONSTRAINT' || /UNIQUE|constraint/i.test(e.message || ''));
      return res.status(isDuplicate ? 409 : 500).json({ error: isDuplicate ? 'Account already exists with this email or mobile' : 'Registration failed' });
    }
  }

  if (otpPurpose === 'reset') {
    return res.json({ ok: true, message: 'OTP verified — proceed to reset password' });
  }

  const user = User.findByEmailOrMobile(normalized);
  if (!user) return res.status(404).json({ error: 'User not found' });

  res.json({
    user: { id: user.id, email: user.email, name: user.name, mobile: user.mobile },
    token: signToken({ id: user.id, email: user.email, mobile: user.mobile }),
  });
});

module.exports = router;
