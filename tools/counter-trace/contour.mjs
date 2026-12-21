// From an averaged ink image to a smooth closed path: threshold, drop the
// digits and specks, blur, outline at the half-ink level (marching squares with
// linear interpolation), simplify (Douglas-Peucker) and write quadratic
// curves through the edge midpoints. This is the outline-and-fit method of
// potrace-style tracers, written out so no dependency is needed.

/** Pushes the not-yet-labelled foreground neighbours (8-connected) of pixel `p` onto `stack`, labelling them `id`. */
function spread(field, labels, w, h, p, { id, level, stack }) {
  const x = p % w;
  const y = (p - x) / w;
  for (let dy = Math.max(0, y - 1); dy <= Math.min(h - 1, y + 1); dy++) {
    for (let dx = Math.max(0, x - 1); dx <= Math.min(w - 1, x + 1); dx++) {
      const q = dy * w + dx;
      if (labels[q] === 0 && field[q] >= level) {
        labels[q] = id;
        stack.push(q);
      }
    }
  }
}

/** Connected components (8-neighbour) of `field >= level`. Returns `{ labels, comps: [{ id, area, x0, y0, x1, y1 }] }`. */
export function components(field, w, h, level) {
  const labels = new Int32Array(w * h);
  const comps = [];
  const stack = [];
  for (let start = 0; start < w * h; start++) {
    if (labels[start] !== 0 || field[start] < level) continue;
    const id = comps.length + 1;
    const c = { id, area: 0, x0: w, y0: h, x1: -1, y1: -1 };
    labels[start] = id;
    stack.push(start);
    while (stack.length > 0) {
      const p = stack.pop();
      const x = p % w;
      const y = (p - x) / w;
      c.area++;
      c.x0 = Math.min(c.x0, x);
      c.x1 = Math.max(c.x1, x);
      c.y0 = Math.min(c.y0, y);
      c.y1 = Math.max(c.y1, y);
      spread(field, labels, w, h, p, { id, level, stack });
    }
    comps.push(c);
  }
  return { labels, comps };
}

/** `mask` (0/1) grown by `r` pixels (a square window). */
export function grown(mask, w, h, r) {
  const out = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (!mask[y * w + x]) continue;
      for (let dy = Math.max(0, y - r); dy <= Math.min(h - 1, y + r); dy++) {
        for (let dx = Math.max(0, x - r); dx <= Math.min(w - 1, x + r); dx++) out[dy * w + dx] = 1;
      }
    }
  }
  return out;
}

/**
 * Takes the printed digits and the specks out of an averaged ink image. The
 * digits are the components of the half-ink core (`core`) whose bounding box is
 * wholly inside a digit zone (`zones`: `{ x0, y0, x1, y1 }`, inclusive); they are
 * erased with a margin of `margin` pixels for their soft edge. What is left
 * keeps only its components, at `level`, of at least `minArea` pixels.
 * Returns the cleaned field, the digit pixels (`digits`, 0/1, margin included)
 * and the digits' bounding boxes (`digitBoxes`).
 */
export function keepSilhouette(field, w, h, { zones, minArea, level, core = 0.5, margin = 4 }) {
  const { labels, comps } = components(field, w, h, core);
  const inZone = (c) => zones.some((z) => c.x0 >= z.x0 && c.x1 <= z.x1 && c.y0 >= z.y0 && c.y1 <= z.y1);
  const isDigit = new Uint8Array(comps.length + 1);
  for (const c of comps) isDigit[c.id] = inZone(c) ? 1 : 0;
  const core0 = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) core0[i] = labels[i] > 0 && isDigit[labels[i]] ? 1 : 0;
  const digits = grown(core0, w, h, margin);
  const cleaned = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) cleaned[i] = digits[i] ? 0 : field[i];
  const second = components(cleaned, w, h, level);
  const big = new Uint8Array(second.comps.length + 1);
  for (const c of second.comps) big[c.id] = c.area >= minArea ? 1 : 0;
  const out = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) out[i] = second.labels[i] > 0 && big[second.labels[i]] ? cleaned[i] : 0;
  return { field: out, digits, digitBoxes: comps.filter((c) => isDigit[c.id]).map(({ x0, y0, x1, y1 }) => ({ x0, y0, x1, y1 })) };
}

