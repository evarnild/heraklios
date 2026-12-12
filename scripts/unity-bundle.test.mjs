import { beforeAll, describe, expect, it } from 'vitest';
import { parityPayload } from '../src/engine/parity.ts';
import { buildAll, checkWritten, dtoProtocolHash, loadBundle, stampFor, withStamp } from './unity-bundle.mjs';

// A fixed git: the stamp's commit and dirty flag come from here, not from the real repository.
const git = (commit, dirty) => (args) => (args[0] === 'log' ? `${commit}\n` : dirty ? ' M x\n' : '');
const ROOT = new URL('..', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');

let built;
beforeAll(async () => {
  built = await buildAll({ root: ROOT, runGit: git('abc123', false) });
}, 120_000);

describe('the engine bundle', () => {
  it('lists its inputs: the facade and what it imports, never a test or the scenes', () => {
    expect(built.inputs).toContain('src/engine/hostJson.ts');
    expect(built.inputs).toContain('src/engine/host.ts');
    expect(built.inputs).toContain('src/engine/parity.ts');
    expect(built.inputs).toContain('src/data/map.ts');
    expect(built.inputs.some((i) => /\.test\./.test(i))).toBe(false);
    expect(built.inputs.some((i) => i.startsWith('src/scenes') || i.startsWith('src/ui') || i.startsWith('unity/'))).toBe(false);
    expect(built.inputs).toEqual([...built.inputs].sort());
  });

  it('carries a stamp global equal to the stamp it reports (and engine.stamp.json holds)', () => {
    const context = loadBundle(built.code);
    expect(context.__HERAKLIOS_STAMP__).toEqual(built.stamp);
    expect(JSON.parse(context.H.stamp())).toEqual(built.stamp);
    expect(built.code.startsWith(`globalThis.__HERAKLIOS_STAMP__ = ${JSON.stringify(built.stamp)};`)).toBe(true);
    expect(Object.keys(built.stamp).sort()).toEqual(['dirty', 'engineCommit', 'protocolHash', 'sourceHash']);
    expect(built.stamp.engineCommit).toBe('abc123');
  });

  it('stamps the protocol hash of the committed DTOs', () => {
    expect(built.stamp.protocolHash).toBe(dtoProtocolHash());
  });

  it('runs in a plain V8 context and plays the same parity payload as the unbundled source', async () => {
    const { H } = loadBundle(built.code);
    expect(await H.parity(7, 2)).toBe(await parityPayload(7, 2));
  }, 60_000);

  it('exposes only the facade methods, strings in and out', () => {
    const { H } = loadBundle(built.code);
    expect(JSON.parse(H.defaultConfig()).players).toHaveLength(2);
    expect(JSON.parse(H.board()).hexes.length).toBeGreaterThan(100);
    expect(JSON.parse(H.legal()).ok).toBe(false); // no game yet
  });
});

describe('--check', () => {
  const dto = () => dtoProtocolHash();

  it('is fresh against its own stamp', () => {
    expect(checkWritten({ fresh: built.stamp, written: built.stamp, dtoHash: dto() })).toBeNull();
  });

  it('reports stale when an input changed, when dirty flipped, when the commit differs', () => {
    const base = built.stamp;
    expect(checkWritten({ fresh: { ...base, sourceHash: 'x' }, written: base, dtoHash: dto() })).toMatch(/npm run unity:bundle/);
    expect(checkWritten({ fresh: { ...base, dirty: !base.dirty }, written: base, dtoHash: dto() })).toMatch(/dirty/);
    expect(checkWritten({ fresh: { ...base, engineCommit: 'zzz' }, written: base, dtoHash: dto() })).toMatch(/engineCommit/);
  });

  it('refuses a bundle whose protocol hash differs from the DTOs, naming both commands', () => {
    const written = { ...built.stamp, protocolHash: 'old' };
    const message = checkWritten({ fresh: { ...built.stamp, protocolHash: 'old' }, written, dtoHash: dto() });
    expect(message).toMatch(/npm run unity:dtos/);
    expect(message).toMatch(/npm run unity:bundle/);
  });

  it('refuses when only the rebuilt stamp disagrees with the DTOs (a type-only change)', () => {
    // the written stamp matches the DTOs, the fresh build does not: the bundle's module list missed the change
    const message = checkWritten({ fresh: { ...built.stamp, protocolHash: 'type-only' }, written: built.stamp, dtoHash: dto() });
    expect(message).toMatch(/npm run unity:dtos/);
    expect(message).toMatch(/npm run unity:bundle/);
  });

  it('asks git about every input, for both the commit and the dirty flag', () => {
    const calls = [];
    const spy = (args) => {
      calls.push(args);
      return '';
    };
    stampFor({ root: ROOT, inputs: built.inputs, protocolHash: built.stamp.protocolHash, runGit: spy });
    expect(calls.map((c) => c[0])).toEqual(['log', 'status']);
    for (const call of calls) {
      expect(call.slice(call.indexOf('--') + 1)).toEqual(built.inputs);
    }
  });

  it('recomputes the stamp from the same input list the build used', () => {
    const again = stampFor({ root: ROOT, inputs: built.inputs, protocolHash: built.stamp.protocolHash, runGit: git('abc123', false) });
    expect(again).toEqual(built.stamp);
    expect(withStamp('code', again)).toContain('code');
  });
});
