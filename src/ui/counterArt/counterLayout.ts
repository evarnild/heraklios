import { UNIT_TYPES, type UnitType } from '../../data/units';
import { PLAYER_COLOR_NAMES } from '../hexRender';
import { COUNTER_ASPECT, COUNTER_COLORS, PRINT_METRICS, SILHOUETTE_PATHS, STROKE_PATHS, type PrintedColors, type StrokePath } from './silhouettes';

/**
 * The Vector counter's geometry and what it shows, as pure data (§108). The
 * counter is drawn in "counter units": 100 wide and `COUNTER_HEIGHT` tall (the
 * printed counter's proportions, measured on the scan by tools/counter-trace),
 * y down. `vectorCounters.ts` turns a spec into a canvas texture.
 *
 * The values are text from `units.ts`, never read from the scan (I1, I3): the
 * silhouette, border and colours are traced; the digits are typeset, so they
 * match the rules exactly and differ from the print in lettering, size and stroke.
 */
export const COUNTER_WIDTH = 100;
export const COUNTER_HEIGHT = COUNTER_WIDTH * COUNTER_ASPECT;

/** The digits' font: a bold, wide sans close to the print's lettering. No font file is shipped. */
export const COUNTER_FONT_FAMILY = '"Arial Black", "Arial", sans-serif';
export const COUNTER_FONT_WEIGHT = '900';
/** The height of a digit as a share of its font size (Arial Black's figures). */
const DIGIT_HEIGHT_PER_EM = 0.716;
/** Arial Black's figures are tabular: every digit advances 0.667 em (1366/2048 in the hmtx table of C:/Windows/Fonts/ariblk.ttf, read §117). */
export const DIGIT_ADVANCE_PER_EM = 0.667;

export type TextAlign = 'left' | 'center' | 'right';

/** One value on the counter: its text and where it sits (counter units; `y` is the baseline). */
export interface CounterText {
  text: string;
  x: number;
  y: number;
  align: TextAlign;
}

/** The values as the print shows them. */
export interface CounterValues {
  attack: string;
  /** `(2)` for a land unit; null for a ship, whose ranged attack the print does not show (B5). */
  ranged: string | null;
  range: string;
  defense: string;
  movement: string;
}

/**
 * A type's values from `units.ts`. Land units: attack, `(rangedAttack)`, range
 * along the top; defence and movement along the bottom, as `0 (2) 2 / 1 3`.
 * Ships: attack and range only on top (`20  2`), because the print shows no
 * parenthesised ranged attack on a ship — a trireme's and a quinquereme's 2 is
 * not on its counter (owner's decision "a", B5).
 */
export function counterValues(type: UnitType): CounterValues {
  return {
    attack: String(type.attack),
    ranged: type.domain === 'land' ? `(${type.rangedAttack})` : null,
    range: String(type.range),
    defense: String(type.defense),
    movement: String(type.movement),
  };
}

/** The top row as one line, `0 (2) 2` (land) or `20 2` (ship): for tests and descriptions. */
export function topRowText(type: UnitType): string {
  const v = counterValues(type);
  return [v.attack, v.ranged, v.range].filter((s): s is string => s !== null).join(' ');
}

/** The digits differ from the print on purpose (§136): 20% higher, so they can be read on the Board. */
const DIGIT_HEIGHT = PRINT_METRICS.digitHeight * 1.2;
/** Thickens the strokes (counter units, half each side). At 0.8 the bottom row's round digits would reach into the border. */
export const DIGIT_OUTLINE_WIDTH = 0.5;
/** Font size in counter units: the digit height divided by the font's digit height per em. */
export const COUNTER_FONT_SIZE = DIGIT_HEIGHT / DIGIT_HEIGHT_PER_EM;