/** The field with `pad` rows and columns added on every side by repeating its edge (so ink that reaches the crop's edge is outlined beyond it), then an outer ring of paper so every outline closes. */
export function padEdge(field, w, h, pad) {
  const pw = w + 2 * pad;
  const ph = h + 2 * pad;
  const out = new Float32Array(pw * ph);
  for (let y = 0; y < ph; y++) {
    for (let x = 0; x < pw; x++) {
      const sx = Math.min(w - 1, Math.max(0, x - pad));
      const sy = Math.min(h - 1, Math.max(0, y - pad));
      out[y * pw + x] = x === 0 || y === 0 || x === pw - 1 || y === ph - 1 ? 0 : field[sy * w + sx];
    }
  }
  return { field: out, width: pw, height: ph };
}

/** Gaussian blur (separable), edge clamped. */
export function blur(field, w, h, sigma) {
  const r = Math.ceil(sigma * 3);
  const k = [];
  let sum = 0;
  for (let i = -r; i <= r; i++) {
    const v = Math.exp(-(i * i) / (2 * sigma * sigma));
    k.push(v);
    sum += v;
  }
  const tmp = new Float32Array(w * h);
  const out = new Float32Array(w * h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let s = 0;
      for (let i = -r; i <= r; i++) s += k[i + r] * field[y * w + Math.min(w - 1, Math.max(0, x + i))];
      tmp[y * w + x] = s / sum;
    }
  }
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let s = 0;
      for (let i = -r; i <= r; i++) s += k[i + r] * tmp[Math.min(h - 1, Math.max(0, y + i)) * w + x];
      out[y * w + x] = s / sum;
    }
  }
  return out;
}

// Marching squares. A grid cell has corners (x,y) (x+1,y) (x+1,y+1) (x,y+1) at
// the pixel centres, bits tl=8 tr=4 br=2 bl=1; its edges are 0 top, 1 right,
// 2 bottom, 3 left. Each entry lists the segments between edges.
const SEGMENTS = [
  [],
  [[3, 2]],
  [[2, 1]],
  [[3, 1]],
  [[0, 1]],
  null, // saddle
  [[0, 2]],
  [[3, 0]],
  [[0, 3]],
  [[0, 2]],
  null, // saddle
  [[0, 1]],
  [[3, 1]],
  [[1, 2]],
  [[3, 2]],
  [],
];

function saddleSegments(code, centreHigh) {
  // Corners tr+bl high (5) or tl+br high (10): a high centre joins the two high
  // corners, a low centre cuts each off.
  const cutTrBl = [[0, 1], [3, 2]];
  const cutTlBr = [[0, 3], [2, 1]];
  if (code === 5) return centreHigh ? cutTlBr : cutTrBl;
  return centreHigh ? cutTrBl : cutTlBr;
}

function crossing(field, w, x, y, edge, level) {
  const [ax, ay, bx, by] = [[x, y, x + 1, y], [x + 1, y, x + 1, y + 1], [x, y + 1, x + 1, y + 1], [x, y, x, y + 1]][edge];
  const va = field[ay * w + ax];
  const vb = field[by * w + bx];
  const t = (level - va) / (vb - va);
  return { x: ax + (bx - ax) * t, y: ay + (by - ay) * t, key: `${ax},${ay}-${bx},${by}` };
}

function cellSegments(field, w, x, y, level) {
  const hi = (xx, yy) => (field[yy * w + xx] >= level ? 1 : 0);
  const code = hi(x, y) * 8 + hi(x + 1, y) * 4 + hi(x + 1, y + 1) * 2 + hi(x, y + 1);
  const segs = SEGMENTS[code];
  if (segs !== null) return segs;
  const mean = (field[y * w + x] + field[y * w + x + 1] + field[(y + 1) * w + x + 1] + field[(y + 1) * w + x]) / 4;
  return saddleSegments(code, mean >= level);
}

function walkLoops(adj) {
  const loops = [];
  const used = new Set();
  for (const [key, node] of adj) {
    if (used.has(key)) continue;
    const loop = [];
    let cur = key;
    let prev = null;
    for (;;) {
      used.add(cur);
      const n = adj.get(cur);
      loop.push({ x: n.p.x, y: n.p.y });
      const next = n.to.find((k) => k !== prev && !used.has(k));
      if (next === undefined) break;
      prev = cur;
      cur = next;
    }
    if (loop.length >= 3 && node) loops.push(loop);
  }
  return loops;
}

