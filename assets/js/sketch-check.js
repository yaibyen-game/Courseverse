// ==========================================================================
// Sketch check: feedback on a learner's own drawing, entirely on their device.
//
// 1. Measurements (every browser, instant): the picture is read into a canvas
//    and its tones are measured: value range, how many value steps it uses,
//    and whether it has halftones.
// 2. On-device AI (optional, browsers with WebGPU): a small vision model,
//    SmolVLM-500M, runs inside the browser through Transformers.js. It only
//    answers narrow questions (is this a camera photo? is it shaded?
//    where is the light?) because its free-form advice proved unreliable.
//    The model files download once from Hugging Face and stay in the browser
//    cache. The sketch itself is never sent anywhere.
//
// Nothing is saved. The picture and feedback live in this page only, and are
// cleared when the learner leaves the lesson (see lesson.js).
//
// A lesson opts in with: sketchCheck: 'tone'
// ==========================================================================

import { esc } from './app.js';

const MAX_SIDE = 480; // analysis size; plenty for tone measurements
const STEPS = 9;      // matches the nine-step value scale in the lessons
const TRANSFORMERS = 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@4.3.2/dist/transformers.min.js';
const MODEL_ID = 'HuggingFaceTB/SmolVLM-500M-Instruct';
const OFF_TOPIC = 'Sorry, this may not be related to the lesson at hand.';

let state = null; // { url, canvas, result } while the learner has feedback on screen
let ai = null;    // Promise of { processor, model, RawImage } once loading starts

export const hasSketchFeedback = () => !!state;

export function clearSketchCheck() {
  if (state?.url) URL.revokeObjectURL(state.url);
  state = null;
  const out = document.getElementById('sc-result');
  if (out) out.innerHTML = '';
  const file = document.getElementById('sc-file');
  if (file) file.value = '';
}

export function sketchCheckBlock(lesson) {
  if (!lesson.sketchCheck) return '';
  return `
    <section class="sketch-check" aria-labelledby="sc-title">
      <h3 id="sc-title">Check your sketch</h3>
      <p>Take a photo or scan of your drawing for this lesson and get feedback on its shading.</p>
      <p class="sc-privacy">Your sketch stays on this device. Nothing is uploaded or saved, and the feedback is deleted when you leave this lesson.</p>
      <label class="btn btn-ghost sc-pick">
        <input type="file" id="sc-file" accept="image/*">
        <span>Choose a sketch</span>
      </label>
      <div id="sc-result" aria-live="polite"></div>
    </section>`;
}

export function mountSketchCheck(lesson) {
  const input = document.getElementById('sc-file');
  if (!input) return;
  input.addEventListener('change', async () => {
    const file = input.files?.[0];
    if (!file) return;
    clearSketchCheck();
    const out = document.getElementById('sc-result');
    if (!file.type.startsWith('image/')) { out.innerHTML = `<p class="sc-note">${OFF_TOPIC} Choose a photo or scan of your drawing.</p>`; return; }
    const url = URL.createObjectURL(file);
    try {
      const canvas = await loadCanvas(url);
      const result = measure(canvas);
      state = { url, canvas, result };
      render(lesson);
    } catch {
      URL.revokeObjectURL(url);
      out.innerHTML = '<p class="sc-note">That picture couldn’t be opened. Try a JPG or PNG photo of your drawing.</p>';
    }
  });
}

// --------------------------------------------------------------------------
// Measurements
// --------------------------------------------------------------------------
function loadCanvas(url) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, MAX_SIDE / Math.max(img.naturalWidth, img.naturalHeight));
      const c = document.createElement('canvas');
      c.width = Math.max(1, Math.round(img.naturalWidth * scale));
      c.height = Math.max(1, Math.round(img.naturalHeight * scale));
      const ctx = c.getContext('2d', { willReadFrequently: true });
      ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height); // transparent PNGs read as paper
      ctx.drawImage(img, 0, 0, c.width, c.height);
      resolve(c);
    };
    img.onerror = reject;
    img.src = url;
  });
}

