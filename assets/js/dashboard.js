import { initPage, esc, firstName, toast } from './app.js';
import * as store from './store.js';
import { COURSES, courseStats, STATUS_LABEL } from './courses-data.js';
import { cardArt } from './art.js';

const CHECK = '<svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="M2.5 6.2 5 8.6l4.5-5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const CHEV = '<svg class="chev" width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="m3.5 5.5 3.5 3.5 3.5-3.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';

const { user, guest } = await initPage({ access: 'member', active: 'courses' });

if (user) document.getElementById('dash-title').textContent = `${firstName(user)}’s learning journey`;
if (guest) {
  document.getElementById('guest-note').innerHTML = `
    <p class="notice notice-gold" style="margin-bottom:2rem">
      <span><strong>You’re in guest mode.</strong> Progress clears when you close the browser.
      <a href="index.html?tab=register" id="guest-register">Create a free account</a> to keep it.</span>
    </p>`;
  document.getElementById('guest-register').addEventListener('click', () => store.leaveGuest());
}

let progress = {};
try {
  progress = await store.getProgress();
} catch (err) {
  toast(`Couldn’t load progress: ${err.message}`, 'error');
}

render();

function render() {
  const rows = COURSES.map((course) => ({ course, s: courseStats(course, progress) }));
  const withLessons = rows.filter((r) => r.s.total > 0);
  const totalLessons = withLessons.reduce((n, r) => n + r.s.total, 0);
  const doneLessons = withLessons.reduce((n, r) => n + r.s.doneCount, 0);
  const overall = totalLessons ? Math.round((doneLessons / totalLessons) * 100) : 0;
  const completed = rows.filter((r) => r.s.status === 'completed').length;
  const inProgress = rows.filter((r) => r.s.status === 'in-progress').length;

  document.getElementById('stats').innerHTML = [
    [`${overall}%`, 'Overall progress'],
    [`${doneLessons}/${totalLessons}`, 'Lessons done'],
    [completed, 'Courses completed'],
    [inProgress, 'In progress'],
  ].map(([v, l]) => `<div class="stat"><span class="stat-value">${v}</span><span class="stat-label">${l}</span></div>`).join('');

  document.getElementById('course-grid').innerHTML = rows.map(({ course, s }) => {
    const cta = s.status === 'soon' ? '' :
      `<a class="btn btn-sm" href="${course.page}${s.next ? `#${s.next.id}` : ''}">${
        s.status === 'completed' ? 'Review course' : s.status === 'in-progress' ? 'Continue' : 'Start course'
      }<span class="sr-only">: ${esc(course.title)}</span></a>`;

    const lessons = course.lessons.length ? `
      <button class="lesson-toggle" type="button" aria-expanded="false" aria-controls="lessons-${course.id}">
        <span>Lessons (${s.total})</span>${CHEV}
      </button>
      <ol class="lesson-links" id="lessons-${course.id}" hidden>
        ${course.lessons.map((l, i) => {
          const done = s.done.includes(l.id);
          return `<li><a href="${course.page}#${l.id}" class="${done ? 'is-done' : ''}">
            <span class="step-dot">${done ? CHECK : i + 1}</span>
            <span>${esc(l.title)}${done ? '<span class="sr-only"> (completed)</span>' : ''}</span>
          </a></li>`;
        }).join('')}
      </ol>` : '';

    return `
      <article class="course-card">
        <div class="card-art">${cardArt(course.art)}<span class="module-tag">Module ${course.module}</span></div>
        <div class="card-body">
          <div class="card-title-row">
            <h3>${esc(course.title)}</h3>
            <span class="badge badge-${s.status}">${STATUS_LABEL[s.status]}</span>
          </div>
          <p>${esc(course.summary)}</p>
          <div class="progress-meta"><span>${s.doneCount} of ${s.total} lessons</span><b>${s.pct}%</b></div>
          <div class="progress-track" role="progressbar" aria-label="${esc(course.title)} progress"
               aria-valuemin="0" aria-valuemax="100" aria-valuenow="${s.pct}">
            <div class="progress-fill" style="width:${s.pct}%"></div>
          </div>
          <div class="card-foot">
            <span class="muted small">${s.next ? `Next: ${esc(s.next.title)}` : s.status === 'soon' ? 'Lessons are on the way.' : 'All lessons done.'}</span>
            ${cta}
          </div>
        </div>
        ${lessons}
      </article>`;
  }).join('');

  document.querySelectorAll('.lesson-toggle').forEach((btn) => {
    btn.addEventListener('click', () => {
      const list = document.getElementById(btn.getAttribute('aria-controls'));
      const open = btn.getAttribute('aria-expanded') !== 'true';
      btn.setAttribute('aria-expanded', String(open));
      list.hidden = !open;
    });
  });
}

// Coming back from a lesson in another tab: refresh numbers
window.addEventListener('pageshow', async (e) => {
  if (!e.persisted) return;
  try { progress = await store.getProgress(); render(); } catch { /* keep old numbers */ }
});
