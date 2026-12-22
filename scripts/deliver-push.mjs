// §116 B14: the git half of `deliver --push` and `deliver --undo`. The
// decisions are deliver-batch-lib.mjs's. It pushes only through main-sync.mjs's
// one loop, and undoes by a revert commit: it rewrites nothing.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { BATCH_WAITS, batchOf, byHandUndo, clearPushedStops, pushPlan, rebaseAdvice, storyOf, undoneOnly, undoPlan, unfinishedOf } from './deliver-batch-lib.mjs';
import { cleanup, errText, gitOk, Stop, worktreeRowOf } from './deliver-cleanup.mjs';
import { commitMessage } from './deliver-lib.mjs';
import { fetchOrigin } from './branch-copy-io.mjs';
import { parseReviewHeader } from './autonomy-lib.mjs';
import { readOwed } from './inbox-lib.mjs';
import { commitsIn, historyOf, isAutoMerge, metaOnMain, originKnown, unpushed } from './main-story.mjs';
import { commitEdits, mergeOriginAndRecheck, pushWithRetry, recheckMain, runVerify } from './main-sync.mjs';
import { whoami } from './maintainers-io.mjs';
import { stampNow } from './maintainers-lib.mjs';
import { findIntentDir, git, readIntentMetadataFromBranch, withMessageFile } from './session-io.mjs';
import { branchFor, pathKey } from './session-lib.mjs';

const lines = (text) => text.split(/\r?\n/).filter(Boolean);

/** The auto-delivered ids waiting to be pushed (as origin was last fetched). */
export const waitingBatch = (root) => batchOf(unpushed(root));

const named = (ids) => ids.map((i) => `§${i}`).join(', ');

/** F1, F10: the stop while `others` are merged and unbooked. The undo is offered only where `--undo` takes it. */
function unbookedProblem(root, others) {
  if (!others.length) return null;
  const [first] = others;
  const undo = isAutoMerge(root, first) ? ` or undo it (undo §${first})` : '';
  return `${named(others)} is merged into main but not booked (a red verify?): finish it (/deliver ${first})${undo} first, or this push would publish it.`;
}

/** F9: without origin/main nothing can be said about what waits, so a delivery stops. */
export function requireOriginMain(root, { dryRun, auto }) {
  if (originKnown(root) || dryRun) return;
  const fetched = auto ? null : fetchOrigin(root); // G4: --auto does not fetch
  if (!originKnown(root)) throw new Stop('start', `origin/main is not known here, so what waits to be pushed cannot be read${fetched && !fetched.ok ? ` (git fetch failed: ${fetched.detail})` : ''}: run git fetch origin. Nothing was changed.`);
}

/**
 * What the waiting and the unbooked merges mean for a plain `deliver <id>`:
 * `problem` stops it (G2), `unbooked` stops it once main is brought up to date
 * (F1: its push would publish another change; a diverged main gets §113's stop
 * first, which names the same delivery), and
 * `holdPush` (A2) says it finishes an auto merge a red verify left unbooked
 * while a batch waits, so it verifies and books, and leaves the push to
 * "push main".
 */
export function startCheck(root, loc) {
  const id = String(loc.metadata.id);
  const waiting = unpushed(root);
  const [batch, open] = [batchOf(waiting), unfinishedOf(waiting)];
  if (batch.length && open.includes(id) && isAutoMerge(root, id)) return { problem: null, holdPush: true };
  const unbooked = batch.length ? null : unbookedProblem(root, open.filter((i) => i !== id));
  const problem = batch.length ? `${BATCH_WAITS} (${named(batch)}).` : undoneProblem(root, loc);
  return { problem, holdPush: false, unbooked };
}

/** A5: what stops `--auto` before anything is looked at: an undone branch, or another id's unbooked merge. */
export function autoStartProblem(root, loc) {
  return undoneProblem(root, loc) ?? unbookedProblem(root, unfinishedOf(unpushed(root)).filter((i) => i !== String(loc.metadata.id)));
}

/**
 * The command that keeps the work of `branch`, whose deliveries `merges`
 * (oldest first) were, or are being, undone by `revert`. A branch that already
 * holds the revert (an update from main) cannot be rebased: its own commits
 * are picked again onto main.
 */
