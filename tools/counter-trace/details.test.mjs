import { describe, expect, it } from 'vitest';
import { TYPE_IDS } from './cells.mjs';
import { DETAILS } from './details.mjs';
import { PARAMS } from './pipeline.mjs';
import { toCropRect } from './detailPass.mjs';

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

  it('gives each ship a hull and oars with expected banks and oars, the trireme three banks', () => {
    for (const t of ['galeres', 'biremes', 'triremes', 'quintiremes']) {
      const list = DETAILS[t];
      expect(list.map((d) => d.kind)).toEqual(['hull', 'oars']);
      expect(list[1].banks).toBeGreaterThan(0);
      expect(list[1].oars).toBeGreaterThanOrEqual(list[1].banks);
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
