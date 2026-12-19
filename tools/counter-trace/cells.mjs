// What each cell of the scan's counter sheet is, read from the scan on
// 2026-12-19 (and checked by the tool: the copies of one type must agree with
// each other). The sheet is four colour blocks of 10 x 10 counters; every block
// has the same layout. Row by row, left to right:
const ROWS = [
  [['archers', 10]],
  [['fantassins', 10]],
  [['cavalerie-legere', 10]],
  [['elephants', 10]],
  [['fantassins-archers', 8], ['chars-legers', 2]],
  [['chars-lourds', 4], ['chars-legers', 6]],
  [['chars-lourds', 4], ['cavalerie-lourde', 6]],
  [['fantassins-lourds', 8], ['cavalerie-lourde', 2]],
  [['phalanges', 5], ['biremes', 5]],
  [['galeres', 6], ['triremes', 3], ['quintiremes', 1]],
];

/** The type of the cell at (`row`, `col`), both 0..9, in any block. */
export const CELL_TYPES = ROWS.map((row) => row.flatMap(([type, n]) => Array(n).fill(type)));

/** The blocks, top to bottom, in the order of the game's PLAYER_COLOR_NAMES. */
export const BLOCK_COLORS = ['yellow', 'red', 'blue', 'green'];

/** The 14 types, in `units.ts` order. */
export const TYPE_IDS = [
  'archers',
  'fantassins',
  'fantassins-archers',
  'fantassins-lourds',
  'phalanges',
  'cavalerie-legere',
  'cavalerie-lourde',
  'elephants',
  'chars-legers',
  'chars-lourds',
  'galeres',
  'biremes',
  'triremes',
  'quintiremes',
];

/** Every (row, col) of the yellow block that holds `type`. */
export function copiesOf(type) {
  const out = [];
  CELL_TYPES.forEach((row, r) => row.forEach((t, c) => t === type && out.push({ row: r, col: c })));
  return out;
}
