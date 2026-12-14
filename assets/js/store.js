// ==========================================================================
// Data layer
// --------------------------------------------------------------------------
// Every page talks to this file only. It runs on Supabase when config.js has
// keys, or on localStorage (demo mode) when it doesn't. Swapping to another
// backend later means rewriting this one file.
//
// Guest mode: progress lives in sessionStorage and clears when the browser
// closes. Guests can't open the profile page.
// ==========================================================================

import { CONFIG, IS_LIVE } from './config.js';

const SUPABASE_CDN = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';
const GUEST_FLAG = 'cv-guest';
const GUEST_PROGRESS = 'cv-guest-progress';

const listeners = new Set();
let backend = null;
let currentUser = null; // { id, email, fullName, createdAt }
let ready = null;

export const mode = IS_LIVE ? 'supabase' : 'local';

// ---------- small helpers ----------
const read = (storage, key, fallback) => {
  try { const v = storage.getItem(key); return v ? JSON.parse(v) : fallback; } catch { return fallback; }
};
const write = (storage, key, value) => {
  try {
    storage.setItem(key, JSON.stringify(value));
  } catch {
    throw new Error('Browser storage is unavailable or full. Allow site storage or free some space, then try again.');
  }
};
const writeFlag = (storage, key, value) => {
  try {
    storage.setItem(key, value);
  } catch {
    throw new Error('Browser storage is unavailable or full. Allow site storage or free some space, then try again.');
  }
};
const remove = (storage, key) => {
  try {
    storage.removeItem(key);
  } catch {
    throw new Error('Browser storage is unavailable. Allow site storage, then try again.');
  }
};
const emit = () => listeners.forEach((fn) => fn(currentUser));
export const pageUrl = (file) => new URL(file, window.location.href).href;

function friendlyError(err) {
  const msg = (err && (err.message || err.error_description || String(err))) || 'Something went wrong.';
  if (/invalid login credentials/i.test(msg)) return 'Email or password is incorrect.';
  if (/email not confirmed/i.test(msg)) return 'Confirm your email first. Check your inbox for the link.';
  if (/already registered|already exists/i.test(msg)) return 'An account with this email already exists. Log in instead.';
  if (/rate limit|too many/i.test(msg)) return 'Too many attempts. Wait a minute and try again.';
  if (/failed to fetch|network/i.test(msg)) return 'Could not reach the server. Check your connection and try again.';
  if (/storage is unavailable|storage.*full/i.test(msg)) return 'Browser storage is unavailable or full. Allow site storage or free some space, then try again.';
  return msg;
}

