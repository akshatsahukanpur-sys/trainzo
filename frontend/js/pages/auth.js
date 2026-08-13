/* ————————— Auth pages — Stitch "TRAINZO" split layout (Navy + Orange) ————————— */
window.RailPages = window.RailPages || {};

const authState = { identifier: '', name: '', purpose: '', devOtp: '' };

const AUTH_LOGO = 'css/logo.png';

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

const CHECK_ICON =
  '<svg class="w-5 h-5" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 13l4 4L19 7"/></svg>';

/* ————— Hero panels ————— */

function heroSignup() {
  return '<div class="tza-hero show">' +
    '<div class="tza-hero-shine"></div>' +
    '<div class="tza-hero-top">' +
      '<div class="tza-logo"><img src="' + AUTH_LOGO + '" alt="Trainzo logo"></div>' +
      '<span class="tza-wordmark">Trainzo</span>' +
    '</div>' +
    '<div class="tza-hero-mid">' +
      '<h1>Join 2.4 Million<br><span class="tza-orange">Travelers Today.</span></h1>' +
      '<p class="tza-hero-sub">Create a free account and get instant access to PNR status, live tracking, and train schedules.</p>' +
      '<ul class="tza-feat-list">' +
        '<li>' + CHECK_ICON + ' Instant PNR status for any booking</li>' +
        '<li>' + CHECK_ICON + ' Live GPS-based train location</li>' +
        '<li>' + CHECK_ICON + ' Platform change &amp; delay alerts</li>' +
        '<li>' + CHECK_ICON + ' Save favorite trains to dashboard</li>' +
      '</ul>' +
    '</div>' +
    '<div class="tza-hero-foot"><div class="tza-mini-logo"><img src="' + AUTH_LOGO + '" alt=""></div>© 2026 Trainzo. Track Every Journey.</div>' +
  '</div>';
}

function heroLogin() {
  const stats = [
    { v: '2.4M+', l: 'Active Users' },
    { v: '99.8%', l: 'Uptime' },
    { v: '14K+', l: 'Trains' },
    { v: '30s', l: 'Update Interval' }
  ];
  return '<div class="tza-hero show">' +
    '<div class="tza-hero-shine"></div>' +
    '<div class="tza-hero-top">' +
      '<div class="tza-logo"><img src="' + AUTH_LOGO + '" alt="Trainzo logo"></div>' +
      '<span class="tza-wordmark">Trainzo</span>' +
    '</div>' +
    '<div class="tza-hero-mid">' +
      '<h1>Track Every Journey<br><span class="tza-orange">with Confidence.</span></h1>' +
      '<p class="tza-hero-sub">Real-time PNR status, live train tracking, and schedules for 14,000+ Indian Railway trains.</p>' +
      '<div class="tza-stats">' + stats.map((s) =>
        '<div class="tza-stat"><div class="tza-stat-v">' + s.v + '</div><div class="tza-stat-l">' + s.l + '</div></div>'
      ).join('') + '</div>' +
    '</div>' +
    '<div class="tza-hero-foot"><div class="tza-mini-logo"><img src="' + AUTH_LOGO + '" alt=""></div>© 2026 Trainzo. Track Every Journey.</div>' +
  '</div>';
}

/* ————— Step indicator ————— */

function steps(activeIdx) {
  const items = [
    { no: activeIdx >= 0 ? '1' : '1', label: 'Email', cls: activeIdx === 1 ? 'done' : activeIdx === 0 ? 'active' : 'active' },
    { no: activeIdx >= 1 ? '2' : '2', label: 'Verify OTP', cls: activeIdx === 1 ? 'active' : '' }
  ];
  // After email done (OTP view): step 1 = done (check), step 2 = active
  if (activeIdx === 1) items[0] = { no: CHECK_ICON, label: 'Email', cls: 'done' };
  if (activeIdx === 0) items[1].cls = '';
  return '<div class="tza-steps">' +
    items.map((it) => '<div class="tza-step ' + it.cls + '"><div class="tza-step-no">' + it.no + '</div><span class="tza-step-label">' + it.label + '</span></div>').join('') +
  '</div>';
}

/* ————— Split-page shell ————— */

function authShell(heroHtml, activeIdx, formHeader, formHtml, footHtml) {
  const isMobileInit = window.innerWidth <= 900;
  return '<div class="tza-auth' + (isMobileInit ? ' column' : '') + '">' +
    heroHtml +
    '<div class="tza-form">' +
      '<div class="tza-form-center">' +
        '<div style="width:100%;">' +
          steps(activeIdx) +
          formHeader +
          formHtml +
          footHtml +
          '<a class="tza-back" href="#" onclick="window.location.hash=\'/\';return false;">← Back to Trainzo Home</a>' +
          '<div class="tza-copyright">© 2026 Trainzo. Track Every Journey.</div>' +
        '</div>' +
      '</div>' +
    '</div>' +
  '</div>';
}

function formHeader(title, sub) {
  return '<div class="tza-form-head"><h2>' + esc(title) + '</h2><p>' + esc(sub) + '</p></div>';
}

