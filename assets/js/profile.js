import { initPage, esc, initials, toast, flash, go, getTheme, setTheme } from './app.js';
import * as store from './store.js';
import { COURSES, courseStats, STATUS_LABEL } from './courses-data.js';

const $ = (sel) => document.querySelector(sel);
const { user } = await initPage({ access: 'account' });

function setMsg(id, text, type = 'success') {
  const el = document.getElementById(id);
  el.textContent = text;
  el.className = `form-msg ${text ? type : ''}`;
}

// ---------- identity ----------
function renderIdentity(u) {
  $('#profile-avatar').textContent = initials(u.fullName, u.email);
  $('#profile-name').textContent = u.fullName || 'Your profile';
  const since = u.createdAt ? new Date(u.createdAt).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' }) : '';
  $('#profile-since').textContent = since ? `Member since ${since}` : '';
}
renderIdentity(user);
$('#full-name').value = user.fullName || '';
$('#email').value = user.email || '';

// ---------- details ----------
$('#details-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const input = $('#full-name');
  const fullName = input.value.trim().replace(/\s+/g, ' ');
  if (fullName.length < 2) { input.setAttribute('aria-invalid', 'true'); input.focus(); return setMsg('details-msg', 'Enter your full name.', 'error'); }
  input.setAttribute('aria-invalid', 'false');
  const btn = e.submitter; btn.disabled = true;
  try {
    const updated = await store.updateProfile({ fullName });
    renderIdentity(updated);
    setMsg('details-msg', 'Changes saved.');
  } catch (err) { setMsg('details-msg', err.message, 'error'); }
  btn.disabled = false;
});

// ---------- password ----------
$('#password-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const pw = $('#new-password'); const confirm = $('#confirm-password');
  if (pw.value.length < 8) { pw.focus(); return setMsg('password-msg', 'Password needs at least 8 characters.', 'error'); }
  if (pw.value !== confirm.value) { confirm.focus(); return setMsg('password-msg', 'Passwords don’t match.', 'error'); }
  const btn = e.submitter; btn.disabled = true;
  try {
    await store.updatePassword(pw.value);
    e.target.reset();
    setMsg('password-msg', 'Password updated.');
  } catch (err) { setMsg('password-msg', err.message, 'error'); }
  btn.disabled = false;
});

// ---------- progress ----------
async function renderProgress() {
  let progress = {};
  try { progress = await store.getProgress(); } catch (err) { toast(err.message, 'error'); }
  $('#progress-list').innerHTML = COURSES.map((c) => {
    const s = courseStats(c, progress);
    return `<li>
      <div class="progress-meta"><span><a href="${c.page}">${esc(c.title)}</a> <span class="muted">(${STATUS_LABEL[s.status]})</span></span><b>${s.pct}%</b></div>
      <div class="progress-track" role="progressbar" aria-label="${esc(c.title)} progress" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${s.pct}">
        <div class="progress-fill" style="width:${s.pct}%"></div>
      </div>
    </li>`;
  }).join('');
}
renderProgress();

// ---------- theme ----------
const themeSelect = $('#theme-select');
themeSelect.value = getTheme();
themeSelect.addEventListener('change', () => setTheme(themeSelect.value));

// ---------- export ----------
$('#export-btn').addEventListener('click', async () => {
  try {
    const data = await store.exportData();
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = Object.assign(document.createElement('a'), { href: url, download: `courseware-my-data-${new Date().toISOString().slice(0, 10)}.json` });
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast('Your data was downloaded.', 'success');
  } catch (err) { toast(err.message, 'error'); }
});

// ---------- reset all progress ----------
$('#reset-all-btn').addEventListener('click', async () => {
  if (!confirm('Reset progress in every course? Completed lessons will be cleared.')) return;
  try { await store.resetProgress(); await renderProgress(); toast('All progress reset.', 'success'); }
  catch (err) { toast(err.message, 'error'); }
});

// ---------- delete account ----------
const dialog = $('#delete-dialog');
const confirmInput = $('#delete-confirm');
$('#delete-btn').addEventListener('click', () => {
  confirmInput.value = ''; setMsg('delete-msg', '');
  dialog.showModal(); confirmInput.focus();
});
$('#delete-cancel').addEventListener('click', () => dialog.close());
$('#delete-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  if (confirmInput.value.trim() !== 'DELETE') { confirmInput.focus(); return setMsg('delete-msg', 'Type DELETE in capital letters to confirm.', 'error'); }
  const btn = $('#delete-confirm-btn'); btn.disabled = true; btn.textContent = 'Deleting…';
  try {
    await store.deleteAccount();
    flash('Your account and data were deleted.');
    go('index.html');
  } catch (err) {
    setMsg('delete-msg', err.message, 'error');
    btn.disabled = false; btn.textContent = 'Delete forever';
  }
});
