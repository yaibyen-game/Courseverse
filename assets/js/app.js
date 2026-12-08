// ==========================================================================
// Shared page shell
// --------------------------------------------------------------------------
// Each page calls initPage({ access, active }) once.
//   access: 'public'  anyone can view
//           'member'  logged-in users or guests
//           'account' logged-in users only (guests are sent to register)
//   active: which nav link to mark as current ('home' | 'courses' | 'about')
// It renders the header and footer, applies the theme, enforces access,
// and returns { user, guest }.
// ==========================================================================

import * as store from './store.js';
import { CONFIG } from './config.js';

const THEME_KEY = 'cv-theme';
const NOTICE_KEY = 'cv-notice';
const FLASH_KEY = 'cv-flash';

// ---------- utilities ----------
export function esc(value) {
  return String(value ?? '').replace(/[&<>"']/g, (c) => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
  ));
}

export function initials(name, email) {
  const src = (name || '').trim() || (email || '').split('@')[0] || '?';
  const parts = src.split(/\s+/).filter(Boolean);
  return ((parts[0]?.[0] || '') + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase() || '?';
}

export const firstName = (user) => (user?.fullName || '').trim().split(/\s+/)[0] || 'there';

let toastRegion;
export function toast(message, type = 'info') {
  if (!toastRegion) {
    toastRegion = document.createElement('div');
    toastRegion.className = 'toast-region';
    toastRegion.setAttribute('role', 'status');
    toastRegion.setAttribute('aria-live', 'polite');
    document.body.appendChild(toastRegion);
  }
  const el = document.createElement('div');
  el.className = `toast toast-${type}`;
  el.textContent = message;
  toastRegion.appendChild(el);
  setTimeout(() => el.remove(), 4200);
}

/** Show a toast on the next page load (for messages before a redirect). */
export function flash(message, type = 'success') {
  sessionStorage.setItem(FLASH_KEY, JSON.stringify({ message, type }));
}

export function go(file) { window.location.href = file; }

/** Where to send someone after login: ?next=... if it's a local page. */
export function nextPage(fallback = 'courseware.html') {
  const next = new URLSearchParams(location.search).get('next');
  return next && /^[a-z0-9-]+\.html(#[a-z0-9-]*)?$/i.test(next) ? next : fallback;
}

const currentFile = () => location.pathname.split('/').pop() || 'index.html';

// ---------- theme ----------
export function getTheme() { return localStorage.getItem(THEME_KEY) || 'system'; }

export function setTheme(theme) {
  if (theme === 'light' || theme === 'dark') {
    localStorage.setItem(THEME_KEY, theme);
    document.documentElement.dataset.theme = theme;
  } else {
    localStorage.removeItem(THEME_KEY);
    delete document.documentElement.dataset.theme;
  }
  syncThemeButtons();
}

function effectiveTheme() {
  const t = getTheme();
  if (t !== 'system') return t;
  return matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
}

const ICON_SUN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2.2M12 19.3v2.2M4.6 4.6l1.6 1.6M17.8 17.8l1.6 1.6M2.5 12h2.2M19.3 12h2.2M4.6 19.4l1.6-1.6M17.8 6.2l1.6-1.6"/></svg>';
const ICON_MOON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.5 14.2A8.5 8.5 0 0 1 9.8 3.5a8.5 8.5 0 1 0 10.7 10.7Z"/></svg>';
const ICON_MENU = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg>';

function syncThemeButtons() {
  const dark = effectiveTheme() === 'dark';
  document.querySelectorAll('[data-theme-toggle]').forEach((btn) => {
    btn.innerHTML = dark ? ICON_SUN : ICON_MOON;
    btn.setAttribute('aria-label', dark ? 'Switch to light mode' : 'Switch to dark mode');
    btn.title = dark ? 'Light mode' : 'Dark mode';
  });
}

export function bindThemeToggles(root = document) {
  root.querySelectorAll('[data-theme-toggle]').forEach((btn) => {
    btn.addEventListener('click', () => setTheme(effectiveTheme() === 'dark' ? 'light' : 'dark'));
  });
  syncThemeButtons();
}

// ---------- logo ----------
export const LOGO_SVG = `
  <svg class="logo-mark" viewBox="0 0 32 32" aria-hidden="true">
    <rect x="1" y="1" width="30" height="30" rx="8" fill="rgba(124,167,220,0.14)" stroke="rgba(124,167,220,0.45)"/>
    <path d="M5 13h22" stroke="#7CA7DC" stroke-width="1.4"/>
    <path d="M16 13 7 26M16 13l9 13M16 13v13" stroke="#C4A882" stroke-width="1.4" fill="none"/>
    <circle cx="16" cy="13" r="2.2" fill="#7CA7DC"/>
  </svg>`;

// ---------- header ----------
let closeUserMenu = () => {};
let focusUserBtn = () => {};
let globalListeners = false;

function renderHeader(active) {
  if (!globalListeners) {
    globalListeners = true;
    document.addEventListener('click', (e) => { if (!e.target.closest('.user-menu')) closeUserMenu(); });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && document.querySelector('#user-dropdown:not([hidden])')) { closeUserMenu(); focusUserBtn(); }
    });
  }
  const user = store.getUser();
  const guest = store.isGuest();
  const signedIn = Boolean(user || guest);
  const host = document.getElementById('site-header');
  if (!host) return;

  const link = (href, label, key) =>
    `<a class="nav-link" href="${href}"${active === key ? ' aria-current="page"' : ''}>${label}</a>`;

  let account = '';
  if (user) {
    account = `
      <div class="user-menu">
        <button class="user-menu-btn" type="button" aria-haspopup="true" aria-expanded="false" aria-controls="user-dropdown">
          <span class="avatar" aria-hidden="true">${esc(initials(user.fullName, user.email))}</span>
          <span class="sr-only">Account menu for ${esc(user.fullName || user.email)}</span>
        </button>
        <div class="user-dropdown" id="user-dropdown" hidden>
          <div class="who"><strong>${esc(user.fullName || 'Your account')}</strong><span>${esc(user.email)}</span></div>
          <a href="courses.html">My dashboard</a>
          <a href="profile.html">Profile and privacy</a>
          <button type="button" data-signout>Log out</button>
        </div>
      </div>`;
  } else if (guest) {
    account = `
      <span class="guest-chip hide-mobile">Guest</span>
      <a class="btn btn-sm" href="index.html?tab=register" data-leave-guest><span class="hide-xs">Create account</span><span class="show-mobile">Sign up</span></a>`;
  } else {
    account = `<a class="btn btn-sm" href="index.html">Log in</a>`;
  }

  host.className = 'site-header';
  host.innerHTML = `
    <div class="wrap header-inner">
      <a class="logo" href="${signedIn ? 'courseware.html' : 'index.html'}">${LOGO_SVG}<span>${esc(CONFIG.APP_NAME)}</span></a>
      <nav class="site-nav" id="site-nav" aria-label="Main">
        ${link('courseware.html', 'Home', 'home')}
        ${link('courses.html', 'Courses', 'courses')}
        ${link('about.html', 'About', 'about')}
        <a class="nav-link" href="#site-footer">Contact</a>
      </nav>
      <div class="header-actions">
        <button class="icon-btn" type="button" data-theme-toggle></button>
        ${account}
        <button class="icon-btn menu-toggle" type="button" aria-label="Open menu" aria-expanded="false" aria-controls="site-nav">${ICON_MENU}</button>
      </div>
    </div>`;

  bindThemeToggles(host);

  const menuBtn = host.querySelector('.menu-toggle');
  const nav = host.querySelector('#site-nav');
  menuBtn.addEventListener('click', () => {
    const open = nav.classList.toggle('open');
    menuBtn.setAttribute('aria-expanded', String(open));
    menuBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  });

  const umBtn = host.querySelector('.user-menu-btn');
  const dd = host.querySelector('#user-dropdown');
  if (umBtn && dd) {
    const close = () => { dd.hidden = true; umBtn.setAttribute('aria-expanded', 'false'); };
    umBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const open = dd.hidden;
      dd.hidden = !open;
      umBtn.setAttribute('aria-expanded', String(open));
      if (open) dd.querySelector('a, button')?.focus();
    });
    closeUserMenu = () => { if (!dd.hidden) close(); };
    focusUserBtn = () => umBtn.focus();
  }

  host.querySelector('[data-signout]')?.addEventListener('click', async () => {
    try { await store.signOut(); flash('You are logged out.'); go('index.html'); }
    catch (err) { toast(err.message, 'error'); }
  });
  host.querySelector('[data-leave-guest]')?.addEventListener('click', () => store.leaveGuest());
}

