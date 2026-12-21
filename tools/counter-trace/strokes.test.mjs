import { describe, expect, it } from 'vitest';
import { closedLoop, closeMask, countOars, erode, fillHoles, ridgeMap, simplifyOpen, strokeWidth, thin, tracePolylines } from './strokes.mjs';

const field = (w, h, f) => Float32Array.from({ length: w * h }, (_, i) => f(i % w, Math.floor(i / w)));
const all = (w, h) => ({ x0: 0, y0: 0, x1: w, y1: h });
const count = (m) => m.reduce((s, v) => s + (v ? 1 : 0), 0);

describe('ridgeMap', () => {
  it('finds a thin dark line on paper, along its length', () => {
    const f = field(40, 40, (x, y) => (y === 20 ? 0.8 : 0));
    const r = ridgeMap(f, 40, 40, { maxWidth: 5, contrast: 0.3, region: all(40, 40) });
    expect(r[20 * 40 + 20]).toBeGreaterThan(0);
    expect(count(r)).toBeGreaterThan(30);
    expect(r[10 * 40 + 20]).toBe(0);
  });

  it('does not take the edge of a wide block for a ridge', () => {
    const f = field(40, 40, (x) => (x >= 20 ? 1 : 0));
    expect(count(ridgeMap(f, 40, 40, { maxWidth: 4, contrast: 0.3, region: all(40, 40) }))).toBe(0);
  });

  it('ignores a line inside a digit zone and outside the region', () => {
    const f = field(40, 40, (x, y) => (y === 20 ? 0.8 : 0));
    const zones = [{ x0: 0, y0: 15, x1: 39, y1: 25 }];
    expect(count(ridgeMap(f, 40, 40, { maxWidth: 5, contrast: 0.3, region: all(40, 40), zones }))).toBe(0);
    expect(count(ridgeMap(f, 40, 40, { maxWidth: 5, contrast: 0.3, region: { x0: 0, y0: 0, x1: 39, y1: 10 } }))).toBe(0);
  });

  it('needs the line darker than BOTH sides', () => {
    // A step with a faint line on its dark side: one side as dark as the line.
    const f = field(40, 40, (x, y) => (y >= 20 ? 0.8 : y === 14 ? 0.5 : 0));
    const r = ridgeMap(f, 40, 40, { maxWidth: 5, contrast: 0.3, region: { x0: 0, y0: 8, x1: 39, y1: 17 } });
    expect(r[14 * 40 + 20]).toBeGreaterThan(0);
    const g = field(40, 40, (x, y) => (y >= 17 ? 0.8 : y === 14 ? 0.5 : 0));
    expect(ridgeMap(g, 40, 40, { maxWidth: 5, contrast: 0.3, region: { x0: 0, y0: 8, x1: 39, y1: 15 } })[14 * 40 + 20]).toBe(0);
  });
});

describe('thin and tracePolylines', () => {
  it('thins a thick bar to its centreline and traces one polyline', () => {
    const m = Uint8Array.from(field(40, 20, (x, y) => (y >= 8 && y <= 12 && x >= 5 && x <= 34 ? 1 : 0)));
    const sk = thin(m, 40, 20);
    for (let x = 12; x < 28; x++) expect(sk[10 * 40 + x] || sk[9 * 40 + x] || sk[11 * 40 + x]).toBe(1);
    const lines = tracePolylines(sk, 40, 20);
    expect(lines).toHaveLength(1);
    expect(lines[0]?.length).toBeGreaterThan(20);
  });

  it('splits a T into three branches at the junction', () => {
    const m = new Uint8Array(30 * 30);
    for (let x = 3; x < 27; x++) m[10 * 30 + x] = 1;
    for (let y = 11; y < 27; y++) m[y * 30 + 15] = 1;
    expect(tracePolylines(m, 30, 30)).toHaveLength(3);
  });

  it('traces an arc as one line whose simplified form follows it', () => {
    const m = new Uint8Array(60 * 60);
    for (let a = 0; a <= 90; a += 1) m[Math.round(50 - 40 * Math.cos((a * Math.PI) / 180)) * 60 + Math.round(5 + 40 * Math.sin((a * Math.PI) / 180))] = 1;
    const lines = tracePolylines(thin(closeMask(m, 60, 60, 1), 60, 60), 60, 60);
    expect(lines).toHaveLength(1);
    const s = simplifyOpen(lines[0], 0.8);
    expect(s.length).toBeGreaterThan(3);
    expect(s.length).toBeLessThan(lines[0].length);
  });
});

describe('strokeWidth', () => {
  it('is the ink a blurred line holds, whatever the blur', () => {
    const line = (sigma) => field(60, 40, (x, y) => Math.exp(-((y - 20) ** 2) / (2 * sigma * sigma)) * (2 / (sigma * Math.sqrt(2 * Math.PI))) * 0.5 * 2.5);
    const poly = [5, 10, 20, 30, 40, 50].map((x) => ({ x, y: 20 }));
    // ink = 2 * 0.5 * 2.5 / ... = 2.5 * 0.5 * 2 / (sigma sqrt 2pi) * sigma sqrt 2pi: the integral is 2.5.
    expect(strokeWidth(line(1.5), 60, 40, poly, 8)).toBeCloseTo(2.5, 0);
    expect(strokeWidth(line(2.5), 60, 40, poly, 8)).toBeCloseTo(2.5, 0);
  });
});