function adviceFor(root, merges, revert, branch) {
  const [{ hash: oldest }] = merges;
  const base = git(root, 'rev-parse', '--short', git(root, 'merge-base', `${oldest}^1`, `${oldest}^2`));
  const where = worktreeRowOf(root, branch)?.path ?? null;
  if (!revert || !gitOk(root, 'merge-base', '--is-ancestor', revert, branch)) return rebaseAdvice({ base, branch, where });
  const delivered = (c) => merges.some((m) => gitOk(root, 'merge-base', '--is-ancestor', c, `${m.hash}^2`));
  const commits = lines(git(root, 'rev-list', '--reverse', '--no-merges', '--first-parent', `${base}..${branch}`))
    .filter((c) => delivered(c) || !gitOk(root, 'merge-base', '--is-ancestor', c, 'main'))
    .map((c) => git(root, 'rev-parse', '--short', c));
  return rebaseAdvice({ base, branch, where, commits });
}

/**
 * G1, F4, F5: why `loc`'s branch may not be delivered after an undo (plain or
 * `--auto`), or null. While the second parent of an undone merge is on the
 * branch's own first-parent line, a merge would bring back only what was
 * committed after it, whatever was added since. (Every branch rebased onto
 * `main` also holds that commit, through the merge, so plain ancestry cannot
 * tell them apart.)
 */
export function undoneProblem(root, loc) {
  const id = loc.metadata.id;
  if (!loc.branchExists) return null;
  const story = storyOf(historyOf(root), id);
  if (!story.undone || !story.group.length) return null;
  const own = lines(git(root, 'rev-list', '--first-parent', loc.branch, `^${story.group[0].hash}^1`));
  if (!story.group.some((m) => own.includes(git(root, 'rev-parse', `${m.hash}^2`)))) return null;
  return `§${id} was undone on main and its branch still holds the reverted commits. ${adviceFor(root, story.group, story.revert, loc.branch)}`;
}

/** Where it runs, who runs it, and a fresh origin. Returns this clone's person. */
function startChecks(root) {
  if (pathKey(git(process.cwd(), 'rev-parse', '--show-toplevel')) !== pathKey(root)) throw new Stop('start', `run from the main checkout (${root}), not from a worktree.`);
  const current = git(root, 'rev-parse', '--abbrev-ref', 'HEAD');
  if (current !== 'main') throw new Stop('start', `the main checkout is on "${current}", not main.`);
  const who = whoami(root);
  if (!who.ok) throw new Stop('start', who.error);
  if (!gitOk(root, 'remote', 'get-url', 'origin')) throw new Stop('start', 'main has no remote named origin.');
  const fetched = fetchOrigin(root);
  if (!fetched.ok) throw new Stop('start', `git fetch origin failed (nothing changed): ${fetched.detail}`);
  return who.who;
}

/** What the remove step needs about intent `id`, with a clean record on main. */
function locate(root, id) {
  const dir = findIntentDir(root, id);
  if (!dir) throw new Stop('start', `no intents/${id}-*/ on main.`);
  const dirty = git(root, 'status', '--porcelain', '--', dir);
  if (dirty) throw new Stop('start', `${dir} has uncommitted changes on main (another session's work?):\n${dirty}`);
  const metadata = metaOnMain(root, id);
  const onBranch = readIntentMetadataFromBranch(root, id);
  const branch = onBranch?.branch ?? branchFor({ type: metadata.type, id, slug: metadata.slug });
  return { dir, metadata, branch, branchExists: !!onBranch };
}

/** Refuses, before anything is written, a batch that may not go out. */
function checkBatch(root, batch, locs) {
  const open = unfinishedOf(unpushed(root));
  if (open.length) throw new Stop('start', `${open.map((i) => `§${i}`).join(', ')} is merged but not booked (a red verify?): finish it (/deliver) or undo it first. Nothing was pushed.`);
  const owedReads = batch.filter((id, i) => {
    const file = `main:${locs[i].dir}/review.md`; // the batch comes first in `locs`
    return gitOk(root, 'cat-file', '-e', file) && readOwed(git(root, 'show', file));
  });
  const plan = pushPlan({ batch, owedReads });
  if (!plan.ok) throw new Stop('start', plan.message);
}

