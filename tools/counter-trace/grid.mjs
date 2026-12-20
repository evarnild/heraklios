// Finding the printed cell lines on the scan, and sampling a cell through them.
// Pure arithmetic on pixel arrays; no browser, no Phaser.

/** Luminance (0..255) of RGBA bytes. */
export function luminance(rgba, w, h) {
  const g = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) g[i] = 0.299 * rgba[i * 4] + 0.587 * rgba[i * 4 + 1] + 0.114 * rgba[i * 4 + 2];
  return g;
}

/**
 * How line-like the pixel row (axis 'y') or column (axis 'x') `i` is, averaged
 * along `[lo, hi)`: the mean of how much darker it is than its two neighbours
 * `off` pixels away. A thin dark line scores high; the edge of a wide dark
 * area scores about half as much and its inside nothing.
 */
export function ridgeAt(gray, w, axis, i, lo, hi, off) {
  let sum = 0;
  for (let k = lo; k < hi; k++) {
    const at = (d) => (axis === 'y' ? gray[(i + d) * w + k] : gray[k * w + i + d]);
    const v = (at(-off) + at(off)) / 2 - at(0);
    if (v > 0) sum += v;
  }
  return sum / (hi - lo);
}

/** `ridgeAt` for every index of the axis that has room for `off` on both sides (others 0). */
export function ridgeProfile(gray, w, h, axis, lo, hi, off = 4) {
  const n = axis === 'y' ? h : w;
  const p = new Float64Array(n);
  for (let i = off; i < n - off; i++) p[i] = ridgeAt(gray, w, axis, i, lo, hi, off);
  return p;
}

function interp(p, x) {
  const i = Math.floor(x);
  const f = x - i;
  return (p[i] ?? 0) * (1 - f) + (p[i + 1] ?? 0) * f;
}

/**
 * The regular lattice `start + k * pitch` (k = 0..count-1) that best sits on the
 * peaks of `profile`, searched around the approximate `start` and `pitch`.
 * Deterministic grid search; ties go to the first found.
 */
export function fitLattice(profile, { count, start, pitch, startRange = 8, pitchRange = 2 }) {
  let best = { score: -Infinity, start, pitch };
  for (let s = start - startRange; s <= start + startRange; s += 0.25) {
    for (let p = pitch - pitchRange; p <= pitch + pitchRange; p += 0.02) {
      let score = 0;
      for (let k = 0; k < count; k++) score += interp(profile, s + k * p);
      if (score > best.score + 1e-9) best = { score, start: s, pitch: p };
    }
  }
  return { start: best.start, pitch: best.pitch };
}

/** The sub-pixel position of the highest value of `value(i)` for integer i in `[centre - radius, centre + radius]`. */
export function refinePeak(value, centre, radius) {
  let bi = Math.round(centre) - radius;
  let bv = -Infinity;
  for (let i = Math.round(centre) - radius; i <= Math.round(centre) + radius; i++) {
    const v = value(i);
    if (v > bv) {
      bv = v;
      bi = i;
    }
  }
  const a = value(bi - 1);
  const c = value(bi + 1);
  const denom = a - 2 * bv + c;
  return denom < 0 ? bi + (0.5 * (a - c)) / denom : bi;
}

/** Least-squares quadratic through (xs[i], ys[i]) (i in `use`): returns coefficients [c0, c1, c2] of y = c0 + c1 t + c2 t^2, t = (x - 400) / 400. */
export function quadFit(xs, ys, use) {
  const m = [
    [0, 0, 0, 0],
    [0, 0, 0, 0],
    [0, 0, 0, 0],
  ];
  for (const i of use) {
    const t = (xs[i] - 400) / 400;
    const row = [1, t, t * t];
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 3; c++) m[r][c] += row[r] * row[c];
      m[r][3] += row[r] * ys[i];
    }
  }
  for (let col = 0; col < 3; col++) {
    let piv = col;
    for (let r = col + 1; r < 3; r++) if (Math.abs(m[r][col]) > Math.abs(m[piv][col])) piv = r;
    [m[col], m[piv]] = [m[piv], m[col]];
    for (let r = 0; r < 3; r++) {
      if (r === col) continue;
      const f = m[r][col] / m[col][col];
      for (let c = col; c < 4; c++) m[r][c] -= f * m[col][c];
    }
  }
  return [m[0][3] / m[0][0], m[1][3] / m[1][1], m[2][3] / m[2][2]];
}

