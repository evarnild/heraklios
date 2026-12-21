// Applies the table in `details.mjs` to one type's averaged scan: finds each
// detail's lines (or its closed loop) and returns the strokes to draw, in counter
// units, with the evidence the report needs. Pure: no browser.
import { halfMask, PARAMS, toCounterUnits } from './pipeline.mjs';
import { smoothPath } from './contour.mjs';
import { RIDGE_ANGLES, closedLoop, countOars, dilate, erode, findLines, polylinePath, ridgeIn } from './strokes.mjs';

/** A rectangle in counter units to crop pixels (the inverse of `toCounterUnits`). */
export function toCropRect(r, nominal) {
  const k = (nominal.w * PARAMS.scale) / 100;
  const off = PARAMS.inset * PARAMS.scale + 0.5; // toCounterUnits: u = ((p + 0.5) / scale + inset) / nominal.w * 100
  return { x0: r.x0 * k - off, y0: r.y0 * k - off, x1: r.x1 * k - off, y1: r.y1 * k - off };
}

/** Crop pixels of width to counter units. Not clamped: `detailProblems` rejects a width over `PARAMS.maxStroke`, so the bound can fail (§114 LOW-2). */
export const widthUnits = (px, nominal) => Number(((px * 100) / (nominal.w * PARAMS.scale)).toFixed(2));

const median = (xs) => {
  const s = [...xs].sort((a, b) => a - b);
  return s.length === 0 ? 0 : s[s.length >> 1];
};

function inRegions(w, h, regions) {
  const m = new Uint8Array(w * h);
  for (const r of regions) for (let y = Math.max(0, Math.ceil(r.y0)); y <= Math.min(h - 1, Math.floor(r.y1)); y++) for (let x = Math.max(0, Math.ceil(r.x0)); x <= Math.min(w - 1, Math.floor(r.x1)); x++) m[y * w + x] = 1;
  return m;
}

/**
 * Runs one detail. `ctx` is `{ mean, sharp, field, w, h, nominal, zones }`; `regions` are crop rects.
 * Returns `{ strokes, ridge, lines?, loop?, count?, banks? }` with `strokes` as `{ path, width }`.
 */
export function runDetail(d, regions, ctx) {
  const { mean, sharp, field, w, h, nominal, zones } = ctx;
  const ridge = ridgeIn(mean, w, h, regions, zones, d);
  const lines = findLines(mean, sharp, w, h, regions, zones, d);
  const asStroke = (l) => ({ path: polylinePath(l.poly, nominal), width: widthUnits(l.width, nominal) });
  const target = Uint8Array.from(ridge, (v) => (v ? 1 : 0));
  if (d.kind === 'line') return { strokes: lines.map(asStroke), target, lines };
  if (d.kind === 'oars') {
    const oars = countOars(lines, d);
    // The ridge a stroke is owed for: pixels on a line running along the oars' slant.
    const tol = d.tolerance ?? 35;
    const owed = Uint8Array.from(ridge, (v) => (v && angleGap(RIDGE_ANGLES[v - 1], d.slant) <= tol ? 1 : 0));
    return { strokes: oars.oars.map(asStroke), target: owed, lines: oars.oars, count: oars.count, banks: oars.banks };
  }
  // 'hull' and 'outline' (the tusk): one closed outline round the fill and the ridge.
  const lineW = median(lines.map((l) => l.width)) || 4;
  const where = inRegions(w, h, regions);
  const fill = halfMask(field);
  const solid = d.form === 'solid';
  const inset = solid ? 0 : Math.round(lineW / 2);
  // The ridge is a centreline: give it the printed line's width, so closing, filling and shrinking by half of it land back on the centre.
  const thick = inset > 0 ? dilate(ridge, w, h, inset) : ridge;
  const ink = new Uint8Array(w * h);
  for (let i = 0; i < ink.length; i++) ink[i] = where[i] && (thick[i] || fill[i]) ? 1 : 0;
  const found = closedLoop(ink, w, h, { close: d.close ?? PARAMS.hullClose, inset });
  if (found === null) return { strokes: [], target, lines, loop: null };
  // The ridge a stroke is owed for: the printed outline, the band just inside the hull's edge.
  const inner = erode(found.blob, w, h, 2 * inset + 4);
  const band = Uint8Array.from(ridge, (v, i) => (v && found.blob[i] && !inner[i] ? 1 : 0));
  const path = smoothPath(found.loop, (p) => toCounterUnits(p, nominal), PARAMS.corner);
  return { strokes: [{ path, width: solid ? 0 : widthUnits(lineW, nominal) }], target: band, lines, loop: found.loop, fillCounts: true };
}

/** The angle between two line directions, in degrees, 0 to 90. */
function angleGap(a, b) {
  const d = Math.abs((((a - b) % 180) + 180) % 180);
  return d > 90 ? 180 - d : d;
}

/**
 * Every detail of `typeId` in `DETAILS`, run on the type's analysis `r` (`{ aligned, sil }`):
 * `[{ detail, result }]`, empty for a type with no details.
 */
export function runTypeDetails(details, r, w, h, nominal) {
  const ctx = { mean: r.aligned.mean, sharp: r.sil.sharp, field: r.sil.field, w, h, nominal, zones: PARAMS.zones };
  return details.map((detail) => ({ detail, result: runDetail(detail, detail.regions.map((rg) => toCropRect(rg, nominal)), ctx) }));
}

/**
 * What the report says of one run, given its strokes' raster (`strokeMask`, 0/1) and the fill's:
 * `present` is the share of the ridge the detail is owed that lies within `tol` pixels of its strokes
 * (and, for a hull, of the fill), `closed` for an outline, `banks` and `oars` for oars.
 */
export function detailReport({ detail, result }, strokeMask, fillMask, w, h, tol = 2) {
  const covered = dilate(result.fillCounts ? Uint8Array.from(strokeMask, (v, i) => v | fillMask[i]) : strokeMask, w, h, tol);
  let owed = 0;
  let hit = 0;
  for (let i = 0; i < result.target.length; i++) {
    if (!result.target[i]) continue;
    owed++;
    if (covered[i]) hit++;
  }
  const out = { name: detail.name, kind: detail.kind, present: owed === 0 ? 0 : Number((hit / owed).toFixed(3)) };
  if (detail.kind === 'hull' || detail.kind === 'outline') out.closed = result.loop !== null && result.loop !== undefined;
  if (detail.kind === 'oars') {
    out.banks = result.banks;
    out.oars = result.count;
  }
  return out;
}

/** What is wrong with a detail's report, as sentences: below its present threshold, not closed, banks differing from the table (oars per bank are reported, not compared: decision 2a), a stroke wider than `PARAMS.maxStroke` (`strokes` is the detail's `{ path, width }` list). */
export function detailProblems(type, detail, rep, strokes = []) {
  const bad = [];
  for (const s of strokes) if (s.width > PARAMS.maxStroke) bad.push(`${type} ${detail.name}: width ${s.width} > ${PARAMS.maxStroke}`);
  const floor = detail.kind === 'oars' ? PARAMS.presentMinOars : PARAMS.presentMin;
  if (rep.present < floor) bad.push(`${type} ${detail.name}: present ${rep.present} < ${floor}`);
  if (rep.closed === false) bad.push(`${type} ${detail.name}: not one closed outline`);
  if (detail.kind === 'oars') {
    if (rep.banks !== detail.banks) bad.push(`${type} ${detail.name}: ${rep.banks} banks, details.mjs says ${detail.banks}`);
  }
  return bad;
}
