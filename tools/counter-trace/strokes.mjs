// The stroke pass (§114): thin printed lines the fill trace drops, found as
// ridges on the averaged scan inside the regions of `details.mjs`, thinned to a
// centreline, simplified and written as stroke paths in counter units. Pure
// arithmetic on pixel arrays (no browser), so it is unit-tested on synthetic fields.
import { blur, dpOpen, outlines, simplifyLoop } from './contour.mjs';
import { PARAMS, toCounterUnits } from './pipeline.mjs';

const DIRS = [
  { dx: 1, dy: 0, nx: 0, ny: 1 },
  { dx: 0, dy: 1, nx: 1, ny: 0 },
  { dx: 1, dy: 1, nx: -Math.SQRT1_2, ny: Math.SQRT1_2 },
  { dx: 1, dy: -1, nx: Math.SQRT1_2, ny: Math.SQRT1_2 },
];

function sample(field, w, h, x, y) {
  const x0 = Math.max(0, Math.min(w - 1, Math.floor(x)));
  const y0 = Math.max(0, Math.min(h - 1, Math.floor(y)));
  const x1 = Math.min(w - 1, x0 + 1);
  const y1 = Math.min(h - 1, y0 + 1);
  const fx = Math.max(0, Math.min(1, x - x0));
  const fy = Math.max(0, Math.min(1, y - y0));
  const a = field[y0 * w + x0] * (1 - fx) + field[y0 * w + x1] * fx;
  const b = field[y1 * w + x0] * (1 - fx) + field[y1 * w + x1] * fx;
  return a * (1 - fy) + b * fy;
}

/** Is `(x, y)` inside one of the crop-pixel `zones` (the printed digits)? */
export function inZones(x, y, zones) {
  return zones.some((z) => x >= z.x0 && x <= z.x1 && y >= z.y0 && y <= z.y1);
}

/**
 * Where the ink field has a thin dark line: a pixel whose ink is at least
 * `contrast` above BOTH sides across the line (the sides are `maxWidth` pixels
 * away along the line's normal, the best of 4 directions), and is the strongest
 * across it. The edge of a wide block has ink on one side only and is not a ridge.
 * The value is 1 + the index of the direction the line runs in (`RIDGE_ANGLES`).
 * Only pixels inside `region` (crop pixels `{ x0, y0, x1, y1 }`) and outside `zones` count.
 */
export function ridgeMap(field, w, h, { maxWidth, contrast, region, zones = [] }) {
  const out = new Uint8Array(w * h);
  const x0 = Math.max(1, Math.floor(region.x0));
  const x1 = Math.min(w - 2, Math.ceil(region.x1));
  const y0 = Math.max(1, Math.floor(region.y0));
  const y1 = Math.min(h - 2, Math.ceil(region.y1));
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      if (inZones(x, y, zones)) continue;
      const c = field[y * w + x];
      for (let di = 0; di < DIRS.length; di++) {
        const d = DIRS[di];
        const lo = sample(field, w, h, x - d.nx * maxWidth, y - d.ny * maxWidth);
        const hi = sample(field, w, h, x + d.nx * maxWidth, y + d.ny * maxWidth);
        if (Math.min(c - lo, c - hi) < contrast) continue;
        const a = sample(field, w, h, x - d.nx, y - d.ny);
        const b = sample(field, w, h, x + d.nx, y + d.ny);
        if (c >= a && c > b) {
          out[y * w + x] = di + 1;
          break;
        }
      }
    }
  }
  return out;
}

/** The angle (degrees from the x axis, y down) of each direction a ridge is found along. */
export const RIDGE_ANGLES = [0, 90, 45, -45];

const N8 = [[0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1]];

/** The pixels one Zhang-Suen sub-pass (0 or 1) removes from `m`. */
function thinKills(m, w, h, pass) {
  const at = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : m[y * w + x]);
  const kill = [];
  for (let k = 0; k < m.length; k++) {
    if (!m[k]) continue;
    const x = k % w;
    const y = (k - x) / w;
    const p = N8.map(([dx, dy]) => at(x + dx, y + dy));
    const b = p.reduce((s, v) => s + v, 0);
    let a = 0;
    for (let i = 0; i < 8; i++) if (p[i] === 0 && p[(i + 1) % 8] === 1) a++;
    const c1 = pass === 0 ? p[0] * p[2] * p[4] : p[0] * p[2] * p[6];
    const c2 = pass === 0 ? p[2] * p[4] * p[6] : p[0] * p[4] * p[6];
    if (b >= 2 && b <= 6 && a === 1 && c1 === 0 && c2 === 0) kill.push(k);
  }
  return kill;
}

