// The git/fs half of `npm run mutant` (§128 B7-B9): the record and backup under
// the worktree's git dir, the apply and restore, and the suite run. The
// decisions are in mutant-lib.mjs. Writes only there and the one mutated file;
// never commits, resets, stashes or checks out.
import { execFileSync, spawn, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, linkSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { constants } from 'node:os';
import { isAbsolute, join, relative, resolve, sep } from 'node:path';
import { checkArgs, replaceOnce, RESTORE_COMMAND } from './mutant-lib.mjs';

/** git's stdout, untrimmed (porcelain lines start with a space). */
export const gitOut = (cwd, ...args) =>
  execFileSync('git', ['--no-optional-locks', ...args], { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 256 * 1024 * 1024 });

/** The root of the worktree that holds `cwd`. */
export const topOf = (cwd) => resolve(gitOut(cwd, 'rev-parse', '--show-toplevel').trim());

/** `<the worktree's own git dir>/heraklios`: never committed, never pushed, untouched by a scratch cleanup. */
export const stateDir = (cwd) => join(gitOut(cwd, 'rev-parse', '--absolute-git-dir').trim(), 'heraklios');

export const sha = (bytes) => createHash('sha256').update(bytes).digest('hex');
const hashOf = (path) => (existsSync(path) ? sha(readFileSync(path)) : null);
const recordFile = (dir) => join(dir, 'mutant.json');
export const backupFile = (dir) => join(dir, 'mutant.bak');

/** The record in `dir`, or null. One that cannot be read still counts as a mutant. */
export function readMutant(dir) {
  if (!existsSync(recordFile(dir))) return null;
  try {
    return JSON.parse(readFileSync(recordFile(dir), 'utf8'));
  } catch {
    return { file: `(unreadable ${recordFile(dir)})`, name: '?', unreadable: true };
  }
}

/** Writes the record whole or not at all; `create` fails (EEXIST) when one is there. */
function writeRecord(dir, record, create = false) {
  const tmp = `${recordFile(dir)}.${process.pid}.tmp`;
  writeFileSync(tmp, `${JSON.stringify(record, null, 2)}\n`);
  if (!create) return renameSync(tmp, recordFile(dir));
  try {
    linkSync(tmp, recordFile(dir));
  } finally {
    rmSync(tmp, { force: true });
  }
}

/** Whether `pid` runs on this computer (EPERM means it does). */
export function pidAlive(pid) {
  if (!Number.isInteger(pid) || pid <= 0) return false;
  try {
    process.kill(pid, 0);
    return true;
  } catch (e) {
    return e.code === 'EPERM';
  }
}

const statusOf = (top, rel) => gitOut(top, '--literal-pathspecs', 'status', '--porcelain', '--untracked-files=all', '--', rel).trim();

function isTracked(top, rel) {
  try {
    gitOut(top, '--literal-pathspecs', 'ls-files', '--error-unmatch', '--', rel);
    return true;
  } catch {
    return false;
  }
}

/**
 * Everything B7 checks before anything is written. `{error}` (nothing changed)
 * or the context `applyMutant` and `restoreNow` take.
 */
export function prepareMutant(cwd, { file, find, replace, name = 'mutant' }, who = 'unknown') {
  const bad = checkArgs({ file, find, replace });
  if (bad) return { error: bad };
  const top = topOf(cwd);
  const dir = stateDir(cwd);
  const held = readMutant(dir);
  if (held) return { error: `mutant ${held.name} is already applied in ${held.file}; ${RESTORE_COMMAND}` };
  const rel = relative(top, resolve(cwd, file)).split(sep).join('/');
  if (rel.startsWith('..') || isAbsolute(rel)) return { error: `${file} is outside ${top}` };
  const abs = join(top, rel);
  if (!existsSync(abs) || !isTracked(top, rel)) return { error: `${rel} is untracked or missing: only a tracked file can be mutated` };
  if (statusOf(top, rel)) return { error: `${rel} is modified: commit or restore it first` };
  const original = readFileSync(abs);
  const mutated = replaceOnce(original, find, replace);
  if (mutated.error) return { error: mutated.error };
  const record = {
    file: rel, name, find, replace,
    origHash: sha(original), mutantHash: sha(mutated.buf),
    pid: process.pid, whoami: who, startedAt: new Date().toISOString(), phase: 'applied',
  };
  return { top, dir, abs, original, mutated: mutated.buf, record };
}

/** Backup, then record (the lock), and only then the mutant; checks that the file changed. */
export function applyMutant(ctx, writeMutant = writeFileSync) {
  mkdirSync(ctx.dir, { recursive: true });
  if (!readMutant(ctx.dir)) writeFileSync(backupFile(ctx.dir), ctx.original);
  writeRecord(ctx.dir, ctx.record, true);
  writeMutant(ctx.abs, ctx.mutated);
  if (hashOf(ctx.abs) !== ctx.record.mutantHash) throw new Error(`the mutant was not written to ${ctx.record.file}`);
}

/**
 * Restores by copy from the backup and checks the hash and git status; only
 * then are record and backup deleted. `{ok:true}` or `{ok:false, why}`. A run
 * (a context with its own record) never touches another run's mutant.
 */
export function restoreNow(ctx, writeOriginal = writeFileSync) {
  const record = readMutant(ctx.dir);
  if (!record || (ctx.record && (record.pid !== ctx.record.pid || record.startedAt !== ctx.record.startedAt))) return { ok: true };
  try {
    const backup = readFileSync(backupFile(ctx.dir));
    if (sha(backup) !== record.origHash) return { ok: false, why: 'the backup does not hash to the recorded original' };
    writeRecord(ctx.dir, { ...record, phase: 'restoring' });
    const abs = join(ctx.top, record.file);
    writeOriginal(abs, backup);
    if (hashOf(abs) !== record.origHash) return { ok: false, why: `${record.file} does not hash to the original after the copy` };
    const dirty = statusOf(ctx.top, record.file);
    if (dirty) return { ok: false, why: `git status still shows ${dirty}` };
    rmSync(recordFile(ctx.dir), { force: true });
    rmSync(backupFile(ctx.dir), { force: true });
    return { ok: true };
  } catch (e) {
    return { ok: false, why: e.message };
  }
}

/** Removes record and backup without touching the file (it already is the original). */
export function clearMutant(dir) {
  rmSync(recordFile(dir), { force: true });
  rmSync(backupFile(dir), { force: true });
}

/** The hashes `restoreAction` decides from. */
export function restoreState(top, dir, record) {
  return {
    backupHash: hashOf(backupFile(dir)),
    origHash: record.origHash,
    mutantHash: record.mutantHash,
    fileHash: record.unreadable ? null : hashOf(join(top, record.file)),
    phase: record.phase,
    pidAlive: pidAlive(record.pid),
  };
}

/** The diff from the backup to the file as it is now ('' when either is missing). */
export function diffAgainstBackup(top, dir, record) {
  if (record.unreadable || !existsSync(backupFile(dir))) return '';
  return spawnSync('git', ['diff', '--no-index', '--', backupFile(dir), join(top, record.file)], { cwd: top, encoding: 'utf8' }).stdout ?? '';
}

/**
 * Restores on each signal this system has, then exits 1. SIGKILL and a memory
 * kill run no handler: only the record covers those.
 */
export function hookSignals(ctx, { on = (s, h) => process.on(s, h), exit = (c) => process.exit(c), stop = () => {} } = {}) {
  const signals = ['SIGINT', 'SIGTERM', 'SIGHUP', 'SIGBREAK'].filter((s) => s in constants.signals);
  for (const s of signals) {
    on(s, () => {
      stop();
      const r = restoreNow(ctx);
      if (!r.ok) console.error(`restore failed: ${r.why}. ${RESTORE_COMMAND}`);
      exit(r.ok ? 1 : 4);
    });
  }
  return signals;
}

/** Runs the suite command in `cwd`; resolves `{code, signal, output}` (stdout and stderr together). */
export function runSuite(cwd, command, onChild = () => {}) {
  return new Promise((done) => {
    const child = spawn(command, { cwd, shell: true, stdio: ['ignore', 'pipe', 'pipe'] });
    onChild(child);
    const chunks = { stdout: [], stderr: [] };
    child.stdout.on('data', (c) => chunks.stdout.push(c));
    child.stderr.on('data', (c) => chunks.stderr.push(c));
    const text = () => `${Buffer.concat(chunks.stdout)}${Buffer.concat(chunks.stderr)}`;
    child.on('error', (e) => done({ code: null, signal: e.message, output: text() }));
    child.on('close', (code, signal) => done({ code, signal, output: text() }));
  });
}

/** `{file, name, since}` of the mutant in the worktree at `path`, or null (also on any error). */
export function mutantSummary(path) {
  try {
    const r = readMutant(stateDir(path));
    return r && { file: r.file, name: r.name, since: r.startedAt ?? null };
  } catch {
    return null;
  }
}

/** A text naming each mutant left in these worktrees and its restore command, or null. */
export function mutantProblem(paths) {
  const found = [];
  for (const path of paths.filter(Boolean)) {
    const m = mutantSummary(path);
    if (m) found.push(`mutant ${m.name} is left in ${m.file} (${path}). Restore it there with \`${RESTORE_COMMAND}\`, then run again.`);
  }
  return found.length ? found.join('\n') : null;
}