/** The closed outlines (arrays of `{ x, y }` in pixel-centre coordinates) of `field >= level`: outer outlines and holes both. */
export function outlines(field, w, h, level) {
  const adj = new Map();
  const link = (p, q) => {
    for (const [a, b] of [[p, q], [q, p]]) {
      if (!adj.has(a.key)) adj.set(a.key, { p: a, to: [] });
      adj.get(a.key).to.push(b.key);
    }
  };
  for (let y = 0; y < h - 1; y++) {
    for (let x = 0; x < w - 1; x++) {
      for (const [a, b] of cellSegments(field, w, x, y, level)) {
        link(crossing(field, w, x, y, a, level), crossing(field, w, x, y, b, level));
      }
    }
  }
  return walkLoops(adj);
}

function segDistance(p, a, b) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len2 = dx * dx + dy * dy;
  const t = len2 === 0 ? 0 : Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / len2));
  return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy));
}

export function dpOpen(pts, lo, hi, eps, keep) {
  let worst = -1;
  let wi = -1;
  for (let i = lo + 1; i < hi; i++) {
    const d = segDistance(pts[i], pts[lo], pts[hi]);
    if (d > worst) {
      worst = d;
      wi = i;
    }
  }
  if (worst > eps) {
    keep[wi] = true;
    dpOpen(pts, lo, wi, eps, keep);
    dpOpen(pts, wi, hi, eps, keep);
  }
}

/** Douglas-Peucker on a closed loop, split at the point farthest from the first. */
export function simplifyLoop(loop, eps) {
  const n = loop.length;
  let far = 0;
  for (let i = 1; i < n; i++) if (Math.hypot(loop[i].x - loop[0].x, loop[i].y - loop[0].y) > Math.hypot(loop[far].x - loop[0].x, loop[far].y - loop[0].y)) far = i;
  const pts = [...loop.slice(0, far + 1), ...loop.slice(far), loop[0]];
  const mid = far + 1;
  const keep = new Array(pts.length).fill(false);
  keep[0] = keep[mid] = keep[pts.length - 1] = true;
  dpOpen(pts, 0, mid, eps, keep);
  dpOpen(pts, mid, pts.length - 1, eps, keep);
  return pts.filter((_, i) => keep[i]).slice(0, -1);
}

/**
 * An SVG path for a closed polygon: a quadratic curve through the midpoints of
 * its sides with the vertices as control points (smooth), except at vertices
 * turning sharper than `corner` degrees, which stay corners. `map` converts a
 * pixel point to path units; numbers are written with two decimals.
 */
export function smoothPath(poly, map, corner = 70) {
  const n = poly.length;
  const f = (v) => Number(v.toFixed(2));
  const pt = (p) => {
    const m = map(p);
    return `${f(m.x)} ${f(m.y)}`;
  };
  const mid = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
  const turn = (i) => {
    const a = poly[(i + n - 1) % n];
    const b = poly[i];
    const c = poly[(i + 1) % n];
    const t1 = Math.atan2(b.y - a.y, b.x - a.x);
    const t2 = Math.atan2(c.y - b.y, c.x - b.x);
    let d = Math.abs(t2 - t1);
    if (d > Math.PI) d = 2 * Math.PI - d;
    return (d * 180) / Math.PI;
  };
  let d = `M${pt(mid(poly[n - 1], poly[0]))}`;
  for (let i = 0; i < n; i++) {
    const next = mid(poly[i], poly[(i + 1) % n]);
    d += turn(i) > corner ? `L${pt(poly[i])}L${pt(next)}` : `Q${pt(poly[i])} ${pt(next)}`;
  }
  return `${d}Z`;
}

/**
 * Richardson-Lucy deconvolution of a Gaussian blur of `sigma` pixels, `iters`
 * rounds: it undoes part of the scan's blur, so a thin printed line comes back
 * to its width and strength instead of a faint wide smear. The result is clamped to 0..1.
 */
export function deconvolve(field, w, h, sigma, iters) {
  let est = Float32Array.from(field, (v) => Math.min(1, Math.max(0.001, v)));
  for (let it = 0; it < iters; it++) {
    const pred = blur(est, w, h, sigma);
    const ratio = new Float32Array(est.length);
    for (let i = 0; i < ratio.length; i++) ratio[i] = Math.max(field[i], 0.001) / Math.max(pred[i], 0.001);
    const corr = blur(ratio, w, h, sigma);
    for (let i = 0; i < est.length; i++) est[i] = Math.min(1, Math.max(0, est[i] * corr[i]));
  }
  return est;
}
