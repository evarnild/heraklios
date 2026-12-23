// `npm run verify` as scripts/verify-run.mjs, in a throwaway repository (§128
// B1, B2; AC2). Every run has its cwd in a temp sandbox, so no record ever
// reaches the real repository's git dir, also when the suite runs under verify.
import { spawnSync } from 'node:child_process';
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { warningCount } from './deliver-lib.mjs';
import { sandboxGit } from './test-support/sandbox-git.mjs';
import { VITEST_GREEN } from './test-support/tool-output.mjs';
import { assertInTemp, GIT_ENV } from './test-support/two-clones.mjs';
import { STEPS } from './verify-record-lib.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const CLI = join(here, 'verify-run.mjs').replace(/\\/g, '/');

let root;
let repo;
let git;
const runs = () => join(repo, '.git', 'heraklios', 'verify-runs.jsonl');
const records = () => readFileSync(runs(), 'utf8').split(/\r?\n/).filter(Boolean).map((l) => JSON.parse(l));
const step = (name) => `node ${name}.mjs`;
const SEAM = [step('build'), step('lint'), step('test')];
const run = (env = {}) => {
  assertInTemp(repo);
  return spawnSync(process.execPath, [CLI], { cwd: repo, env: { ...GIT_ENV, HERAKLIOS_VERIFY_STEPS: JSON.stringify(SEAM), ...env }, encoding: 'utf8', timeout: 60_000 });
};
// npm's own variables are dropped: `npm run -s` above this suite sets the
// loglevel for every npm below, which changed what the child printed.
const npmEnv = () => Object.fromEntries(Object.entries(GIT_ENV).filter(([k]) => !/^npm_/i.test(k)));
const npm = (script, env = {}) => {
  assertInTemp(repo);
  return spawnSync(`npm run ${script}`, { cwd: repo, shell: true, env: { ...npmEnv(), ...env }, timeout: 60_000 });
};

beforeAll(() => {
  root = mkdtempSync(join(tmpdir(), 'h128-v-'));
  repo = join(root, 'repo');
  mkdirSync(join(repo, 'node_modules', '.bin'), { recursive: true });
  git = sandboxGit(root);
  git(repo, 'init', '-q', '-b', 'main');
  git(repo, 'config', 'core.autocrlf', 'false');
  const write = (path, text) => writeFileSync(join(repo, path), text);
  write('.gitignore', 'node_modules/\n');
  write('build.mjs', "console.log('built é');console.error('build note');\n");
  write('lint.mjs', "if (process.env.WARN) console.log('\\n\\u2716 2 problems (0 errors, 2 warnings)\\n');console.error('lint note');process.exitCode = Number(process.env.LINT_EXIT ?? 0);\n");
  write('test.mjs', `import { rmSync, writeFileSync } from 'node:fs';\nif (process.env.MARK) writeFileSync(process.env.MARK, 'ran');\nif (process.env.DROP) rmSync(process.env.DROP);\nif (process.env.REINSTALL) writeFileSync('node_modules/.package-lock.json', '{"new":1}');\nprocess.stdout.write(${JSON.stringify(VITEST_GREEN)});\n`);
  write('package.json', JSON.stringify({ name: 'x', version: '1.0.0', scripts: { build: 'node build.mjs', lint: 'eslint . --max-warnings 17', test: 'node test.mjs', old: 'npm run build && npm run lint && npm test', verify: `node "${CLI}"` } }, null, 2));
  write('node_modules/.bin/eslint.cmd', '@node "%~dp0..\\..\\lint.mjs"\r\n');
  write('node_modules/.bin/eslint', '#!/bin/sh\nnode "$(dirname "$0")/../../lint.mjs"\n');
  chmodSync(join(repo, 'node_modules', '.bin', 'eslint'), 0o755);
  write('node_modules/.package-lock.json', '{}\n');
  git(repo, 'add', '.');
  git(repo, 'commit', '-q', '-m', 'init');
});
afterAll(() => rmSync(root, { recursive: true, force: true, maxRetries: 20, retryDelay: 100 }), 60_000);
beforeEach(() => rmSync(join(repo, '.git', 'heraklios'), { recursive: true, force: true }));

