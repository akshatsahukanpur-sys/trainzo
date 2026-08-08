/* ————————— Auth pages ————————— */
window.RailPages = window.RailPages || {};

const authState = { identifier: '', name: '', purpose: '', devOtp: '' };

function esc(str) {
  const d = document.createElement('div');
  d.textContent = str === null || str === undefined ? '' : String(str);
  return d.innerHTML;
}

function isEmail(val) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val);
}

function isMobile(val) {
  return /^\+?\d{10,15}$/.test(val.replace(/\s/g, ''));
}

function showAuthPage(app, title, subtitle, fields, buttonText, footerHtml, onSubmit) {
  app.innerHTML =
    '<div class="auth-shell">' +
      '<div class="auth-panel">' +
        '<div class="auth-hero">' +
          '<img src="css/image.png" alt="Trainzo" class="auth-logo">' +
          '<div>' +
            '<h1>' + esc(title) + '</h1>' +
            '<p>' + esc(subtitle) + '</p>' +
          '</div>' +
        '</div>' +
        '<div class="auth-content">' +
          '<form class="auth-form" id="auth-form">' +
            '<div class="glass-card auth-card-inner">' + fields +
              '<button type="submit" class="btn btn-primary w-full auth-submit">' + esc(buttonText) + '</button>' +
            '</div>' +
            (footerHtml || '') +
          '</form>' +
        '</div>' +
      '</div>' +
    '</div>';

  document.getElementById('auth-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const form = e.target;
    const data = {};
    if (form.name) data.name = form.name.value.trim();
    if (form.identifier) data.identifier = form.identifier.value.trim();
    await onSubmit(data);
  });
}

window.RailPages.login = function (app) {
  showAuthPage(
    app,
    'Welcome to Trainzo',
    'Enter your registered email or mobile number to get a verification code',
    '<div class="form-field"><label class="field-label" for="auth-identifier">Email or mobile</label><input type="text" id="auth-identifier" name="identifier" class="input" placeholder="you@example.com or +919876543210" required></div>',
    'Get OTP',
    '<div class="form-switch">New to Trainzo? <a href="#" onclick="window.location.hash=\'/signup\'">Create an account</a></div>',
    async (data) => {
      const identifier = data.identifier;
      if (!identifier || (!isEmail(identifier) && !isMobile(identifier))) {
        window.RailComponents.Toast.error('Please enter a valid email or mobile number');
        return;
      }
      try {
        const res = await window.RailAPI.sendOtp(identifier, 'login');
        authState.identifier = identifier;
        authState.purpose = 'login';
        authState.devOtp = res.devOtp || '';
        window.RailComponents.Toast.success('OTP sent');
        window.location.hash = '/otp';
      } catch (e) {
        window.RailComponents.Toast.error(e.message || 'Login failed');
      }
    }
  );
};

window.RailPages.signup = function (app) {
  showAuthPage(
    app,
    'Join Trainzo',
    'Create your account with email or mobile — we\'ll send a code to verify',
    '<div class="form-field"><label class="field-label" for="auth-name">Full name</label><input type="text" id="auth-name" name="name" class="input" placeholder="Jane Doe" required></div>' +
    '<div class="form-field"><label class="field-label" for="auth-identifier">Email or mobile</label><input type="text" id="auth-identifier" name="identifier" class="input" placeholder="you@example.com or +919876543210" required></div>',
    'Get OTP',
    '<div class="form-switch">Already have an account? <a href="#" onclick="window.location.hash=\'/login\'">Sign in</a></div>',
    async (data) => {
      const identifier = data.identifier;
      if (!data.name || !identifier || (!isEmail(identifier) && !isMobile(identifier))) {
        window.RailComponents.Toast.error('Please fill in all fields with a valid email or mobile');
        return;
      }
      try {
        const res = await window.RailAPI.sendOtp(identifier, 'register');
        authState.identifier = identifier;
        authState.name = data.name.trim();
        authState.purpose = 'register';
        authState.devOtp = res.devOtp || '';
        window.RailComponents.Toast.success('OTP sent');
        window.location.hash = '/otp';
      } catch (e) {
        window.RailComponents.Toast.error(e.message || 'Sign up failed');
      }
    }
  );
};

window.RailPages.forgot = function (app) {
  showAuthPage(
    app,
    'Forgot password?',
    'Enter your registered email or mobile number to receive a reset code',
    '<div class="form-field"><label class="field-label" for="auth-identifier">Email or mobile</label><input type="text" id="auth-identifier" name="identifier" class="input" placeholder="you@example.com or +919876543210" required></div>',
    'Send reset code',
    async (data) => {
      const identifier = data.identifier;
      if (!identifier || (!isEmail(identifier) && !isMobile(identifier))) {
        window.RailComponents.Toast.error('Please enter a valid email or mobile number');
        return;
      }
      try {
        const res = await window.RailAPI.sendOtp(identifier, 'reset');
        authState.identifier = identifier;
        authState.purpose = 'reset';
        authState.devOtp = res.devOtp || '';
        window.RailComponents.Toast.success('OTP sent');
        window.location.hash = '/otp';
      } catch (e) {
        window.RailComponents.Toast.error(e.message || 'Failed to send OTP');
      }
    }
  );
};

