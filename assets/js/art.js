// ==========================================================================
// Generative art
// The vanishing point drawing is the site's signature: a horizon, a
// vanishing point, and a box built from construction lines, drawn once on
// load. Card art keeps the original perspective / lines / strokes pieces and
// adds software, shapes, light and color for the newer modules.
// ==========================================================================

/**
 * @param {{vp?: [number, number], box?: number[], align?: string, animate?: boolean}} opts
 * vp: vanishing point in a 600 x 600 box.
 * box: front face [left, top, width, height] of the box; defaults to below-left of the VP.
 * align: SVG preserveAspectRatio alignment, e.g. 'xMaxYMid' to pin the art right.
 * depth: how far the back face is pulled toward the VP (0 to 1).
 */
export function vpArt({ vp = [400, 230], box, align = 'xMidYMid', depth = 0.35, animate = true } = {}) {
  const [vx, vy] = vp;
  const d = animate ? 'draw' : '';
  const rayEnds = [[-120, 600], [40, 600], [200, 600], [360, 600], [520, 600], [680, 600], [760, 480], [760, 40], [-120, 20]];
  const rays = rayEnds.map(([x, y]) =>
    `<line class="vp-ray ${d}" pathLength="1" x1="${vx}" y1="${vy}" x2="${x}" y2="${y}"/>`).join('');

  // One point box: front face, then back corners pulled 35% toward the VP
  const [bl, bt, bw, bh] = box || [vx - 270, vy + 120, 140, 110];
  const f = { l: bl, r: bl + bw, t: bt, b: bt + bh };
  const pull = (x, y) => [x + (vx - x) * depth, y + (vy - y) * depth];
  const p = (pts) => pts.map((n) => n.toFixed(1)).join(' ');
  const [btlx, btly] = pull(f.l, f.t);
  const [btrx, btry] = pull(f.r, f.t);
  // The visible side face is the one facing the vanishing point
  const sideLeft = (f.l + f.r) / 2 > vx;
  const [bsx, bsy] = sideLeft ? pull(f.l, f.b) : pull(f.r, f.b);
  const sideTop = sideLeft ? [btlx, btly] : [btrx, btry];
  const sideFront = sideLeft ? f.l : f.r;

  return `
    <svg class="vp-art" viewBox="0 0 600 600" preserveAspectRatio="${align} slice" aria-hidden="true" focusable="false">
      ${rays}
      <line class="vp-horizon ${d} d2" pathLength="1" x1="-20" y1="${vy}" x2="620" y2="${vy}"/>
      <path class="vp-box ${d} d3" pathLength="1" d="
        M${p([f.l, f.t])} L${p([f.r, f.t])} L${p([f.r, f.b])} L${p([f.l, f.b])} Z
        M${p([f.l, f.t])} L${p([btlx, btly])} L${p([btrx, btry])} L${p([f.r, f.t])}
        M${p(sideTop)} L${p([bsx, bsy])} L${p([sideFront, f.b])}"/>
      <circle class="vp-point" cx="${vx}" cy="${vy}" r="5"/>
    </svg>`;
}

export function cardArt(kind) {
  if (kind === 'perspective') {
    return `<div class="art art-perspective">${vpArt({ vp: [340, 200], animate: false })}</div>`;
  }
  if (kind === 'lines') {
    const strokes = [
      [80, 3, 'rgba(196,168,130,0.45)'], [60, 2, 'rgba(124,167,220,0.55)'], [90, 1, 'rgba(196,168,130,0.3)'],
      [50, 4, 'rgba(255,255,255,0.16)'], [75, 2, 'rgba(124,167,220,0.4)'], [85, 1, 'rgba(196,168,130,0.35)'],
      [65, 3, 'rgba(124,167,220,0.45)'], [40, 1, 'rgba(255,255,255,0.12)'],
    ];
    return `<div class="art art-lines">${strokes.map(([w, h, c]) =>
      `<span style="width:${w}%;height:${h}px;background:${c}"></span>`).join('')}</div>`;
  }
  if (kind === 'strokes') {
    const blobs = [
      [180, 70, '#7CA7DC', 18, 8, -10], [140, 55, '#C4A882', 48, 28, 8], [200, 65, '#7CA7DC', 62, 4, -5],
      [120, 45, '#FFFFFF', 32, 52, 14], [160, 60, '#C4A882', 72, 42, -9],
    ];
    return `<div class="art art-strokes">${blobs.map(([w, h, c, t, l, r]) =>
      `<span style="width:${w}px;height:${h}px;background:${c};top:${t}%;left:${l}%;transform:rotate(${r}deg)"></span>`).join('')}</div>`;
  }
  if (kind === 'software') {
    // Three overlapping app windows
    const wins = [[12, 22, 46], [30, 34, 46], [48, 46, 40]];
    return `<div class="art art-software">${wins.map(([l, t, w]) =>
      `<span style="left:${l}%;top:${t}%;width:${w}%"><i></i><i></i><i></i></span>`).join('')}</div>`;
  }
  if (kind === 'shapes') {
    return `<div class="art art-shapes"><svg viewBox="0 0 400 220" preserveAspectRatio="xMidYMid meet" aria-hidden="true" focusable="false">
      <circle cx="90" cy="110" r="52"/>
      <rect x="160" y="62" width="92" height="92" rx="2"/>
      <path d="M330 52 L378 158 L282 158 Z"/>
      <ellipse cx="205" cy="186" rx="150" ry="14" class="soft"/>
    </svg></div>`;
  }
  if (kind === 'light') {
    return '<div class="art art-light"><span class="cast"></span><span class="sphere"></span></div>';
  }
  if (kind === 'color') {
    return '<div class="art art-color"><span class="wheel"></span></div>';
  }
  return '<div class="art art-default"></div>';
}
