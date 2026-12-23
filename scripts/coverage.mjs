#!/usr/bin/env node
// `npm run coverage [-- --write]` (§132)
//
// Runs the whole unit suite once with coverage and prints the share of lines
// and branches that ran, by area, compared with the latest entry of
// scripts/coverage-history.json. With --write it adds or replaces the entry of
// the current commit, and never commits. It is a heavy command: about as much
// as `npm test` or more. The sums and the text are in coverage-lib.mjs.
import { execFileSync, spawnSync } from 'node:child_process';
import * as nodeFs from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { areaRows, compare, formatReport, leastRun, parseHistory, withEntry } from './coverage-lib.mjs';

const HISTORY_PATH = 'scripts/coverage-history.json';
/** What a recorded figure depends on: uncommitted changes here give it the wrong commit (B5). */
const MEASURED = ['src', 'server', 'scripts', 'tools', 'e2e', 'vitest.config.ts', 'package.json', 'package-lock.json'];
const SOURCE_FOLDERS = ['src', 'server', 'scripts', 'tools'];
const NOT_SOURCE = ['**/*.test.{ts,mjs}', '**/*.d.ts', 'scripts/test-support/**'];

/** One `vitest run` through its own entry file, with coverage set by arguments only (B2, B4). */
export const vitestArgs = (root, reportsDirectory) => [
  join(root, 'node_modules', 'vitest', 'vitest.mjs'),
  'run',
  '--coverage.enabled=true',
  '--coverage.provider=v8',
  '--coverage.autoAttachSubprocess=true',
  ...SOURCE_FOLDERS.map((folder) => `--coverage.include=${folder}/**/*.{ts,js,mjs}`),
  ...NOT_SOURCE.map((pattern) => `--coverage.exclude=${pattern}`),
  '--coverage.reporter=json-summary',
  `--coverage.reportsDirectory=${reportsDirectory}`,
];

/** The uncommitted measured paths, the history file apart: it is what `--write` changes. */
const uncommitted = (git) =>
  git('status', '--porcelain', '--untracked-files=all', '--', ...MEASURED, `:(exclude)${HISTORY_PATH}`)
    .split('\n')
    .filter((line) => line.trim())
    .map((line) => line.trim().replace(/^\S+\s+/, ''));

/** The json-summary report in `dir`, or null when there is none that can be read. */
function readReport(fs, dir) {
  try {
    return JSON.parse(fs.readFileSync(join(dir, 'coverage-summary.json'), 'utf8'));
  } catch {
    return null;
  }
}

/** The recorded entries; none yet is fine, a file that cannot be read is an error. */
function readHistory(fs, path) {
  if (!fs.existsSync(path)) return [];
  try {
    return parseHistory(fs.readFileSync(path, 'utf8'));
  } catch (e) {
    throw new Error(`${HISTORY_PATH} cannot be read and stays as it is: ${e.message}`, { cause: e });
  }
}

const entryOf = (date, commit, rows) => ({
  date,
  commit,
  areas: Object.fromEntries(rows.map((r) => [r.area, { lines: r.lines.pct, branches: r.branches.pct }])),
});

/** The tests with coverage into a new temporary folder, which is removed in every case (B8). */
function measure({ root, run, fs, tmp }) {
  const dir = fs.mkdtempSync(join(tmp, 'heraklios-coverage-'));
  try {
    const { status } = run(vitestArgs(root, dir));
    const summary = status === 0 ? readReport(fs, dir) : null;
    if (summary) return { summary };
    const why = status === 0 ? 'vitest left no report' : 'the tests failed or vitest could not run';
    return { failed: `${why}: no coverage figures, nothing written`, status: status || 1 };
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

function report(deps, write, commit) {
  const { root, fs, now, out, err } = deps;
  const { summary, failed, status } = measure(deps);
  if (failed) {
    err(`coverage: ${failed}`);
    return status;
  }
  const path = join(root, HISTORY_PATH);
  const history = readHistory(fs, path);
  const entry = history.at(-1);
  const rows = areaRows(summary, root);
  out(formatReport({ rows: compare(rows, entry), least: leastRun(summary, root), entry }));
  if (!write) return 0;
  const added = entryOf(now().toISOString().slice(0, 10), commit, rows);
  fs.writeFileSync(path, `${JSON.stringify(withEntry(history, added), null, 2)}\n`);
  out(`\nRecorded ${added.date} (${commit}) in ${HISTORY_PATH}. It is not committed.`);
  return 0;
}

/**
 * The command, with what it touches passed in. `run(argv)` runs node with
 * `argv` and returns its `status`; `git(...args)` returns git's output.
 * Returns the exit code.
 */
export function runCoverage(deps) {
  const { args, git, err } = deps;
  const unknown = args.find((a) => a !== '--write');
  if (unknown !== undefined) {
    err(`coverage: unknown argument ${unknown} (only --write)`);
    return 1;
  }
  const write = args.includes('--write');
  try {
    const changed = write ? uncommitted(git) : [];
    if (changed.length) {
      err(`coverage: not recorded, these have uncommitted changes:\n${changed.map((p) => `  ${p}`).join('\n')}`);
      return 1;
    }
    return report(deps, write, write ? git('rev-parse', '--short', 'HEAD').trim() : null);
  } catch (e) {
    err(`coverage: ${e.message}`);
    return 1;
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const root = fileURLToPath(new URL('..', import.meta.url));
  // Ctrl+C reaches vitest too; this process waits for it and removes the folder.
  process.on('SIGINT', () => {});
  process.exitCode = runCoverage({
    args: process.argv.slice(2),
    root: resolve(root),
    run: (argv) => spawnSync(process.execPath, argv, { cwd: root, stdio: 'inherit' }),
    git: (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8' }),
    fs: nodeFs,
    tmp: tmpdir(),
    now: () => new Date(),
    out: (line) => console.log(line),
    err: (line) => console.error(line),
  });
}
