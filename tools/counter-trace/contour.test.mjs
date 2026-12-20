import { describe, expect, it } from 'vitest';
import { blur, components, deconvolve, keepSilhouette, outlines, padEdge, simplifyLoop, smoothPath } from './contour.mjs';

const field = (w, h, f) => Float32Array.from({ length: w * h }, (_, i) => f(i % w, Math.floor(i / w)));

describe('components', () => {
  it('labels separate blobs and measures them', () => {
    const f = field(12, 6, (x, y) => ((x < 3 && y < 3) || (x > 7 && y > 2) ? 1 : 0));
    const { comps } = components(f, 12, 6, 0.5);
    expect(comps.map((c) => c.area)).toEqual([9, 12]);
    expect(comps[1]).toMatchObject({ x0: 8, x1: 11, y0: 3, y1: 5 });
  });

  it('joins diagonal neighbours', () => {
    const f = field(4, 4, (x, y) => (x === y ? 1 : 0));
    expect(components(f, 4, 4, 0.5).comps).toHaveLength(1);
  });
});

describe('keepSilhouette', () => {
  it('erases a digit-sized blob inside a zone and a speck, keeps the rest', () => {
    const f = field(60, 60, (x, y) => {
      if (x >= 2 && x <= 8 && y >= 2 && y <= 9) return 1; // a "digit" in the top band
      if (x >= 20 && x <= 40 && y >= 25 && y <= 45) return 1; // the silhouette
      if (x === 50 && y === 50) return 1; // a speck
      return 0;
    });
    const r = keepSilhouette(f, 60, 60, { zones: [{ x0: 0, y0: 0, x1: 59, y1: 14 }], minArea: 5, level: 0.5 });
    expect(r.digitBoxes).toEqual([{ x0: 2, y0: 2, x1: 8, y1: 9 }]);
    expect(r.field[5 * 60 + 5]).toBe(0);
    expect(r.field[50 * 60 + 50]).toBe(0);
    expect(r.field[35 * 60 + 30]).toBe(1);
  });

  it('keeps a blob that only partly lies in a zone', () => {
    const f = field(60, 60, (x, y) => (x >= 20 && x <= 30 && y >= 5 && y <= 30 ? 1 : 0));
    const r = keepSilhouette(f, 60, 60, { zones: [{ x0: 0, y0: 0, x1: 59, y1: 14 }], minArea: 5, level: 0.5 });
    expect(r.digitBoxes).toEqual([]);
    expect(r.field[10 * 60 + 25]).toBe(1);
  });
});

describe('outline', () => {
  const square = padEdge(field(10, 10, (x, y) => (x >= 3 && x < 7 && y >= 3 && y < 7 ? 1 : 0)), 10, 10, 2);
  it('outlines a square once, closed', () => {
    const loops = outlines(square.field, square.width, square.height, 0.5);
    expect(loops).toHaveLength(1);
    const xs = loops[0].map((p) => p.x);
    expect(Math.min(...xs)).toBeCloseTo(4.5, 5);
    expect(Math.max(...xs)).toBeCloseTo(8.5, 5);
  });

  it('outlines a hole as a second loop', () => {
    const ring = field(20, 20, (x, y) => (x >= 4 && x < 16 && y >= 4 && y < 16 && !(x >= 8 && x < 12 && y >= 8 && y < 12) ? 1 : 0));
    expect(outlines(ring, 20, 20, 0.5)).toHaveLength(2);
  });

  it('pads with the edge value and a ring of paper', () => {
    const p = padEdge(Float32Array.from([1, 1, 1, 1]), 2, 2, 2);
    expect(p.width).toBe(6);
    expect(p.field[2 * 6 + 2]).toBe(1);
    expect(p.field[1 * 6 + 1]).toBe(1);
    expect(p.field[0]).toBe(0);
  });

  it('simplifies a dense loop to its corners and writes a closed smooth path', () => {
    const loop = [];
    for (let i = 0; i < 40; i++) loop.push({ x: i * 0.25, y: 0 });
    for (let i = 0; i < 40; i++) loop.push({ x: 10, y: i * 0.25 });
    for (let i = 0; i < 40; i++) loop.push({ x: 10 - i * 0.25, y: 10 });
    for (let i = 0; i < 40; i++) loop.push({ x: 0, y: 10 - i * 0.25 });
    const poly = simplifyLoop(loop, 0.1);
    expect(poly.length).toBe(4);
    const d = smoothPath(poly, (p) => p);
    expect(d.startsWith('M')).toBe(true);
    expect(d.endsWith('Z')).toBe(true);
    expect(d.match(/L/g)?.length).toBe(8); // four sharp corners
  });
});

describe('deblurring', () => {
  it('blur keeps a flat field', () => {
    const flat = field(8, 8, () => 0.4);
    expect(blur(flat, 8, 8, 1)[27]).toBeCloseTo(0.4, 5);
  });

  it('deconvolution brings a blurred thin line back toward full strength', () => {
    const line = field(30, 9, (x) => (x === 15 ? 1 : 0));
    const blurred = blur(line, 30, 9, 2);
    const restored = deconvolve(blurred, 30, 9, 2, 20);
    expect(restored[4 * 30 + 15]).toBeGreaterThan(blurred[4 * 30 + 15] * 1.8);
  });
});