export function quadAt(coef, x) {
  const t = (x - 400) / 400;
  return coef[0] + coef[1] * t + coef[2] * t * t;
}

/**
 * A smooth curve through noisy samples: a quadratic fitted to the samples, with
 * the ones farther than `tol` from it dropped and the fit repeated, so a sample
 * that is off cannot bend the line.
 */
export function robustQuad(xs, ys, tol = 1.2) {
  let use = xs.map((_, i) => i);
  let coef = quadFit(xs, ys, use);
  for (let pass = 0; pass < 4; pass++) {
    const keep = use.filter((i) => Math.abs(ys[i] - quadAt(coef, xs[i])) <= tol);
    if (keep.length < 5 || keep.length === use.length) break;
    use = keep;
    coef = quadFit(xs, ys, use);
  }
  return { coef, inliers: use.length };
}

/**
 * Every horizontal line of the stack, followed from the top: line k is looked
 * for near line k-1 plus one pitch, first on the whole-width profile, then per
 * column (around the previous line's curve moved to the found position); the
 * ten column estimates are cleaned by a running median of three (a column that
 * locked on the wrong thing takes its neighbours' value) and smoothed by
 * `robustQuad`. Returns `[{ coef, inliers }]`, y = quadAt(coef, x).
 */
export function followLines(gray, w, py, xl, { count, first, pitch }) {
  const xs = Array.from({ length: 10 }, (_, c) => (xl[c] + xl[c + 1]) / 2);
  const lines = [];
  let mean = first;
  let prev = null;
  for (let k = 0; k < count; k++) {
    const pred = k === 0 ? first : mean + pitch;
    const at = refinePeak((i) => py[i], pred, 8);
    const centre = prev ? quadAt(prev.coef, xs[4]) : 0;
    const est = xs.map((x, c) => {
      const shape = prev ? quadAt(prev.coef, x) - centre : 0;
      return refinePeak((i) => ridgeAt(gray, w, 'y', i, Math.round(xl[c]) + 6, Math.round(xl[c + 1]) - 6, 4), at + shape, 4);
    });
    const fit = robustQuad(xs, runningMedian(est, 1));
    lines.push(fit);
    prev = fit;
    mean = quadAt(fit.coef, xs[4]);
  }
  return lines;
}

/** Median of `values[i - half .. i + half]`, the window clipped at the ends. */
export function runningMedian(values, half) {
  return values.map((_, i) => {
    const win = values.slice(Math.max(0, i - half), i + half + 1).sort((p, q) => p - q);
    return win[win.length >> 1];
  });
}

/** The value at `y` of the piecewise-linear curve through (`ys[i]`, `vs[i]`), continued beyond the ends along the first and last segments. */
export function curveAt(ys, vs, y) {
  const n = ys.length;
  let i = 1;
  while (i < n - 1 && y > ys[i]) i++;
  return vs[i - 1] + ((vs[i] - vs[i - 1]) * (y - ys[i - 1])) / (ys[i] - ys[i - 1]);
}

/**
 * Every vertical line of the stack as a curve x(y): one estimate per cell row
 * (the ridge within 3 px of the row above's), smoothed by a running median of
 * five rows, then joined linearly. The page is bent and creased, so a single
 * smooth curve does not follow it.
 */
export function followVerticals(gray, w, hLines, xl) {
  const rows = hLines.length - 1;
  const rowY = Array.from({ length: rows }, (_, r) => (quadAt(hLines[r].coef, 400) + quadAt(hLines[r + 1].coef, 400)) / 2);
  return xl.map((x0) => {
    const est = [];
    let pred = x0;
    for (let r = 0; r < rows; r++) {
      const lo = Math.round(rowY[r]) - 22;
      pred = refinePeak((i) => ridgeAt(gray, w, 'x', i, lo, lo + 44, 4), pred, 3);
      est.push(pred);
    }
    return { ys: rowY, xs: runningMedian(est, 2) };
  });
}

