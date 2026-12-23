// The command behind `npm run coverage` (§132 B4, B5, B8, B9; AC3, AC5). The
// test runner is a stub that records its calls; git is real, but only in a
// throwaway repository in the temp dir.
import * as nodeFs from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, relative } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { runCoverage, vitestArgs } from './coverage.mjs';
import { sandboxGit } from './test-support/sandbox-git.mjs';

const { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } = nodeFs;
const HISTORY = 'scripts/coverage-history.json';
const count = (covered, total) => ({ total, covered });

let box;
let repo;
let temps;
let git;
let calls;
let out;
let err;

const put = (path, text) => {
  mkdirSync(dirname(join(repo, path)), { recursive: true });
  writeFileSync(join(repo, path), text);
};
const historyText = () => readFileSync(join(repo, HISTORY), 'utf8');
const reportDir = (argv) => argv.find((a) => a.startsWith('--coverage.reportsDirectory=')).split('=')[1];
const report = () =>
  JSON.stringify({
    total: { lines: count(1, 2), branches: count(0, 0) },
    [join(repo, 'src', 'engine', 'a.ts')]: { lines: count(1, 2), branches: count(1, 4) },
  });

/** A stub runner: it records its call, leaves a report unless told not to, and exits `status`. */
const runner =
  ({ status = 0, leaves = report() } = {}) =>
  (argv) => {
    calls.push(argv);
    if (leaves !== null) writeFileSync(join(reportDir(argv), 'coverage-summary.json'), leaves);
    return { status };
  };

const coverage = (args = [], run = runner()) =>
  runCoverage({
    args,
    root: repo,
    run,
    git: (...a) => git(repo, ...a),
    fs: nodeFs,
    tmp: temps,
    now: () => new Date('2026-12-23T23:30:00Z'),
    out: (line) => out.push(line),
    err: (line) => err.push(line),
  });

beforeEach(() => {
  box = mkdtempSync(join(tmpdir(), 'h132-'));
  repo = join(box, 'repo');
  temps = join(box, 'temps');
  mkdirSync(repo);
  mkdirSync(temps);
  git = sandboxGit(box);
  git(repo, 'init', '-q', '-b', 'main');
  git(repo, 'config', 'core.autocrlf', 'false');
  put('src/engine/a.ts', 'export const a = 1;\n');
  put('scripts/x.mjs', 'export const x = 1;\n');
  put('README.md', 'r\n');
  git(repo, 'add', '.');
  git(repo, 'commit', '-q', '-m', 'first');
  calls = [];
  out = [];
  err = [];
});
afterEach(() => rmSync(box, { recursive: true, force: true }));

describe('arguments (B9)', () => {
  it('refuses an unknown argument and starts nothing', () => {
    expect(coverage(['--write', '--all'])).toBe(1);
    expect(calls).toEqual([]);
    expect(err.join('\n')).toContain('--all');
    expect(existsSync(join(repo, HISTORY))).toBe(false);
  });
});

describe('--write with uncommitted changes (B5)', () => {
  it.each([
    ['a changed source file', 'src/engine/a.ts'],
    ['a new script', 'scripts/new.mjs'],
    ['a new browser test', 'e2e/new.test.ts'],
    ['the package file', 'package.json'],
    ['the test settings', 'vitest.config.ts'],
  ])('refuses with %s, names it and starts no test', (_name, path) => {
    put(path, 'changed\n');
    expect(coverage(['--write'])).toBe(1);
    expect(calls).toEqual([]);
    expect(err.join('\n')).toContain(path);
    expect(existsSync(join(repo, HISTORY))).toBe(false);
  });

  it('runs when only the history file or an unmeasured file has changed', () => {
    put(HISTORY, '[]\n');
    put('README.md', 'changed\n');
    expect(coverage(['--write'])).toBe(0);
    expect(calls).toHaveLength(1);
  });

  it('records the same commit twice, the history file already tracked and changed', () => {
    put(HISTORY, '[]\n');
    git(repo, 'add', '.');
    git(repo, 'commit', '-q', '-m', 'history');
    expect(coverage(['--write'])).toBe(0);
    expect(coverage(['--write'])).toBe(0);
    expect(JSON.parse(historyText())).toHaveLength(1);
  });

  it('does not refuse a plain run', () => {
    put('src/engine/a.ts', 'changed\n');
    expect(coverage()).toBe(0);
    expect(calls).toHaveLength(1);
  });
});

