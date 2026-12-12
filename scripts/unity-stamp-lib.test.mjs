import { describe, expect, it } from 'vitest';
import { buildStamp, compareStamp, gitFacts, protocolMismatch, sourceHashOf, staleMessage } from './unity-stamp-lib.mjs';

const inputs = [
  { path: 'src/engine/a.ts', content: 'export const a = 1;\n' },
  { path: 'src/data/b.ts', content: 'export const b = 2;\n' },
];
const base = { inputs, commit: 'c1', dirty: false, protocolHash: 'p1' };

describe('buildStamp', () => {
  it('gives the same stamp for the same inputs, in any order', () => {
    expect(buildStamp(base)).toEqual(buildStamp({ ...base, inputs: [...inputs].reverse() }));
  });

  it('has exactly the four fields and no timestamp', () => {
    expect(Object.keys(buildStamp(base)).sort()).toEqual(['dirty', 'engineCommit', 'protocolHash', 'sourceHash']);
  });

  it('hashes contents, not just names', () => {
    const changed = [{ ...inputs[0], content: 'export const a = 3;\n' }, inputs[1]];
    expect(sourceHashOf(changed)).not.toBe(sourceHashOf(inputs));
  });

  it('hashes names, not just contents', () => {
    const renamed = [{ ...inputs[0], path: 'src/engine/z.ts' }, inputs[1]];
    expect(sourceHashOf(renamed)).not.toBe(sourceHashOf(inputs));
  });

  it('ignores the line-ending style', () => {
    const crlf = inputs.map((i) => ({ ...i, content: i.content.replace(/\n/g, '\r\n') }));
    expect(sourceHashOf(crlf)).toBe(sourceHashOf(inputs));
  });
});

describe('compareStamp', () => {
  const stamp = buildStamp(base);

  it('is fresh when nothing changed, and after a change to a file that is not an input', () => {
    // a docs-only edit touches no input, so the recomputation is the same
    expect(compareStamp(stamp, buildStamp(base)).fresh).toBe(true);
  });

  it('is stale when one input changes', () => {
    const changed = [{ ...inputs[0], content: 'x' }, inputs[1]];
    const r = compareStamp(stamp, buildStamp({ ...base, inputs: changed }));
    expect(r.fresh).toBe(false);
    expect(r.reasons.join()).toMatch(/sourceHash/);
  });

  it('is stale when dirty flips', () => {
    const r = compareStamp(stamp, buildStamp({ ...base, dirty: true }));
    expect(r.fresh).toBe(false);
    expect(r.reasons.join()).toMatch(/dirty/);
  });

  it('is stale when the input commit differs', () => {
    const r = compareStamp(stamp, buildStamp({ ...base, commit: 'c2' }));
    expect(r.fresh).toBe(false);
    expect(r.reasons.join()).toMatch(/engineCommit/);
  });

  it('names the command to run', () => {
    expect(staleMessage(['x'])).toContain('npm run unity:bundle');
  });
});

describe('protocolMismatch', () => {
  it('is null when the hashes agree', () => {
    expect(protocolMismatch('abc', 'abc')).toBeNull();
  });

  it('is its own refusal naming both commands', () => {
    const m = protocolMismatch('abc', 'def');
    expect(m).toMatch(/npm run unity:dtos/);
    expect(m).toMatch(/npm run unity:bundle/);
    expect(m).toMatch(/DTOs/);
  });
});

describe('gitFacts', () => {
  it('reads the last commit and the dirty flag for the given files', () => {
    const calls = [];
    const run = (args) => {
      calls.push(args);
      return args[0] === 'log' ? 'deadbeef\n' : ' M src/engine/a.ts\n';
    };
    expect(gitFacts(['a', 'b'], run)).toEqual({ commit: 'deadbeef', dirty: true });
    expect(calls[0]).toEqual(['log', '-1', '--format=%H', '--', 'a', 'b']);
  });

  it('is clean on empty status and uncommitted on empty log', () => {
    expect(gitFacts(['a'], () => '')).toEqual({ commit: 'uncommitted', dirty: false });
  });
});
