// The steps of the trace, in order, as plain functions over pixel arrays.
import { inkPlane } from './average.mjs';
import { blur, deconvolve, keepSilhouette, outlines, padEdge, simplifyLoop, smoothPath } from './contour.mjs';
import { copiesOf } from './cells.mjs';
import { cropCell } from './grid.mjs';

/** Fixed parameters. Changing one changes the committed output; nothing is random. */
export const PARAMS = {
  scale: 4, // the crops are resampled to 4x the scan's resolution
  inset: 3, // crop starts this many scan pixels inside the printed cell lines
  pad: 8, // the outline is carried this many crop pixels past the crop's edge
  alignRange: 10, // whole crop pixels (2.5 scan px) the copies may be moved to align
  deconSigma: 1.5, // crop pixels: the scan's blur, undone by Richardson-Lucy
  deconIters: 12,
  level: 0.5, // the ink level the outline follows
  blurSigma: 0.4,
  simplify: 0.3, // crop pixels
  corner: 70, // degrees
  minArea: 12, // crop pixels: smaller specks are dropped
  // The stroke pass (§114), in crop pixels unless noted.
  ridgeReach: 7, // a ridge is darker than both sides this far from its centre; wider lines are the fill's
  maxStroke: 5, // counter units: the thin-line bound on a drawn stroke's width
  ridgeContrast: 0.12, // ink a ridge must have over both of its sides, 0 to 1
  minStroke: 10, // centrelines shorter than this are noise
  strokeSimplify: 0.8, // Douglas-Peucker tolerance of a centreline
  hullClose: 4, // a hull or tusk outline's gaps of up to 8 crop pixels are closed
  presentMinOars: 0.7, // the oars' threshold: their hatching is at the limit of the scan (owner decision 2a, §114)
  presentMin: 0.8, // share of the scan's ridge pixels in a detail's region its strokes must cover
  // Where the printed digits are, in crop pixels (268 x 280): the top row and
  // the two bottom corners. A component wholly inside these is a digit.
  zones: [
    { x0: 0, y0: 0, x1: 400, y1: 56 },
    { x0: 0, y0: 222, x1: 112, y1: 400 },
    { x0: 200, y0: 222, x1: 400, y1: 400 },
  ],
};

/** The pixel scale shared by everything: `nominal` is the cell's width and height in scan pixels. */
export function nominalSize(grid) {
  const hs = [];
  for (let k = 0; k < grid.ys.length - 1; k++) hs.push(grid.ys[k + 1][5] - grid.ys[k][5]);
  hs.sort((a, b) => a - b);
  const ws = [];
  for (let k = 0; k < grid.xs.length; k++) ws.push((grid.xs[k][10] - grid.xs[k][0]) / 10);
  ws.sort((a, b) => a - b);
  return { w: ws[ws.length >> 1], h: hs[hs.length >> 1] };
}

/** Paper and ink luminance of a block: the 60th and 2nd percentile of its cells' pixels. */
export function blockLevels(gray, w, grid, block) {
  const vals = [];
  const y0 = Math.round(grid.ys[block * 10][5]) + 4;
  const y1 = Math.round(grid.ys[block * 10 + 10][5]) - 4;
  for (let y = y0; y < y1; y += 3) for (let x = Math.round(grid.xl[0]) + 4; x < grid.xl[10] - 4; x += 3) vals.push(gray[y * w + x]);
  vals.sort((a, b) => a - b);
  return { paper: vals[Math.floor(vals.length * 0.6)], ink: vals[Math.floor(vals.length * 0.02)] };
}

/** The crops of every copy of `type` in the yellow block, as ink planes. */
export function copiesInk(gray, w, h, grid, nominal, levels, type) {
  return copiesOf(type).map(({ row, col }) => {
    const crop = cropCell({ plane: gray, w, h }, grid, nominal, row, col, PARAMS);
    return inkPlane(crop.data, levels.paper, levels.ink);
  });
}

/** Digit and speck components, and the silhouette field; see `keepSilhouette`. */
export function silhouetteOf(mean, width, height) {
  const sharp = PARAMS.deconSigma > 0 ? deconvolve(mean, width, height, PARAMS.deconSigma, PARAMS.deconIters) : mean;
  return { sharp, ...keepSilhouette(sharp, width, height, { zones: PARAMS.zones, minArea: PARAMS.minArea, level: PARAMS.level }) };
}

/** A crop pixel `p` (with `pad` pixels of padding before it) in counter units: 100 wide. */
export function toCounterUnits(p, nominal, pad = 0) {
  const { scale, inset } = PARAMS;
  return {
    x: (((p.x - pad + 0.5) / scale + inset) / nominal.w) * 100,
    y: (((p.y - pad + 0.5) / scale + inset) / nominal.w) * 100,
  };
}

/** The path (counter units: 100 wide) of a silhouette field, and the polygons it was made of. */
export function tracePath(field, width, height, nominal) {
  const { pad } = PARAMS;
  const padded = padEdge(field, width, height, pad);
  const soft = blur(padded.field, padded.width, padded.height, PARAMS.blurSigma);
  const map = (p) => toCounterUnits(p, nominal, pad);
  const polys = outlines(soft, padded.width, padded.height, PARAMS.level)
    .map((loop) => simplifyLoop(loop, PARAMS.simplify))
    .filter((poly) => poly.length >= 3);
  return polys.map((poly) => smoothPath(poly, map, PARAMS.corner)).join('');
}

/** The raster transform that puts a path (counter units) on the crop grid. */
export function cropTransform(nominal) {
  const k = (nominal.w * PARAMS.scale) / 100;
  return { sx: k, sy: k, tx: -PARAMS.inset * PARAMS.scale, ty: -PARAMS.inset * PARAMS.scale };
}

/** Intersection over union of two 0/1 masks, ignoring pixels where `skip` is set. */
export function iou(a, b, skip) {
  let inter = 0;
  let union = 0;
  for (let i = 0; i < a.length; i++) {
    if (skip && skip[i]) continue;
    if (a[i] && b[i]) inter++;
    if (a[i] || b[i]) union++;
  }
  return union === 0 ? 1 : inter / union;
}

/** `field >= level` as a 0/1 mask. */
export function halfMask(field, level = PARAMS.level) {
  const m = new Uint8Array(field.length);
  for (let i = 0; i < m.length; i++) m[i] = field[i] >= level ? 1 : 0;
  return m;
}