describe('morphology', () => {
  it('closes a gap, fills a ring and erodes by a radius', () => {
    // A ring 5 px thick (closing, like the hull's, works on printed lines, not on a one-pixel thread).
    const ring = Uint8Array.from(field(30, 30, (x, y) => (Math.max(Math.abs(x - 15), Math.abs(y - 15)) >= 6 && Math.max(Math.abs(x - 15), Math.abs(y - 15)) <= 10 ? 1 : 0)));
    expect(fillHoles(ring, 30, 30)[15 * 30 + 15]).toBe(1);
    const gap = Uint8Array.from(ring);
    for (let y = 4; y <= 9; y++) for (let x = 15; x <= 16; x++) gap[y * 30 + x] = 0;
    expect(fillHoles(gap, 30, 30)[15 * 30 + 15]).toBe(0);
    expect(fillHoles(closeMask(gap, 30, 30, 2), 30, 30)[15 * 30 + 15]).toBe(1);
    const block = Uint8Array.from(field(30, 30, (x, y) => (x >= 5 && x < 25 && y >= 5 && y < 25 ? 1 : 0)));
    expect(count(erode(block, 30, 30, 3))).toBeLessThan(count(block));
    expect(erode(block, 30, 30, 3)[15 * 30 + 15]).toBe(1);
    expect(erode(block, 30, 30, 3)[6 * 30 + 15]).toBe(0);
  });
});

describe('closedLoop', () => {
  it('closes a gapped outline into one loop', () => {
    const edge = (x, y) => Math.abs(x - 30) >= 18 || Math.abs(y - 25) >= 13;
    const ink = Uint8Array.from(field(60, 50, (x, y) => (edge(x, y) && x >= 10 && x <= 50 && y >= 10 && y <= 40 ? 1 : 0)));
    for (let y = 9; y < 15; y++) for (let x = 29; x < 32; x++) ink[y * 60 + x] = 0; // a 3 px gap in the top side
    const found = closedLoop(ink, 60, 50, { close: 4, inset: 0 });
    expect(found).not.toBeNull();
    expect(found.loop.length).toBeGreaterThanOrEqual(4);
    // The hull is closed: the loop encloses the ring's centre (an open ring's outline would not) and covers most of the rectangle.
    const inside = (pt, poly) => poly.reduce((c, a, i) => {
      const b = poly[(i + 1) % poly.length];
      return a.y > pt.y !== b.y > pt.y && pt.x < ((b.x - a.x) * (pt.y - a.y)) / (b.y - a.y) + a.x ? !c : c;
    }, false);
    expect(inside({ x: 30, y: 25 }, found.loop)).toBe(true);
    expect(inside({ x: 30, y: 12 }, found.loop)).toBe(true); // under the gap
    const area = Math.abs(found.loop.reduce((t, a, i) => t + (a.x * found.loop[(i + 1) % found.loop.length].y - found.loop[(i + 1) % found.loop.length].x * a.y), 0) / 2);
    expect(area).toBeGreaterThan(0.85 * 40 * 30);
  });

  it('is null when there is no ink', () => {
    expect(closedLoop(new Uint8Array(900), 30, 30, { close: 2, inset: 0 })).toBeNull();
  });

  it('closes ink that runs to the picture edge', () => {
    const ink = Uint8Array.from(field(30, 30, (x, y) => (x >= 10 && y >= 8 && y <= 20 ? 1 : 0)));
    expect(closedLoop(ink, 30, 30, { close: 1, inset: 0 })).not.toBeNull();
  });
});

describe('countOars', () => {
  const oar = (x, a) => ({ poly: [{ x, y: 0 }, { x: x + 10 * Math.cos((a * Math.PI) / 180), y: 10 * Math.sin((a * Math.PI) / 180) }] });

  it('counts the slanted lines and groups them into banks by gap', () => {
    const lines = [...[10, 16, 22, 28].map((x) => oar(x, -60)), ...[100, 106, 112, 118].map((x) => oar(x, -60)), ...[190, 196, 202].map((x) => oar(x, -60))];
    const r = countOars(lines, { slant: -60 });
    expect(r.count).toBe(11);
    expect(r.banks).toBe(3);
  });

  it('leaves out lines that do not run along the slant', () => {
    const lines = [oar(10, -60), oar(20, -60), oar(30, 10), oar(40, 10)];
    expect(countOars(lines, { slant: -60 }).count).toBe(2);
  });

  it('puts evenly spaced oars in one bank, and a bigger gap factor merges banks', () => {
    expect(countOars([10, 20, 30, 40].map((x) => oar(x, 100)), { slant: 100 }).banks).toBe(1);
    const lines = [10, 16, 22, 40, 46, 52].map((x) => oar(x, -60));
    expect(countOars(lines, { slant: -60 }).banks).toBe(2);
    expect(countOars(lines, { slant: -60, gapFactor: 4 }).banks).toBe(1);
  });
});
