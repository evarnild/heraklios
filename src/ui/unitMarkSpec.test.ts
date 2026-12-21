import { describe, expect, it } from 'vitest';
import type { UnitActivity } from '../engine/unitStatus';
import { COUNTER_ASPECT, PRINT_METRICS } from './counterArt/silhouettes';
import { UNIT_TYPES, type UnitType } from '../data/units';
import { COUNTER_WIDTH, DIGIT_ADVANCE_PER_EM, defenseRightEdge, movementLeftEdge } from './counterArt/counterLayout';
import { BOARD_COUNTER_WIDTH, HEX_SIZE } from './hexRender';
import { MARK, markSpec } from './unitMarkSpec';

const ALL: UnitActivity[] = ['notMoved', 'partlyMoved', 'done', 'canAttack', 'hasAttacked', 'beenAttacked'];

describe('markSpec (§82 B7)', () => {
  it('draws nothing with no status and no charge', () => {
    expect(markSpec(undefined, false)).toEqual({ dot: null, charge: false });
  });

  it('gives every status a distinct look, and not by colour alone among the dots of one colour', () => {
    const looks = ALL.map((a) => {
      const dot = markSpec(a, false).dot!;
      return `${dot.shape}/${dot.fill}/${dot.glyph ?? '-'}`;
    });
    expect(new Set(looks).size).toBe(ALL.length);
    // The three movement dots differ in shape; same-colour combat dots differ by glyph.
    const shapes = (['notMoved', 'partlyMoved', 'done'] as const).map((a) => markSpec(a, false).dot!.shape);
    expect(new Set(shapes).size).toBe(3);
    expect(markSpec('notMoved', false).dot!.fill).toBe(markSpec('canAttack', false).dot!.fill);
    expect(markSpec('canAttack', false).dot!.glyph).toBeDefined();
  });

  it('the activity dot is inside the bottom edge just left of the movement value, the charge stays top right', () => {
    const w = BOARD_COUNTER_WIDTH;
    const h = w * COUNTER_ASPECT;
    const border = (PRINT_METRICS.borderWidth * w) / COUNTER_WIDTH;
    // Outline ends 0 to 0.5 px short of the widest movement digit, clear of the widest defence digit.
    const px = w / COUNTER_WIDTH;
    const digits = (f: (u: UnitType) => number) => Math.max(...UNIT_TYPES.map((u) => String(f(u)).length));
    const dotRight = MARK.activity.x + MARK.radius + MARK.outlineWidth / 2;
    const gap = (movementLeftEdge(digits((u) => u.movement)) - COUNTER_WIDTH / 2) * px - dotRight;
    expect(gap).toBeGreaterThanOrEqual(0);
    expect(gap).toBeLessThanOrEqual(0.5);
    expect([MARK.outlineWidth, DIGIT_ADVANCE_PER_EM.toFixed(3)]).toEqual([1, '0.667']);
    expect(MARK.activity.x - MARK.radius - 0.5).toBeGreaterThanOrEqual((defenseRightEdge(digits((u) => u.defense)) - COUNTER_WIDTH / 2) * px);
    expect(MARK.activity.y).toBeCloseTo(h / 2 - MARK.radius - border);
    expect(MARK.radius).toBe(4);
    // The whole dot lies within the counter's rectangle (centred on the origin).
    expect(MARK.activity.x - MARK.radius).toBeGreaterThanOrEqual(-w / 2);
    expect(MARK.activity.x + MARK.radius).toBeLessThanOrEqual(w / 2);
    expect(MARK.activity.y - MARK.radius).toBeGreaterThanOrEqual(-h / 2);
    expect(MARK.activity.y + MARK.radius).toBeLessThanOrEqual(h / 2 - border);
    expect([Math.sign(MARK.charge.x), Math.sign(MARK.charge.y)]).toEqual([1, -1]);
    expect(markSpec(undefined, true)).toEqual({ dot: null, charge: true });
    expect(markSpec('done', true).dot).toEqual(markSpec('done', false).dot);
  });

  it('§118: counters are 80% of their old width and the marks stay on them', () => {
    expect(BOARD_COUNTER_WIDTH).toBeCloseTo(HEX_SIZE * 1.28, 6);
    expect(MARK.charge).toEqual({ x: 9, y: -9 });
    expect(MARK.charge.x + MARK.radius).toBeLessThanOrEqual(BOARD_COUNTER_WIDTH / 2);
  });
});
