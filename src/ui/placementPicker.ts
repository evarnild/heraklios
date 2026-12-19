import Phaser from 'phaser';
import { UNIT_TYPES } from '../data/units';
import { cyclePlacementType, type RemainingType } from '../engine/placementOrder';
import { counterTextureKey } from './armyBuilderLayout';
import { messages } from './i18n';
import { unitName } from './i18n/names';
import { COUNT_INSET, PICKER_NAME_X, PICKER_PAD_X, pickerHintLines, pickerNameLines, pickerRect, pickerRowRect } from './placementPickerLayout';
import { bindCycleKeys } from './shortcutKeys';
import type { Rect } from './rulesPanelLayout';

/**
 * Placement's unit-type list (§100): one row per type the seat still has to
 * place (counter, name, count left), the current one highlighted. It draws what
 * it is given and owns no rule: the scene passes the rows (from the engine's
 * `remainingToPlace`) and hears of a pick through `onPick`. Drawn on the HUD
 * camera (the scene pins `objects()`), so HUD coordinates are canvas coordinates.
 */
const DEPTH = 30;
const COUNTER_H = 22;
const COUNTER_MAX_W = 30;

interface Slot {
  typeId: string | null;
  highlight: Phaser.GameObjects.Rectangle;
  counter: Phaser.GameObjects.Image;
  name: Phaser.GameObjects.Text;
  count: Phaser.GameObjects.Text;
}

export interface PlacementPickerSnapshot {
  visible: boolean;
  rows: { typeId: string; left: number; current: boolean; dimmed: boolean; x: number; y: number }[];
}

