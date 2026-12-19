// Aligning the copies of one counter type and averaging them. Images here are
// Float32Array planes of `width * height` values in 0..1 (0 paper, 1 ink).

/** Ink amount (0 paper .. 1 ink) of luminance values, given the paper and the ink luminance of the block. */
export function inkPlane(gray, paper, ink) {
  const out = new Float32Array(gray.length);
  for (let i = 0; i < gray.length; i++) out[i] = Math.min(1, Math.max(0, (paper - gray[i]) / (paper - ink)));
  return out;
}

/** `img` moved by whole pixels (`dx`, `dy`), the uncovered edge filled with 0 (paper). */
export function shifted(img, width, height, dx, dy) {
  const out = new Float32Array(img.length);
  for (let y = 0; y < height; y++) {
    const sy = y - dy;
    if (sy < 0 || sy >= height) continue;
    for (let x = 0; x < width; x++) {
      const sx = x - dx;
      if (sx >= 0 && sx < width) out[y * width + x] = img[sy * width + sx];
    }
  }
  return out;
}

/** Normalised cross-correlation of two planes (both mean-removed). */
export function correlation(a, b) {
  let ma = 0;
  let mb = 0;
  for (let i = 0; i < a.length; i++) {
    ma += a[i];
    mb += b[i];
  }
  ma /= a.length;
  mb /= a.length;
  let num = 0;
  let da = 0;
  let db = 0;
  for (let i = 0; i < a.length; i++) {
    const x = a[i] - ma;
    const y = b[i] - mb;
    num += x * y;
    da += x * x;
    db += y * y;
  }
  return da > 0 && db > 0 ? num / Math.sqrt(da * db) : 0;
}

/** The whole-pixel shift of `img`, within `range`, that best correlates with `ref`. Ties go to the smallest shift, then the first found. */
export function bestShift(ref, img, width, height, range) {
  let best = { dx: 0, dy: 0, score: correlation(ref, img) };
  for (let dy = -range; dy <= range; dy++) {
    for (let dx = -range; dx <= range; dx++) {
      if (dx === 0 && dy === 0) continue;
      const score = correlation(ref, shifted(img, width, height, dx, dy));
      if (score > best.score + 1e-9) best = { dx, dy, score };
    }
  }
  return best;
}

function meanOf(images) {
  const out = new Float32Array(images[0].length);
  for (const im of images) for (let i = 0; i < out.length; i++) out[i] += im[i] / images.length;
  return out;
}

/**
 * Aligns every copy to the others and averages them. Two passes: against the
 * first copy, then against the mean of the first pass. The alignment is then
 * re-centred so the shifts average to zero (the first copy is no more "right"
 * than the others). Returns `{ mean, shifts, scores }`.
 */
export function alignAndAverage(copies, width, height, range) {
  const shifts = copies.map(() => ({ dx: 0, dy: 0 }));
  if (copies.length > 1) {
    let ref = copies[0];
    for (let pass = 0; pass < 2; pass++) {
      copies.forEach((im, i) => {
        const { dx, dy } = bestShift(ref, im, width, height, range);
        shifts[i] = { dx, dy };
      });
      ref = meanOf(copies.map((im, i) => shifted(im, width, height, shifts[i].dx, shifts[i].dy)));
    }
    const mx = Math.round(shifts.reduce((s, v) => s + v.dx, 0) / shifts.length);
    const my = Math.round(shifts.reduce((s, v) => s + v.dy, 0) / shifts.length);
    for (const s of shifts) {
      s.dx -= mx;
      s.dy -= my;
    }
  }
  const aligned = copies.map((im, i) => shifted(im, width, height, shifts[i].dx, shifts[i].dy));
  const mean = meanOf(aligned);
  return { mean, shifts, aligned, scores: aligned.map((im) => correlation(mean, im)) };
}