function percentile(hist, total, p) {
  let acc = 0;
  for (let v = 0; v < 256; v++) { acc += hist[v]; if (acc >= total * p) return v; }
  return 255;
}

// Tones are measured on a softened copy (longest side TONE_SIDE px), which
// averages pencil grain into even tones. Only pixels whose whole neighborhood
// is drawn count as shaded area, so outlines and the soft edges of lines are
// left out: the edge of a single black line would otherwise hold every gray.
const TONE_SIDE = 160;
const AREA_RADIUS = 2; // 5 x 5 neighborhood

function toneMap(canvas) {
  let src = canvas;
  while (Math.max(src.width, src.height) > TONE_SIDE) {
    const k = Math.max(TONE_SIDE / Math.max(src.width, src.height), 0.5); // halve at most per pass, so pixels average evenly
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(src.width * k));
    c.height = Math.max(1, Math.round(src.height * k));
    const ctx = c.getContext('2d', { willReadFrequently: true });
    ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(src, 0, 0, c.width, c.height);
    src = c;
  }
  return src;
}

function measure(canvas) {
  // Color check on the full picture; tone checks on the blurred copy
  const full = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data;
  let colorful = 0;
  for (let p = 0; p < full.length; p += 4) {
    if (Math.max(full[p], full[p + 1], full[p + 2]) - Math.min(full[p], full[p + 1], full[p + 2]) > 60) colorful++;
  }

  const small = toneMap(canvas);
  const px = small.getContext('2d').getImageData(0, 0, small.width, small.height).data;
  const n = small.width * small.height;
  const lum = new Uint8Array(n);
  const hist = new Uint32Array(256);
  for (let i = 0, p = 0; i < n; i++, p += 4) {
    const l = Math.round(0.2126 * px[p] + 0.7152 * px[p + 1] + 0.0722 * px[p + 2]);
    lum[i] = l; hist[l]++;
  }

  // Paper is the bright tone most of the picture shares. Normalising to it
  // means a phone photo of white paper (often light gray) still reads as white.
  const paper = Math.max(percentile(hist, n, 0.75), 1);
  const cut = paper - 18; // clearly darker than paper counts as drawing
  const result = { colorful: colorful / (full.length / 4), paperTone: paper, coverage: 0, stepsUsed: [], darkestStep: STEPS - 1, midShare: 0 };
  if (paper < 90) return result;

  const w = small.width, h = small.height;
  let marks = 0;
  for (let i = 0; i < n; i++) if (lum[i] < cut) marks++;
  result.marks = marks / n; // anything drawn, lines included

  const steps = new Uint32Array(STEPS);
  let drawn = 0;
  for (let y = AREA_RADIUS; y < h - AREA_RADIUS; y++) {
    for (let x = AREA_RADIUS; x < w - AREA_RADIUS; x++) {
      const i = y * w + x;
      if (lum[i] >= cut) continue;
      let solid = true;
      for (let dy = -AREA_RADIUS; dy <= AREA_RADIUS && solid; dy++) {
        for (let dx = -AREA_RADIUS; dx <= AREA_RADIUS; dx++) {
          if (lum[i + dy * w + dx] >= cut) { solid = false; break; }
        }
      }
      if (!solid) continue;
      drawn++;
      steps[Math.min(STEPS - 1, Math.floor(Math.min(1, lum[i] / paper) * STEPS))]++;
    }
  }
  result.coverage = drawn / n;
  if (drawn < n * 0.01) return result;

  // A value step counts when a real area of the drawing uses it.
  // The lightest step (paper and highlights) always counts.
  for (let s = 0; s < STEPS - 1; s++) if (steps[s] >= drawn * 0.04) result.stepsUsed.push(s);
  result.stepsUsed.push(STEPS - 1);
  result.darkestStep = result.stepsUsed[0];
  let mids = 0;
  for (let s = 3; s <= 6; s++) mids += steps[s];
  result.midShare = mids / drawn;
  return result;
}