/** G3: one record commit, before the push, so it goes out with the batch. */
function recordPushed(root, batch, locs, trailers) {
  const edits = locs.map((loc) => {
    const file = join(root, loc.dir, 'metadata.yml');
    const before = readFileSync(file, 'utf8');
    return { rel: `${loc.dir}/metadata.yml`, file, before, after: clearPushedStops(before) };
  }).filter((e) => e.after !== e.before);
  if (edits.length) commitEdits(root, edits, commitMessage(`${batch.map((i) => `§${i}`).join(', ')}: auto-delivered, pushed`, trailers));
}

/** F12: the ids still recorded `delivered, push pending` whose merge reached origin some other way (a hand `git push`). */
function stalePending(root, state) {
  if (!gitOk(root, 'grep', '-q', '-E', '^auto_stopped: delivered', 'main', '--', 'intents')) return [];
  const history = historyOf(root);
  return lines(git(root, 'grep', '-l', '-E', '^auto_stopped: delivered', 'main', '--', 'intents'))
    .map((path) => /intents\/(\d+)-[^/]*\/metadata\.yml$/.exec(path)?.[1])
    .filter((id) => id && !storyOf(state.commits, id).merges.length)
    .filter((id) => storyOf(history, id).live.some((m) => gitOk(root, 'merge-base', '--is-ancestor', m.hash, 'origin/main')));
}

/** Verifies main (after merging a moved origin/main), records what is pushed, and pushes. */
function sendMain(root, ids, locs, ctx, trailers, say) {
  // §113 F1: main is verified before every push, after origin's commits are merged in when it moved.
  if (Number(git(root, 'rev-list', '--count', 'main..origin/main')) > 0) {
    mergeOriginAndRecheck(root, ctx);
    say('done', 'verify', 'merged origin/main into main; verify is green on main');
  } else say('done', 'verify', recheckMain(root, ctx, null));
  recordPushed(root, ids, locs, trailers);
  say('done', 'push', pushWithRetry(root, ctx));
}

/** `deliver --push`: the maintainer's "push main". Returns what is left for them, or null. */
export function runPush(root, { trailers }, say) {
  startChecks(root);
  const state = unpushed(root);
  const [batch, undone, stale] = [batchOf(state), undoneOnly(state.commits), stalePending(root, state)];
  if (!batch.length && !undone.length && !stale.length) {
    say('n/a', 'push', 'nothing auto-delivered waits to be pushed; nothing was done');
    return null;
  }
  const ids = [...batch, ...stale];
  const locs = ids.map((id) => locate(root, id));
  checkBatch(root, batch, locs);
  say('note', 'batch', [ids.length ? named(ids) : null, undone.length ? `undone, with their reverts: ${named(undone)}` : null].filter(Boolean).join('; '));
  const ctx = { id: ids[0] ?? undone[0], stamp: stampNow(), trailers, loc: null, rerun: 'npm run deliver -- --push' };
  sendMain(root, ids, locs, ctx, trailers, say);
  const left = ids.map((id, i) => {
    const c = cleanup(root, id, locs[i]);
    say(c.left ? 'LEFT' : 'done', 'remove', `§${id}: ${c.text}`);
    return c.left;
  }).filter(Boolean);
  return left.join('; ') || null;
}

/** Puts the tree back after a revert that cannot be finished: only what the reverts staged. */
function abortRevert(root) {
  if (gitOk(root, 'revert', '--abort')) return;
  const staged = lines(git(root, 'diff', '--cached', '--name-only'));
  if (staged.length) git(root, 'restore', '--source=HEAD', '--staged', '--worktree', '--', ...staged);
}

/** Writes intent record `rel`; a revert may have removed its whole folder. */
function writeRecord(root, rel, text) {
  mkdirSync(dirname(join(root, rel)), { recursive: true });
  writeFileSync(join(root, rel), text);
  git(root, 'add', '--', rel);
}

/**
 * One `git revert --no-commit`. A conflict in one of `records` (`{rel, text}`:
 * the files the undo writes itself) is settled with its text; any other
 * conflict aborts, printing `byHand`, the whole undo by hand.
 */
