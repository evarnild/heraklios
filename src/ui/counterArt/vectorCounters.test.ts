import { afterEach, describe, expect, it, vi } from 'vitest';
import { drawVectorCounter } from './vectorCounters';
import { vectorCounterSpec } from './counterLayout';

/** A recording stand-in for the canvas context: every call, in order. */
function recorder() {
  const calls: { name: string; args: unknown[] }[] = [];
  const ctx = new Proxy(
    {},
    {
      get: (_t, name: string) => (...args: unknown[]) => void calls.push({ name, args }),
      set: () => true,
    },
  );
  return { ctx: ctx as unknown as CanvasRenderingContext2D, calls };
}

describe('drawVectorCounter', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('fills the silhouette with the even-odd rule, so the holes in the print stay open (T3)', () => {
    vi.stubGlobal('Path2D', class { constructor(readonly d: string) {} });
    const spec = vectorCounterSpec(0, 'archers');
    if (spec === null) throw new Error('no spec');
    const { ctx, calls } = recorder();
    drawVectorCounter(ctx, spec, 2);
    const fills = calls.filter((c) => c.name === 'fill');
    expect(fills).toHaveLength(1);
    expect(fills[0]?.args[1]).toBe('evenodd');
    expect((fills[0]?.args[0] as { d: string }).d).toBe(spec.silhouette);
  });
});