/** Left edge (counter units) of a right-aligned movement value of `digits` digits, and right edge of a left-aligned defence value (advance boxes). */
export const movementLeftEdge = (digits: number): number => COUNTER_WIDTH - PRINT_METRICS.marginRight - digits * DIGIT_ADVANCE_PER_EM * COUNTER_FONT_SIZE;
export const defenseRightEdge = (digits: number): number => PRINT_METRICS.marginLeft + digits * DIGIT_ADVANCE_PER_EM * COUNTER_FONT_SIZE;

/** Where each value goes, by the print's layout (measured on the scan). */
export function counterTexts(type: UnitType): CounterText[] {
  const v = counterValues(type);
  const left = PRINT_METRICS.marginLeft;
  const right = COUNTER_WIDTH - PRINT_METRICS.marginRight;
  const half = DIGIT_HEIGHT / 2;
  const top = PRINT_METRICS.topCentreY + half;
  const bottom = PRINT_METRICS.bottomCentreY + half;
  const texts: CounterText[] = [
    { text: v.attack, x: left, y: top, align: 'left' },
    { text: v.range, x: right, y: top, align: 'right' },
    { text: v.defense, x: left, y: bottom, align: 'left' },
    { text: v.movement, x: right, y: bottom, align: 'right' },
  ];
  if (v.ranged !== null) texts.splice(1, 0, { text: v.ranged, x: PRINT_METRICS.parenCentreX, y: top, align: 'center' });
  return texts;
}

export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** The border: the printed line, drawn wholly inside the counter's box (the print's line is centred on the box edge; half of it would fall outside the texture). */
export function borderRect(): Rect {
  const w = PRINT_METRICS.borderWidth;
  return { x: w / 2, y: w / 2, width: COUNTER_WIDTH - w, height: COUNTER_HEIGHT - w };
}

/** Everything the renderer needs to draw one counter. */
export interface VectorCounterSpec {
  typeId: string;
  playerIndex: number;
  /** The texture key of this counter (`counter-vector-<color>-<type>`). */
  key: string;
  width: number;
  height: number;
  /** The centre of the counter's box: the anchor the game places it by. */
  centre: { x: number; y: number };
  border: Rect;
  borderWidth: number;
  colors: PrintedColors;
  silhouette: string;
  /** Thin printed lines drawn over the silhouette (width 0: a filled shape); empty for most types. */
  strokes: readonly StrokePath[];
  texts: CounterText[];
}

export function vectorTextureKey(playerIndex: number, typeId: string): string {
  return `counter-vector-${PLAYER_COLOR_NAMES[playerIndex] ?? 'yellow'}-${typeId}`;
}

/** The spec for a type and a player, or null when either is not known (the caller falls back to the PNG, then to a text chip). */
export function vectorCounterSpec(playerIndex: number, typeId: string): VectorCounterSpec | null {
  const type = UNIT_TYPES.find((u) => u.id === typeId);
  const colors = COUNTER_COLORS[playerIndex];
  const silhouette = SILHOUETTE_PATHS[typeId];
  if (type === undefined || colors === undefined || silhouette === undefined) return null;
  return {
    typeId,
    playerIndex,
    key: vectorTextureKey(playerIndex, typeId),
    width: COUNTER_WIDTH,
    height: COUNTER_HEIGHT,
    centre: { x: COUNTER_WIDTH / 2, y: COUNTER_HEIGHT / 2 },
    border: borderRect(),
    borderWidth: PRINT_METRICS.borderWidth,
    colors,
    silhouette,
    strokes: STROKE_PATHS[typeId] ?? [],
    texts: counterTexts(type),
  };
}

/**
 * The texture's size in pixels for a counter shown `displayWidth` wide, so the
 * camera only ever downsamples it (B7): `maxZoom` times the device pixel ratio
 * the art must stay sharp at.
 */
export function counterTexturePixels(displayWidth: number, maxZoom: number, pixelRatio: number): { width: number; height: number } {
  const width = Math.ceil(displayWidth * maxZoom * pixelRatio);
  return { width, height: Math.round(width * COUNTER_ASPECT) };
}