/** Zhang-Suen thinning of a 0/1 mask to 1 px wide centrelines; returns a new mask. */
export function thin(mask, w, h) {
  const m = Uint8Array.from(mask);
  let changed = true;
  while (changed) {
    changed = false;
    for (let pass = 0; pass < 2; pass++) {
      const kill = thinKills(m, w, h, pass);
      for (const k of kill) m[k] = 0;
      if (kill.length > 0) changed = true;
    }
  }
  return m;
}

/** `mask` grown by `r` pixels (a disc); outside the picture counts as empty. */
export function dilate(mask, w, h, r) {
  const out = new Uint8Array(w * h);
  const disc = [];
  for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if (dx * dx + dy * dy <= r * r) disc.push([dx, dy]);
  for (let k = 0; k < mask.length; k++) {
    if (!mask[k]) continue;
    const x = k % w;
    const y = (k - x) / w;
    for (const [dx, dy] of disc) {
      const xx = x + dx;
      const yy = y + dy;
      if (xx >= 0 && yy >= 0 && xx < w && yy < h) out[yy * w + xx] = 1;
    }
  }
  return out;
}

/** `mask` shrunk by `r` pixels; the picture's edge does not erode it. */
export function erode(mask, w, h, r) {
  const inv = Uint8Array.from(mask, (v) => (v ? 0 : 1));
  const grown = dilate(inv, w, h, r);
  return Uint8Array.from(grown, (v) => (v ? 0 : 1));
}

/** Close gaps of up to `2r` pixels and fill pinholes: dilation, then erosion. */
export function closeMask(mask, w, h, r) {
  return erode(dilate(mask, w, h, r), w, h, r);
}

/** The pixels of `mask` plus every empty pixel the outside cannot reach (the holes inside it). */
export function fillHoles(mask, w, h) {
  const out = Uint8Array.from(mask);
  const outside = new Uint8Array(w * h);
  const stack = [];
  const push = (x, y) => {
    if (x < 0 || y < 0 || x >= w || y >= h || mask[y * w + x] || outside[y * w + x]) return;
    outside[y * w + x] = 1;
    stack.push(y * w + x);
  };
  for (let x = 0; x < w; x++) {
    push(x, 0);
    push(x, h - 1);
  }
  for (let y = 0; y < h; y++) {
    push(0, y);
    push(w - 1, y);
  }
  while (stack.length > 0) {
    const k = stack.pop();
    const x = k % w;
    const y = (k - x) / w;
    push(x + 1, y);
    push(x - 1, y);
    push(x, y + 1);
    push(x, y - 1);
  }
  for (let i = 0; i < out.length; i++) if (!outside[i]) out[i] = 1;
  return out;
}

/**
 * The centrelines of a thin (1 px) skeleton as polylines of `{ x, y }`, each
 * running between two end or junction pixels, then the closed loops left over.
 * Fixed scan order, so the output is deterministic.
 */
