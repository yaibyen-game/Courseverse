import * as store from './store.js';
import { bindThemeToggles, renderNotice, showFlash, nextPage, go, LOGO_SVG, flash, toast } from './app.js';
import { vpArt } from './art.js';

const $ = (sel) => document.querySelector(sel);
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// ---------- decoration ----------
$('#vp-slot').innerHTML = vpArt({ vp: [430, 110], box: [495, 470, 95, 90], depth: 0.2, align: 'xMaxYMid' });
$('#brand-logo').insertAdjacentHTML('afterbegin', LOGO_SVG);
bindThemeToggles();

// ---------- views ----------
const views = { main: $('#view-main'), forgot: $('#view-forgot'), confirm: $('#view-confirm') };
function showView(name) {
  Object.entries(views).forEach(([key, el]) => { el.hidden = key !== name; });
  const focusTarget = views[name].querySelector('h2');
  if (focusTarget) { focusTarget.tabIndex = -1; focusTarget.focus(); }
}
document.querySelectorAll('[data-view]').forEach((btn) => btn.addEventListener('click', () => showView(btn.dataset.view)));

// ---------- tabs ----------
const tabs = { login: $('#tab-login'), register: $('#tab-register') };
const panels = { login: $('#panel-login'), register: $('#panel-register') };
function selectTab(name, focus = false) {
  Object.keys(tabs).forEach((key) => {
    const on = key === name;
    tabs[key].setAttribute('aria-selected', String(on));
    tabs[key].tabIndex = on ? 0 : -1;
    panels[key].hidden = !on;
  });
  $('#auth-title').textContent = name === 'login' ? 'Hello!' : 'Create your account';
  $('#auth-sub').textContent = name === 'login' ? 'Log in to continue your lessons.' : 'Save your progress and pick up on any device.';
  document.querySelectorAll('.form-msg').forEach((m) => { m.textContent = ''; m.className = 'form-msg'; });
  if (focus) tabs[name].focus();
}
Object.entries(tabs).forEach(([name, el]) => {
  el.addEventListener('click', () => selectTab(name));
  el.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') selectTab(name === 'login' ? 'register' : 'login', true);
  });
});

// ---------- show / hide password ----------
document.querySelectorAll('[data-reveal]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const input = document.getElementById(btn.dataset.reveal);
    const show = input.type === 'password';
    input.type = show ? 'text' : 'password';
    btn.textContent = show ? 'Hide' : 'Show';
    btn.setAttribute('aria-pressed', String(show));
    btn.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
  });
});

// ---------- form helpers ----------
function setMsg(id, text, type = 'error') {
  const el = document.getElementById(id);
  el.textContent = text;
  el.className = `form-msg ${text ? type : ''}`;
}
function markInvalid(input, bad) { input.setAttribute('aria-invalid', String(bad)); if (bad) input.focus(); }
function busy(form, on, label) {
  const btn = form.querySelector('button[type="submit"]');
  if (on) { btn.dataset.label = btn.textContent; btn.textContent = label; btn.disabled = true; }
  else { btn.textContent = btn.dataset.label || btn.textContent; btn.disabled = false; }
}

// ---------- login ----------
panels.login.addEventListener('submit', async (e) => {
  e.preventDefault();
  const email = $('#login-email');
  const password = $('#login-password');
  setMsg('login-msg', '');
  if (!EMAIL_RE.test(email.value.trim())) { markInvalid(email, true); return setMsg('login-msg', 'Enter a valid email address.'); }
  markInvalid(email, false);
  if (!password.value) { markInvalid(password, true); return setMsg('login-msg', 'Enter your password.'); }
  markInvalid(password, false);

  busy(panels.login, true, 'Logging in…');
  try {
    const user = await store.signIn({ email: email.value.trim(), password: password.value });
    flash(`Welcome back, ${(user.fullName || '').split(' ')[0] || 'artist'}.`);
    go(nextPage());
  } catch (err) {
    setMsg('login-msg', err.message);
    busy(panels.login, false);
  }
});

// ---------- register ----------
panels.register.addEventListener('submit', async (e) => {
  e.preventDefault();
  const name = $('#reg-name'); const email = $('#reg-email');
  const pw = $('#reg-password'); const confirm = $('#reg-confirm'); const terms = $('#reg-terms');
  setMsg('register-msg', '');

  const fullName = name.value.trim().replace(/\s+/g, ' ');
  if (fullName.length < 2) { markInvalid(name, true); return setMsg('register-msg', 'Enter your full name.'); }
  markInvalid(name, false);
  if (!EMAIL_RE.test(email.value.trim())) { markInvalid(email, true); return setMsg('register-msg', 'Enter a valid email address.'); }
  markInvalid(email, false);
  if (pw.value.length < 8) { markInvalid(pw, true); return setMsg('register-msg', 'Password needs at least 8 characters.'); }
  markInvalid(pw, false);
  if (pw.value !== confirm.value) { markInvalid(confirm, true); return setMsg('register-msg', 'Passwords don’t match.'); }
  markInvalid(confirm, false);
  if (!terms.checked) { terms.focus(); return setMsg('register-msg', 'Agree to the Terms and Privacy Policy to continue.'); }

  busy(panels.register, true, 'Creating account…');
  try {
    const res = await store.signUp({ fullName, email: email.value.trim(), password: pw.value });
    if (res.needsConfirm) {
      $('#confirm-email').textContent = email.value.trim();
      panels.register.reset();
      busy(panels.register, false);
      selectTab('login');
      showView('confirm');
      return;
    }
    flash(`Account created. Welcome, ${fullName.split(' ')[0]}.`);
    go(nextPage());
  } catch (err) {
    setMsg('register-msg', err.message);
    busy(panels.register, false);
  }
});

// ---------- forgot password ----------
views.forgot.addEventListener('submit', async (e) => {
  e.preventDefault();
  const email = $('#forgot-email');
  if (!EMAIL_RE.test(email.value.trim())) { markInvalid(email, true); return setMsg('forgot-msg', 'Enter a valid email address.'); }
  markInvalid(email, false);
  busy(views.forgot, true, 'Sending…');
  try {
    await store.requestPasswordReset(email.value.trim());
    setMsg('forgot-msg', 'If that email has an account, a reset link is on its way.', 'success');
  } catch (err) {
    setMsg('forgot-msg', err.message);
  }
  busy(views.forgot, false);
});

// ---------- guest ----------
$('#guest-btn').addEventListener('click', () => {
  store.enterGuest();
  flash('Guest mode: your progress clears when you close the browser.', 'info');
  go(nextPage());
});

// ---------- start ----------
(async () => {
  try { await store.init(); } catch { toast('Could not connect to the account service.', 'error'); }
  if (store.getUser()) { go(nextPage()); return; }

  const params = new URLSearchParams(location.search);
  if (params.get('tab') === 'register') selectTab('register');
  if (location.hash === '#forgot') showView('forgot');
  showFlash();
  renderNotice();
})();
