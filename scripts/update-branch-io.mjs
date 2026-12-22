// The git half of `npm run update-branch` (§123): reads one intent's facts,
// performs the merge of main into its branch, and tells the delivery whether a
// merge commit is a clean update. The decisions are update-branch-lib.mjs and
// the CLI is update-branch.mjs. This file never resets, rebases, pushes or
// forces: its only writes are `git merge --no-ff --no-commit main`, a commit
// of that merge once verify is green, and `git merge --abort` when it is not.
// The merged side is always the literal `main`.
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describeBranch, intentRefs, verdictFor } from './branch-copy-io.mjs';
import { whoami } from './maintainers-io.mjs';
import { git, readEvents, readIntentMetadataFromBranch } from './session-io.mjs';
import { branchFor, latestEventByWorktree, parseWorktreeList, pathKey, sessionState, worktreePathFor } from './session-lib.mjs';
import { mergeVerdict, parseMergeTree, updateDecision, updateMessage } from './update-branch-lib.mjs';

/** A live session holds the worktree in these states (`started` too: it can prompt at any moment). */
const HOLDING = new Set(['working', 'idle', 'needs you', 'started']);
/** Operations in progress, by the file or folder git keeps for each (B2.2). */
const OPERATIONS = ['MERGE_HEAD', 'rebase-merge', 'rebase-apply', 'CHERRY_PICK_HEAD', 'REVERT_HEAD'];
/** The operation named by the file git keeps: merge, rebase, cherry-pick or revert. */
const operationName = (file) => file.replace(/_HEAD$/, '').replace(/-.*$/, '').replace('_', '-').toLowerCase();