export function tracePolylines(skel, w, h) {
  const on = (x, y) => x >= 0 && y >= 0 && x < w && y < h && skel[y * w + x] === 1;
  const nbrs = (x, y) => N8.map(([dx, dy]) => [x + dx, y + dy]).filter(([a, b]) => on(a, b));
  const crossing = (x, y) => {
    const p = N8.map(([dx, dy]) => (on(x + dx, y + dy) ? 1 : 0));
    let a = 0;
    for (let i = 0; i < 8; i++) if (p[i] === 0 && p[(i + 1) % 8] === 1) a++;
    return a;
  };
  const used = new Set();
  const key = (x, y) => y * w + x;
  const lines = [];
  const walk = (sx, sy, first) => {
    const pts = [{ x: sx, y: sy }];
    let [cx, cy] = first;
    used.add(`${key(sx, sy)}>${key(cx, cy)}`);
    for (;;) {
      pts.push({ x: cx, y: cy });
      if (crossing(cx, cy) !== 2) break;
      const next = nbrs(cx, cy)
        .filter(([a, b]) => !(a === pts[pts.length - 2].x && b === pts[pts.length - 2].y) && !used.has(`${key(cx, cy)}>${key(a, b)}`))
        .sort((p, q) => Math.abs(p[0] - cx) + Math.abs(p[1] - cy) - (Math.abs(q[0] - cx) + Math.abs(q[1] - cy)))[0];
      if (next === undefined) break;
      used.add(`${key(cx, cy)}>${key(next[0], next[1])}`);
      used.add(`${key(next[0], next[1])}>${key(cx, cy)}`);
      [cx, cy] = next;
      if (cx === sx && cy === sy) {
        pts.push({ x: cx, y: cy });
        break;
      }
    }
    return pts;
  };
  const visited = new Uint8Array(w * h);
  const from = (x, y) => {
    for (const n of nbrs(x, y)) {
      if (used.has(`${key(x, y)}>${key(n[0], n[1])}`)) continue;
      const line = walk(x, y, n);
      for (const p of line) visited[key(p.x, p.y)] = 1;
      lines.push(line);
    }
  };
  for (const pass of [0, 1]) {
    for (let k = 0; k < skel.length; k++) {
      const x = k % w;
      const y = (k - x) / w;
      if (!on(x, y)) continue;
      const node = crossing(x, y) !== 2;
      if (pass === 0 ? node : !node && !visited[k]) from(x, y);
    }
  }
  return lines;
}

/** Open Douglas-Peucker: the vertices of `pts` that keep every point within `eps`. */
export function simplifyOpen(pts, eps) {
  if (pts.length < 3) return pts;
  const keep = new Array(pts.length).fill(false);
  keep[0] = keep[pts.length - 1] = true;
  dpOpen(pts, 0, pts.length - 1, eps, keep);
  return pts.filter((_, i) => keep[i]);
}

export const lengthOf = (pts) => pts.reduce((s, p, i) => (i === 0 ? 0 : s + Math.hypot(p.x - pts[i - 1].x, p.y - pts[i - 1].y)), 0);

/**
 * The printed width of a line: the median over points along `poly` of the ink
 * the profile across it holds, above its base (crop pixels). A blur spreads a thin
 * black line but keeps its ink, so the integral across it is the line's width (a
 * full-width reading at half height would draw it too thick). The profile is taken
 * out to `reach` pixels each side, stopping where it falls back to the base (the
 * lower of its two ends) so that a neighbour is not counted.
 */
export function strokeWidth(field, w, h, poly, reach = 8) {
  const widths = [];
  const step = 0.25;
  for (let i = 1; i < poly.length - 1; i++) {
    const a = poly[Math.max(0, i - 3)];
    const b = poly[Math.min(poly.length - 1, i + 3)];
    const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    const nx = -(b.y - a.y) / len;
    const ny = (b.x - a.x) / len;
    const prof = [];
    for (let t = -reach; t <= reach; t += step) prof.push(sample(field, w, h, poly[i].x + nx * t, poly[i].y + ny * t));
    const mid = prof.length >> 1;
    let peakAt = mid;
    for (let j = mid - 8; j <= mid + 8; j++) if (prof[j] > prof[peakAt]) peakAt = j;
    const base = Math.min(prof[0], prof[prof.length - 1]);
    const floor = base + 0.1 * (prof[peakAt] - base);
    let l = peakAt;
    while (l > 0 && prof[l] > floor) l--;
    let r = peakAt;
    while (r < prof.length - 1 && prof[r] > floor) r++;
    let ink = 0;
    for (let j = l; j <= r; j++) ink += Math.max(0, prof[j] - base) * step;
    widths.push(ink);
  }
  if (widths.length === 0) return 1;
  widths.sort((p, q) => p - q);
  return widths[widths.length >> 1];
}

/** A polyline (crop pixels) as an open SVG path in counter units, numbers rounded as the fill's are. */
export function polylinePath(poly, nominal) {
  const f = (v) => Number(v.toFixed(2));
  return poly
    .map((p, i) => {
      const u = toCounterUnits(p, nominal);
      return `${i === 0 ? 'M' : 'L'}${f(u.x)} ${f(u.y)}`;
    })
    .join('');
}

/** The ridge pixels in any of `regions`, with the detail's own `reach` and `contrast` where it sets them. */
export function ridgeIn(field, w, h, regions, zones, opts = {}) {
  const out = new Uint8Array(w * h);
  for (const region of regions) {
    const r = ridgeMap(field, w, h, { maxWidth: opts.reach ?? PARAMS.ridgeReach, contrast: opts.contrast ?? PARAMS.ridgeContrast, region, zones });
    for (let i = 0; i < out.length; i++) if (r[i]) out[i] = r[i];
  }
  return out;
}

