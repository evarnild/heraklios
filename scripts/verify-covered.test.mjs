// `npm run verify:covered` in a throwaway repository with a seeded record
// (§128 B3; AC3). Never the real repository.
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { sandboxGit } from './test-support/sandbox-git.mjs';
import { assertInTemp, GIT_ENV } from './test-support/two-clones.mjs';
import { STEPS } from './verify-record-lib.mjs';
import { appendRecord, modulesHash } from './verify-record-io.mjs';

const CLI = join(dirname(fileURLToPath(import.meta.url)), 'verify-covered.mjs');

let root;
let repo;
let git;
const covered = (...args) => {
  assertInTemp(repo);
  return spawnSync(process.execPath, [CLI, ...args], { cwd: repo, env: GIT_ENV, encoding: 'utf8', timeout: 60_000 });
};
const head = () => git(repo, 'rev-parse', 'HEAD');
const seed = () =>
  appendRecord(join(repo, '.git', 'heraklios'), {
    head: head(), tree: git(repo, 'rev-parse', 'HEAD^{tree}'), clean: true,
    steps: STEPS.map((command) => ({ command, exit: 0 })), files: 2, tests: 5, warnings: 17,
    node: process.version, modules: modulesHash(repo), end: '2026-12-22T15:00:00Z',
  });
const notCovered = (pattern, commit = head()) => {
  const r = covered('--commit', commit);
  expect([r.status, r.stdout]).toEqual([3, expect.stringMatching(/^not covered: .*\n$/)]);
  expect(r.stdout).toMatch(pattern);
};

beforeAll(() => {
  root = mkdtempSync(join(tmpdir(), 'h128-c-'));
  repo = join(root, 'repo');
  mkdirSync(join(repo, 'node_modules'), { recursive: true });
  git = sandboxGit(root);
  git(repo, 'init', '-q', '-b', 'main');
  writeFileSync(join(repo, '.gitignore'), 'node_modules/\n');
  writeFileSync(join(repo, 'a.txt'), 'one\n');
  writeFileSync(join(repo, 'node_modules', '.package-lock.json'), '{}\n');
  git(repo, 'add', '.');
  git(repo, 'commit', '-q', '-m', 'init');
});
afterAll(() => rmSync(root, { recursive: true, force: true, maxRetries: 20, retryDelay: 100 }), 60_000);

describe('npm run verify:covered', { timeout: 90_000 }, () => {
  it('prints covered with exit 0, for a full or a short --commit', () => {
    seed();
    for (const commit of [head(), head().slice(0, 7)]) {
      const r = covered('--commit', commit);
      expect(r.status, r.stderr).toBe(0);
      expect(r.stdout).toBe(`covered: ${head().slice(0, 7)} tree ${git(repo, 'rev-parse', 'HEAD^{tree}').slice(0, 7)}, green, 2 files, 5 tests, 17 warnings, 2026-12-22T15:00:00Z\n`);
    }
  });

  it('is not covered after a commit, after a merge, or with a dirtied file', () => {
    seed();
    const reviewed = head();
    git(repo, 'commit', '-q', '--allow-empty', '-m', 'more');
    notCovered(/--commit \w+ is not HEAD .*no verify run on HEAD/, reviewed);
    seed();
    git(repo, 'checkout', '-q', '-b', 'side', reviewed);
    git(repo, 'commit', '-q', '--allow-empty', '-m', 'side');
    git(repo, 'checkout', '-q', 'main');
    git(repo, 'merge', '-q', '--no-ff', '-m', 'merge', 'side');
    notCovered(/no verify run on HEAD/);
    seed();
    writeFileSync(join(repo, 'a.txt'), 'two\n');
    notCovered(/not clean now: a\.txt/);
    git(repo, 'checkout', '-q', 'a.txt');
    expect(covered('--commit', head()).status).toBe(0);
  });

  it('is not covered while a mutant record exists', () => {
    seed();
    const file = join(repo, '.git', 'heraklios', 'mutant.json');
    writeFileSync(file, JSON.stringify({ file: 'a.txt' }));
    notCovered(/a mutant record exists \(a\.txt\)/);
    rmSync(file);
  });

  it('exits 1 on a usage error', () => {
    const r = covered();
    expect([r.status, r.stderr]).toEqual([1, expect.stringMatching(/^usage:/)]);
  });
});