describe('verify-run', { timeout: 120_000 }, () => {
  it('runs exactly build, lint and test, and package.json names the three commands', () => {
    expect(STEPS).toEqual(['npm run build', 'npm run lint', 'npm test']);
    const pkg = JSON.parse(readFileSync(join(here, '..', 'package.json'), 'utf8'));
    expect(pkg.scripts.verify).toBe('node scripts/verify-run.mjs');
    // Every rule text names these two by their npm name.
    expect(pkg.scripts['verify:covered']).toBe('node scripts/verify-covered.mjs');
    expect(pkg.scripts.mutant).toBe('node scripts/mutant.mjs');
  });

  it('appends a record of a green run', () => {
    const r = run();
    expect(r.status, r.stderr).toBe(0);
    expect(r.stdout).toContain('built é');
    expect(r.stderr).toContain('build note');
    const [rec] = records();
    expect(rec).toMatchObject({ head: git(repo, 'rev-parse', 'HEAD'), tree: git(repo, 'rev-parse', 'HEAD^{tree}'), clean: true, files: 1, tests: 2, warnings: 'unreadable', node: process.version });
    expect(rec.steps).toEqual(SEAM.map((command) => ({ command, exit: 0 })));
    expect(rec.dirtyHash).toMatch(/^[0-9a-f]{64}$/);
    expect(rec.modules).toMatch(/^[0-9a-f]{64}$/);
    expect(rec.start <= rec.end).toBe(true);
  });

  it('records the warning count of a lint summary', () => {
    expect(run({ WARN: '1' }).status).toBe(0);
    expect(records()[0].warnings).toBe(2);
  });

  it('stops at the first red step with its exit code, and records it', () => {
    const mark = join(root, 'ran');
    const r = run({ LINT_EXIT: '7', MARK: mark });
    expect(r.status).toBe(7);
    expect(existsSync(mark)).toBe(false);
    expect(records()[0].steps.map((s) => s.exit)).toEqual([0, 7]);
    expect(records()[0].tests).toBe('unreadable');
  });

  it('is not clean when the tree is dirty, before the run or by it', () => {
    writeFileSync(join(repo, 'stray.txt'), 'x');
    expect(run().status).toBe(0);
    rmSync(join(repo, 'stray.txt'));
    expect(run({ MARK: join(repo, 'made-by-test.txt') }).status).toBe(0);
    rmSync(join(repo, 'made-by-test.txt'));
    expect(records().map((r) => r.clean)).toEqual([false, false]);
  });

  it('is not clean when the tree was dirty only before the run', () => {
    const stray = join(repo, 'stray.txt');
    writeFileSync(stray, 'x');
    expect(run({ DROP: stray }).status).toBe(0);
    expect(existsSync(stray)).toBe(false);
    expect(records()[0].clean).toBe(false);
  });

  it('records no modules marker when node_modules changed during the run, or has none', () => {
    const marker = join(repo, 'node_modules', '.package-lock.json');
    try {
      expect(run({ REINSTALL: '1' }).status).toBe(0);
      expect(records()[0].modules).toBeNull();
      rmSync(marker);
      expect(run().status).toBe(0);
      expect(records()[1].modules).toBeNull();
    } finally {
      writeFileSync(marker, '{}\n');
    }
  });

  it('keeps the last 20 records', () => {
    mkdirSync(dirname(runs()), { recursive: true });
    writeFileSync(runs(), Array.from({ length: 20 }, (_, i) => `${JSON.stringify({ n: i })}\n`).join(''));
    run();
    const all = records();
    expect(all).toHaveLength(20);
    expect(all[0]).toEqual({ n: 1 });
    expect(all[19].steps).toHaveLength(3);
  });

  it('keeps the exit code when the record cannot be written', () => {
    writeFileSync(join(repo, '.git', 'heraklios'), 'a file where the folder belongs');
    const r = run({ LINT_EXIT: '5' });
    expect(r.status).toBe(5);
    expect(r.stderr).toMatch(/verify record not written/);
  });

  it('refuses while a mutant record exists: no step, no record', () => {
    mkdirSync(dirname(runs()), { recursive: true });
    writeFileSync(join(dirname(runs()), 'mutant.json'), JSON.stringify({ file: 'src/a.ts', name: 'M7' }));
    const mark = join(root, 'ran-mutant');
    const r = run({ MARK: mark });
    expect(r.status).toBe(1);
    expect(r.stderr).toMatch(/M7.*src\/a\.ts.*npm run mutant -- --restore/);
    expect(r.stdout).toBe('');
    expect(existsSync(mark)).toBe(false);
    expect(existsSync(runs())).toBe(false);
  });

  it('prints byte for byte what the && chain printed, and warningCount reads the same', () => {
    for (const [env, warnings] of [[{ WARN: '1' }, 2], [{}, 0]]) {
      const strip = (b) => b.toString('latin1').replace(/^\n> x@1\.0\.0 (old|verify)\n> [^\n]*\n\n/, '');
      const before = npm('old', env);
      const after = npm('verify', env);
      expect([before.status, after.status]).toEqual([0, 0]);
      expect(strip(after.stdout)).toBe(strip(before.stdout));
      expect(strip(after.stderr)).toBe(strip(before.stderr));
      const count = (r) => warningCount(`${r.stdout}${r.stderr}`);
      expect([count(before), count(after)]).toEqual([warnings, warnings]);
      expect(records().at(-1).warnings).toBe(warnings);
    }
  });
});