/* ————— Login ————— */

window.RailPages.login = function (app) {
  const inner = '<div class="auth-dark-only">' +
    '<div class="tza-field"><label for="auth-identifier">Email Address</label><input type="text" id="auth-identifier" name="identifier" class="tza-input" placeholder="you@example.com or +919876543210" required autocomplete="off"></div>' +
    '<button type="submit" class="tza-btn">Get OTP</button>' +
    '<div class="tza-note info">We\'ll send a verification code to sign you in.</div>' +
  '</div>';

  const foot =
    '<div class="tza-foot">' +
      '<p>Don\'t have an account? <a href="#" onclick="window.location.hash=\'/signup\';return false;">Sign up free</a></p>' +
    '</div>';

  app.innerHTML = authShell(
    heroLogin(),
    0,
    formHeader('Welcome back', 'Sign in to your Trainzo account'),
    '<form id="tza-form" novalidate autocomplete="off">' + inner + '</form>',
    foot
  );

  document.getElementById('tza-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const identifier = document.getElementById('auth-identifier').value.trim();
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
    } catch (err) {
      window.RailComponents.Toast.error(err.message || 'Login failed');
    }
  });
};

/* ————— Sign Up ————— */

window.RailPages.signup = function (app) {
  const inner = '<div class="auth-dark-only">' +
    '<div class="tza-field"><label for="auth-name">Full name</label><input type="text" id="auth-name" name="name" class="tza-input" placeholder="Jane Doe" required autocomplete="off"></div>' +
    '<div class="tza-field"><label for="auth-identifier">Email Address</label><input type="text" id="auth-identifier" name="identifier" class="tza-input" placeholder="name@example.com" required autocomplete="off"></div>' +
    '<button type="submit" class="tza-btn">Send OTP</button>' +
  '</div>';

  const foot =
    '<div class="tza-foot">' +
      '<p>Already have an account? <a href="#" onclick="window.location.hash=\'/login\';return false;">Sign in</a></p>' +
    '</div>';

  app.innerHTML = authShell(
    heroSignup(),
    0,
    formHeader('Create account', 'Enter your email to get started with Trainzo'),
    '<form id="tza-form" novalidate autocomplete="off">' + inner + '</form>',
    foot
  );

  document.getElementById('tza-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = document.getElementById('auth-name').value.trim();
    const identifier = document.getElementById('auth-identifier').value.trim();
    if (!name || !identifier || (!isEmail(identifier) && !isMobile(identifier))) {
      window.RailComponents.Toast.error('Please fill in all fields with a valid email or mobile');
      return;
    }
    try {
      const res = await window.RailAPI.sendOtp(identifier, 'register');
      authState.identifier = identifier;
      authState.name = name;
      authState.purpose = 'register';
      authState.devOtp = res.devOtp || '';
      window.RailComponents.Toast.success('OTP sent');
      window.location.hash = '/otp';
    } catch (err) {
      window.RailComponents.Toast.error(err.message || 'Sign up failed');
    }
  });
};

/* ————— Forgot Password ————— */

window.RailPages.forgot = function (app) {
  const inner = '<div class="auth-dark-only">' +
    '<div class="tza-field"><label for="auth-identifier">Email Address</label><input type="text" id="auth-identifier" name="identifier" class="tza-input" placeholder="you@example.com or +919876543210" required autocomplete="off"></div>' +
    '<button type="submit" class="tza-btn">Send reset code</button>' +
  '</div>';

  const foot =
    '<div class="tza-foot">' +
      '<p><a href="#" onclick="window.location.hash=\'/login\';return false;">← Back to sign in</a></p>' +
    '</div>';

  app.innerHTML = authShell(
    heroLogin(),
    0,
    formHeader('Forgot password?', 'Enter your registered email or mobile to receive a reset code'),
    '<form id="tza-form" novalidate autocomplete="off">' + inner + '</form>',
    foot
  );

  document.getElementById('tza-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const identifier = document.getElementById('auth-identifier').value.trim();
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
    } catch (err) {
      window.RailComponents.Toast.error(err.message || 'Failed to send OTP');
    }
  });
};

/* ————— OTP Verification ————— */

