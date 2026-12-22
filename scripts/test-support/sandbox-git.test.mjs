import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { sandboxGit } from './sandbox-git.mjs';

const dirs = [];
const temp = () => {
  const d = mkdtempSync(join(tmpdir(), 'h123-sg-'));
  dirs.push(d);
  return d;
};
afterEach(() => {
  for (const d of dirs.splice(0)) rmSync(d, { recursive: true, force: true });
});

describe('sandboxGit', () => {
  it('runs inside its own temp dir', () => {
    const root = temp();
    const git = sandboxGit(root);
    git(root, 'init', '-q', '-b', 'main');
    expect(git(root, 'rev-parse', '--is-inside-work-tree')).toBe('true');
  });
  it('refuses this repository and a sibling temp dir', () => {
    const root = temp();
    const other = temp();
    const git = sandboxGit(root);
    expect(() => git(process.cwd(), 'status')).toThrow(/outside/);
    expect(() => git(other, 'status')).toThrow(/outside/);
    expect(() => git(undefined, 'status')).toThrow(/outside/);
    expect(() => git(join(root, '..'), 'status')).toThrow(/outside/);
  });
  it('refuses a root that is not in the temp dir', () => {
    expect(() => sandboxGit(process.cwd())).toThrow(/outside the temp dir/);
  });
});
