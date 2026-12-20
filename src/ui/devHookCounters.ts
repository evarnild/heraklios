import Phaser from 'phaser';
import { counterStyle, type CounterStyle } from './counterStylePreference';

/** One counter image a scene is showing: its texture, and the size it is drawn at. */
export interface CounterReading {
  scene: string;
  /** The image's name: the unit id on the Board, empty elsewhere. */
  name: string;
  textureKey: string;
  /** Which style the texture belongs to: `counter-vector-…` is vector, `marker-…` is scanned. */
  style: CounterStyle;
  displayWidth: number;
  displayHeight: number;
  visible: boolean;
}

/** The dev hook's `counterStyle()` (§108): the chosen style and every counter image the active scenes show (texture, style, display size). Read-only. */
export interface CounterStyleHook {
  counterStyle(): { style: CounterStyle; counters: CounterReading[] };
}

/** What `counterStyle()` returns. */
export function counterStyleReading(game: Phaser.Game): ReturnType<CounterStyleHook['counterStyle']> {
  const counters: CounterReading[] = [];
  for (const scene of game.scene.getScenes(true)) {
    for (const obj of scene.children.list) {
      if (!(obj instanceof Phaser.GameObjects.Image)) continue;
      const key = obj.texture.key;
      const style = key.startsWith('counter-vector-') ? 'vector' : key.startsWith('marker-') ? 'scanned' : null;
      if (style === null) continue;
      counters.push({
        scene: scene.scene.key,
        name: obj.name,
        textureKey: key,
        style,
        displayWidth: obj.displayWidth,
        displayHeight: obj.displayHeight,
        visible: obj.visible,
      });
    }
  }
  return { style: counterStyle(), counters };
}