// --------------------------------------------------------------------------
// Feedback, written from the lesson's own teaching
// --------------------------------------------------------------------------
function notes(r) {
  if (r.paperTone < 90) return { stop: 'This picture is too dark to read. Take the photo again in good, even light.' };
  if (r.colorful > 0.25) return { stop: `${OFF_TOPIC} It looks like a color photo or picture, not a pencil sketch.` };
  if (r.stepsUsed.length < 2 && r.marks >= 0.01) return { stop: 'I can see lines but no shading yet. Follow the steps in this lesson: lay a light tone over the whole form, then darken the shadow side, then deepen the core.' };
  if (r.stepsUsed.length < 2) return { stop: 'I couldn’t find a drawing in this picture. Make sure your sketch fills most of the photo.' };

  const good = [], next = [];
  const count = r.stepsUsed.length;
  if (count >= 5) good.push(`You use ${count} of the 9 values on the value scale, enough for a form to turn smoothly.`);
  else next.push(`You use ${count} of the 9 values on the value scale. A round form usually needs at least five: highlight, halftone, core shadow, reflected light and cast shadow.`);

  if (r.darkestStep <= 1) good.push('Your darkest tone is close to black, so the core and the cast shadow read clearly.');
  else next.push('Your darkest tone is still a mid gray. Press harder or layer more strokes in the core shadow and right under the object, where the cast shadow is darkest.');

  if (r.midShare < 0.25 && count >= 3) next.push('The tones jump from light to dark. Build halftones in between so the form turns gradually.');
  else if (count >= 4) good.push('You have plenty of halftones between your lights and darks.');

  if (r.coverage < 0.03) next.push('The drawing is small in the photo. Move closer so it fills more of the picture for a better reading.');
  return { good, next };
}

function render(lesson) {
  const out = document.getElementById('sc-result');
  if (!state || !out) return;
  const r = state.result;
  const n = notes(r);
  const chips = Array.from({ length: STEPS }, (_, s) => {
    const used = r.stepsUsed.includes(s);
    const shade = Math.round(((s + 0.5) / STEPS) * 255);
    return `<li class="${used ? 'is-used' : ''}"><span style="background:rgb(${shade},${shade},${shade})"></span><span class="sr-only">${used ? 'used' : 'not used'}</span></li>`;
  }).join('');

  out.innerHTML = `
    <div class="sc-card">
      <img class="sc-preview" src="${state.url}" alt="Your sketch">
      <div class="sc-body">
        ${n.stop ? `<p class="sc-note">${esc(n.stop)}</p>` : `
          <p class="sc-label">Values in your sketch</p>
          <ul class="sc-scale" aria-label="The nine value steps, darkest first. Steps found in your sketch are marked.">${chips}</ul>
          ${n.good.length ? `<h4>What’s working</h4><ul>${n.good.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>` : ''}
          ${n.next.length ? `<h4>Try next</h4><ul>${n.next.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>` : ''}
          <div id="sc-ai">${aiOffer()}</div>`}
        <button class="text-btn" type="button" id="sc-clear">Delete this sketch and feedback</button>
      </div>
    </div>`;
  document.getElementById('sc-clear').addEventListener('click', () => {
    clearSketchCheck();
    document.getElementById('sc-file')?.focus();
  });
  document.getElementById('sc-ai-btn')?.addEventListener('click', () => runAi(lesson));
}

// --------------------------------------------------------------------------
// On-device AI
// --------------------------------------------------------------------------
function aiOffer() {
  if (!('gpu' in navigator)) {
    return '<p class="sc-note">Your browser can’t run the on-device AI, but the checks above work on every device.</p>';
  }
  return `
    <h4>Second opinion from on-device AI</h4>
    <p class="sc-note">A small AI model runs inside your browser and looks at your sketch. The first time, it downloads about 360 MB of model files from Hugging Face, which your browser then keeps. Your sketch is never sent anywhere.</p>
    <button class="btn btn-ghost" type="button" id="sc-ai-btn">Ask the on-device AI</button>`;
}