// ==========================================================================
// Local demo backend (localStorage). Not for real users: data stays in one
// browser and anyone with access to the device can read it.
// ==========================================================================
function createLocalBackend() {
  const USERS = 'cv-local-users';
  const SESSION = 'cv-local-session';
  const PROGRESS = 'cv-local-progress';

  async function hash(password, salt) {
    const data = new TextEncoder().encode(`${salt}:${password}`);
    const buf = await crypto.subtle.digest('SHA-256', data);
    return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
  }
  const users = () => read(localStorage, USERS, {});
  const toUser = (u) => u && ({ id: u.id, email: u.email, fullName: u.fullName, createdAt: u.createdAt });
  const sessionUser = () => {
    const email = read(localStorage, SESSION, null);
    return email ? toUser(users()[email]) : null;
  };

  return {
    async init() { return sessionUser(); },

    async signUp({ fullName, email, password }) {
      const all = users();
      const key = email.toLowerCase();
      if (all[key]) throw new Error('already registered');
      const salt = crypto.getRandomValues(new Uint32Array(4)).join('-');
      all[key] = {
        id: crypto.randomUUID(), email: key, fullName,
        salt, hash: await hash(password, salt), createdAt: new Date().toISOString(),
      };
      write(localStorage, USERS, all);
      write(localStorage, SESSION, key);
      return { user: toUser(all[key]), needsConfirm: false };
    },

    async signIn({ email, password }) {
      const u = users()[email.toLowerCase()];
      if (!u || (await hash(password, u.salt)) !== u.hash) throw new Error('Invalid login credentials');
      write(localStorage, SESSION, u.email);
      return toUser(u);
    },

    async signOut() { remove(localStorage, SESSION); },

    async requestPasswordReset() {
      throw new Error('Password reset emails need Supabase. In local demo mode, register a new account instead.');
    },

    async updatePassword(password) {
      const me = sessionUser(); if (!me) throw new Error('Log in first.');
      const all = users(); const u = all[me.email];
      u.salt = crypto.getRandomValues(new Uint32Array(4)).join('-');
      u.hash = await hash(password, u.salt);
      write(localStorage, USERS, all);
    },

    async updateProfile({ fullName }) {
      const me = sessionUser(); if (!me) throw new Error('Log in first.');
      const all = users(); all[me.email].fullName = fullName;
      write(localStorage, USERS, all);
      return toUser(all[me.email]);
    },

    async getProgress(userId) { return read(localStorage, PROGRESS, {})[userId] || {}; },

    async completeLesson(userId, courseId, lessonId) {
      const all = read(localStorage, PROGRESS, {});
      const mine = all[userId] || {};
      const list = new Set(mine[courseId] || []); list.add(lessonId);
      mine[courseId] = [...list]; all[userId] = mine;
      write(localStorage, PROGRESS, all);
    },

    async resetProgress(userId, courseId) {
      const all = read(localStorage, PROGRESS, {});
      if (!all[userId]) return;
      if (courseId) delete all[userId][courseId]; else delete all[userId];
      write(localStorage, PROGRESS, all);
    },

    async deleteAccount(userId) {
      const me = sessionUser(); if (!me) return;
      const all = users(); delete all[me.email]; write(localStorage, USERS, all);
      const prog = read(localStorage, PROGRESS, {}); delete prog[userId]; write(localStorage, PROGRESS, prog);
      remove(localStorage, SESSION);
    },

    onAuthChange() { /* local mode changes only through this file */ },
  };
}

// ==========================================================================
// Supabase backend. Tables and security rules: supabase/schema.sql
// ==========================================================================
async function createSupabaseBackend() {
  const { createClient } = await import(SUPABASE_CDN);
  const sb = createClient(CONFIG.SUPABASE_URL, CONFIG.SUPABASE_ANON_KEY, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
  });

  async function loadUser(authUser) {
    if (!authUser) return null;
    const { data } = await sb.from('profiles').select('full_name, created_at').eq('id', authUser.id).maybeSingle();
    return {
      id: authUser.id,
      email: authUser.email,
      fullName: data?.full_name || authUser.user_metadata?.full_name || '',
      createdAt: data?.created_at || authUser.created_at,
    };
  }

  return {
    sb,
    async init() {
      const { data } = await sb.auth.getSession();
      return loadUser(data.session?.user);
    },

    async signUp({ fullName, email, password }) {
      const { data, error } = await sb.auth.signUp({
        email, password,
        options: { data: { full_name: fullName }, emailRedirectTo: pageUrl('index.html') },
      });
      if (error) throw error;
      // Supabase returns a user with no identities when the email is taken
      if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
        throw new Error('already registered');
      }
      return { user: await loadUser(data.session?.user), needsConfirm: !data.session };
    },

    async signIn({ email, password }) {
      const { data, error } = await sb.auth.signInWithPassword({ email, password });
      if (error) throw error;
      return loadUser(data.user);
    },

    async signOut() { await sb.auth.signOut(); },

    async requestPasswordReset(email) {
      const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: pageUrl('reset.html') });
      if (error) throw error;
    },

    async updatePassword(password) {
      const { error } = await sb.auth.updateUser({ password });
      if (error) throw error;
    },

    async updateProfile({ fullName }, userId) {
      const { error } = await sb.from('profiles').update({ full_name: fullName, updated_at: new Date().toISOString() }).eq('id', userId);
      if (error) throw error;
      const { data } = await sb.auth.getUser();
      return loadUser(data.user);
    },

    async getProgress(userId) {
      const { data, error } = await sb.from('lesson_progress').select('course_id, lesson_id').eq('user_id', userId);
      if (error) throw error;
      const map = {};
      for (const row of data) (map[row.course_id] ||= []).push(row.lesson_id);
      return map;
    },

    async completeLesson(userId, courseId, lessonId) {
      const { error } = await sb.from('lesson_progress').upsert(
        { user_id: userId, course_id: courseId, lesson_id: lessonId },
        { onConflict: 'user_id,course_id,lesson_id', ignoreDuplicates: true },
      );
      if (error) throw error;
    },

    async resetProgress(userId, courseId) {
      let q = sb.from('lesson_progress').delete().eq('user_id', userId);
      if (courseId) q = q.eq('course_id', courseId);
      const { error } = await q;
      if (error) throw error;
    },

    async deleteAccount() {
      const { error } = await sb.rpc('delete_user');
      if (error) throw error;
      await sb.auth.signOut();
    },

    onAuthChange(fn) {
      sb.auth.onAuthStateChange((event, session) => {
        if (event === 'INITIAL_SESSION') return;
        // Defer: calling Supabase inside this callback can deadlock
        setTimeout(async () => fn(event, await loadUser(session?.user)), 0);
      });
    },
  };
}

