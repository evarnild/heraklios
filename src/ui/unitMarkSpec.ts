import type { UnitActivity } from '../engine/unitStatus';
import { COUNTER_ASPECT } from './counterArt/silhouettes';
import { BOARD_COUNTER_WIDTH } from './hexRender';

/** §118: a mark sits 11 px from the centre of a 35.2 px counter (the old width); scaled with the counter width. */
const CORNER = Math.round((11 * BOARD_COUNTER_WIDTH) / 35.2 * 2) / 2;

/**
 * §82 B7: what each phase marker looks like, as one pure table the live
 * check tunes. Shape plus colour (never colour alone): a solid dot, a half
 * filled dot or an empty ring, and for combat a glyph inside the dot.
 */
export type DotShape = 'solid' | 'half' | 'ring';
export type DotGlyph = 'sword' | 'tick' | 'cross';

export interface DotSpec {
  shape: DotShape;
  fill: number;
  glyph?: DotGlyph;
}

/** Dot radius (about 8 px across at zoom 1) and where the marks sit on a counter: the activity dot at the middle of the bottom edge (centred on the border), the charge chevron at the top right. */
export const MARK = {
  radius: 4,
  outline: 0x15100a,
  glyphColor: 0xffffff,
  chargeColor: 0xffe04a,
  activity: { x: 0, y: (BOARD_COUNTER_WIDTH * COUNTER_ASPECT) / 2 },
  charge: { x: CORNER, y: -CORNER },
} as const;

const GREEN = 0x3fcf5a;
const AMBER = 0xf0a020;
const GREY = 0x9a9a9a;
const RED = 0xe03030;

const DOTS: Record<UnitActivity, DotSpec> = {
  notMoved: { shape: 'solid', fill: GREEN },
  partlyMoved: { shape: 'half', fill: AMBER },
  done: { shape: 'ring', fill: GREY },
  canAttack: { shape: 'solid', fill: GREEN, glyph: 'sword' },
  hasAttacked: { shape: 'solid', fill: GREY, glyph: 'tick' },
  beenAttacked: { shape: 'solid', fill: RED, glyph: 'cross' },
};

export interface MarkSpec {
  dot: DotSpec | null;
  charge: boolean;
}

/** The shapes to draw for one unit's status and charge flag; nothing drawn is `{ dot: null, charge: false }`. */
export function markSpec(status: UnitActivity | undefined, charged: boolean): MarkSpec {
  return { dot: status ? DOTS[status] : null, charge: charged };
}
