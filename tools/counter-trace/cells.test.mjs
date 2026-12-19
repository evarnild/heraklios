import { describe, expect, it } from 'vitest';
import { UNIT_TYPES } from '../../src/data/units';
import { CELL_TYPES, TYPE_IDS, copiesOf } from './cells.mjs';
import { iou, halfMask } from './pipeline.mjs';

describe('the yellow block table', () => {
  it('is 10 x 10 cells', () => {
    expect(CELL_TYPES).toHaveLength(10);
    for (const row of CELL_TYPES) expect(row).toHaveLength(10);
  });

  it('has as many copies of each type as the print holds (maxCount in units.ts)', () => {
    for (const u of UNIT_TYPES) expect(copiesOf(u.id), u.id).toHaveLength(u.maxCount);
  });

  it('lists the 14 types of units.ts, in its order', () => {
    expect(TYPE_IDS).toEqual(UNIT_TYPES.map((u) => u.id));
  });
});

describe('overlap measure', () => {
  it('is intersection over union, ignoring skipped pixels', () => {
    const a = Uint8Array.from([1, 1, 0, 0]);
    const b = Uint8Array.from([1, 0, 1, 0]);
    expect(iou(a, b)).toBeCloseTo(1 / 3, 6);
    expect(iou(a, b, Uint8Array.from([0, 1, 1, 0]))).toBe(1);
    expect(iou(a, a)).toBe(1);
  });

  it('thresholds a field at the ink level', () => {
    expect(Array.from(halfMask(Float32Array.from([0.2, 0.5, 0.9]), 0.5))).toEqual([0, 1, 1]);
  });
});