/**
 * The lattice of a stack of `blocks * 10` rows by 10 columns, as the crossings
 * of its lines: `xs[k][j]`, `ys[k][j]` are where horizontal line k meets vertical
 * line j. The page is bent, so the lines are curves, not a lattice.
 */
export function findGrid(gray, w, h, { blocks = 4, x0, y0, pitchX, pitchY }) {
  const rows = blocks * 10;
  const px = ridgeProfile(gray, w, h, 'x', Math.round(y0) + 10, Math.round(y0 + rows * pitchY) - 10);
  const latX = fitLattice(px, { count: 11, start: x0, pitch: pitchX, pitchRange: 1 });
  const xl = Array.from({ length: 11 }, (_, k) => refinePeak((i) => px[i], latX.start + k * latX.pitch, 3));
  const py = ridgeProfile(gray, w, h, 'y', Math.round(xl[0]) + 6, Math.round(xl[10]) - 6);
  const lines = followLines(gray, w, py, xl, { count: rows + 1, first: y0, pitch: pitchY });
  const vlines = followVerticals(gray, w, lines, xl);
  const xs = [];
  const ys = [];
  for (const line of lines) {
    const rowX = [];
    const rowY = [];
    vlines.forEach((v, j) => {
      let x = xl[j];
      let y = quadAt(line.coef, x);
      for (let it = 0; it < 3; it++) {
        x = curveAt(v.ys, v.xs, y);
        y = quadAt(line.coef, x);
      }
      rowX.push(x);
      rowY.push(y);
    });
    xs.push(rowX);
    ys.push(rowY);
  }
  return { xl, lines, vlines, xs, ys };
}

/** The (x, y) in the scan of the point `u`, `v` pixels (nominal size) from the top-left corner of cell (`row`, `col`), by bilinear interpolation between its four line crossings. */
export function cellPoint(grid, nominal, row, col, u, v) {
  const s = u / nominal.w;
  const t = v / nominal.h;
  const { xs, ys } = grid;
  const mix = (m) => {
    const top = m[row][col] * (1 - s) + m[row][col + 1] * s;
    const bot = m[row + 1][col] * (1 - s) + m[row + 1][col + 1] * s;
    return top * (1 - t) + bot * t;
  };
  return { x: mix(xs), y: mix(ys) };
}

/** Bilinear sample of `img` (w wide) at (x, y), clamped to the image. */
export function bilinear(img, w, h, x, y) {
  const cx = Math.min(Math.max(x, 0), w - 1.001);
  const cy = Math.min(Math.max(y, 0), h - 1.001);
  const i = Math.floor(cx);
  const j = Math.floor(cy);
  const fx = cx - i;
  const fy = cy - j;
  const top = img[j * w + i] * (1 - fx) + img[j * w + i + 1] * fx;
  const bot = img[(j + 1) * w + i] * (1 - fx) + img[(j + 1) * w + i + 1] * fx;
  return top * (1 - fy) + bot * fy;
}

/**
 * The inside of cell (`row`, `col`), `inset` pixels inside its lines, resampled
 * to `scale` times the scan's resolution on a frame every cell shares (so all
 * crops have one size and one origin). `src` is `{ plane, w, h }`. Returns `{ width, height, data }`.
 */
export function cropCell(src, grid, nominal, row, col, { inset, scale }) {
  const { plane, w, h } = src;
  const width = Math.round((nominal.w - 2 * inset) * scale);
  const height = Math.round((nominal.h - 2 * inset) * scale);
  const data = new Float32Array(width * height);
  for (let j = 0; j < height; j++) {
    for (let i = 0; i < width; i++) {
      const p = cellPoint(grid, nominal, row, col, inset + (i + 0.5) / scale, inset + (j + 0.5) / scale);
      data[j * width + i] = bilinear(plane, w, h, p.x, p.y);
    }
  }
  return { width, height, data };
}