window.RailPages.otp = function (app) {
  if (!authState.identifier) {
    app.innerHTML = '<div class="tza-auth" style="display:flex;align-items:center;justify-content:center;min-height:100vh;background:#0F172A;">' +
      '<div style="text-align:center;color:#94A3B8;">No account info found.<br><a class="tza-btn soft" style="margin-top:16px;width:auto;padding:0 24px;" href="#" onclick="window.location.hash=\'/login\';return false;">Back to Login</a></div>' +
    '</div>';
    return;
  }

  const purposeLabel = { login: 'Verify & sign in', register: 'Verify & create account', reset: 'Verify reset code' }[authState.purpose] || 'Verify';

  const inner = '<div class="auth-dark-only">' +
    '<label style="display:block;font-size:14px;font-weight:500;color:#fff;margin-bottom:14px;">Enter 6-digit OTP</label>' +
    '<div class="tza-otp-row" id="otp-row"></div>' +
    '<div id="otp-dev-hint" style="display:none;text-align:center;margin:10px 0 0;font-size:13px;color:#22C55E;"></div>' +
    '<button type="submit" class="tza-btn">' + esc(purposeLabel) + '</button>' +
    '<div class="tza-otp-actions">' +
      '<a href="#" id="change-email-link">← Change email</a>' +
      '<span id="otp-note">Resend in <span id="countdown">60</span>s</span>' +
    '</div>' +
    '<div id="resend-wrap" style="display:none;text-align:center;margin-top:14px;"><a class="tza-link" href="#" id="resend-link">Resend code</a></div>' +
  '</div>';

  const foot =
    '<div class="tza-foot">' +
      '<p>Already have an account? <a href="#" onclick="window.location.hash=\'/login\';return false;">Sign in</a></p>' +
    '</div>';

  app.innerHTML = authShell(
    heroSignup(),
    1,
    formHeader('Verify your email', 'We sent a 6-digit OTP to ' + authState.identifier),
    '<form id="otp-form" novalidate autocomplete="off">' + inner + '</form>',
    foot
  );

  const changeEmail = document.getElementById('change-email-link');
  if (changeEmail) {
    changeEmail.addEventListener('click', (e) => {
      e.preventDefault();
      window.location.hash = authState.purpose === 'register' ? '/signup' : authState.purpose === 'reset' ? '/forgot' : '/login';
    });
  }

  // Build 6 OTP boxes
  const otpRow = document.getElementById('otp-row');
  const inputs = [];
  for (let i = 0; i < 6; i++) {
    const input = document.createElement('input');
    input.type = 'text';
    input.inputMode = 'numeric';
    input.maxLength = 1;
    input.className = 'tza-otp-box';
    input.setAttribute('aria-label', 'Digit ' + (i + 1));
    input.pattern = '[0-9]*';
    otpRow.appendChild(input);
    inputs.push(input);
  }
  if (inputs[0]) inputs[0].focus();

  if (authState.devOtp && /^\d{6}$/.test(authState.devOtp)) {
    const hint = document.getElementById('otp-dev-hint');
    if (hint) {
      hint.style.display = 'block';
      hint.textContent = 'Dev OTP (type it below): ' + authState.devOtp;
    }
  }

  let countdown = 60;
  const countdownEl = document.getElementById('countdown');
  const noteEl = document.getElementById('otp-note');
  const resendWrap = document.getElementById('resend-wrap');
  const timer = setInterval(() => {
    countdown--;
    if (countdown <= 0) {
      clearInterval(timer);
      if (countdownEl) countdownEl.textContent = '0';
      if (resendWrap) resendWrap.style.display = 'block';
      if (noteEl) noteEl.style.display = 'none';
    } else if (countdownEl) {
      countdownEl.textContent = countdown;
    }
  }, 1000);

  const startTimer = () => {
    countdown = 60;
    if (noteEl) { noteEl.style.display = ''; noteEl.style.color = '#94A3B8'; noteEl.innerHTML = 'Resend in <span id="countdown">60</span>s'; }
    if (resendWrap) resendWrap.style.display = 'none';
    const cd = document.getElementById('countdown');
    const t = setInterval(() => {
      countdown--;
      const cdEl = document.getElementById('countdown');
      if (cdEl) cdEl.textContent = countdown;
      if (countdown <= 0) {
        clearInterval(t);
        if (resendWrap) resendWrap.style.display = 'block';
        if (noteEl) noteEl.style.display = 'none';
      }
    }, 1000);
  };

  const resendLink = document.getElementById('resend-link');
  if (resendLink) {
    resendLink.addEventListener('click', async (e) => {
      e.preventDefault();
      try {
        const res = await window.RailAPI.sendOtp(authState.identifier, authState.purpose);
        authState.devOtp = res.devOtp || '';
        if (authState.devOtp && /^\d{6}$/.test(authState.devOtp)) {
          const hint = document.getElementById('otp-dev-hint');
          if (hint) { hint.style.display = 'block'; hint.textContent = 'Dev OTP (type it below): ' + authState.devOtp; }
        }
        window.RailComponents.Toast.success('OTP resent');
        startTimer();
      } catch (err) {
        window.RailComponents.Toast.error(err.message || 'Failed to resend OTP');
      }
    });
  }

  inputs.forEach((input, i) => {
    input.addEventListener('input', (e) => {
      e.target.value = e.target.value.replace(/\D/g, '');
      e.target.classList.add('is-filled');
      if (e.target.value && i < inputs.length - 1) inputs[i + 1].focus();
    });
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Backspace') {
        e.target.value = '';
        e.target.classList.remove('is-filled');
        if (i > 0) inputs[i - 1].focus();
      }
    });
  });

  otpRow.addEventListener('paste', (e) => {
    e.preventDefault();
    const paste = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    paste.split('').forEach((ch, i) => { if (inputs[i]) { inputs[i].value = ch; inputs[i].classList.add('is-filled'); } });
    if (paste.length === 6) inputs[5].focus();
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