// ==========================================================================
// Lesson engine, shared by perspective.html, lines.html, basic-strokes.html.
// The page only sets data-course on <main>. Lessons come from courses-data.js.
// A lesson counts as done only when the learner presses "Mark complete",
// never just by opening it, so progress can't jump ahead or go backwards.
// ==========================================================================

import { initPage, esc, toast, flash, go } from './app.js';
import * as store from './store.js';
import { getCourse, courseStats } from './courses-data.js';

const CHECK = '<svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="M2.5 6.2 5 8.6l4.5-5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';

const PLAY = '<svg width="28" height="28" viewBox="0 0 28 28" aria-hidden="true"><path d="M10 7.5v13l11-6.5z" fill="currentColor"/></svg>';
const YT_ID = /^[A-Za-z0-9_-]{11}$/; // YouTube video ids are 11 of these characters

const main = document.getElementById('main');
const course = getCourse(main.dataset.course);

await initPage({ access: 'member', active: 'courses' });

if (!course) {
  main.innerHTML = `<div class="wrap section"><div class="empty-state"><h2>Course not found</h2><p>This page isn’t linked to a course yet.</p><a class="btn" href="courses.html">Back to my courses</a></div></div>`;
  throw new Error(`Unknown course: ${main.dataset.course}`);
}

let progress = {};
try { progress = await store.getProgress(); } catch (err) { toast(`Couldn’t load progress: ${err.message}`, 'error'); }

const lessons = course.lessons;
let index = 0;

renderShell();
if (lessons.length) {
  index = indexFromHash();
  renderLesson(false);
  window.addEventListener('hashchange', () => { index = indexFromHash(); renderLesson(true); });
}

function stats() { return courseStats(course, progress); }

function indexFromHash() {
  let id = '';
  try { id = decodeURIComponent(location.hash.slice(1)); } catch { /* malformed fragment falls back to next lesson */ }
  const i = lessons.findIndex((l) => l.id === id);
  if (i >= 0) return i;
  // No (or unknown) hash: open the first lesson not yet done
  const next = stats().next;
  return next ? lessons.indexOf(next) : 0;
}

function renderShell() {
  document.title = `${course.title} | Courseware`;
  main.innerHTML = `
    <section class="course-head">
      <div class="wrap">
        <nav class="crumbs" aria-label="Breadcrumb"><a href="courses.html">My courses</a> / Module ${course.module}</nav>
        <div class="course-head-row">
          <div>
            <h1>${esc(course.title)}</h1>
            <p class="muted">${esc(course.summary)}</p>
          </div>
          <div class="progress-box" id="progress-box"></div>
        </div>
      </div>
    </section>
    <div class="wrap">
      ${lessons.length ? `
      <div class="lesson-layout">
        <aside class="lesson-nav" aria-labelledby="lesson-nav-title">
          <h2 id="lesson-nav-title">Lessons</h2>
          <ol id="lesson-list"></ol>
          <button class="text-btn restart" type="button" id="restart-btn">Restart this course</button>
        </aside>
        <article class="lesson-article" id="lesson-article" aria-live="polite"></article>
      </div>` : `
      <div class="section"><div class="empty-state">
        <h2>Lessons are on the way</h2>
        <p>This course is set up and ready. Lessons will appear here as soon as they’re added.</p>
        <a class="btn" href="courses.html">Back to my courses</a>
      </div></div>`}
    </div>`;

  document.getElementById('restart-btn')?.addEventListener('click', async () => {
    if (!confirm(`Restart ${course.title}? Your completed lessons in this course will be cleared.`)) return;
    try {
      await store.resetProgress(course.id);
      progress[course.id] = [];
      location.hash = lessons[0].id;
      index = 0; renderLesson(true);
      toast('Course restarted.');
    } catch (err) { toast(err.message, 'error'); }
  });
  renderProgress();
}

function renderProgress() {
  const s = stats();
  document.getElementById('progress-box').innerHTML = `
    <div class="progress-meta"><span>${s.doneCount} of ${s.total} lessons done</span><b>${s.pct}%</b></div>
    <div class="progress-track" role="progressbar" aria-label="${esc(course.title)} progress" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${s.pct}">
      <div class="progress-fill" style="width:${s.pct}%"></div>
    </div>`;
}

