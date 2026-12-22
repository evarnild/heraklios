// The git/fs half of the verify record (§128 B1, B3): what the worktree holds,
// the node_modules marker, and verify-runs.jsonl under the worktree's git dir.
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { gitOut, sha } from './mutant-io.mjs';

export const KEEP = 20;
const runsFile = (dir) => join(dir, 'verify-runs.jsonl');

/** `{top, head, tree, dirty}` of the worktree at `cwd`; `dirty` holds the porcelain lines. */
export function gitFacts(cwd) {
  const [top, head, tree] = gitOut(cwd, 'rev-parse', '--show-toplevel', 'HEAD', 'HEAD^{tree}').split(/\r?\n/);
  const dirty = gitOut(cwd, 'status', '--porcelain', '--untracked-files=all').split(/\r?\n/).filter(Boolean);
  return { top: resolve(top), head, tree, dirty };
}

/** A hash of the dirty state: the diff against HEAD and the untracked list. */
export function dirtyHash(top) {
  return sha(`${gitOut(top, 'diff', 'HEAD', '--binary')}\n${gitOut(top, 'ls-files', '--others', '--exclude-standard')}`);
}

/** A hash of npm's hidden lockfile, rewritten by every install; null when missing. */
export function modulesHash(top) {
  const file = join(top, 'node_modules', '.package-lock.json');
  return existsSync(file) ? sha(readFileSync(file)) : null;
}

const lines = (dir) => (existsSync(runsFile(dir)) ? readFileSync(runsFile(dir), 'utf8').split(/\r?\n/).filter(Boolean) : []);

/** The records, oldest first; a line that does not parse is skipped. */
export function readRecords(dir) {
  return lines(dir).flatMap((l) => {
    try {
      return [JSON.parse(l)];
    } catch {
      return [];
    }
  });
}

/** Appends one record, keeping the last 20, by writing a new file and renaming it. */
export function appendRecord(dir, record) {
  mkdirSync(dir, { recursive: true });
  const tmp = `${runsFile(dir)}.${process.pid}.tmp`;
  writeFileSync(tmp, `${[...lines(dir), JSON.stringify(record)].slice(-KEEP).join('\n')}\n`);
  renameSync(tmp, runsFile(dir));
}
