import type Phaser from 'phaser';
import { UNIT_TYPES } from '../../data/units';
import { MAX_ZOOM } from '../cameraFraming';
import { BOARD_COUNTER_WIDTH, PLAYER_COLOR_NAMES } from '../hexRender';
import { COUNTER_FONT_FAMILY, COUNTER_FONT_SIZE, COUNTER_FONT_WEIGHT, DIGIT_OUTLINE_WIDTH, counterTexturePixels, vectorCounterSpec, type VectorCounterSpec } from './counterLayout';

/** The device pixel ratio the art must stay sharp at (B7). */
const SHARP_PIXEL_RATIO = 2;

/** The thin printed lines (B2), in the ink colour, over the fill and inside its clip; width 0 is a filled shape (a solid hull). */
function drawStrokes(ctx: CanvasRenderingContext2D, spec: VectorCounterSpec): void {
  ctx.strokeStyle = spec.colors.ink;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const s of spec.strokes) {
    if (s.width === 0) {
      ctx.fill(new Path2D(s.path), 'evenodd');
    } else {
      ctx.lineWidth = s.width;
      ctx.stroke(new Path2D(s.path));
    }
  }
}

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
  drawStrokes(ctx, spec);
  ctx.restore();
  ctx.fillStyle = spec.colors.text;
  ctx.font = `${COUNTER_FONT_WEIGHT} ${COUNTER_FONT_SIZE}px ${COUNTER_FONT_FAMILY}`;
  ctx.textBaseline = 'alphabetic';
  [ctx.strokeStyle, ctx.lineWidth, ctx.lineJoin] = [spec.colors.text, DIGIT_OUTLINE_WIDTH, 'round'];
  for (const t of spec.texts) {
    ctx.textAlign = t.align;
    ctx.fillText(t.text, t.x, t.y);
    ctx.strokeText(t.text, t.x, t.y);
  }
  ctx.lineJoin = 'miter';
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