function renderList() {
  const done = stats().done;
  document.getElementById('lesson-list').innerHTML = lessons.map((l, i) => {
    const isDone = done.includes(l.id);
    return `<li><a href="#${l.id}" class="${isDone ? 'is-done' : ''}"${i === index ? ' aria-current="step"' : ''}>
      <span class="step-dot">${isDone ? CHECK : i + 1}</span>
      <span>${esc(l.title)}${isDone ? '<span class="sr-only"> (completed)</span>' : ''}</span>
    </a></li>`;
  }).join('');
}

function renderLesson(moveFocus) {
  const lesson = lessons[index];
  const isDone = stats().done.includes(lesson.id);
  const isLast = index === lessons.length - 1;
  const prev = lessons[index - 1];
  const next = lessons[index + 1];

  let primary;
  if (!isDone) primary = `<button class="btn" type="button" id="complete-btn">${isLast ? 'Mark complete and finish' : 'Mark complete and continue'}</button>`;
  else if (next) primary = `<a class="btn" href="#${next.id}">Next lesson</a>`;
  else primary = `<a class="btn" href="courses.html">Back to my courses</a>`;

  const article = document.getElementById('lesson-article');
  article.innerHTML = `
    <span class="lesson-count">Lesson ${index + 1} of ${lessons.length}</span>
    <h2 id="lesson-title" tabindex="-1">${esc(lesson.title)}</h2>
    ${videoBlock(lesson)}
    <div class="lesson-content">${lesson.content}</div>
    <div class="lesson-controls">
      ${prev ? `<a class="btn btn-ghost" href="#${prev.id}">Previous</a>` : '<span></span>'}
      <div class="right">
        ${isDone ? `<span class="done-chip">${CHECK} Completed</span>` : ''}
        ${primary}
      </div>
    </div>`;

  document.getElementById('complete-btn')?.addEventListener('click', () => complete(lesson, next));
  document.getElementById('video-play')?.addEventListener('click', () => playVideo(lesson));
  renderList();
  renderProgress();
  if (moveFocus) {
    document.getElementById('lesson-title').focus({ preventScroll: true });
    article.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
  }
}

// --------------------------------------------------------------------------
// Lesson videos (unlisted YouTube)
// A lesson may have: video: { youtube: 'VIDEO_ID', length: '5:22', credit: 'Video by …' }
// Nothing loads from YouTube until the learner presses play, so opening a
// lesson sets no third-party cookies. An empty id shows "Video coming soon".
// --------------------------------------------------------------------------
function videoBlock(lesson) {
  const v = lesson.video;
  if (!v) return '';
  const credit = v.credit ? `<p class="video-credit">${esc(v.credit)}</p>` : '';
  if (!YT_ID.test(v.youtube || '')) {
    return `<figure class="lesson-video is-pending"><div class="video-frame"><p>Video coming soon</p></div>${credit}</figure>`;
  }
  const length = v.length ? `<span class="video-length">${esc(v.length)}</span>` : '';
  return `<figure class="lesson-video"><div class="video-frame" id="video-frame">
      <button class="video-play" type="button" id="video-play">
        <span class="video-play-icon">${PLAY}</span>
        <span>Play video${length ? ` · ${length}` : ''}</span>
        <span class="sr-only">: ${esc(lesson.title)}</span>
      </button>
      <p class="video-note">Plays from YouTube</p>
    </div>${credit}</figure>`;
}

function playVideo(lesson) {
  const frame = document.getElementById('video-frame');
  const id = lesson.video.youtube;
  frame.innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&modestbranding=1"
    title="${esc(lesson.title)} (video)" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen
    referrerpolicy="strict-origin-when-cross-origin"></iframe>`;
  frame.querySelector('iframe').focus();
}

async function complete(lesson, next) {
  const btn = document.getElementById('complete-btn');
  btn.disabled = true; btn.textContent = 'Saving…';
  try {
    await store.completeLesson(course.id, lesson.id);
    progress[course.id] = [...new Set([...(progress[course.id] || []), lesson.id])];
    const s = stats();
    if (s.status === 'completed') {
      flash(`You finished ${course.title}. Nice work.`);
      go('courses.html');
      return;
    }
    if (next) { location.hash = next.id; return; }
    // Last lesson done but earlier ones skipped: point to the first gap
    toast(`Saved. ${s.total - s.doneCount} lesson${s.total - s.doneCount === 1 ? '' : 's'} left in this course.`, 'success');
    location.hash = s.next.id;
  } catch (err) {
    toast(err.message, 'error');
    btn.disabled = false; btn.textContent = 'Try again';
  }
}
