// ==========================================================================
// Lesson helper: answers learners' questions from this course's own lessons.
//
// A small AI language model (all-MiniLM-L6-v2, about 23 MB, runs in the
// browser through Transformers.js on any device) turns the question and every
// paragraph of the current module into "meaning" vectors, then picks the
// paragraphs closest in meaning. The answer is always the course's own text,
// quoted with a link to its lesson. Nothing is generated, so the helper can't
// invent facts. Questions that match nothing in the module well enough get
// "Sorry, this may not be related to the lesson at hand."
//
// Why no chatbot that writes its own answers: free models small enough to run
// in a browser (tested: SmolLM2-360M, Qwen2.5-0.5B) ignored the "lesson notes
// only" rule, answered off-topic requests and made up wrong definitions.
//
// Privacy: questions are processed on the device. Nothing is sent or saved,
// and the conversation is deleted when the learner leaves the lesson.
// The model files download once from Hugging Face and stay in the browser cache.
// ==========================================================================

import { esc } from './app.js';

const TRANSFORMERS = 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@4.3.2/dist/transformers.min.js';
const MODEL_ID = 'Xenova/all-MiniLM-L6-v2';
export const REFUSE = 'Sorry, this may not be related to the lesson at hand.';
const MIN_SCORE = 0.45;     // below this, the question isn't about this module
const KEYWORD_WEIGHT = 0.2; // boost for passages that share the question's key words
const SAME_LESSON = 0.03;   // small preference for the lesson the learner is on
const TASK_PENALTY = 0.08;  // explanations rank above "Try this today" and practice instructions
const NO_SHARED_WORDS = 0.55; // a question sharing no key word with the lessons must match this closely
const ALL_WORDS_FOUND = 0.2;  // a short question whose key words all appear in a paragraph needs only this
const DEFINITION_BOOST = 0.12; // "what is X?" prefers the sentence that defines X ("X is…", "X uses…")
const MAX_QUESTION = 200;

const STOP = new Set(('a an and are as at be but by can could do does did for from had has have how i if in into is it its '
  + 'me my of on or our should so than that the their them then there these they this to too was we what when where which '
  + 'who whom why will with would you your yours make makes making use using get draw drawing about just like').split(' '));

let embedder = null;          // Promise of the feature-extraction pipeline
let index = null;             // { courseId, passages: [{ lessonId, lessonTitle, text, words }], vectors }
let chat = [];                // [{ q, result }] for the current lesson only

export const hasHelperChat = () => chat.length > 0;

export function clearHelper() {
  chat = [];
  const log = document.getElementById('lh-log');
  if (log) log.innerHTML = '';
  const input = document.getElementById('lh-input');
  if (input) input.value = '';
}

export function helperBlock() {
  return `
    <section class="lesson-helper" aria-labelledby="lh-title">
      <h3 id="lh-title">Ask the lesson helper</h3>
      <p class="sc-privacy">The helper answers only from this module’s lessons. It runs on this device: your questions aren’t sent anywhere or saved, and the conversation is deleted when you leave this lesson.</p>
      <div class="lh-log" id="lh-log" aria-live="polite"></div>
      <form class="lh-form" id="lh-form">
        <label class="sr-only" for="lh-input">Your question about this lesson</label>
        <input id="lh-input" type="text" maxlength="${MAX_QUESTION}" autocomplete="off" placeholder="For example: what is reflected light?">
        <button class="btn" type="submit" id="lh-ask">Ask</button>
      </form>
    </section>`;
}

export function mountHelper(course, lesson) {
  const form = document.getElementById('lh-form');
  if (!form) return;
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const input = document.getElementById('lh-input');
    const btn = document.getElementById('lh-ask');
    const q = input.value.trim().slice(0, MAX_QUESTION);
    if (!q) { input.focus(); return; }
    const entry = { q, result: null };
    chat.push(entry);
    input.value = '';
    btn.disabled = true;
    render(course);
    try {
      entry.result = await askHelper(course, lesson, q, (msg) => {
        const pending = document.getElementById('lh-pending');
        if (pending) pending.textContent = msg;
      });
    } catch {
      entry.result = { error: true };
    }
    if (chat.includes(entry)) render(course); // skip if the learner left meanwhile
    btn.disabled = false;
    input.focus();
  });
}

function render(course) {
  const log = document.getElementById('lh-log');
  if (!log) return;
  log.innerHTML = chat.map(({ q, result }) => {
    let answer;
    if (!result) answer = '<p class="lh-pending" id="lh-pending">Thinking…</p>';
    else if (result.error) answer = '<p>The helper couldn’t start on this device right now. Try again, or check the lesson text above.</p>';
    else if (!result.passages.length) answer = `<p>${REFUSE}</p><p class="sc-note">Try asking about something in ${esc(course.title)}, using words from the lessons.</p>`;
    else {
      answer = result.passages.map((p) => `
        <blockquote><p>${esc(p.text)}</p>
          <footer>From <a href="#${esc(p.lessonId)}">${esc(p.lessonTitle)}</a></footer>
        </blockquote>`).join('');
    }
    return `<div class="lh-turn"><p class="lh-q"><span class="sr-only">You asked: </span>${esc(q)}</p><div class="lh-a">${answer}</div></div>`;
  }).join('');
}

