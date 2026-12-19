import { describe, expect, it } from 'vitest';
import { allHexes, legalDeploymentHexes } from '../engine/deployment';
import { HEX_SIZE, hexToPixel } from './hexRender';
import { PAN_PADDING, panBounds } from './panBounds';
import { messagesFor } from './i18n';
import {
  PICKER_HEADER_H,
  PICKER_NAME_W,
  PICKER_PAD_X,
  PICKER_ROW_H,
  PICKER_W,
  pickerHintLines,
  pickerNameLines,
  pickerRect,
  pickerRowRect,
  placementHudRects,
  COUNT_INSET,
  COURIER_ADVANCE,
  PICKER_NAME_X,
  textWidth,
  wrapToWidth,
} from './placementPickerLayout';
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

  // Height 540: the header is 56 (heading plus two hint lines), 12 more than §100's 44.
  it('pins the 1100 rectangle', () => {
    expect(pickerRect(1100, TYPES)).toEqual({ left: 922, top: 40, width: 160, height: 540 });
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

describe('the list text fits (§106)', () => {
  for (const lang of ['en', 'fr'] as const) {
    const m = messagesFor(lang);
    it(`${lang}: every unit name fits beside its count, on at most two lines`, () => {
      for (const [id, name] of Object.entries(m.units)) {
        const lines = pickerNameLines(name);
        expect(lines.length, id).toBeLessThanOrEqual(2);
        for (const line of lines) expect(textWidth(line, 11), `${id}: ${line}`).toBeLessThanOrEqual(PICKER_NAME_W);
        expect(lines.join('').replace(/ /g, ''), id).toBe(name.replace(/ /g, ''));
      }
    });
    it(`${lang}: the key hint fits the panel's inner width, on at most two lines`, () => {
      const lines = pickerHintLines(m.placement.pickerHint);
      expect(lines.length).toBeLessThanOrEqual(2);
      for (const line of lines) expect(textWidth(line, 10)).toBeLessThanOrEqual(PICKER_W - 2 * PICKER_PAD_X);
    });
  }

  it('the header holds the heading and the French hint lines, and the first row starts below', () => {
    const hintLines = pickerHintLines(messagesFor('fr').placement.pickerHint).length;
    expect(PICKER_HEADER_H).toBeGreaterThanOrEqual(6 + 13 + 5 + hintLines * 12);
    expect(pickerRowRect(1100, 0).top).toBeGreaterThanOrEqual(pickerRect(1100, TYPES).top + PICKER_HEADER_H);
  });

  // The estimate is only as good as this constant: Courier's advance is 0.6 em; a smaller one would pass every fit test above.
  it('estimates Courier at 0.6 em per character', () => {
    expect(COURIER_ADVANCE).toBe(0.6);
    expect(textWidth('abcde', 10)).toBe(30);
    expect(textWidth('abcde', 11)).toBeCloseTo(33);
  });

  it('wrapToWidth: one line when it fits', () => {
    expect(wrapToWidth('Archers', 11, 200)).toEqual(['Archers']);
  });
  it('wrapToWidth: breaks at the last space that fits', () => {
    expect(wrapToWidth('aa bb cc', 10, 6 * 5)).toEqual(['aa bb', 'cc']);
  });
  it('wrapToWidth: breaks after a hyphen, keeping it on the first line', () => {
    expect(wrapToWidth('Infantry-archers', 11, textWidth('Infantry-a', 11))).toEqual(['Infantry-', 'archers']);
  });
  it('wrapToWidth: splits a single over-long word inside it, never too wide', () => {
    const lines = wrapToWidth('abcdefghijkl', 10, 6 * 5);
    expect(lines.join('')).toBe('abcdefghijkl');
    expect(lines[0]).not.toBe('');
    for (const l of lines) expect(textWidth(l, 10)).toBeLessThanOrEqual(30);
  });
  it('wrapToWidth: keeps the space after a carried word', () => {
    expect(wrapToWidth('aa bb cc dd', 10, 30)).toEqual(['aa bb', 'cc dd']);
  });
  it('pickerHintLines: wraps a 25-character hint at the padded width', () => {
    expect(pickerHintLines('aaaa bbbb cccc dddd eeeee')).toEqual(['aaaa bbbb cccc dddd', 'eeeee']);
  });
  it('every name line ends clear of the count, computed independently', () => {
    // At 11 px a line is a multiple of 6.6 px, so none can fall between 80.6 and 84.6: the gap is guarded by this pin alone.
    expect(PICKER_NAME_W).toBeCloseTo(80.6);
    const countLeft = pickerRowRect(1100, 0).width - COUNT_INSET - textWidth('×99', 13);
    for (const lang of ['en', 'fr'] as const) {
      for (const name of Object.values(messagesFor(lang).units)) {
        for (const line of pickerNameLines(name)) {
          expect(PICKER_NAME_X + textWidth(line, 11) + 4, line).toBeLessThanOrEqual(countLeft);
        }
      }
    }
  });
});