export class PlacementPicker {
  private readonly background: Phaser.GameObjects.Rectangle;
  private readonly heading: Phaser.GameObjects.Text;
  private readonly hint: Phaser.GameObjects.Text;
  private readonly slots: Slot[] = [];
  private rows: RemainingType[] = [];
  private current: string | null = null;
  private disabled = false;
  private visible = false;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly playerIndex: number,
    private readonly onPick: (typeId: string) => void,
  ) {
    const width = scene.scale.width;
    const t = messages().placement;
    const panel = pickerRect(width, UNIT_TYPES.length);
    // Interactive, so a click on the heading or between rows does not reach the hex below (B5).
    this.background = scene.add
      .rectangle(panel.left, panel.top, panel.width, panel.height, 0x1a1408, 0.9)
      .setOrigin(0, 0)
      .setScrollFactor(0)
      .setDepth(DEPTH)
      .setStrokeStyle(1, 0x4a3f2a, 1)
      .setInteractive();
    this.heading = this.text(panel.left + PICKER_PAD_X, panel.top + 6, t.pickerHeading, '13px', '#e8d9b0');
    this.hint = this.text(panel.left + PICKER_PAD_X, panel.top + 24, pickerHintLines(t.pickerHint).join('\n'), '10px', '#a89878');
    for (let i = 0; i < UNIT_TYPES.length; i++) this.slots.push(this.buildSlot(i, width));
    this.refresh([], null, false);
  }

  private text(x: number, y: number, label: string, fontSize: string, color: string): Phaser.GameObjects.Text {
    return this.scene.add.text(x, y, label, { fontSize, color }).setScrollFactor(0).setDepth(DEPTH + 1);
  }

  private buildSlot(index: number, width: number): Slot {
    const r = pickerRowRect(width, index);
    const highlight = this.scene.add
      .rectangle(r.left, r.top, r.width, r.height, 0x30ff30, 0)
      .setOrigin(0, 0)
      .setScrollFactor(0)
      .setDepth(DEPTH + 1)
      .setInteractive({ useHandCursor: true });
    // The counter's texture is replaced per row; Menu's preload loaded every colour already.
    const counter = this.scene.add
      .image(r.left + 4, r.top + r.height / 2, counterTextureKey(this.playerIndex, UNIT_TYPES[0]!.id))
      .setOrigin(0, 0.5)
      .setScrollFactor(0)
      .setDepth(DEPTH + 1);
    const name = this.scene.add
      .text(r.left + PICKER_NAME_X, r.top + r.height / 2, '', { fontSize: '11px', color: '#ffffff' })
      .setOrigin(0, 0.5)
      .setScrollFactor(0)
      .setDepth(DEPTH + 1);
    const count = this.scene.add
      .text(r.left + r.width - COUNT_INSET, r.top + r.height / 2, '', { fontSize: '13px', color: '#ffe08a' })
      .setOrigin(1, 0.5)
      .setScrollFactor(0)
      .setDepth(DEPTH + 1);
    const slot: Slot = { typeId: null, highlight, counter, name, count };
    highlight.on('pointerdown', () => {
      if (!this.disabled && slot.typeId !== null) this.onPick(slot.typeId);
    });
    return slot;
  }

  /** Every object, for the scene's `pinUIObjects`. */
  objects(): Phaser.GameObjects.GameObject[] {
    const parts = this.slots.flatMap((s) => [s.highlight, s.counter, s.name, s.count]);
    return [this.background, this.heading, this.hint, ...parts];
  }

  /**
   * Shows `rows` (one slot each), marks `current`, and dims every row while
   * `disabled` (a ship's facing is pending, B7). With no row the whole list is hidden.
   */
  refresh(rows: RemainingType[], current: string | null, disabled: boolean): void {
    this.rows = rows;
    this.current = current;
    this.disabled = disabled;
    this.visible = rows.length > 0;
    this.background.setVisible(this.visible);
    this.heading.setVisible(this.visible);
    this.hint.setVisible(this.visible);
    // The panel is as tall as its rows (the hit area too, so clicks beside it reach the map).
    const panel = pickerRect(this.scene.scale.width, rows.length);
    this.background.setSize(panel.width, panel.height);
    this.background.input?.hitArea.setSize(panel.width, panel.height);
    const alpha = disabled ? 0.4 : 1;
    this.slots.forEach((slot, i) => {
      const row = rows[i];
      const shown = row !== undefined;
      slot.typeId = row?.typeId ?? null;
      for (const o of [slot.highlight, slot.counter, slot.name, slot.count]) o.setVisible(shown).setAlpha(alpha);
      if (!shown) {
        slot.highlight.disableInteractive();
        return;
      }
      slot.highlight.setInteractive({ useHandCursor: true });
      slot.highlight.setFillStyle(0x30ff30, row.typeId === current ? 0.35 : 0);
      slot.counter.setTexture(counterTextureKey(this.playerIndex, row.typeId));
      const scale = Math.min(COUNTER_H / slot.counter.height, COUNTER_MAX_W / slot.counter.width);
      slot.counter.setDisplaySize(slot.counter.width * scale, slot.counter.height * scale);
      slot.name.setText(pickerNameLines(unitName(row.typeId)).join('\n'));
      slot.count.setText(messages().placement.pickerLeft(row.left));
    });
  }

  /** N / Shift+N cycle the type, unless a ship is pending (B6, B7). Not refused under the Abandon dialog (spec D6). */
  bindKeys(keyboard: Phaser.Input.Keyboard.KeyboardPlugin | null | undefined): void {
    const step = (direction: 1 | -1): void => {
      if (this.disabled || this.rows.length === 0) return;
      const next = cyclePlacementType(this.rows, this.current, direction);
      if (next !== null) this.onPick(next);
    };
    bindCycleKeys(keyboard, { next: () => step(1), previous: () => step(-1) });
  }

  /** True when the canvas point is over the list, so a drag or wheel there does not pan or zoom. */
  contains(x: number, y: number): boolean {
    if (!this.visible) return false;
    const r: Rect = pickerRect(this.scene.scale.width, this.rows.length);
    return x >= r.left && x <= r.left + r.width && y >= r.top && y <= r.top + r.height;
  }

  snapshot(): PlacementPickerSnapshot {
    const width = this.scene.scale.width;
    return {
      visible: this.visible,
      rows: this.rows.map((row, i) => {
        const r = pickerRowRect(width, i);
        return {
          typeId: row.typeId,
          left: row.left,
          current: row.typeId === this.current,
          dimmed: this.disabled,
          x: r.left + r.width / 2,
          y: r.top + r.height / 2,
        };
      }),
    };
  }
}