// ---------- footer ----------
function renderFooter() {
  const host = document.getElementById('site-footer');
  if (!host) return;
  host.className = 'site-footer';
  const demo = store.mode === 'local'
    ? `<span class="mode-badge" title="Add Supabase keys in assets/js/config.js to go live">Local demo mode: data stays in this browser</span>`
    : '';
  host.innerHTML = `
    <div class="wrap footer-inner">
      <div>
        <div>&copy; ${new Date().getFullYear()} ${esc(CONFIG.APP_NAME)}. Built for beginner digital artists.</div>
        <div>Contact: <a href="mailto:${esc(CONFIG.CONTACT_EMAIL)}">${esc(CONFIG.CONTACT_EMAIL)}</a></div>
        ${demo}
      </div>
      <ul class="footer-links">
        <li><a href="about.html">About</a></li>
        <li><a href="privacy.html">Privacy</a></li>
        <li><a href="terms.html">Terms</a></li>
      </ul>
    </div>`;
}

// ---------- storage notice ----------
export function renderNotice() {
  if (localStorage.getItem(NOTICE_KEY)) return;
  const el = document.createElement('div');
  el.className = 'cookie-notice';
  el.setAttribute('role', 'region');
  el.setAttribute('aria-label', 'Storage notice');
  el.innerHTML = `
    <p>We only use essential browser storage to keep you logged in and remember your theme. No ads, no tracking. <a href="privacy.html">Privacy policy</a></p>
    <div class="actions"><button class="btn btn-sm" type="button">Got it</button></div>`;
  el.querySelector('button').addEventListener('click', () => {
    localStorage.setItem(NOTICE_KEY, 'acknowledged');
    el.remove();
  });
  document.body.appendChild(el);
}

