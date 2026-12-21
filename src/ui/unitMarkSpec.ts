import type { UnitActivity } from '../engine/unitStatus';
import { UNIT_TYPES } from '../data/units';
import { COUNTER_WIDTH, movementLeftEdge } from './counterArt/counterLayout';
import { COUNTER_ASPECT, PRINT_METRICS } from './counterArt/silhouettes';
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

/** Dot radius (about 8 px across at zoom 1) and where the marks sit on a counter: the activity dot wholly inside the counter, tucked against the bottom border, just left of the movement value, the charge chevron at the top right. */
const COUNTER_HALF_HEIGHT = (BOARD_COUNTER_WIDTH * COUNTER_ASPECT) / 2;
/** The counter's border stroke in board pixels (it is drawn in counter units, 100 wide). */
const BORDER_PX = (PRINT_METRICS.borderWidth * BOARD_COUNTER_WIDTH) / COUNTER_WIDTH;
const DOT_RADIUS = 4;
/** The dot's outline is 1 px wide, centred on the circle; DIGIT_GAP_PX (0 to 0.5) is antialiasing slack. */
const OUTLINE_PX = 1;
const DIGIT_GAP_PX = 0.25;
/** §117: the dot's centre x: as far right as it goes, outline included, short of the widest movement value. */
const MOVE_DIGITS = Math.max(...UNIT_TYPES.map((u) => String(u.movement).length));
const DOT_X = (movementLeftEdge(MOVE_DIGITS) - COUNTER_WIDTH / 2) * (BOARD_COUNTER_WIDTH / COUNTER_WIDTH) - DOT_RADIUS - OUTLINE_PX / 2 - DIGIT_GAP_PX;

export const MARK = {
  radius: DOT_RADIUS,
  outlineWidth: OUTLINE_PX,
  outline: 0x15100a,
  glyphColor: 0xffffff,
  chargeColor: 0xffe04a,
  activity: { x: DOT_X, y: COUNTER_HALF_HEIGHT - DOT_RADIUS - BORDER_PX },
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
