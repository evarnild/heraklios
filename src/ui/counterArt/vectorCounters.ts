import type Phaser from 'phaser';
import { UNIT_TYPES } from '../../data/units';
import { MAX_ZOOM } from '../cameraFraming';
import { HEX_SIZE, PLAYER_COLOR_NAMES } from '../hexRender';
import { COUNTER_FONT_FAMILY, COUNTER_FONT_SIZE, COUNTER_FONT_WEIGHT, counterTexturePixels, vectorCounterSpec, type VectorCounterSpec } from './counterLayout';

/** The widest a counter is shown on the Board (`standardUnits.ts`: `HEX_SIZE * 1.6`). */
export const BOARD_COUNTER_WIDTH = HEX_SIZE * 1.6;
/** The device pixel ratio the art must stay sharp at (B7). */
const SHARP_PIXEL_RATIO = 2;

/**
 * Draws one Vector counter into a 2D canvas context whose pixels are `scale`
 * times the counter units. Back to front: the printed background, the traced
 * silhouette (clipped to the box, where the print's ink runs to the border), the
 * values as text from `units.ts` (I1: the digits are typeset, not traced) and the
 * border line on top.
 */
export function drawVectorCounter(ctx: CanvasRenderingContext2D, spec: VectorCounterSpec, scale: number): void {
  ctx.save();
  ctx.scale(scale, scale);
  ctx.fillStyle = spec.colors.background;
  ctx.fillRect(0, 0, spec.width, spec.height);
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, spec.width, spec.height);
  ctx.clip();
  ctx.fillStyle = spec.colors.ink;
  ctx.fill(new Path2D(spec.silhouette), 'evenodd');
  ctx.restore();
  ctx.fillStyle = spec.colors.text;
  ctx.font = `${COUNTER_FONT_WEIGHT} ${COUNTER_FONT_SIZE}px ${COUNTER_FONT_FAMILY}`;
  ctx.textBaseline = 'alphabetic';
  for (const t of spec.texts) {
    ctx.textAlign = t.align;
    ctx.fillText(t.text, t.x, t.y);
  }
  ctx.strokeStyle = spec.colors.border;
  ctx.lineWidth = spec.borderWidth;
  ctx.strokeRect(spec.border.x, spec.border.y, spec.border.width, spec.border.height);
  ctx.restore();
}

/**
 * Registers a canvas texture `counter-vector-<color>-<type>` for every player
 * and type that does not have one yet. Textures belong to the game, not a scene,
 * so building them once (Menu) serves the army builder, Placement and the Board.
 * They are sized for the Board's counter at `MAX_ZOOM` on a 2x screen, so the
 * camera only ever shrinks them (B7).
 */
export function buildVectorCounterTextures(scene: Phaser.Scene): void {
  const size = counterTexturePixels(BOARD_COUNTER_WIDTH, MAX_ZOOM, SHARP_PIXEL_RATIO);
  for (let player = 0; player < PLAYER_COLOR_NAMES.length; player++) {
    for (const unit of UNIT_TYPES) {
      const spec = vectorCounterSpec(player, unit.id);
      if (spec === null || scene.textures.exists(spec.key)) continue;
      const texture = scene.textures.createCanvas(spec.key, size.width, size.height);
      if (texture === null) continue;
      drawVectorCounter(texture.getContext(), spec, size.width / spec.width);
      texture.refresh();
    }
  }
}
