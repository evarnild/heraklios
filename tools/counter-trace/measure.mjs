// What the scan says besides the silhouettes: the colours of each block, the
// print's digit layout, and the check that every crop is a whole cell.
import { bilinear, cellPoint } from './grid.mjs';

const hex = (rgb) => `#${rgb.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`;

function medianOf(values) {
  const s = [...values].sort((a, b) => a - b);
  return s[s.length >> 1];
}

function channelMedians(px) {
  return [0, 1, 2].map((c) => medianOf(px.map((p) => p[c])));
}

/** The RGBA pixel (nearest) at scan position (x, y). */
function pixelAt(rgba, w, x, y) {
  const i = (Math.round(y) * w + Math.round(x)) * 4;
  return [rgba[i], rgba[i + 1], rgba[i + 2]];
}

const lum = (p) => 0.299 * p[0] + 0.587 * p[1] + 0.114 * p[2];

/** The colour of the most extreme 4% of `px` that differ from `bgLum` by more than 50, on whichever side (darker or lighter) has more of them. */
function extremeColour(px, bgLum) {
  const far = px.filter((p) => Math.abs(lum(p) - bgLum) > 50);
  const dark = far.filter((p) => lum(p) < bgLum).length;
  const light = far.length - dark > dark;
  const sorted = [...far].sort((a, b) => (light ? lum(b) - lum(a) : lum(a) - lum(b)));
  return { colour: channelMedians(sorted.slice(0, Math.max(1, Math.floor(sorted.length * 0.04)))), light };
}

/**
 * A block's printed colours: `background` (the median of the pixels near the
 * median colour), `ink` (the silhouettes' colour: the extreme pixels of the middle
 * of the cells), `text` (the digits' colour: the extreme pixels of the top and
 * bottom bands; the print's red counters have black silhouettes and white digits)
 * and `border` (the median of the pixels on the cell lines).
 */
export function sampleBlockColors(rgba, w, grid, nominal, block) {
  const zones = { all: [], art: [], text: [], line: [] };
  for (let r = block * 10; r < block * 10 + 10; r++) {
    for (let c = 0; c < 10; c++) collectCell(rgba, w, grid, nominal, r, c, zones);
  }
  const guess = channelMedians(zones.all);
  const near = zones.all.filter((p) => Math.hypot(p[0] - guess[0], p[1] - guess[1], p[2] - guess[2]) < 36);
  const bg = channelMedians(near);
  const bgLum = lum(bg);
  return {
    background: hex(bg),
    ink: hex(extremeColour(zones.art, bgLum).colour),
    text: hex(extremeColour(zones.text, bgLum).colour),
    border: hex(channelMedians(zones.line)),
  };
}

/** Adds the pixels of one cell to the colour zones: everywhere, the middle (silhouette), the top and bottom bands (digits) and the top line. */
function collectCell(rgba, w, grid, nominal, r, c, zones) {
  const take = (u, v) => {
    const p = cellPoint(grid, nominal, r, c, u, v);
    return pixelAt(rgba, w, p.x, p.y);
  };
  for (let v = 4; v < nominal.h - 4; v += 2) {
    for (let u = 4; u < nominal.w - 4; u += 2) {
      const px = take(u, v);
      zones.all.push(px);
      const middle = v > 20 && v < 58 && u > 8 && u < nominal.w - 8;
      if (middle) zones.art.push(px);
      else if (v < 15 || v > nominal.h - 15) zones.text.push(px);
    }
  }
  for (let u = 6; u < nominal.w - 6; u += 2) zones.line.push(take(u, 0));
}

/**
 * Whether every side of cell (`row`, `col`) shows its printed line where the
 * grid says. Across the middle 70% of the side, take the median luminance at
 * each of a few places from 4 px outside the line to 2 px inside it. The line is
 * there if either (a) the darkest place within a pixel and a half of it is darker
 * than `paper` by at least `contrast`, or (b) the darkest place overall is within
 * a pixel and a half of it and 15 darker than the place 4 px outside (a line on a
 * colour change, like the one between two blocks, is weak against its own
 * block). The crops start `inset` pixels inside the line, so a line found there
 * leaves no room for a neighbour's strip. `src` is `{ gray, w, h }`. Returns `{ ok, sides }`.
 */
