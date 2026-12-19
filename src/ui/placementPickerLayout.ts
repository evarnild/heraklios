import { HEX_SIZE } from './hexRender';
import { PAN_PADDING } from './panBounds';
import { type Rect } from './rulesPanelLayout';

/**
 * Where the Placement screen's unit-type list sits (§100). Pure geometry, so a
 * test can pin that it stays clear of the other HUD and of the hexes the
 * camera lands on.
 *
 * It is docked on the right, inside the camera's pan slack: `MapView` lets the
 * camera scroll `PAN_PADDING` (200 px) past the board, so a hex can be brought
 * on screen at most up to `canvasWidth - (PAN_PADDING - HEX_SIZE)`. A list
 * starting at or right of that x covers no hex the player cannot pan clear of
 * it, which is why it is narrow (about 160 px) rather than wider.
 */
export const PICKER_W = 160;
export const PICKER_ROW_H = 34;
export const PICKER_TOP = 40;
/** The gap between the list's right edge and the canvas edge. */
export const PICKER_MARGIN = PAN_PADDING - HEX_SIZE - PICKER_W;
/** The heading line plus up to two key-hint lines above the first row (§106: the French hint wraps). */
export const PICKER_HEADER_H = 56;
const PICKER_PAD = 8;
/** Left inset of the heading and hint text inside the panel. */
export const PICKER_PAD_X = 8;
/** A row's width: the panel less a 4 px inset each side. */
const PICKER_ROW_W = PICKER_W - 8;

/**
 * Phaser draws these texts in its default font, Courier, a monospace font
 * whose advance is 0.6 em. If a list text ever sets another `fontFamily`, this
 * estimate stops holding.
 */
export const COURIER_ADVANCE = 0.6;
/** Estimated width in px of `text` at `fontPx` in the default font. */
export function textWidth(text: string, fontPx: number): number {
  return text.length * COURIER_ADVANCE * fontPx;
}

/** x of the name text from the row's left edge. */
export const PICKER_NAME_X = 38;
/** Right inset of the count from the row's right edge. */
export const COUNT_INSET = 6;
/** Room for a name: the row minus its x, the count's inset, the widest count ("×99", 13 px) and a 4 px gap. */
export const PICKER_NAME_W = PICKER_ROW_W - PICKER_NAME_X - COUNT_INSET - textWidth('×99', 13) - 4;

/**
 * Breaks `text` into lines at most `width` wide (estimated): after a space
 * (dropped) or after a hyphen (kept on the first line); inside a word only when
 * that word alone is too wide.
 */
export function wrapToWidth(text: string, fontPx: number, width: number): string[] {
  const fits = (s: string): boolean => textWidth(s, fontPx) <= width;
  const chunks = text.match(/[^ -]*-|[^ -]+ ?|[^ -]* /g) ?? [text];
  const lines: string[] = [];
  let line = '';
  const flush = (): void => {
    if (line !== '') lines.push(line);
    line = '';
  };
  for (const raw of chunks) {
    const chunk = raw.endsWith(' ') ? raw.slice(0, -1) : raw;
    const spaced = raw.endsWith(' ');
    if (fits(line + chunk)) {
      line += chunk + (spaced ? ' ' : '');
      continue;
    }
    flush();
    let rest = chunk;
    while (!fits(rest) && rest.length > 1) {
      let n = rest.length - 1;
      while (n > 1 && !fits(rest.slice(0, n))) n--;
      lines.push(rest.slice(0, n));
      rest = rest.slice(n);
    }
    line = rest + (spaced ? ' ' : '');
  }
  flush();
  return lines.map((l) => l.trimEnd());
}

/** A unit name's lines beside its count (11 px). */
export function pickerNameLines(name: string): string[] {
  return wrapToWidth(name, 11, PICKER_NAME_W);
}

/** The key hint's lines inside the panel (10 px). */
export function pickerHintLines(hint: string): string[] {
  return wrapToWidth(hint, 10, PICKER_W - 2 * PICKER_PAD_X);
}

/** The list's panel for `rowCount` rows, docked on the right. */
export function pickerRect(canvasWidth: number, rowCount: number): Rect {
  return {
    left: canvasWidth - PICKER_W - PICKER_MARGIN,
    top: PICKER_TOP,
    width: PICKER_W,
    height: PICKER_HEADER_H + rowCount * PICKER_ROW_H + PICKER_PAD,
  };
}

/** Row `index`'s rectangle (a 2 px gap under it). */
export function pickerRowRect(canvasWidth: number, index: number): Rect {
  const panel = pickerRect(canvasWidth, 0);
  return {
    left: panel.left + 4,
    top: PICKER_TOP + PICKER_HEADER_H + index * PICKER_ROW_H,
    width: PICKER_ROW_W,
    height: PICKER_ROW_H - 2,
  };
}

/**
 * The rest of the Placement HUD, generously: each is tied to the scene's own
 * coordinates (`PlacementScene.create`).
 */
export function placementHudRects(canvasWidth: number, canvasHeight: number): Record<string, Rect> {
  return {
    // Abandon: right-aligned at (width - 20, 20), 13 px text.
    abandon: { left: canvasWidth - 110, top: 5, width: 100, height: 30 },
    // Done placing: at (width - 140, height - 40).
    donePlacing: { left: canvasWidth - 150, top: canvasHeight - 44, width: 140, height: 40 },
    // The info line: at (20, height - 40), as wide as the canvas allows.
    infoLine: { left: 0, top: canvasHeight - 44, width: canvasWidth, height: 44 },
    // The view toggle (height - 136), Undo (height - 104) and Redo (height - 72), x 20.
    leftColumn: { left: 0, top: canvasHeight - 140, width: 260, height: 100 },
    // Turn, Confirm and Cancel, centred on width / 2, with the glyphs at +-120.
    shipControls: { left: canvasWidth / 2 - 160, top: canvasHeight - 124, width: 320, height: 80 },
  };
}
