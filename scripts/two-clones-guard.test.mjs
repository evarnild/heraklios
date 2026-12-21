// The temp-dir guard of the two-clone helper (§112 F14, F21): a sandbox git or
// script refuses any cwd outside the OS temp dir, so a stray or undefined cwd can
// never reach this repository. The refusals happen before anything runs.
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { git, gitWith, inTemp, run } from './test-support/two-clones.mjs';

describe('the sandbox temp-dir guard', () => {
  it('git, gitWith and run refuse an undefined cwd and this repository', () => {
    expect(() => git(undefined, 'status')).toThrow(/outside the temp dir/);
    expect(() => gitWith(process.cwd(), {}, 'status')).toThrow(/outside the temp dir/);
    expect(() => run(undefined, 'whoami.mjs')).toThrow(/outside the temp dir/);
    expect(() => run(process.cwd(), 'whoami.mjs')).toThrow(/outside the temp dir/);
  });

  it('inTemp accepts the temp dir and what is inside it, not a sibling folder or a parent', () => {
    expect(inTemp(tmpdir())).toBe(true);
    expect(inTemp(join(tmpdir(), 'h112-x', 'a'))).toBe(true);
    expect(inTemp(`${tmpdir()}2`)).toBe(false);
    expect(inTemp(join(`${tmpdir()}2`, 'x'))).toBe(false);
    expect(inTemp(join(tmpdir(), '..'))).toBe(false);
    expect(inTemp(undefined)).toBe(false);
  });
});
