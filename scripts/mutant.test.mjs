// `npm run mutant` in a throwaway repository (§128 B7-B9; AC5). Never the real
// repository: every run has its cwd in a temp sandbox and a fake suite.
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { applyMutant, hookSignals, prepareMutant, readMutant, restoreNow, stateDir } from './mutant-io.mjs';
import { sandboxGit } from './test-support/sandbox-git.mjs';
import { VITEST_GREEN, VITEST_RED } from './test-support/tool-output.mjs';
import { assertInTemp, GIT_ENV } from './test-support/two-clones.mjs';

const CLI = join(dirname(fileURLToPath(import.meta.url)), 'mutant.mjs');
const ORIGINAL = '\uFEFFexport const big = (a, b) => a > b;\r\n// é\r\n';

let root;
let repo;
let file;
let git;
let pidFile;
const suite = {};
const record = () => join(repo, '.git', 'heraklios', 'mutant.json');
const backup = () => join(repo, '.git', 'heraklios', 'mutant.bak');
const content = () => readFileSync(file, 'utf8');
const porcelain = () => git(repo, 'status', '--porcelain', '--untracked-files=all');
const env = (command) => ({ ...GIT_ENV, HERAKLIOS_MUTANT_SUITE: command });
const cli = (args, command = suite.green) => {
  assertInTemp(repo);
  return spawnSync(process.execPath, [CLI, ...args], { cwd: repo, env: env(command), encoding: 'utf8', timeout: 60_000 });
};
const APPLY = ['--file', 'a.mjs', '--find', 'a > b', '--replace', 'a >= b', '--name', 'M1'];
const wait = async (ok) => {
  for (let i = 0; i < 600; i += 1) {
    if (ok()) return;
    await new Promise((r) => setTimeout(r, 50));
  }
  throw new Error('timed out waiting');
};
const killPidFile = () => {
  if (!existsSync(pidFile)) return;
  try {
    process.kill(Number(readFileSync(pidFile, 'utf8')));
  } catch {
    // already gone
  }
  rmSync(pidFile, { force: true });
};

beforeAll(() => {
  root = mkdtempSync(join(tmpdir(), 'h128-m-'));
  repo = join(root, 'repo');
  file = join(repo, 'a.mjs');
  pidFile = join(root, 'suite.pid');
  mkdirSync(repo);
  git = sandboxGit(root);
  git(repo, 'init', '-q', '-b', 'main');
  git(repo, 'config', 'core.autocrlf', 'false');
  writeFileSync(file, ORIGINAL);
  git(repo, 'add', '.');
  git(repo, 'commit', '-q', '-m', 'init');
  const fake = (name, body) => {
    writeFileSync(join(root, `${name}.mjs`), body);
    suite[name] = `node "${join(root, `${name}.mjs`).replace(/\\/g, '/')}"`;
  };
  fake('green', `process.stdout.write(${JSON.stringify(VITEST_GREEN)});`);
  fake('red', `process.stderr.write(${JSON.stringify(VITEST_RED)});process.exitCode = 1;`);
  fake('crash', `process.stderr.write('Error: Worker exited unexpectedly');process.exitCode = 134;`);
  // Stages the mutant, so that the restored file is not clean in git, then fails.
  fake('stage', `import { execFileSync } from 'node:child_process';\nexecFileSync('git', ['add', 'a.mjs']);\nprocess.stderr.write(${JSON.stringify(VITEST_RED)});process.exitCode = 1;`);
  // Blocks until the test kills it; gives up by itself after a minute.
  fake('block', `import { writeFileSync } from 'node:fs';\nwriteFileSync(${JSON.stringify(pidFile)}, String(process.pid));\nsetTimeout(() => {}, 60_000);`);
});
afterAll(() => rmSync(root, { recursive: true, force: true, maxRetries: 20, retryDelay: 100 }), 60_000);
beforeEach(() => {
  writeFileSync(file, ORIGINAL);
  rmSync(join(repo, '.git', 'heraklios'), { recursive: true, force: true });
});
afterEach(killPidFile);