// --------------------------------------------------------------------------
// Search
// --------------------------------------------------------------------------
function words(text) {
  return text.toLowerCase().match(/[a-z]{3,}/g)?.filter((w) => !STOP.has(w)).map((w) => w.replace(/(es|s)$/, '')) || [];
}

function passagesFor(course) {
  const out = [];
  for (const l of course.lessons) {
    const doc = new DOMParser().parseFromString(`<div>${l.content}</div>`, 'text/html');
    let heading = '';
    for (const el of doc.querySelectorAll('h3, p, li, figcaption')) {
      if (el.tagName === 'H3') { heading = el.textContent.trim(); continue; }
      if (el.tagName === 'LI' && el.querySelector('figure, li')) continue;
      const text = el.textContent.replace(/\s+/g, ' ').trim();
      if (text.length < 25) continue;
      const context = `${l.title}. ${heading ? `${heading}. ` : ''}`;
      const task = el.matches('.try') || !!el.closest('.practice-sheet, .step-gallery') || /^practice/i.test(heading);
      out.push({ lessonId: l.id, lessonTitle: l.title, text, task, embedText: context + text, words: new Set(words(context + text)) });
    }
  }
  return out;
}

async function getEmbedder(onStatus) {
  embedder ??= (async () => {
    onStatus('Getting the helper ready. The first time, this downloads about 23 MB…');
    const T = await import(TRANSFORMERS);
    return T.pipeline('feature-extraction', MODEL_ID, { dtype: 'q8', device: 'wasm' });
  })();
  try { return await embedder; } catch (err) { embedder = null; throw err; }
}

async function getIndex(course, embed, onStatus) {
  if (index?.courseId === course.id) return index;
  onStatus('Reading this module’s lessons…');
  const passages = passagesFor(course);
  const out = await embed(passages.map((p) => p.embedText), { pooling: 'mean', normalize: true });
  index = { courseId: course.id, passages, vectors: out.tolist() };
  return index;
}

// "What is hatching?", "define value", "eye level?" -> 'hatching', 'value', 'eye level'
function definitionTerm(question) {
  const m = question.toLowerCase().trim().replace(/[?!.]+$/, '')
    .match(/^(?:what(?:'s| is| are| does)|define|meaning of|explain)\s+(?:a |an |the )?(.+?)(?: mean)?$/);
  const term = m ? m[1] : (question.trim().split(/\s+/).length <= 3 ? question.toLowerCase().replace(/[?!.]+$/, '').trim() : null);
  return term && /^[a-z][a-z -]{1,40}$/.test(term) ? term : null;
}

function defines(text, term) {
  const t = text.toLowerCase();
  const stem = term.replace(/(es|s)$/, '');
  const at = t.indexOf(stem);
  if (at < 0) return false;
  const after = t.slice(at + stem.length).replace(/^[a-z]*/, ''); // allow plural / -ing endings
  if (!['', 'a', 'an', 'the'].includes(t.slice(0, at).trim())) return false; // the term must open the sentence
  return /^\s*(?:\([^)]*\)\s*)?(?:(?:is|are|uses|use|means|builds|build|makes|forms|happens|gives|lets)\b|:)/.test(after);
}

export async function askHelper(course, lesson, question, onStatus = () => {}) {
  const embed = await getEmbedder(onStatus);
  const { passages, vectors } = await getIndex(course, embed, onStatus);
  onStatus('Thinking…');
  const q = (await embed(question, { pooling: 'mean', normalize: true })).tolist()[0];
  const qWords = [...new Set(words(question))];
  const term = definitionTerm(question);

  const ranked = passages.map((p, i) => {
    const meaning = vectors[i].reduce((s, x, k) => s + x * q[k], 0);
    const shared = qWords.length ? qWords.filter((w) => p.words.has(w)).length / qWords.length : 0;
    const score = meaning + KEYWORD_WEIGHT * shared + (p.lessonId === lesson.id ? SAME_LESSON : 0) - (p.task ? TASK_PENALTY : 0)
      + (term && defines(p.text, term) ? DEFINITION_BOOST : 0);
    return { ...p, score, meaning, shared };
  }).sort((a, b) => b.score - a.score);

  const best = ranked[0];
  const onTopic = best && (
    (best.score >= MIN_SCORE && (best.shared > 0 || best.meaning >= NO_SHARED_WORDS))
    || (best.shared === 1 && best.meaning >= ALL_WORDS_FOUND)
  );
  if (!onTopic) return { passages: [], top: best?.score ?? 0 };
  // A second paragraph helps when it is nearly as relevant and says something different
  const second = ranked.find((p) => p !== best && p.text !== best.text && p.score >= Math.max(MIN_SCORE, best.score - 0.06));
  return { passages: second ? [best, second] : [best], top: best.score };
}