export function showFlash() {
  const raw = sessionStorage.getItem(FLASH_KEY);
  if (!raw) return;
  sessionStorage.removeItem(FLASH_KEY);
  try { const { message, type } = JSON.parse(raw); toast(message, type); } catch { /* ignore */ }
}

// ---------- page init ----------
export async function initPage({ access = 'public', active = '' } = {}) {
  bindThemeToggles();
  try {
    await store.init();
  } catch {
    toast('Could not connect to the account service. Some features may not work.', 'error');
  }

  const user = store.getUser();
  const guest = store.isGuest();
  const here = currentFile() + location.hash;

  if (access === 'member' && !user && !guest) {
    go(`index.html?next=${encodeURIComponent(here)}`);
    return new Promise(() => {}); // stop the page while redirecting
  }
  if (access === 'account' && !user) {
    flash(guest ? 'Create an account to set up your profile.' : 'Log in to see your profile.', 'info');
    go(`index.html?tab=${guest ? 'register' : 'login'}&next=${encodeURIComponent(here)}`);
    return new Promise(() => {});
  }

  renderHeader(active);
  renderFooter();
  renderNotice();
  showFlash();

  // If the user logs out in another tab, follow along
  store.onChange((u) => {
    if (!u && access !== 'public' && !store.isGuest()) setTimeout(() => go('index.html'), 150);
    else renderHeader(active);
  });

  return { user, guest };
}
