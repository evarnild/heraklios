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
/** The heading line plus the key-hint line above the first row. */
export const PICKER_HEADER_H = 44;
const PICKER_PAD = 8;
/** Left inset of the heading and hint text inside the panel. */
export const PICKER_PAD_X = 8;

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
    width: PICKER_W - 8,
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
