import { rememberedChoice } from './rememberedChoice';

/** How unit counters are drawn (§108): `vector` is drawn in code from the traced
 * print (`counterArt/`); `scanned` is the PNG crops of the print in
 * `public/markers/`. Remembered like the language and the board view: in
 * `localStorage`, with the in-memory value kept when storage is unavailable.
 * Not part of a save. */
export type CounterStyle = 'vector' | 'scanned';

export const COUNTER_STYLES: readonly CounterStyle[] = ['vector', 'scanned'];

export const COUNTER_STYLE_STORAGE_KEY = 'heraklios.counterStyle';

/** `'scanned'` only for exactly `'scanned'`; anything else (null, unknown, other case) is Vector. */
export function resolveCounterStyle(stored: string | null | undefined): CounterStyle {
  return stored === 'scanned' ? 'scanned' : 'vector';
}

const stored = rememberedChoice(COUNTER_STYLE_STORAGE_KEY, resolveCounterStyle);

export function counterStyle(): CounterStyle {
  return stored.get();
}

/** Sets and remembers the style. If storage is unavailable the choice still holds for the session. */
export function setCounterStyle(style: CounterStyle): void {
  stored.set(style);
}

/** Forgets the in-memory choice so the next read goes to storage again (tests). */
export function resetCounterStyleForTests(): void {
  stored.reset();
}
