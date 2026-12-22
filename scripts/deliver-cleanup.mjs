// Deliver's remove step (moved out of deliver.mjs, which is at its size limit)
// and §112 B17: the intent's remote branch. After the local branch is deleted
// the remote one is deleted too, but only once its tip is contained in main,
// so nothing is lost; the start stops when the other computer pushed to it.
// The decisions are deliver-lib.mjs's (remoteStartVerdict, remoteRemoveVerdict).
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { runPushBranch } from './branch-copy-io.mjs';
import { removeEvidence } from './deliver-evidence.mjs';
import { branchDeleteRefusal, branchPushVerdict, remoteRemoveVerdict, remoteStartVerdict } from './deliver-lib.mjs';
import { git } from './session-io.mjs';
import { parseWorktreeList, pathKey, worktreePathFor } from './session-lib.mjs';
import { PROMPT_FREE_ENV } from './push-branch-lib.mjs';

const SPAWN = join(dirname(fileURLToPath(import.meta.url)), 'spawn-intent.mjs');

export class Stop extends Error {
  constructor(step, message) {
    super(message);
    this.step = step;
  }
}

export const gitOk = (cwd, ...args) => {
  try {
    git(cwd, ...args);
    return true;
  } catch {
    return false;
  }
};
export const errText = (e) => (e.stderr?.toString().trim() || e.stdout?.toString().trim() || e.message).trim();

export function worktreeRowOf(root, branch) {
  return parseWorktreeList(git(root, 'worktree', 'list', '--porcelain')).find(
    (w) => w.branch === branch && pathKey(w.path) !== pathKey(root),
  );
}

/**
 * The worktree folder, when it is still on disk although git has removed or
 * never lists the worktree: removal unregistered it but something (a session,
 * an editor) held the folder open. Looked up by the path spawn creates, so it
 * is found whether or not the branch still exists. Call it only after a
 * registered worktree has been removed (a failed removal returns earlier).
 */
export function leftoverFolder(root, id, loc) {
  const path = worktreePathFor(root, id, loc.metadata.slug);
  return existsSync(path) ? path : null;
}

const folderLeft = (path, id) => `${path} is still on disk (something held it open); delete it by hand, then run: npm run deliver -- ${id} --cleanup`;

const remoteTip = (root, b) => (gitOk(root, 'rev-parse', '--verify', '-q', `refs/remotes/origin/${b}`) ? git(root, 'rev-parse', `refs/remotes/origin/${b}`) : null);

/** B17 start: a Stop text when origin's copy of the branch has commits the local one lacks, else null. Uses origin as last fetched. */
export function remoteStartProblem(root, loc) {
  if (!loc.branchExists) return null;
  const remoteExists = remoteTip(root, loc.branch) !== null;
  const remoteInLocal = !remoteExists || gitOk(root, 'merge-base', '--is-ancestor', `origin/${loc.branch}`, loc.branch);
  return remoteStartVerdict({ branch: loc.branch, remoteExists, remoteInLocal });
}

/** How many commits origin/<b> (as last fetched) lacks of <b>, when a push would send them; else 0. */
function aheadOfOrigin(root, loc) {
  const b = loc.branch;
  if (!loc.branchExists || !gitOk(root, 'rev-parse', '--verify', '-q', `refs/heads/${b}`)) return 0;
  const remote = remoteTip(root, b);
  if (remote === null || !gitOk(root, 'merge-base', '--is-ancestor', remote, `refs/heads/${b}`)) return 0;
  return Number(git(root, 'rev-list', '--count', `${remote}..refs/heads/${b}`));
}

/**
 * §127 G4 dry run: what would be pushed, or null. `pending` says the run
 * records the live check first, which is itself a commit to push.
 */
export function branchPushDryNote(root, loc, pending) {
  const b = loc.branch;
  if (!loc.branchExists || remoteTip(root, b) === null) return null;
  const ahead = aheadOfOrigin(root, loc);
  const would = `would push ${b} to origin/${b} (push-branch)`;
  if (ahead) return `${would} (${ahead} commit${ahead === 1 ? '' : 's'} origin/${b} lacks)`;
  return pending ? `${would} after recording the live check` : null;
}

/**
 * §127 G1: pushes <b> through push-branch when origin/<b> exists and is a strict
 * ancestor of <b> (the live-check commit, or any other unpushed commit of the
 * intent), so that `git branch -d`, which compares with the upstream, is not
 * refused for it. A branch origin does not have is never pushed. Returns null
 * when there is nothing to push, else push-branch's `{ status, output }`.
 */
