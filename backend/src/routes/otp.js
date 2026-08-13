const express = require('express');
const crypto = require('crypto');
const axios = require('axios');
const fs = require('fs');
const { User, Otp } = require('../models');
const { signToken } = require('../middleware/auth');

const router = express.Router();

// Always default From to the authenticated sender so delivery is accepted.
const FROM_EMAIL = process.env.FROM_EMAIL || process.env.BREVO_SENDER_EMAIL || process.env.SMTP_USER || process.env.EMAIL_HOST_USER || 'noreply@yourapp.com';
const FROM_NAME = process.env.FROM_NAME || 'Trainzo';

function logToFile(msg) {
  try {
    const logPath = require('path').join(__dirname, '..', '..', 'otp-debug.log');
    fs.appendFileSync(logPath, new Date().toISOString() + ' ' + msg + '\n');
  } catch (e) {}
  console.log('[OTP] ' + msg);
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

async function sendEmail(to, subject, html) {
  const brevoKey = process.env.BREVO_API_KEY;
  const errors = [];

  // Preferred: Brevo transactional email HTTPS API (works on Railway,
  // which blocks SMTP ports on Hobby plans). Requires BREVO_API_KEY.
  if (brevoKey) {
    try {
      const r = await axios.post('https://api.brevo.com/v3/smtp/email', {
        sender: { name: FROM_NAME, email: FROM_EMAIL },
        to: [{ email: to }],
        subject,
        htmlContent: html,
      }, {
        headers: {
          'api-key': brevoKey,
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        timeout: 15000,
      });
      if (r.data && r.data.messageId) logToFile('Brevo messageId=' + r.data.messageId);
      return { provider: 'brevo', data: r.data };
    } catch (e) {
      const detail = e.response && e.response.data
        ? (e.response.data.message || JSON.stringify(e.response.data)) : (e.message || String(e));
      errors.push('Brevo: ' + detail);
      logToFile('Brevo delivery failed for ' + to + ': ' + detail);
      if (e.response && e.response.status === 401 && /IP/i.test(detail)) {
        logToFile('HINT: add the current Railway IP to https://app.brevo.com/security/authorised_ips or disable IP restriction.');
      }
    }
  }

  // Fallback: Gmail SMTP.
  try {
    const nodemailer = require('nodemailer');
    const smtpUser = process.env.SMTP_USER || process.env.EMAIL_HOST_USER;
    const smtpPass = process.env.SMTP_PASS || process.env.EMAIL_HOST_PASSWORD;
    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST || 'smtp.gmail.com',
      port: Number(process.env.SMTP_PORT || 587),
      secure: process.env.SMTP_SECURE === 'true' || false,
      auth: smtpUser ? { user: smtpUser, pass: smtpPass } : undefined,
      connectionTimeout: 20000,
      greetingTimeout: 20000,
      socketTimeout: 45000,
    });

    const res = await transporter.sendMail({
      from: `"${FROM_NAME}" <${FROM_EMAIL}>`,
      to,
      subject,
      html,
    });
    logToFile('SMTP messageId=' + (res && res.messageId ? res.messageId : 'n/a'));
    return { provider: 'smtp', data: res };
  } catch (e) {
    errors.push('SMTP: ' + (e.message || String(e)));
    logToFile('SMTP delivery failed for ' + to + ': ' + (e.message || String(e)));
  }

  throw new Error('Email delivery failed: ' + (errors.join(' | ') || 'unknown error'));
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

  const isProd = process.env.NODE_ENV === 'production';
  // Deliver the OTP and report the real outcome so the client never sees a
  // false "sent" — critical when Brevo blocks the egress IP or SMTP is closed.
  let deliveryError = null;
  try {
    if (isMail) {
      logToFile('Sending OTP to ' + normalized + ' via email...');
      const result = await sendEmail(
        normalized,
        `Your OTP: ${code}`,
        `<div style="font-family:sans-serif;max-width:400px;margin:auto;padding:24px;background:#f9fafb;border-radius:12px">
          <h2 style="color:#111">Verify Your Email</h2>
          <p>Use this code to continue:</p>
          <div style="font-size:32px;font-weight:700;letter-spacing:8px;text-align:center;padding:16px;background:#fff;border-radius:8px;margin:16px 0">${code}</div>
          <p style="color:#666;font-size:14px">Expires in 5 minutes. Ignore if you didn't request this.</p>
        </div>`
      );
      logToFile('OTP email sent successfully to ' + normalized + ' via ' + (result && result.provider ? result.provider : 'email'));
    } else {
      await sendSms(normalized, `Your Trainzo OTP: ${code}`);
    }
  } catch (err) {
    deliveryError = err && err.message ? err.message : String(err);
    logToFile('Delivery failed for ' + normalized + ': ' + deliveryError);
    if (!isProd) logToFile('DEV OTP for ' + normalized + ': ' + code);
  }

  if (deliveryError) {
    return res.status(502).json({
      error: 'Could not deliver the OTP right now. Please try again in a minute.',
      detail: isProd ? undefined : deliveryError,
    });
  }

  return res.json({
    ok: true,
    message: isMail ? 'OTP sent to email' : 'OTP sent to mobile',
    ...(isProd ? {} : { devOtp: code }),
    method: isMail ? 'email' : 'sms',
  });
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