export function checkCell(src, grid, nominal, row, col, { paper, contrast }) {
  const { gray, w, h } = src;
  const sides = {};
  const spots = [-4, -3.5, -3, -2.5, -2, -1.5, -1, -0.5, 0, 0.5, 1, 1.5, 2];
  const at = (side, s, d) => {
    const along = (0.15 + 0.7 * s) * (side === 'top' || side === 'bottom' ? nominal.w : nominal.h);
    const u = { top: along, bottom: along, left: d, right: nominal.w - d }[side];
    const v = { top: d, bottom: nominal.h - d, left: along, right: along }[side];
    const p = cellPoint(grid, nominal, row, col, u, v);
    return bilinear(gray, w, h, p.x, p.y);
  };
  for (const side of ['top', 'right', 'bottom', 'left']) {
    const prof = spots.map((d) => medianOf(Array.from({ length: 15 }, (_, k) => at(side, k / 14, d))));
    const near = prof.filter((_, i) => Math.abs(spots[i]) <= 1.5);
    const deepest = Math.min(...prof);
    const at0 = spots[prof.indexOf(deepest)];
    const a = paper - Math.min(...near) >= contrast;
    const b = Math.abs(at0) <= 1.5 && deepest <= prof[0] - 15;
    sides[side] = a || b;
  }
  return { ok: Object.values(sides).every(Boolean), sides };
}

/**
 * The print's digit layout, in counter units (100 wide), from the digit
 * components of each type: `digits` is a list of `{ x0, y0, x1, y1 }` boxes in
 * crop pixels. Medians over all types.
 */
export function printMetrics(perType, toUnits) {
  const lefts = [];
  const rights = [];
  const topY = [];
  const botY = [];
  const heights = [];
  const parenX = [];
  for (const boxes of perType) {
    const top = boxes.filter((b) => b.y1 < 100).sort((a, b) => a.x0 - b.x0);
    const bot = boxes.filter((b) => b.y0 > 150).sort((a, b) => a.x0 - b.x0);
    if (top.length < 2 || bot.length < 2) continue;
    const mid = top.filter((b) => b.x0 > 70 && b.x1 < 200);
    const first = top[0];
    const last = top[top.length - 1];
    lefts.push(first.x0, bot[0].x0);
    rights.push(last.x1, bot[bot.length - 1].x1);
    topY.push((first.y0 + first.y1) / 2);
    botY.push((bot[0].y0 + bot[0].y1) / 2);
    heights.push(first.y1 - first.y0 + 1, last.y1 - last.y0 + 1);
    if (mid.length > 0) parenX.push((Math.min(...mid.map((b) => b.x0)) + Math.max(...mid.map((b) => b.x1))) / 2);
  }
  const med = (v) => medianOf(v);
  const L = toUnits({ x: med(lefts), y: 0 }).x;
  const R = toUnits({ x: med(rights) + 1, y: 0 }).x;
  return {
    marginLeft: Number(L.toFixed(2)),
    marginRight: Number((100 - R).toFixed(2)),
    topCentreY: Number(toUnits({ x: 0, y: med(topY) }).y.toFixed(2)),
    bottomCentreY: Number(toUnits({ x: 0, y: med(botY) }).y.toFixed(2)),
    digitHeight: Number(((toUnits({ x: 0, y: med(heights) }).y - toUnits({ x: 0, y: 0 }).y)).toFixed(2)),
    parenCentreX: Number(toUnits({ x: med(parenX), y: 0 }).x.toFixed(2)),
  };
}

/**
 * The printed line's equivalent width in scan pixels: across the middle of the
 * yellow block's vertical lines, the profile of how much darker than paper each
 * place is, summed and divided by the line's darkest depth.
 */
export function lineWidth(gray, w, h, grid, nominal, paper) {
  const step = 0.25;
  const ds = [];
  for (let d = -4; d <= 4.001; d += step) ds.push(d);
  const sums = ds.map(() => 0);
  let n = 0;
  for (let r = 1; r < 9; r++) {
    for (let c = 0; c <= 10; c++) {
      for (let v = 20; v < nominal.h - 20; v += 3) {
        const p = cellPoint(grid, nominal, r, Math.min(c, 9), c === 10 ? nominal.w : 0, v);
        ds.forEach((d, i) => {
          sums[i] += bilinear(gray, w, h, p.x + d, p.y);
        });
        n++;
      }
    }
  }
  const prof = sums.map((s) => s / n);
  const depth = paper - Math.min(...prof);
  return prof.reduce((s, v) => s + Math.max(0, (paper - v) / depth) * step, 0);
}
