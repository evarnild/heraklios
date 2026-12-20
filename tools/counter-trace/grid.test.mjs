import { describe, expect, it } from 'vitest';
import { bilinear, cellPoint, curveAt, fitLattice, quadAt, quadFit, refinePeak, ridgeProfile, robustQuad, runningMedian } from './grid.mjs';

describe('ridge and lattice', () => {
  it('scores a thin dark line twice the edge of a wide dark area, and its inside zero', () => {
    const w = 40;
    const h = 60;
    const gray = new Float32Array(w * h).fill(200);
    for (let x = 0; x < w; x++) {
      gray[20 * w + x] = 20; // a one-pixel line
      for (let y = 40; y < 60; y++) gray[y * w + x] = 20; // a wide dark area from row 40
    }
    const p = ridgeProfile(gray, w, h, 'y', 0, w);
    expect(p[20]).toBeGreaterThan(150);
    expect(p[40]).toBeLessThan(p[20] * 0.6);
    expect(p[50]).toBeLessThan(1);
  });

  it('fits a regular lattice to its peaks', () => {
    const profile = new Float64Array(500);
    for (let k = 0; k < 5; k++) profile[Math.round(30.5 + k * 77.2)] = 10;
    const fit = fitLattice(profile, { count: 5, start: 28, pitch: 76 });
    expect(Math.abs(fit.start - 30.5)).toBeLessThanOrEqual(1);
    expect(Math.abs(fit.pitch - 77.2)).toBeLessThanOrEqual(0.3);
  });

  it('refines a peak to a sub-pixel position', () => {
    const v = (i) => -((i - 10.3) ** 2);
    expect(refinePeak(v, 9, 3)).toBeCloseTo(10.3, 5);
  });
});

describe('curves', () => {
  it('fits a quadratic exactly', () => {
    const xs = [0, 100, 200, 300, 400, 500, 600];
    const ys = xs.map((x) => 5 + 0.01 * x - 0.00002 * x * x);
    const coef = quadFit(xs, ys, xs.map((_, i) => i));
    for (const x of xs) expect(quadAt(coef, x)).toBeCloseTo(5 + 0.01 * x - 0.00002 * x * x, 6);
  });

  it('drops samples far from the curve and refits', () => {
    const xs = [50, 120, 190, 260, 330, 400, 470, 540, 610, 680];
    const ys = xs.map((x) => 100 - 0.01 * x);
    ys[3] += 4;
    const { coef, inliers } = robustQuad(xs, ys);
    expect(inliers).toBe(9);
    expect(quadAt(coef, 260)).toBeCloseTo(100 - 2.6, 1);
  });

  it('takes a running median and walks a piecewise-linear curve', () => {
    expect(runningMedian([1, 1, 9, 1, 1], 1)).toEqual([1, 1, 1, 1, 1]); // a lone bad estimate is replaced
    expect(curveAt([0, 10, 20], [0, 10, 0], 5)).toBe(5);
    expect(curveAt([0, 10, 20], [0, 10, 0], 15)).toBe(5);
    expect(curveAt([0, 10, 20], [0, 10, 0], -4)).toBe(-4); // continued along the first segment
    expect(curveAt([0, 10, 20], [0, 10, 0], 24)).toBe(-4);
  });
});

describe('cells', () => {
  const grid = {
    xs: [
      [0, 10],
      [0, 10],
    ],
    ys: [
      [0, 2],
      [20, 24],
    ],
  };
  it('interpolates inside the four line crossings of a cell', () => {
    const nominal = { w: 10, h: 20 };
    expect(cellPoint(grid, nominal, 0, 0, 0, 0)).toEqual({ x: 0, y: 0 });
    expect(cellPoint(grid, nominal, 0, 0, 10, 20)).toEqual({ x: 10, y: 24 });
    expect(cellPoint(grid, nominal, 0, 0, 5, 10)).toEqual({ x: 5, y: 11.5 });
  });

  it('samples bilinearly and clamps at the edge', () => {
    const img = Float32Array.from([0, 10, 20, 30]);
    expect(bilinear(img, 2, 2, 0.5, 0.5)).toBeCloseTo(15, 5);
    expect(bilinear(img, 2, 2, -5, -5)).toBe(0);
  });
});