/**
 * The lines in `regions` of the ink `field`: ridge, thin, trace, drop the pieces
 * shorter than `PARAMS.minStroke`, simplify. Returns `{ poly, width }` in crop pixels,
 * `width` measured on `widthField` (the deblurred average).
 */
export function findLines(field, widthField, w, h, regions, zones, opts = {}) {
  const ridge = ridgeIn(field, w, h, regions, zones, opts);
  const skel = thin(closeMask(ridge, w, h, opts.close ?? 1), w, h);
  return tracePolylines(skel, w, h)
    .filter((l) => lengthOf(l) >= (opts.minLength ?? PARAMS.minStroke))
    .map((l) => ({ poly: simplifyOpen(l, PARAMS.strokeSimplify), width: strokeWidth(widthField, w, h, l, opts.reach ?? 8) }));
}

const polyArea = (loop) => Math.abs(loop.reduce((s, p, i) => s + (p.x * loop[(i + 1) % loop.length].y - loop[(i + 1) % loop.length].x * p.y), 0) / 2);

/**
 * One closed loop round the ink: close its gaps by `close` pixels, fill what it
 * encloses, shrink it by `inset` pixels (half the line width, so a line stroked
 * along the loop covers the ink's edge) and keep the largest outline. Returns the
 * `{ loop, blob }` (the polygon in crop pixels and the filled ink it was found in), or null when there is no ink
 * or the outline does not close.
 */
export function closedLoop(ink, w, h, { close, inset }) {
  const blob = fillHoles(closeMask(ink, w, h, close), w, h);
  const base = inset > 0 ? erode(blob, w, h, inset) : blob;
  // Padded with empty pixels, so ink that runs to the picture's edge still has a closed outline.
  const pad = 6;
  const pw = w + 2 * pad;
  const padded = new Float32Array(pw * (h + 2 * pad));
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) padded[(y + pad) * pw + x + pad] = base[y * w + x];
  const loops = outlines(blur(padded, pw, h + 2 * pad, 2), pw, h + 2 * pad, 0.5)
    .filter((l) => l.length >= 3)
    .map((l) => l.map((p) => ({ x: p.x - pad, y: p.y - pad })));
  if (loops.length === 0) return null;
  loops.sort((a, b) => polyArea(b) - polyArea(a));
  // The blur (2 px) keeps a thin spike from splitting the walk; a walk that still ends away from where it began is not a closed loop.
  const first = loops[0][0];
  const last = loops[0][loops[0].length - 1];
  if (Math.hypot(first.x - last.x, first.y - last.y) > 2) return null;
  return { loop: simplifyLoop(loops[0], PARAMS.strokeSimplify), blob };
}

/** The angle between two line directions, in degrees, 0 to 90. */
export function angleGap(a, b) {
  const d = Math.abs((((a - b) % 180) + 180) % 180);
  return d > 90 ? 180 - d : d;
}

/** The middle value of `xs` (the upper one of an even count), 0 when empty. */
export function median(xs) {
  const s = [...xs].sort((a, b) => a - b);
  return s.length === 0 ? 0 : s[s.length >> 1];
}

/**
 * The oars among `lines`: those within `tolerance` degrees of `slant` (the
 * direction of an oar's drawn line, degrees from the x axis, y down), and the
 * banks they form along the hull: groups of oars (by the x of their middle)
 * separated by a gap over `gapFactor` times the median gap.
 */
export function countOars(lines, { slant, tolerance = 35, gapFactor = 1.5 }) {
  const angle = (l) => {
    const a = l.poly[0];
    const b = l.poly[l.poly.length - 1];
    return (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI;
  };
  const oars = lines.filter((l) => angleGap(angle(l), slant) <= tolerance);
  const xs = oars.map((l) => l.poly.reduce((s, p) => s + p.x, 0) / l.poly.length).sort((a, b) => a - b);
  const gaps = xs.slice(1).map((x, i) => x - xs[i]);
  const gapMedian = median(gaps);
  const banks = oars.length === 0 ? 0 : 1 + gaps.filter((g) => g > gapFactor * gapMedian).length;
  return { oars, count: oars.length, banks };
}