describe('npm run mutant', { timeout: 90_000 }, () => {
  for (const [name, command, code, line] of [
    ['killed', 'red', 0, 'M1: killed by scripts/zz/fail.test.mjs > a group > adds +1 more (2 failed)'],
    ['survived', 'green', 3, 'M1: survived, 1 files, 2 tests'],
  ]) {
    it(`a ${name} run leaves the file byte-identical, no record and a clean status`, () => {
      const r = cli(APPLY, suite[command]);
      expect(r.stdout.trim().split('\n'), r.stderr).toEqual(['M1: applied in a.mjs: >>>a >= b<<< in place of >>>a > b<<<', line]);
      expect(r.status).toBe(code);
      expect(content()).toBe(ORIGINAL);
      expect(existsSync(record())).toBe(false);
      expect(existsSync(backup())).toBe(false);
      expect(porcelain()).toBe('');
    });
  }

  it('refuses, changing nothing: a modified file, an untracked one, a find that is not there once', () => {
    writeFileSync(file, `${ORIGINAL}// edit\n`);
    expect(cli(APPLY).stderr).toMatch(/modified/);
    writeFileSync(file, ORIGINAL);
    writeFileSync(join(repo, 'new.mjs'), 'a > b\n');
    const untracked = cli(['--file', 'new.mjs', '--find', 'a > b', '--replace', 'x']);
    expect([untracked.status, untracked.stderr]).toEqual([1, expect.stringMatching(/untracked/)]);
    rmSync(join(repo, 'new.mjs'));
    const twice = cli(['--file', 'a.mjs', '--find', 'b', '--replace', 'c']);
    expect([twice.status, twice.stderr]).toEqual([1, expect.stringMatching(/occurs \d+ times/)]);
    expect(content()).toBe(ORIGINAL);
    expect(existsSync(record())).toBe(false);
  });

  it('writes the backup and the record before it writes the mutant', () => {
    const ctx = prepareMutant(repo, { file: 'a.mjs', find: 'a > b', replace: 'a >= b', name: 'M1' });
    let seen = null;
    applyMutant(ctx, (path, bytes) => {
      seen = { backup: readFileSync(backup(), 'utf8'), record: JSON.parse(readFileSync(record(), 'utf8')), untouched: content() === ORIGINAL };
      writeFileSync(path, bytes);
    });
    expect(seen.backup).toBe(ORIGINAL);
    expect(seen.record).toMatchObject({ file: 'a.mjs', name: 'M1', find: 'a > b', replace: 'a >= b', phase: 'applied', pid: process.pid });
    expect(seen.untouched).toBe(true);
    expect(content()).toContain('a >= b');
    expect(() => applyMutant(ctx)).toThrow(/EEXIST/); // the record is the lock
    expect(restoreNow({ ...ctx, record: { ...ctx.record, pid: ctx.record.pid + 1 } })).toEqual({ ok: true }); // another run's: left alone
    expect(content()).toContain('a >= b');
    expect(restoreNow(ctx)).toEqual({ ok: true });
    expect(content()).toBe(ORIGINAL);
  });

  it('keeps the record when the restored file is not clean in git', () => {
    const ctx = prepareMutant(repo, { file: 'a.mjs', find: 'a > b', replace: 'a >= b', name: 'M1' });
    applyMutant(ctx);
    git(repo, 'add', 'a.mjs'); // the index now holds the mutant
    const r = restoreNow(ctx);
    expect(r.ok).toBe(false);
    expect(r.why).toMatch(/git status/);
    expect(existsSync(record())).toBe(true);
    expect(readMutant(stateDir(repo)).phase).toBe('restoring');
    expect(existsSync(backup())).toBe(true);
    git(repo, 'reset', '-q');
  });

  it('keeps the record when the backup does not hash to the original', () => {
    const ctx = prepareMutant(repo, { file: 'a.mjs', find: 'a > b', replace: 'a >= b', name: 'M1' });
    applyMutant(ctx);
    writeFileSync(backup(), 'something else');
    expect(restoreNow(ctx).why).toMatch(/backup/);
    expect(content()).toContain('a >= b');
    expect(existsSync(record())).toBe(true);
  });

  it('a suite that crashed is no result, exit 1, and the file is restored', () => {
    const r = cli(APPLY, suite.crash);
    expect(r.stdout.trim().split('\n').at(-1), r.stderr).toBe('M1: no result, the suite named no failing test');
    expect(r.status).toBe(1);
    expect(content()).toBe(ORIGINAL);
    expect(existsSync(record())).toBe(false);
  });

  it('exits 4 and keeps the record when the restore fails, after a run and on --restore', () => {
    const r = cli(APPLY, suite.stage);
    expect([r.status, r.stderr]).toEqual([4, expect.stringMatching(/restore failed: git status/)]);
    expect(existsSync(record())).toBe(true);
    const again = cli(['--restore']);
    expect([again.status, again.stdout]).toEqual([4, expect.stringMatching(/restore failed/)]);
    git(repo, 'reset', '-q');
  });

  it('a record that cannot be read still counts as a mutant', () => {
    mkdirSync(dirname(record()), { recursive: true });
    writeFileSync(record(), '');
    expect(cli(['--status']).stdout).toMatch(/record cannot be read/);
    const r = cli(APPLY);
    expect([r.status, r.stderr]).toEqual([1, expect.stringMatching(/already applied/)]);
    expect(content()).toBe(ORIGINAL);
  });

  it('a mutant that did not reach the file is an error', () => {
    const ctx = prepareMutant(repo, { file: 'a.mjs', find: 'a > b', replace: 'a >= b', name: 'M1' });
    expect(() => applyMutant(ctx, () => {})).toThrow(/was not written/);
  });

  it('keeps the record when the copy did not give the original back', () => {
    const ctx = prepareMutant(repo, { file: 'a.mjs', find: 'a > b', replace: 'a >= b', name: 'M1' });
    applyMutant(ctx);
    const r = restoreNow(ctx, (path) => writeFileSync(path, 'torn'));
    expect([r.ok, r.why]).toEqual([false, expect.stringMatching(/does not hash to the original after the copy/)]);
    expect(existsSync(record())).toBe(true);
    expect(existsSync(backup())).toBe(true);
  });

  it('a signal restores before the process exits', () => {
    const ctx = prepareMutant(repo, { file: 'a.mjs', find: 'a > b', replace: 'a >= b', name: 'M1' });
    applyMutant(ctx);
    const handlers = {};
    const exits = [];
    const signals = hookSignals(ctx, { on: (s, h) => (handlers[s] = h), exit: (c) => exits.push([c, content() === ORIGINAL]) });
    expect(signals).toContain('SIGINT');
    expect(Object.keys(handlers)).toEqual(signals);
    handlers.SIGINT();
    expect(exits).toEqual([[1, true]]);
    expect(existsSync(record())).toBe(false);
  });

  it('interrupted: a hard kill leaves record, backup and mutant; a second run is refused; --restore brings the file back', async () => {
    const child = spawn(process.execPath, [CLI, ...APPLY], { cwd: repo, env: env(suite.block), stdio: 'ignore' });
    try {
      await wait(() => existsSync(pidFile) && readFileSync(pidFile, 'utf8') !== '');
      expect(cli(['--status']).stdout).toMatch(/^mutant M1 in a\.mjs, 0m old, pid \d+ running, phase applied/);
      const second = cli(APPLY);
      expect([second.status, second.stderr]).toEqual([1, expect.stringMatching(/already applied/)]);
      const early = cli(['--restore']);
      expect([early.status, early.stdout]).toEqual([1, expect.stringMatching(/still running/)]);
    } finally {
      const gone = new Promise((r) => (child.exitCode !== null || child.signalCode ? r() : child.once('exit', r)));
      child.kill('SIGKILL');
      await gone;
    }
    killPidFile();
    expect(existsSync(record())).toBe(true);
    expect(readFileSync(backup(), 'utf8')).toBe(ORIGINAL);
    expect(content()).toContain('a >= b');
    expect(cli(['--status']).stdout).toMatch(/not running/);
    const r = cli(['--restore']);
    expect([r.status, r.stdout.trim()]).toEqual([0, 'mutant M1 in a.mjs restored']);
    expect(content()).toBe(ORIGINAL);
    expect(porcelain()).toBe('');
    expect(cli(['--status']).stdout.trim()).toBe('no mutant');
  });

  /** A record left behind by a process that is gone. */
  const leftover = () => {
    const ctx = prepareMutant(repo, { file: 'a.mjs', find: 'a > b', replace: 'a >= b', name: 'M1' });
    applyMutant(ctx);
    const dead = spawnSync(process.execPath, ['-e', '']).pid;
    writeFileSync(record(), JSON.stringify({ ...readMutant(stateDir(repo)), pid: dead }));
  };

  it('--restore refuses a file edited since, shows both hashes and the diff, and changes nothing', () => {
    leftover();
    const edited = content().replace('// é', '// edited by hand');
    writeFileSync(file, edited);
    const r = cli(['--restore']);
    expect(r.status).toBe(1);
    expect(r.stdout).toMatch(/refused: the file was edited/);
    expect(r.stdout).toMatch(/file [0-9a-f]{64}/);
    expect(r.stdout).toMatch(/original [0-9a-f]{64}/);
    expect(r.stdout).toMatch(/\+.*edited by hand/);
    expect(content()).toBe(edited);
    expect(existsSync(record())).toBe(true);
  });

  it('--restore only clears the record when the file already is the original', () => {
    leftover();
    writeFileSync(file, ORIGINAL);
    const r = cli(['--restore']);
    expect([r.status, r.stdout.trim()]).toEqual([0, 'mutant M1: a.mjs already is the original; record cleared']);
    expect(existsSync(record())).toBe(false);
  });
});
