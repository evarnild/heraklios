import { describe, expect, it } from 'vitest';
import type { UnitActivity } from '../engine/unitStatus';
import { COUNTER_ASPECT, PRINT_METRICS } from './counterArt/silhouettes';
import { COUNTER_WIDTH } from './counterArt/counterLayout';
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

  it('the activity dot is inside the bottom edge at three quarters from the left, the charge stays top right', () => {
    const w = BOARD_COUNTER_WIDTH;
    const h = w * COUNTER_ASPECT;
    const border = (PRINT_METRICS.borderWidth * w) / COUNTER_WIDTH;
    expect(MARK.activity.x).toBeCloseTo(w / 4);
    expect(MARK.activity.y).toBeCloseTo(h / 2 - MARK.radius - border);
    // §117 leaves the dot's size alone: about 8 px across.
    expect(MARK.radius).toBe(4);
    // The whole dot lies within the counter's rectangle (centred on the origin).
    expect(MARK.activity.x - MARK.radius).toBeGreaterThanOrEqual(-w / 2);
    expect(MARK.activity.x + MARK.radius).toBeLessThanOrEqual(w / 2);
    expect(MARK.activity.y - MARK.radius).toBeGreaterThanOrEqual(-h / 2);
    expect(MARK.activity.y + MARK.radius).toBeLessThanOrEqual(h / 2 - border);
    expect(MARK.charge.x).toBeGreaterThan(0);
    expect(MARK.charge.y).toBeLessThan(0);
    expect(markSpec(undefined, true)).toEqual({ dot: null, charge: true });
    expect(markSpec('done', true).dot).toEqual(markSpec('done', false).dot);
  });

  it('§118: counters are 80% of their old width and the marks stay on them', () => {
    expect(BOARD_COUNTER_WIDTH).toBeCloseTo(HEX_SIZE * 1.28, 6);
    expect(MARK.charge).toEqual({ x: 9, y: -9 });
    expect(MARK.charge.x + MARK.radius).toBeLessThanOrEqual(BOARD_COUNTER_WIDTH / 2);
  });
});
