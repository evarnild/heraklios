import { describe, expect, it } from 'vitest';
import { alignAndAverage, bestShift, correlation, inkPlane, shifted } from './average.mjs';

const blob = (w, h, cx, cy) => {
  const img = new Float32Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) img[y * w + x] = Math.abs(x - cx) < 3 && Math.abs(y - cy) < 2 ? 1 : 0;
  return img;
};

describe('average', () => {
  it('maps luminance to ink between paper and ink levels', () => {
    expect(Array.from(inkPlane(Float32Array.from([200, 100, 0, 250]), 200, 0))).toEqual([0, 0.5, 1, 0]);
  });

  it('shifts by whole pixels and fills with paper', () => {
    const s = shifted(Float32Array.from([1, 2, 3, 4]), 2, 2, 1, 0);
    expect(Array.from(s)).toEqual([0, 1, 0, 3]);
  });

  it('finds the shift that re-aligns a moved copy', () => {
    const ref = blob(30, 20, 15, 10);
    const moved = blob(30, 20, 17, 9);
    expect(bestShift(ref, moved, 30, 20, 4)).toMatchObject({ dx: -2, dy: 1 });
  });

  it('aligns copies, re-centres the shifts and averages', () => {
    const copies = [blob(30, 20, 15, 10), blob(30, 20, 16, 10), blob(30, 20, 14, 10)];
    const r = alignAndAverage(copies, 30, 20, 4);
    expect(r.shifts.reduce((s, v) => s + v.dx, 0)).toBeLessThanOrEqual(1);
    expect(Math.min(...r.scores)).toBeGreaterThan(0.99);
    expect(Math.max(...r.mean)).toBeCloseTo(1, 5);
  });

  it('correlates identical planes to 1 and unrelated ones lower', () => {
    const a = blob(30, 20, 15, 10);
    expect(correlation(a, a)).toBeCloseTo(1, 6);
    expect(correlation(a, blob(30, 20, 3, 3))).toBeLessThan(0.1);
  });
});