/** `{ code, stdout, stderr }` of one git run; never throws. */
export function run(cwd, ...args) {
  const r = spawnSync('git', args, { cwd, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  return { code: r.error ? 128 : r.status, stdout: (r.stdout ?? '').trim(), stderr: (r.stderr ?? '').trim() };
}

/** Runs `fn(path)` with `text` in a temporary file (messages go by -F, never by stdin). */
function withMessageFile(text, fn) {
  const dir = mkdtempSync(join(tmpdir(), 'update-msg-'));
  const file = join(dir, 'message.txt');
  writeFileSync(file, text);
  try {
    return fn(file);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

const gitPath = (wt, name) => run(wt, 'rev-parse', '--path-format=absolute', '--git-path', name).stdout;

/** The operation in progress in worktree `wt` (merge, rebase and so on), and the subject of a merge's MERGE_MSG. */
function operationOf(wt) {
  for (const file of OPERATIONS) {
    const p = gitPath(wt, file);
    if (!p || !existsSync(p)) continue;
    const name = operationName(file);
    const msg = name === 'merge' && existsSync(gitPath(wt, 'MERGE_MSG')) ? readFileSync(gitPath(wt, 'MERGE_MSG'), 'utf8').split(/\r?\n/)[0] : '';
    return { name, subject: msg };
  }
  return null;
}

/** The worktree of the intent: the one on its branch, else the one at its spawn path (then it is on the wrong branch). */
function findWorktree(root, id, found) {
  const list = parseWorktreeList(run(root, 'worktree', 'list', '--porcelain').stdout);
  const onBranch = list.find((w) => w.branch === found.branch);
  if (onBranch) return { path: onBranch.path, branch: onBranch.branch };
  const at = pathKey(worktreePathFor(root, id, found.metadata.slug));
  const wrong = list.find((w) => pathKey(w.path) === at);
  return wrong ? { path: wrong.path, branch: wrong.branch } : null;
}

/** B2.7's input: `git merge-tree --write-tree --name-only --no-messages <branch> main`. */
function mergeTreeOf(root, a, b) {
  const r = run(root, 'merge-tree', '--write-tree', '--name-only', '--no-messages', a, b);
  return parseMergeTree(r.stdout, r.code);
}

/**
 * Every fact `updateDecision` needs for intent `id`. `noMergeCheck` skips B2.7
 * (the orchestrator's poll, G2). Returns `{ refused }` when the intent has no
 * branch here, else `{ facts, wt, found }`.
 */
export function readFacts(root, id, { noMergeCheck = false } = {}) {
  const found = readIntentMetadataFromBranch(root, id);
  if (!found) return { refused: `there is no local branch for \u00a7${id}` };
  const branch = branchFor(found.metadata);
  const who = whoami(root);
  const me = who.ok ? who.who : null;
  const seen = describeBranch(root, id, intentRefs(root).get(id), { me });
  const verdict = verdictFor(id, seen, me);
  const wt = findWorktree(root, id, found);
  const facts = {
    id, branch, whoamiOk: who.ok, whoamiError: who.ok ? null : who.error, holderState: verdict.state, holder: verdict.holder,
    hasWorktree: Boolean(wt), worktreeBranch: wt?.branch ?? null, originNote: seen?.pick?.note ?? null,
    dirty: false, operation: null, leftoverUpdate: false, sessionHeld: false, behind: 0, ahead: 0, priorMerge: false, merge: null,
  };
  if (wt) {
    const op = operationOf(wt.path);
    // An operation in progress stages changes of its own: it is reported as the operation, not as a dirty tree.
    facts.dirty = !op && Boolean(run(wt.path, 'status', '--porcelain', '--untracked-files=no').stdout);
    facts.operation = op?.name ?? null;
    facts.leftoverUpdate = op?.name === 'merge' && op.subject.startsWith(`\u00a7${id}: update from main (`);
    const latest = latestEventByWorktree(readEvents(root)).get(pathKey(wt.path));
    facts.sessionHeld = HOLDING.has(sessionState(latest).state);
  }
  const [behind, ahead] = run(root, 'rev-list', '--left-right', '--count', `main...${branch}`).stdout.split(/\s+/).map(Number);
  Object.assign(facts, { behind: behind || 0, ahead: ahead || 0 });
  facts.priorMerge = Boolean(run(root, 'log', 'main', '--merges', '--format=%h', `--grep=^Merge \u00a7${id}:`).stdout);
  return { facts, wt, found, noMergeCheck };
}

/** B2.7 once the cheap checks pass: attaches the merge-tree result to the facts (not for a leftover merge, which is aborted first). */
function withMergeCheck(root, facts) {
  const early = updateDecision({ ...facts, merge: { conflict: false, paths: [] } });
  if (early.result !== 'would update') return early;
  const m = mergeTreeOf(root, facts.branch, 'main');
  facts.merge = { conflict: m.conflict, paths: m.paths, tree: m.tree };
  return updateDecision(facts);
}

/** `--check` and the inbox: the decision, writing no ref, index or file (merge-tree only writes objects). */
export function updateCheck(root, id, opts = {}) {
  const read = readFacts(root, id, opts);
  if (read.refused) return { result: 'refused', reason: read.refused };
  const { facts } = read;
  if (opts.noMergeCheck) return updateDecision(facts);
  return withMergeCheck(root, facts);
}

/** B11: the main commits since the merge base that touched the conflicted paths. */
export function mainCommitsTouching(root, branch, paths) {
  const base = run(root, 'merge-base', 'main', branch).stdout;
  if (!base || !paths.length) return [];
  const out = run(root, 'log', '--format=%H%x09%s', `${base}..main`, '--', ...paths).stdout;
  return out.split(/\r?\n/).filter(Boolean).map((l) => {
    const [hash, ...s] = l.split('\t');
    return { hash, subject: s.join('\t') };
  });
}

const shell = (command, cwd) => spawnSync(command, { cwd, shell: true, encoding: 'utf8', maxBuffer: 256 * 1024 * 1024 });
const tail25 = (r) => `${r.stdout ?? ''}${r.stderr ?? ''}`.trim().split(/\r?\n/).slice(-25).join('\n');

/** `npm ci` in the worktree (seam HERAKLIOS_UPDATE_NPM_CI). */
function npmCi(wt) {
  return shell(process.env.HERAKLIOS_UPDATE_NPM_CI || 'npm ci --no-audit --no-fund', wt);
}

/** B6: aborts the merge in `wt`, then `npm ci` again when it ran (the lock the abort restored). Returns an error text or ''. */
function abortMerge(wt, ranCi) {
  run(wt, 'merge', '--abort');
  if (!ranCi) return '';
  const again = npmCi(wt);
  return again.status === 0 ? '' : `\nnpm ci after the abort failed too; run npm ci in ${wt}:\n${tail25(again)}`;
}

/** B9: aborts a left-over update merge (with `npm ci` when its lock file differed). */
function abortLeftover(wt) {
  const lockChanged = Boolean(run(wt, 'diff', '--name-only', 'HEAD', 'MERGE_HEAD', '--', 'package-lock.json').stdout);
  return abortMerge(wt, lockChanged);
}

/** Steps 1-5 of B3-B5 on a worktree whose merge is cleared to start; returns the result. */
function mergeVerifyCommit(root, { facts, wt, tree, opts }) {
  const mainShort = run(root, 'rev-parse', '--short', 'main').stdout;
  const old = run(wt, 'rev-parse', 'HEAD').stdout;
  const count = Number(run(root, 'rev-list', '--count', `${facts.branch}..main`).stdout);
  const message = updateMessage({ id: facts.id, mainShort, run: opts.run, trailers: opts.trailers ?? [] });
  return withMessageFile(message, (file) => {
    const m = run(wt, 'merge', '--no-ff', '--no-commit', '-F', file, 'main');
    if (m.code !== 0) return { result: 'not clean', reason: `git merge failed: ${m.stderr || m.stdout}${abortMerge(wt, false)}` };
    if (run(wt, 'write-tree').stdout !== tree) return { result: 'not clean', reason: `the merge is not git's clean merge-tree result (a merge driver or hook changed it)${abortMerge(wt, false)}` };
    const lock = Boolean(run(wt, 'diff', '--cached', '--name-only', 'HEAD', '--', 'package-lock.json').stdout);
    if (lock) {
      const ci = npmCi(wt);
      if (ci.status !== 0) return { result: 'red', reason: `npm ci failed on the merged tree\n${tail25(ci)}${abortMerge(wt, true)}` };
    }
    const v = shell(process.env.HERAKLIOS_UPDATE_VERIFY || 'npm run verify', wt);
    if (v.status !== 0) return { result: 'red', reason: `verify failed on the merged tree\n${tail25(v)}${abortMerge(wt, lock)}` };
    const c = run(wt, 'commit', '-q', '-F', file);
    if (c.code !== 0) return { result: 'red', reason: `the merge commit failed: ${c.stderr}${abortMerge(wt, lock)}` };
    return { result: 'updated', old: old.slice(0, 7), new: run(wt, 'rev-parse', '--short', 'HEAD').stdout, mainShort, count };
  });
}

/**
 * The whole update (B3-B6, B9). Returns `{ result, ... }` as update-branch-lib's
 * `resultLine` prints it; `conflict` carries `paths` and `commits` (B11).
 */
export function runUpdate(root, id, opts = {}) {
  const read = readFacts(root, id);
  if (read.refused) return { result: 'refused', reason: read.refused };
  const { facts, wt } = read;
  const decision = withMergeCheck(root, facts);
  if (decision.result === 'conflict') return { ...decision, commits: mainCommitsTouching(root, facts.branch, decision.paths) };
  if (decision.result !== 'would update') return decision;
  if (decision.restart) {
    const leftover = abortLeftover(wt.path);
    if (leftover) return { result: 'red', reason: `could not clean up an earlier update${leftover}` };
  }
  return mergeVerifyCommit(root, { facts, wt: wt.path, tree: facts.merge.tree, opts });
}

/** Whether `git merge-tree --write-tree main <p2>` is clean with main's own tree. */
export function p2BringsNothing(root, p2, exec = run) {
  const m = exec(root, 'merge-tree', '--write-tree', '--no-messages', 'main', p2);
  if (m.code !== 0) return false;
  const main = exec(root, 'rev-parse', 'main^{tree}');
  return m.stdout === main.stdout; // a failed rev-parse prints nothing, never equal to a tree
}

/**
 * B14's git half: whether merge commit `hash` (with `parents`) on the branch's
 * first-parent line is a clean update from main. Returns `mergeVerdict`'s result.
 */
export function cleanUpdateMerge(root, hash, parents) {
  if (parents.length !== 2) return mergeVerdict({ parents, p2InMain: false, conflict: false, treeEqual: false });
  const [p1, p2] = parents;
  const p2InMain = run(root, 'merge-base', '--is-ancestor', p2, 'main').code === 0;
  // G1 (b), review F1 a: §113 B3 may have rebased this clone's unpushed main commits, so P2 is
  // no longer in main. P2 then brings nothing main lacks when merging it into main gives main's
  // own tree. Exact (a commit and its revert, or a whitespace-only change, differ); fails closed:
  // any git command that does not exit 0 reads as "brings something".
  const p2AddsNothing = !p2InMain && p2BringsNothing(root, p2);
  const r = run(root, 'merge-tree', '--write-tree', '--name-only', '--no-messages', p1, p2);
  let parsed = { conflict: true, tree: '' };
  try {
    parsed = parseMergeTree(r.stdout, r.code);
  } catch {
    // an unreadable result is not clean
  }
  const treeEqual = !parsed.conflict && parsed.tree === run(root, 'rev-parse', `${hash}^{tree}`).stdout;
  return mergeVerdict({ parents, p2InMain, p2AddsNothing, conflict: parsed.conflict, treeEqual });
}

/** Helper for the CLI: git's own version line. */
export const gitVersionText = () => git(process.cwd(), '--version');
