import { describe, expect, it } from 'vitest';
import { TYPE_IDS } from './cells.mjs';
import { DETAILS } from './details.mjs';
import { PARAMS } from './pipeline.mjs';
import { detailProblems, toCropRect, widthUnits } from './detailPass.mjs';

const nominal = { w: 73.044, h: 75.7 };
const inZone = (r, z) => !(r.x1 < z.x0 || r.x0 > z.x1 || r.y1 < z.y0 || r.y0 > z.y1);

describe('the details table', () => {
  it('names only known types, the eight the intent covers', () => {
    expect(Object.keys(DETAILS).sort()).toEqual(['archers', 'biremes', 'cavalerie-legere', 'elephants', 'fantassins-archers', 'galeres', 'quintiremes', 'triremes']);
    for (const t of Object.keys(DETAILS)) expect(TYPE_IDS).toContain(t);
  });

  it('keeps every region inside the counter and clear of the digit zones', () => {
    for (const [t, list] of Object.entries(DETAILS)) {
      for (const d of list) {
        for (const rg of d.regions) {
          const r = toCropRect(rg, nominal);
          expect(r.x0, `${t} ${d.name}`).toBeGreaterThanOrEqual(0);
          expect(r.y0, `${t} ${d.name}`).toBeGreaterThanOrEqual(0);
          expect(r.x1, `${t} ${d.name}`).toBeLessThanOrEqual(268);
          expect(r.y1, `${t} ${d.name}`).toBeLessThanOrEqual(280);
          expect(r.x0).toBeLessThan(r.x1);
          expect(r.y0).toBeLessThan(r.y1);
          // The top digit row is wholly forbidden; the corner zones may be clipped by the ridge search, so only the top row is checked.
          expect(inZone(r, PARAMS.zones[0]), `${t} ${d.name} overlaps the top digit row`).toBe(false);
        }
      }
    }
  });

  it('gives each ship a hull and oars with expected banks, the trireme three banks', () => {
    for (const t of ['galeres', 'biremes', 'triremes', 'quintiremes']) {
      const list = DETAILS[t];
      expect(list.map((d) => d.kind)).toEqual(['hull', 'oars']);
      expect(list[1].banks).toBeGreaterThan(0);
    }
    expect(DETAILS.triremes[1].banks).toBe(3);
  });

  it('converts a rectangle in counter units back to the crop pixel it came from', () => {
    const r = toCropRect({ x0: 10, y0: 20, x1: 30, y1: 40 }, nominal);
    const k = (nominal.w * PARAMS.scale) / 100;
    expect((r.x0 + 0.5) / PARAMS.scale + PARAMS.inset).toBeCloseTo((10 / 100) * nominal.w, 6);
    expect(r.x1 - r.x0).toBeCloseTo(20 * k, 6);
  });
});

describe('detailProblems', () => {
  const hull = { name: 'hull', kind: 'outline' };
  const oars = { name: 'oars', kind: 'oars', banks: 3 };
  const good = { present: 0.95, closed: true };

  it('passes a good hull and good oars', () => {
    expect(detailProblems('t', hull, good)).toEqual([]);
    expect(detailProblems('t', oars, { present: 0.75, banks: 3 })).toEqual([]);
  });

  it('rejects a present below the floor, a lower one for oars', () => {
    expect(detailProblems('t', hull, { ...good, present: PARAMS.presentMin - 0.01 })).toHaveLength(1);
    expect(detailProblems('t', oars, { present: PARAMS.presentMinOars - 0.01, banks: 3 })).toHaveLength(1);
    expect(detailProblems('t', hull, { ...good, present: PARAMS.presentMin })).toEqual([]);
    expect(detailProblems('t', oars, { present: PARAMS.presentMinOars, banks: 3 })).toEqual([]);
    // Oars have the lower floor, other details do not share it.
    expect(detailProblems('t', { name: 'x', kind: 'line' }, { present: PARAMS.presentMinOars })).toHaveLength(1);
  });

  it('rejects an outline that is not closed', () => {
    expect(detailProblems('t', hull, { ...good, closed: false })).toHaveLength(1);
  });

  it('rejects banks that differ from the table', () => {
    expect(detailProblems('t', oars, { present: 0.95, banks: 2 })).toHaveLength(1);
  });

  it('rejects a stroke wider than the thin-line bound, which widthUnits no longer clamps', () => {
    const wide = [{ path: 'M0 0L1 1', width: 5 + 1 }];
    expect(PARAMS.maxStroke).toBe(5);
    expect(detailProblems('t', hull, good, wide)).toHaveLength(1);
    expect(detailProblems('t', hull, good, [{ path: 'M0 0L1 1', width: PARAMS.maxStroke }])).toEqual([]);
    const nominal = { w: 73.044, h: 75.7 };
    expect(widthUnits(1000, nominal)).toBeGreaterThan(PARAMS.maxStroke);
  });
});