// ==========================================================================
// Public API
// ==========================================================================
export function init() {
  if (ready) return ready;

  const attempt = (async () => {
    try {
      backend = IS_LIVE ? await createSupabaseBackend() : createLocalBackend();
      currentUser = await backend.init();
      if (currentUser) remove(sessionStorage, GUEST_FLAG);
      backend.onAuthChange((event, user) => {
        currentUser = user;
        if (user) remove(sessionStorage, GUEST_FLAG);
        emit();
      });
    } catch (err) {
      console.error('[store] init failed', err);
      backend = null;
      currentUser = null;
      throw err;
    }
    return currentUser;
  })();

  ready = attempt;
  attempt.catch(() => { if (ready === attempt) ready = null; });
  return attempt;
}

export const getUser = () => currentUser;
export const isGuest = () => !currentUser && sessionStorage.getItem(GUEST_FLAG) === '1';
export const onChange = (fn) => { listeners.add(fn); return () => listeners.delete(fn); };

export function enterGuest() { writeFlag(sessionStorage, GUEST_FLAG, '1'); }
export function leaveGuest() {
  remove(sessionStorage, GUEST_FLAG);
  remove(sessionStorage, GUEST_PROGRESS);
}

async function run(fn) {
  try {
    if (!backend) await init();
    return await fn();
  } catch (err) { throw new Error(friendlyError(err)); }
}

export const signUp = (input) => run(async () => {
  const res = await backend.signUp(input);
  if (res.needsConfirm) throw new Error('email not confirmed');
  return res.user;
});

export const signIn = (input) => run(async () => {
  const user = await backend.signIn(input);
  if (!user) throw new Error('invalid login credentials');
  return user;
});

export const signOut = () => run(async () => { await backend.signOut(); });

export const resetPassword = (email) => run(async () => {
  await backend.requestPasswordReset(email);
  return true;
});

export const updatePassword = (password) => run(async () => {
  await backend.updatePassword(password);
  return true;
});

export const updateProfile = (profile) => run(async () => {
  const user = await backend.updateProfile(profile);
  return user;
});

// Progress for whoever is using the site: the logged-in user's saved rows,
// or, for a guest, a map in sessionStorage that clears when the browser closes.
// Shape: { courseId: [lessonId, …] }
const guestProgress = () => read(sessionStorage, GUEST_PROGRESS, {});

export const getProgress = () => run(async () => {
  if (currentUser) return backend.getProgress(currentUser.id);
  return isGuest() ? guestProgress() : {};
});

export const completeLesson = (courseId, lessonId) => run(async () => {
  if (currentUser) return backend.completeLesson(currentUser.id, courseId, lessonId);
  if (!isGuest()) throw new Error('Log in or continue as a guest to save progress.');
  const all = guestProgress();
  all[courseId] = [...new Set([...(all[courseId] || []), lessonId])];
  write(sessionStorage, GUEST_PROGRESS, all);
});

/** Clears one course, or every course when courseId is left out. */
export const resetProgress = (courseId) => run(async () => {
  if (currentUser) return backend.resetProgress(currentUser.id, courseId);
  if (!isGuest()) return;
  const all = guestProgress();
  if (courseId) delete all[courseId]; else for (const k of Object.keys(all)) delete all[k];
  write(sessionStorage, GUEST_PROGRESS, all);
});

export const deleteAccount = () => run(async () => {
  await backend.deleteAccount(currentUser?.id);
});