export function pushBranchIfBehind(root, loc) {
  if (!aheadOfOrigin(root, loc)) return null;
  const r = runPushBranch(root, String(loc.metadata.id));
  return { status: r.status, output: `${r.stdout ?? ''}${r.stderr ?? ''}` };
}

/** B17 dry run: what the remove step would do about origin/<b> (as last fetched). */
export function remoteDryNote(root, loc) {
  return remoteTip(root, loc.branch) ? `would delete origin/${loc.branch}` : `no origin/${loc.branch} (as last fetched)`;
}

/** B17 remove: fetch once more, then delete origin/<b> only if its tip is in main. Never forced. Returns `{ text, left }`. */
function removeRemoteBranch(root, b) {
  if (!gitOk(root, 'remote', 'get-url', 'origin')) return { text: null, left: null };
  const env = { ...process.env, ...PROMPT_FREE_ENV };
  const run = (...args) => spawnSync('git', args, { cwd: root, env, encoding: 'utf8', timeout: 60_000 });
  // F12 (§112 review): a push from the other computer landing between this fetch and the
  // delete below would be deleted unchecked. Closing that needs a leased delete
  // (`--force-with-lease`), which the rule "never forced" does not allow, and the window is
  // the time between this fetch and the push (about one round trip to origin) on a branch
  // whose work is already merged; so it is recorded, not closed.
  const fetched = run('fetch', '-q', '--prune', 'origin').status === 0;
  const remoteExists = fetched && remoteTip(root, b) !== null;
  const remoteInMain = remoteExists && gitOk(root, 'merge-base', '--is-ancestor', `origin/${b}`, 'main');
  const pushOk = remoteExists && remoteInMain && run('push', 'origin', '--delete', b).status === 0;
  return remoteRemoveVerdict({ branch: b, fetched, remoteExists, remoteInMain, pushOk });
}

/**
 * §127 G3: push what origin/<b> lacks, then `git branch -d` and B17's remote
 * delete, appending to `parts`. A failed push keeps both branches and returns
 * before `-d`. It pushes only a branch already in main: `-d` accepts a branch
 * merged into its upstream, so pushing an unmerged one (`--cleanup`) would
 * delete what git refuses today. Returns what is left for the owner, or null.
 */
function removeBranches(root, id, loc, parts) {
  const b = loc.branch;
  const inMain = gitOk(root, 'merge-base', '--is-ancestor', `refs/heads/${b}`, 'main');
  const pushed = inMain ? pushBranchIfBehind(root, loc) : null;
  if (pushed) {
    const v = branchPushVerdict({ ...pushed, branch: b, id, at: 'remove' });
    parts.push(v.text);
    if (v.kind === 'left') return v.left;
  }
  if (loc.branchExists && gitOk(root, 'show-ref', '--verify', '--quiet', `refs/heads/${b}`)) {
    try {
      git(root, 'branch', '-d', b);
    } catch (e) {
      throw new Stop('remove', branchDeleteRefusal({ branch: b, id, gitText: errText(e) }));
    }
    parts.push(`deleted branch ${b}`);
  }
  const remote = removeRemoteBranch(root, b);
  if (remote.text) parts.push(remote.text);
  return remote.left;
}

/** Step 7. Returns report text and what, if anything, is left for the owner. */
export function cleanup(root, id, loc) {
  const parts = [];
  const wt = loc.branchExists ? worktreeRowOf(root, loc.branch) : undefined;
  if (wt) {
    const r = spawnSync(process.execPath, [SPAWN, String(id), '--remove'], { cwd: root, encoding: 'utf8' });
    if (r.status !== 0) {
      const why = (r.stderr || r.stdout || '').trim();
      return { text: `could not remove ${wt.path}: ${why}`, left: `exit any session or program using ${wt.path}, then run: npm run deliver -- ${id} --cleanup` };
    }
    parts.push(`removed worktree ${wt.path}`);
  }
  const branchLeft = removeBranches(root, id, loc, parts);
  const ev = removeEvidence(root, id);
  if (ev.text) parts.push(ev.text);
  const text = parts.join('; ') || 'worktree and branch already gone';
  const folder = (wt && existsSync(wt.path) ? wt.path : null) ?? leftoverFolder(root, id, loc);
  return { text, left: [folder ? folderLeft(folder, id) : null, branchLeft, ev.left].filter(Boolean).join('; ') || null };
}