function revertStep(root, args, { records, id, byHand }) {
  let failure = null;
  try {
    git(root, 'revert', '--no-commit', ...args);
  } catch (e) {
    failure = errText(e);
  }
  const conflicted = lines(git(root, 'diff', '--name-only', '--diff-filter=U'));
  const others = conflicted.filter((p) => !records.some((r) => r.rel === p));
  if (others.length || (failure && !conflicted.length)) {
    abortRevert(root);
    throw new Stop('undo', `the revert of §${id} ${others.length ? `conflicts in ${others.join(', ')}` : `failed: ${failure}`}. It was aborted; main is unchanged.\n${byHand}`);
  }
  for (const r of records.filter((x) => conflicted.includes(x.rel))) writeRecord(root, r.rel, r.text);
}

/** A1: `review.md` of `dir` as `{rel, text}` when a sampled read is recorded in it, so the undo keeps it, else nothing. */
function recordedRead(root, dir) {
  const rel = `${dir}/review.md`;
  if (!existsSync(join(root, rel))) return [];
  const text = readFileSync(join(root, rel), 'utf8');
  return parseReviewHeader(text)['sample-result'] ? [{ rel, text }] : [];
}

/**
 * What `undo §<id>` reverts: every merge of the id that is not undone yet, with
 * its bookkeeping, newest first (F1: one left behind would be published by the
 * next push). Refuses when there is none, or when origin already has one.
 */
function toRevert(root, id) {
  const story = storyOf(historyOf(root), id);
  if (!story.live.length) throw new Stop('start', `main holds no delivery of §${id} to undo.`);
  const onOrigin = story.live.some((m) => gitOk(root, 'merge-base', '--is-ancestor', m.hash, 'origin/main'));
  const merges = new Set(story.live.map((m) => m.hash));
  const all = new Set([...merges, ...story.live.flatMap((m) => m.books)]);
  const reverts = commitsIn(root, 'main').filter((c) => all.has(c.hash)).map((c) => (merges.has(c.hash) ? ['-m', '1', c.hash] : [c.hash]));
  return { story, onOrigin, reverts };
}

/**
 * `deliver <id> --undo`: the maintainer's "undo §<id>". One commit that reverts
 * the delivery and puts the record back to review. The bookkeeping commit is
 * reverted with the merge: it is part of the delivery (its `sampled:` line and
 * lint cap would otherwise conflict with the revert, or leave verify red).
 */
export function runUndo(root, id, { words, trailers }, say) {
  const who = startChecks(root);
  if (!gitOk(root, 'diff', '--cached', '--quiet')) throw new Stop('start', 'the main checkout has staged changes (another session\'s work?): commit or unstage them first.');
  const loc = locate(root, id);
  const { story, onOrigin, reverts } = toRevert(root, id);
  const rel = `${loc.dir}/metadata.yml`;
  const file = join(root, rel);
  if (!existsSync(file)) throw new Stop('start', `${rel} is missing on main.`);
  const waiting = waitingBatch(root).includes(String(id));
  const plan = undoPlan({ metadataText: readFileSync(file, 'utf8'), id, title: loc.metadata.title, who, words, waiting, auto: isAutoMerge(root, id, story), mergeOnOrigin: onOrigin });
  if (!plan.ok) throw new Stop('start', plan.message);
  const records = [{ rel, text: plan.text }, ...recordedRead(root, loc.dir)];
  const byHand = byHandUndo({ reverts, dir: loc.dir, who, words, subject: plan.subject });
  for (const args of reverts) revertStep(root, args, { records, id, byHand });
  for (const r of records) writeRecord(root, r.rel, r.text); // the merge revert removes review.md: a recorded read is kept
  withMessageFile(commitMessage(plan.subject, trailers), (f) => git(root, 'commit', '-q', '-F', f));
  say('done', 'undo', `reverted ${story.live.map((m) => m.hash.slice(0, 7)).join(', ')} in ${git(root, 'rev-parse', '--short', 'HEAD')}; §${id} is in review again (supervised), its branch and worktree are kept`);
  const advice = loc.branchExists ? `\n${adviceFor(root, story.live, null, loc.branch)}` : '';
  try {
    say('done', 'verify', runVerify(root).text);
  } catch (e) {
    throw new Stop('verify', `the undo is committed on main, and verify is red there. Nothing was pushed.\n${e.message}`);
  }
  return `rebase §${id}'s branch onto main before it is delivered again.${advice}`;
}