describe('a red run (B8)', () => {
  it.each([
    ['a failing run that leaves a full report', { status: 1 }],
    ['a run ended by a signal', { status: null }],
    ['a passing run with no report', { leaves: null }],
    ['a passing run with a broken report', { leaves: '{"total":' }],
  ])('%s: exits non-zero, prints no table, writes nothing, drops the folder', (_name, how) => {
    put(HISTORY, '[]\n');
    expect(coverage(['--write'], runner(how))).not.toBe(0);
    expect(out.join('\n')).not.toContain('src/engine');
    expect(err.join('\n')).toContain('no coverage figures');
    expect(historyText()).toBe('[]\n');
    expect(nodeFs.readdirSync(temps)).toEqual([]);
  });

  it('drops the folder when the runner throws', () => {
    const boom = () => {
      throw new Error('cannot start');
    };
    expect(coverage([], boom)).toBe(1);
    expect(err.join('\n')).toContain('cannot start');
    expect(nodeFs.readdirSync(temps)).toEqual([]);
  });
});

describe('a green run', () => {
  it('prints the report, writes nothing without --write, and drops the folder', () => {
    expect(coverage()).toBe(0);
    expect(out.join('\n')).toMatch(/\* src\/engine\s+1\s+50\.0%\s+25\.0%/);
    expect(out.join('\n')).toContain('No earlier entry');
    expect(git(repo, 'status', '--porcelain')).toBe('');
    expect(nodeFs.readdirSync(temps)).toEqual([]);
  });

  it('with --write adds the commit and the date passed in, and says it is not committed', () => {
    expect(coverage(['--write'])).toBe(0);
    const [entry] = JSON.parse(historyText());
    expect(entry.date).toBe('2026-12-23');
    expect(entry.commit).toBe(git(repo, 'rev-parse', '--short', 'HEAD'));
    expect(entry.areas['src/engine']).toEqual({ lines: 50, branches: 25 });
    expect(entry.areas.tools).toEqual({ lines: null, branches: null });
    expect(out.join('\n')).toContain('not committed');
    expect(git(repo, 'log', '--oneline').split('\n')).toHaveLength(1);
  });

  it('compares with the latest entry and keeps the older ones', () => {
    const entry = (commit, lines) => ({ date: '2026-12-01', commit, areas: { 'src/engine': { lines, branches: 25 } } });
    put(HISTORY, JSON.stringify([entry('aaa', 10), entry('bbb', 60)]));
    expect(coverage(['--write'])).toBe(0);
    expect(out.join('\n')).toContain('Compared with the entry of 2026-12-01 (bbb).');
    expect(out.join('\n')).toContain('DOWN lines 60.0% -> 50.0%');
    expect(JSON.parse(historyText()).slice(0, 2)).toEqual([entry('aaa', 10), entry('bbb', 60)]);
    expect(JSON.parse(historyText())).toHaveLength(3);
  });

  it.each([[[]], [['--write']]])('stops on an unreadable history %j and leaves it as it was', (args) => {
    put(HISTORY, '<<<<<<< HEAD\n[]\n');
    expect(coverage(args)).toBe(1);
    expect(err.join('\n')).toContain(HISTORY);
    expect(historyText()).toBe('<<<<<<< HEAD\n[]\n');
    expect(nodeFs.readdirSync(temps)).toEqual([]);
  });
});

describe('what vitest is asked (B2, B4, B9)', () => {
  it('runs the whole suite once, with coverage of the four source folders and of started programs', () => {
    expect(coverage()).toBe(0);
    const [argv] = calls;
    expect(argv).toEqual(vitestArgs(repo, reportDir(argv)));
    expect(argv.slice(0, 2)).toEqual([join(repo, 'node_modules', 'vitest', 'vitest.mjs'), 'run']);
    expect(argv).toContain('--coverage.enabled=true');
    expect(argv).toContain('--coverage.provider=v8');
    expect(argv).toContain('--coverage.autoAttachSubprocess=true');
    expect(argv).toContain('--coverage.reporter=json-summary');
    for (const folder of ['src', 'server', 'scripts', 'tools']) expect(argv).toContain(`--coverage.include=${folder}/**/*.{ts,js,mjs}`);
    for (const out of ['**/*.test.{ts,mjs}', '**/*.d.ts', 'scripts/test-support/**']) expect(argv).toContain(`--coverage.exclude=${out}`);
    expect(argv.every((a, i) => i < 2 || a.startsWith('--coverage.'))).toBe(true);
    expect(relative(repo, reportDir(argv)).startsWith('..')).toBe(true);
  });
});
