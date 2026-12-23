// The git/fs half of parallel sessions (§27), shared by spawn-intent.mjs,
// sessions.mjs and session-event.mjs. Logic that can be tested without a
// repository lives in session-lib.mjs.
import { execFileSync } from 'node:child_process';
import { appendFileSync, existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { parseBranch, parseMetadata } from './intent-check-lib.mjs';
import { blockerState, parseBlockers } from './blockers-lib.mjs';
import { EVENT_LOG, parseEvents } from './session-lib.mjs';

/** Runs git in `cwd` and returns trimmed stdout. Throws on a non-zero exit. */
export function git(cwd, ...args) {
  return execFileSync('git', args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
}

/** The shared log: one file in the git common dir, reachable from every worktree. */
export function eventLogPath(cwd) {
  return join(resolve(cwd, git(cwd, 'rev-parse', '--path-format=absolute', '--git-common-dir')), EVENT_LOG);
}

/** Every event in the shared log, oldest first; none when the log does not exist yet. */
export function readEvents(cwd) {
  const logFile = eventLogPath(cwd);
  return existsSync(logFile) ? parseEvents(readFileSync(logFile, 'utf8')) : [];
}

/** The main checkout: the first entry `git worktree list` reports. */
export function mainCheckout(cwd) {
  const first = git(cwd, 'worktree', 'list', '--porcelain').split(/\r?\n/)[0];
  return first.slice('worktree '.length);
}

/** Facts about the worktree containing `cwd`: its root, branch and intent id. */
export function describeWorktree(cwd) {
  const worktree = git(cwd, 'rev-parse', '--show-toplevel');
  const branch = git(cwd, 'rev-parse', '--abbrev-ref', 'HEAD');
  const parsed = parseBranch(branch);
  return { worktree, branch: branch === 'HEAD' ? null : branch, id: parsed?.id ?? null };
}

/** Appends one event. `fields` must carry at least `event`; worktree facts are filled in from `cwd`. */
export function appendEvent(cwd, fields) {
  const record = { ts: new Date().toISOString().replace(/\.\d{3}Z$/, 'Z'), ...describeWorktree(cwd), ...fields };
  appendFileSync(eventLogPath(cwd), `${JSON.stringify(record)}\n`);
}

/** `intents/<id>-*` under `root`, or null. */
export function findIntentDir(root, id) {
  const base = join(root, 'intents');
  if (!existsSync(base)) return null;
  const dir = readdirSync(base).find((d) => d.startsWith(`${id}-`));
  return dir ? `intents/${dir}` : null;
}

/** Intent folder names (`47-slug`) in `ref`'s intents/ directory; none when the ref or folder is missing. */
export function intentDirsAt(root, ref) {
  try {
    return git(root, 'ls-tree', '--name-only', `${ref}:intents`).split(/\r?\n/).filter((d) => /^\d+-/.test(d));
  } catch {
    return [];
  }
}

/** Short names of the remote-tracking intent branches (`feat/90-y`, `origin/` stripped). */
export function remoteIntentBranches(root) {
  let out;
  try {
    out = git(root, 'for-each-ref', '--format=%(refname:short)', 'refs/remotes/origin');
  } catch {
    return [];
  }
  return out.split(/\r?\n/).filter((r) => r.startsWith('origin/')).map((r) => r.slice('origin/'.length)).filter((b) => parseBranch(b));
}

/**
 * Every intent id in use (§47, §111 B2): the folders on main, on every local
 * branch and on disk here, and with `remote` also on `origin/main` and every
 * remote intent branch. Counts a folder whatever its status.
 */
export function nextIdSources(root, { remote = false } = {}) {
  let local = [];
  try {
    local = git(root, 'for-each-ref', '--format=%(refname:short)', 'refs/heads').split(/\r?\n/).filter(Boolean);
  } catch {
    // no refs yet
  }
  const refs = new Set(['main', ...local]);
  if (remote) {
    refs.add('origin/main');
    for (const b of remoteIntentBranches(root)) refs.add(`origin/${b}`);
  }
  const ids = new Set();
  for (const ref of refs) for (const dir of intentDirsAt(root, ref)) ids.add(dir.slice(0, dir.indexOf('-')));
  const onDisk = join(root, 'intents');
  if (existsSync(onDisk)) {
    for (const dir of readdirSync(onDisk)) if (/^[0-9]+-/.test(dir)) ids.add(dir.slice(0, dir.indexOf('-')));
  }
  return [...ids];
}

/**
 * Intent `id` read from git rather than a working tree: from the first local
 * branch whose name carries that id. This is where an intent lives after
 * spawn has carried its uncommitted folder into the worktree.
 */
export function readIntentMetadataFromBranch(root, id) {
  const branches = git(root, 'for-each-ref', '--format=%(refname:short)', 'refs/heads')
    .split(/\r?\n/)
    .filter((b) => parseBranch(b)?.id === String(id));
  if (branches.length > 1) {
    // Picking one by ref order would spawn whichever sorts first.
    throw new Error(`§${id} is on more than one branch (${branches.join(', ')}). Delete or rename all but one.`);
  }
  const [branch] = branches;
  if (!branch) return null;
  let dirs;
  try {
    dirs = git(root, 'ls-tree', '--name-only', `${branch}:intents`).split(/\r?\n/);
  } catch {
    return null;
  }
  const name = dirs.find((d) => d.startsWith(`${id}-`));
  if (!name) return null;
  const dir = `intents/${name}`;
  try {
    return { dir, metadata: parseMetadata(git(root, 'show', `${branch}:${dir}/metadata.yml`)), branch };
  } catch {
    return null;
  }
}

/** Parsed `metadata.yml` of intent `id` as it stands in the worktree at `root`, or null. */
export function readIntentMetadata(root, id) {
  const dir = findIntentDir(root, id);
  const file = dir && join(root, dir, 'metadata.yml');
  return file && existsSync(file) ? { dir, metadata: parseMetadata(readFileSync(file, 'utf8')) } : null;
}

/**
 * The state of intent `id`'s `blocked_by` items, read from main (never from the
 * intent's own branch). Returns `{ blockers: [{id, reason, state}], problems }`;
 * state is 'cleared' (main has a non-empty merged:), 'open', or 'unknown' (no
 * intent with that id on main, on a local branch or in the checkout at `root`).
 */
export function readBlockers(root, id, metadata) {
  const parsed = parseBlockers(metadata, id);
  const mainMetaOf = (blockerId) => {
    try {
      const dirs = git(root, 'ls-tree', '--name-only', 'main:intents').split(/\r?\n/);
      const dir = dirs.find((d) => d.startsWith(`${blockerId}-`));
      return dir ? parseMetadata(git(root, 'show', `main:intents/${dir}/metadata.yml`)) : null;
    } catch {
      return null;
    }
  };
  const exists = (blockerId) => {
    try {
      return findIntentDir(root, blockerId) !== null || readIntentMetadataFromBranch(root, blockerId) !== null;
    } catch {
      return true; // on more than one branch: it exists
    }
  };
  const blockers = parsed.items.map((b) => ({ ...b, state: blockerState(b.id, mainMetaOf, exists) }));
  return { blockers, problems: parsed.problems };
}

/** Runs `fn(path)` with `text` in a temporary file (messages go by -F, never by stdin: the §35 slip). */
export function withMessageFile(text, fn) {
  const dir = mkdtempSync(join(tmpdir(), 'ship-msg-'));
  const file = join(dir, 'message.txt');
  writeFileSync(file, text);
  try {
    return fn(file);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

/** Commits exactly `paths` (pathspec form: anything else staged by another session stays out). */
export function commitPaths(cwd, paths, message) {
  git(cwd, 'add', '--', ...paths);
  withMessageFile(message, (file) => git(cwd, 'commit', '-q', '-F', file, '--', ...paths));
  return git(cwd, 'rev-parse', '--short', 'HEAD');
}
