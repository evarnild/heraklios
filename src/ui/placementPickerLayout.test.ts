import { describe, expect, it } from 'vitest';
import { allHexes, legalDeploymentHexes } from '../engine/deployment';
import { HEX_SIZE, hexToPixel } from './hexRender';
import { PAN_PADDING, panBounds } from './panBounds';
import { PICKER_HEADER_H, PICKER_ROW_H, pickerRect, pickerRowRect, placementHudRects } from './placementPickerLayout';
import { rectsIntersect } from './rulesPanelLayout';

const TYPES = 14;

describe('the Placement unit-type list layout (§100)', () => {
  it('clears every other HUD rectangle and sits inside the canvas, at 1100 and 1600 wide', () => {
    for (const w of [1100, 1600]) {
      const h = 750;
      const panel = pickerRect(w, TYPES);
      for (const [name, rect] of Object.entries(placementHudRects(w, h))) {
        expect(rectsIntersect(panel, rect), `${name} at ${w}`).toBe(false);
      }
      expect(panel.left).toBeGreaterThanOrEqual(0);
      expect(panel.top).toBeGreaterThanOrEqual(40);
      expect(panel.left + panel.width).toBeLessThanOrEqual(w);
      expect(panel.top + panel.height).toBeLessThanOrEqual(h - 40);
    }
  });

  it('holds 14 rows inside the panel, in order and without overlap', () => {
    const panel = pickerRect(1100, TYPES);
    const rows = Array.from({ length: TYPES }, (_, i) => pickerRowRect(1100, i));
    rows.forEach((row, i) => {
      expect(row.left).toBeGreaterThanOrEqual(panel.left);
      expect(row.left + row.width).toBeLessThanOrEqual(panel.left + panel.width);
      expect(row.top).toBeGreaterThanOrEqual(panel.top);
      expect(row.top + row.height).toBeLessThanOrEqual(panel.top + panel.height);
      if (i > 0) {
        expect(row.top).toBe(rows[i - 1]!.top + PICKER_ROW_H);
        expect(rectsIntersect(row, rows[i - 1]!)).toBe(false);
      }
    });
  });

  it('puts the first row below the heading and hint', () => {
    for (const w of [1100, 1600]) {
      expect(pickerRowRect(w, 0).top).toBeGreaterThanOrEqual(pickerRect(w, TYPES).top + PICKER_HEADER_H);
    }
  });

  // Kills widening the list past the pan slack: a hex the camera can bring on
  // screen is at most at canvasWidth - (PAN_PADDING - HEX_SIZE).
  it('starts at or right of the pan slack, at 1100, 1600 and 2400 wide', () => {
    for (const w of [1100, 1600, 2400]) {
      expect(pickerRect(w, TYPES).left).toBeGreaterThanOrEqual(w - (PAN_PADDING - HEX_SIZE));
    }
  });

  it('pins the 1100 rectangle', () => {
    expect(pickerRect(1100, TYPES)).toEqual({ left: 922, top: 40, width: 160, height: 528 });
  });

  // The measured case: the east seat's first land hex, centred and clamped,
  // sits at canvas (900, 200) at 1100 wide, right next to the list. The clamp
  // is MapView's: origin from MapView.ts:103-107 (no left inset), bounds from
  // panBounds with the same padding, Phaser's centerOn clamped to them.
  it('leaves the east seat first land hex clear of the list at 1100 wide', () => {
    const width = 1100;
    const height = 750;
    const pixels = allHexes().map((h) => hexToPixel(h));
    const minX = Math.min(...pixels.map((p) => p.x));
    const maxX = Math.max(...pixels.map((p) => p.x));
    const minY = Math.min(...pixels.map((p) => p.y));
    const maxY = Math.max(...pixels.map((p) => p.y));
    const margin = 16;
    const originX = -minX + Math.max(margin, (width - (maxX - minX)) / 2);
    const originY = -minY + Math.max(margin, (height - (maxY - minY)) / 2);
    const bounds = panBounds({ x: originX + minX, y: originY + minY, width: maxX - minX, height: maxY - minY }, width, PAN_PADDING);
    const hex = hexToPixel(legalDeploymentHexes('E', [])[0]!);
    const worldX = originX + hex.x;
    const worldY = originY + hex.y;
    const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
    const scrollX = clamp(worldX - width / 2, bounds.x, bounds.x + bounds.width - width);
    const scrollY = clamp(worldY - height / 2, bounds.y, bounds.y + bounds.height - height);
    const screen = { x: worldX - scrollX, y: worldY - scrollY };
    expect(Math.round(screen.x)).toBe(900);
    expect(Math.round(screen.y)).toBe(200);
    const box = { left: screen.x - HEX_SIZE, top: screen.y - HEX_SIZE, width: HEX_SIZE * 2, height: HEX_SIZE * 2 };
    expect(rectsIntersect(box, pickerRect(width, TYPES))).toBe(false);
  });
});