window.RailPages.otp = function (app) {
  if (!authState.identifier) {
    app.innerHTML = '<div class="auth-shell"><div class="auth-panel"><div class="glass-card auth-card-inner" style="text-align:center;padding:var(--sp-6);"><p>No account info found. Please go back and try again.</p><button class="btn btn-primary" onclick="window.location.hash=\'/login\'">Back to Login</button></div></div></div>';
    return;
  }

  const purposeLabel = { login: 'Verify & sign in', register: 'Verify & create account', reset: 'Verify reset code' }[authState.purpose] || 'Verify';

  app.innerHTML =
    '<div class="auth-shell">' +
      '<div class="auth-panel otp-panel">' +
        '<div class="auth-hero">' +
          '<img src="css/image.png" alt="Trainzo" class="auth-logo">' +
          '<div>' +
            '<h1>' + esc(purposeLabel) + '</h1>' +
            '<p>Enter the 6-digit code sent to ' + esc(authState.identifier) + '</p>' +
          '</div>' +
        '</div>' +
        '<form class="otp-form auth-form" id="otp-form">' +
          '<div class="otp-row" id="otp-row"></div>' +
          '<div class="otp-note" id="otp-note">Resend in <span id="countdown">60</span>s</div>' +
          '<button type="submit" class="btn btn-primary w-full otp-submit">Verify & continue</button>' +
          '<div class="auth-quick"><a href="#" id="resend-link" style="display:none;">Resend code</a></div>' +
        '</form>' +
      '</div>' +
    '</div>';

  const otpRow = document.getElementById('otp-row');
  const inputs = [];

  for (let i = 0; i < 6; i++) {
    const input = document.createElement('input');
    input.type = 'text';
    input.maxLength = 1;
    input.className = 'otp-box';
    input.setAttribute('aria-label', 'Digit ' + (i + 1));
    otpRow.appendChild(input);
    inputs.push(input);
  }

  if (authState.devOtp && /^\d{6}$/.test(authState.devOtp)) {
    authState.devOtp.split('').forEach((ch, i) => { if (inputs[i]) inputs[i].value = ch; });
    document.querySelector('.otp-note').textContent = 'Dev OTP auto-filled — click Verify';
    document.querySelector('.otp-note').style.color = 'var(--success)';
  }

  let countdown = 60;
  const countdownEl = document.getElementById('countdown');
  const noteEl = document.getElementById('otp-note');
  const resendLink = document.getElementById('resend-link');
  const timer = setInterval(() => {
    countdown--;
    if (countdown <= 0) {
      clearInterval(timer);
      if (countdownEl) countdownEl.textContent = '0';
      if (noteEl) {
        noteEl.innerHTML = '<a href="#" id="resend-link">Resend code</a>';
      }
      const newResend = document.getElementById('resend-link');
      if (newResend) {
        newResend.addEventListener('click', async (e) => {
          e.preventDefault();
          try {
            const res = await window.RailAPI.sendOtp(authState.identifier, authState.purpose);
            authState.devOtp = res.devOtp || '';
            if (authState.devOtp && /^\d{6}$/.test(authState.devOtp)) {
              authState.devOtp.split('').forEach((ch, i) => { if (inputs[i]) inputs[i].value = ch; });
            }
            window.RailComponents.Toast.success('OTP resent');
            countdown = 60;
            if (noteEl) noteEl.innerHTML = 'Resend in <span id="countdown">60</span>s';
            const newTimer = setInterval(() => {
              countdown--;
              const cd = document.getElementById('countdown');
              if (cd) cd.textContent = countdown;
              if (countdown <= 0) {
                clearInterval(newTimer);
                if (noteEl) {
                  noteEl.innerHTML = '<a href="#" id="resend-link">Resend code</a>';
                }
              }
            }, 1000);
          } catch (e) {
            window.RailComponents.Toast.error(e.message || 'Failed to resend OTP');
          }
        });
      }
    } else {
      if (countdownEl) countdownEl.textContent = countdown;
    }
  }, 1000);

  inputs.forEach((input, i) => {
    input.addEventListener('input', (e) => {
      e.target.value = e.target.value.replace(/\D/g, '');
      if (e.target.value && i < inputs.length - 1) inputs[i + 1].focus();
    });
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Backspace' && !e.target.value && i > 0) inputs[i - 1].focus();
    });
  });

  otpRow.addEventListener('paste', (e) => {
    e.preventDefault();
    const paste = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    paste.split('').forEach((ch, i) => { if (inputs[i]) inputs[i].value = ch; });
  });

  document.getElementById('otp-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const val = inputs.map(i => i.value).join('');
    if (val.length === 6) {
      try {
        const res = await window.RailAPI.verifyOtp(authState.identifier, val, authState.name, authState.purpose);
        if (res.token) {
          window.RailAPI.tokenStore.set(res.token);
          window.RailAPI.userStore.set(res.user);
          window.RailComponents.Toast.success('Verified!');
          window.location.hash = '/dashboard';
        } else {
          window.RailComponents.Toast.success('OTP verified — proceed to password reset');
          window.location.hash = '/reset';
        }
      } catch (err) {
        window.RailComponents.Toast.error(err.message || 'Verification failed');
      }
    } else {
      window.RailComponents.Toast.error('Please enter all 6 digits');
    }
  });
};
