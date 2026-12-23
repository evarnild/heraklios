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

  it('strokes the thin lines after the fill and before the values (B2), at their widths', () => {
    vi.stubGlobal('Path2D', class { constructor(readonly d: string) {} });
    const base = vectorCounterSpec(0, 'fantassins');
    if (base === null) throw new Error('no spec');
    const spec = { ...base, strokes: [{ path: 'M0 0L5 5', width: 0.7 }, { path: 'M1 1L9 9', width: 1.2 }] };
    const widths: number[] = [];
    const calls: string[] = [];
    const ctx = new Proxy(
      {},
      {
        get: (_t, name: string) => (...args: unknown[]) => void calls.push(name === 'fill' ? `fill:${String(args[1])}` : name),
        set: (_t, name: string, v: unknown) => {
          if (name === 'lineWidth') widths.push(v as number);
          return true;
        },
      },
    ) as unknown as CanvasRenderingContext2D;
    drawVectorCounter(ctx, spec, 2);
    const order = calls.filter((c) => c.startsWith('fill:') || c === 'stroke' || c === 'fillText');
    expect(order.slice(0, 4)).toEqual(['fill:evenodd', 'stroke', 'stroke', 'fillText']);
    expect(widths.slice(0, 2)).toEqual([0.7, 1.2]);
  });

  it('strokes inside the box clip, in the ink colour (B2)', () => {
    vi.stubGlobal('Path2D', class { constructor(readonly d: string) {} });
    const base = vectorCounterSpec(0, 'fantassins');
    if (base === null) throw new Error('no spec');
    const spec = { ...base, strokes: [{ path: 'M0 0L5 5', width: 0.7 }] };
    const events: string[] = [];
    const ctx = new Proxy(
      {},
      {
        get: (_t, name: string) => (..._a: unknown[]) => void events.push(name),
        set: (_t, name: string, v: unknown) => {
          if (name === 'strokeStyle') events.push(`strokeStyle:${String(v)}`);
          return true;
        },
      },
    ) as unknown as CanvasRenderingContext2D;
    drawVectorCounter(ctx, spec, 2);
    const clip = events.indexOf('clip');
    const restore = events.indexOf('restore', clip);
    const stroke = events.indexOf('stroke');
    expect(clip).toBeGreaterThan(-1);
    expect(stroke).toBeGreaterThan(clip);
    expect(stroke).toBeLessThan(restore);
    expect(events.slice(clip, stroke)).toContain(`strokeStyle:${spec.colors.ink}`);
    expect(events.slice(clip, stroke)).not.toContain(`strokeStyle:${spec.colors.border}`);
    expect(spec.colors.ink).not.toBe(spec.colors.border);
  });

  it('outlines each value in its own colour, with round joins (§136)', () => {
    vi.stubGlobal('Path2D', class { constructor(readonly d: string) {} });
    const spec = vectorCounterSpec(1, 'archers')!;
    const [outlined, joins]: unknown[][] = [[], []];
    const ctx = new Proxy({} as Record<string, unknown>, {
      get: (s, name) => (...args: unknown[]) => void (name === 'strokeText' ? outlined!.push([...args, s['strokeStyle'], s['lineWidth'], s['lineJoin']]) : name === 'strokeRect' && joins!.push(s['lineJoin'])),
    }) as unknown as CanvasRenderingContext2D;
    drawVectorCounter(ctx, spec, 2);
    expect(outlined).toEqual(spec.texts.map((t) => [t.text, t.x, t.y, spec.colors.text, 0.5, 'round']));
    expect(joins).toEqual(['miter']); // the border's corners stay square
  });

  it('fills a width-0 entry (a solid hull) instead of stroking it', () => {
    vi.stubGlobal('Path2D', class { constructor(readonly d: string) {} });
    const base = vectorCounterSpec(0, 'fantassins');
    if (base === null) throw new Error('no spec');
    const { ctx, calls } = recorder();
    drawVectorCounter(ctx, { ...base, strokes: [{ path: 'M0 0L5 0L5 5Z', width: 0 }] }, 2);
    expect(calls.filter((c) => c.name === 'stroke')).toHaveLength(0);
    expect(calls.filter((c) => c.name === 'fill')).toHaveLength(2);
  });
});