async function loadAi(onProgress) {
  const adapter = await navigator.gpu.requestAdapter();
  if (!adapter) throw new Error('no-webgpu');
  const f16 = adapter.features.has('shader-f16');
  const T = await import(TRANSFORMERS);
  const files = new Map();
  const progress_callback = (p) => {
    if (p.status === 'progress' && p.total > 1e6) {
      files.set(p.file, [p.loaded, p.total]);
      let loaded = 0, total = 0;
      for (const [l, t] of files.values()) { loaded += l; total += t; }
      onProgress(loaded / total);
    }
  };
  const dtype = f16 ? 'q4f16' : 'q4';
  const [processor, model] = await Promise.all([
    T.AutoProcessor.from_pretrained(MODEL_ID, { progress_callback }),
    T.AutoModelForVision2Seq.from_pretrained(MODEL_ID, {
      device: 'webgpu', progress_callback,
      dtype: { embed_tokens: dtype, vision_encoder: dtype, decoder_model_merged: dtype },
    }),
  ]);
  return { processor, model, RawImage: T.RawImage };
}

async function ask({ processor, model }, image, question) {
  const messages = [{ role: 'user', content: [{ type: 'image' }, { type: 'text', text: question }] }];
  const text = processor.apply_chat_template(messages, { add_generation_prompt: true });
  const inputs = await processor(text, [image], { do_image_splitting: false });
  const ids = await model.generate({ ...inputs, do_sample: false, max_new_tokens: 12 });
  const answer = processor.batch_decode(ids.slice(null, [inputs.input_ids.dims.at(-1), null]), { skip_special_tokens: true })[0];
  return answer.trim().toLowerCase();
}

async function runAi(lesson) {
  const box = document.getElementById('sc-ai');
  const mine = state;
  box.innerHTML = `<p class="sc-note" id="sc-ai-status">Loading the AI model…</p>
    <div class="progress-track" aria-hidden="true"><div class="progress-fill" id="sc-ai-bar" style="width:0%"></div></div>`;
  const status = (t) => { const el = document.getElementById('sc-ai-status'); if (el) el.textContent = t; };
  try {
    ai ??= loadAi((f) => {
      const bar = document.getElementById('sc-ai-bar');
      if (bar) bar.style.width = `${Math.round(f * 100)}%`;
      status(`Downloading the AI model: ${Math.round(f * 100)}%`);
    });
    const parts = await ai;
    if (state !== mine) return; // learner deleted or replaced the sketch meanwhile
    status('Looking at your sketch…');
    const image = await parts.RawImage.fromCanvas(mine.canvas);
    // Asked this way, smooth digital shading isn't mistaken for a photo
    // (tested: "sketch or photograph?" rejected smooth digital drawings).
    const photo = await ask(parts, image, 'Does this image show a real person, a room, or a real-world scene photographed with a camera? Answer yes or no.');
    if (state !== mine) return;
    if (photo.startsWith('yes')) {
      box.innerHTML = `<h4>On-device AI</h4><p class="sc-note">${OFF_TOPIC} The AI sees a photograph, not a drawing. Upload a photo or scan of your own sketch for this lesson.</p>`;
      return;
    }
    const shaded = await ask(parts, image, 'Is the object in this drawing shaded with dark and light tones? Answer yes or no.');
    const light = await ask(parts, image, 'Where does the light come from in this drawing? Answer with one of: top left, top right, left, right, above.');
    if (state !== mine) return;

    const lines = [];
    lines.push(shaded.startsWith('yes')
      ? 'It sees shading with dark and light tones on your form.'
      : 'It doesn’t see much shading yet. Follow the steps in this lesson: a light tone first, then the shadow side, then the core.');
    const from = ['top left', 'top right', 'left', 'right', 'above'].find((d) => light.includes(d));
    if (from) lines.push(`It reads the light as coming from the ${from.replace('top', 'upper')}. Check that your shadow side and cast shadow sit on the side away from it, and that the highlight faces it.`);
    box.innerHTML = `<h4>On-device AI</h4><ul>${lines.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>
      <p class="sc-note">AI can be wrong. Trust your own eye and the lesson steps.</p>`;
  } catch (err) {
    ai = null;
    if (state !== mine) return;
    box.innerHTML = `<p class="sc-note">The on-device AI couldn’t run on this device${err?.message === 'no-webgpu' ? '' : ' right now'}. The checks above still apply.</p>`;
  }
}
