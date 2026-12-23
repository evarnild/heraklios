#!/usr/bin/env node
// `npm run deliver -- <id> [--live-checked "<maintainer's words>"] [--dry-run] [--cleanup] [--auto] [--trailer "<line>"]...`
// `npm run deliver -- --push` and `npm run deliver -- <id> --undo --words "<words>"` (§116 B14, deliver-push.mjs).
//
// Ships a reviewed intent the way REVIEW-POLICY.md → "Merging" says: record the
// live check (only on the maintainer's word), check the merge preconditions from
// git, merge --no-ff with the message from a file, `npm run verify` on main,
// the bookkeeping commit, push, then remove the worktree and delete the
// branch and the intent's live-check evidence folders (deliver-evidence.mjs,
// §109). It stops at the first step that fails and names it; run again and
// it resumes (every step first checks whether it is already done). The
// decisions live in deliver-lib.mjs; this file is the git half. Spec: intents/46-ship-skill/spec.md.
//
// `--auto` (§116 B8) is the coordinator's delivery under `autonomy: deliver`:
// eligibility is checked first (deliver-auto.mjs), and nothing is pushed or removed.
// Run it from the main checkout, on main. It never forces, resets, deletes with
// -D, stages anything but the files a step wrote, or stops a process. It pushes
// the intent's branch only through push-branch, before the merge and before
// `git branch -d`, when origin's copy is behind it (§127).
//
// Test seam, not an option: HERAKLIOS_SHIP_VERIFY, a command line that runs in
// place of `npm run verify` (deliver.test.mjs sets it in a throwaway repository).
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { autoGate, runCheckIntent } from './deliver-auto.mjs';
import { staleAutoLiveCheck } from './autonomy-lib.mjs';
import { PUSH_PENDING } from './deliver-batch-lib.mjs';
import { autoStartProblem, requireOriginMain, runPush, runUndo, startCheck, undoneProblem } from './deliver-push.mjs';
import { approvalProblem } from './live-approval.mjs';
import { isAutoMerge } from './main-story.mjs';
import { evidenceFolders } from './deliver-evidence.mjs';
import { branchPushDryNote, cleanup, errText, gitOk, leftoverFolder, pushBranchIfBehind, remoteDryNote, remoteStartProblem, Stop, worktreeRowOf } from './deliver-cleanup.mjs';
import { parseGate, parseMetadata, parseReviewHeader } from './intent-check-lib.mjs';
import { branchBehindNote, commitEdits, onMergeConflict, pushWithRetry, recheckBeforeResume, runVerify, sharedCountEdits, syncMain } from './main-sync.mjs';
import { whoami } from './maintainers-io.mjs';
import { mutantProblem } from './mutant-io.mjs';
import { cleanUpdateMerge } from './update-branch-io.mjs';
import { stampNow } from './maintainers-lib.mjs';
import { appendEvent, commitPaths, findIntentDir, git, mainCheckout, readIntentMetadataFromBranch, withMessageFile } from './session-io.mjs';
import { branchFor, pathKey } from './session-lib.mjs';
import {
  acceptedUpdateLines,
  branchPushVerdict,
  checkPreconditions,
  commitMessage,
  insertAfterKey,
  isBookkept,
  konmariLine,
  markLiveChecked,
  markMerged,
  mergeMessage,
  parseShipArgs,
  planSteps,
} from './deliver-lib.mjs';

// Who is delivering (§110): resolved once, in checkStart, from this clone's git config.
let me = null;

// ---- inspecting the repository ------------------------------------------------

/** What the run needs to know about intent `id`, from git. Stops if it can't be found. */
function locate(root, id) {
  const onBranch = readIntentMetadataFromBranch(root, id);
  if (onBranch) {
    const { dir, metadata, branch } = onBranch;
    return { dir, metadata, branch, branchExists: true };
  }
  // The branch is gone: valid only for a run resuming after the merge.
  const dir = findIntentDir(root, id);
  const file = dir && join(root, dir, 'metadata.yml');
  if (!file || !existsSync(file)) throw new Stop('start', `no branch and no intents/${id}-*/ on main: nothing to ship for §${id}.`);
  const metadata = parseMetadata(readFileSync(file, 'utf8'));
  if (typeof metadata.merged !== 'string' || !metadata.merged) throw new Stop('start', `the branch for §${id} does not exist and main has no merged: record for it.`);
  return { dir, metadata, branch: branchFor({ type: metadata.type, id, slug: metadata.slug }), branchExists: false };
}

/** B4: the intent's folder on main has no uncommitted changes (another session's work: never committed as ours). */
function checkMetadataClean(root, loc) {
  const dirty = git(root, 'status', '--porcelain', '--', loc.dir);
  if (dirty) throw new Stop('start', `${loc.dir} has uncommitted changes on main (another session's work?). Commit or discard them, then re-run:
${dirty}`);
}

/** Step B4: where it runs and what must be clean. */
function checkStart(root, loc, { dryRun, auto }) {
  if (pathKey(git(process.cwd(), 'rev-parse', '--show-toplevel')) !== pathKey(root)) {
    throw new Stop('start', `run from the main checkout (${root}), not from a worktree.`);
  }
  const current = git(root, 'rev-parse', '--abbrev-ref', 'HEAD');
  if (current !== 'main') throw new Stop('start', `the main checkout is on "${current}", not main.`);
  const who = whoami(root);
  if (!who.ok) throw new Stop('start', who.error);
  me = who.who;
  checkMetadataClean(root, loc);
  // §128 B11: before the first write (syncMain). A dry run says so and goes on.
  const mutant = mutantProblem([root, loc.branchExists ? worktreeRowOf(root, loc.branch)?.path : null]);
  if (mutant && !dryRun) throw new Stop('start', mutant);
  if (mutant) say('WOULD STOP', 'start', mutant);
  if (!gitOk(root, 'remote', 'get-url', 'origin')) throw new Stop('start', 'main has no remote named origin to push to.');
  requireOriginMain(root, { dryRun, auto }); // §116 F9
  // §116 G2: a plain delivery would push the waiting batch with it. A dry run only says so.
  const { problem: held, holdPush, unbooked } = auto ? { problem: autoStartProblem(root, loc), holdPush: false } : startCheck(root, loc);
  const refuse = (problem) => {
    if (problem && !dryRun) throw new Stop('start', problem);
    if (problem) say('note', 'start', problem);
  };
  refuse(held);
  // §113: fetch, then fast-forward, carry or stop (a --dry-run fetches nothing: origin/main is as last fetched).
  // §116 G4: `--auto` (and A2's finish) changes only local main, so it neither fetches nor compares; `push main` does the one sync.
  const branch = loc.branchExists ? loc.branch : null;
  if (!auto && !holdPush) for (const [status, id, text] of syncMain(root, { id: loc.metadata.id, dryRun, branch })) say(status, id, text);
  refuse(unbooked); // §116 F1: with an unbooked merge in main, syncMain only reads or stops
  // §116 F1: the fast-forward may have brought an undo made on the other computer, so it is asked again.
  if (!auto && !holdPush && !dryRun) refuse(undoneProblem(root, loc));
  const behind = remoteStartProblem(root, loc); // §112 B17: the other computer pushed to the intent's branch
  if (behind) throw new Stop('start', behind);
  return { holdPush };
}

/** The intent's metadata.yml at `ref`, or ''. */
function recordText(root, loc, ref) {
  try {
    return git(root, 'show', `${ref}:${loc.dir}/metadata.yml`);
  } catch {
    return '';
  }
}

/**
 * Where the live check of this delivery is recorded, and whether one that counts
 * is. It is the branch, or main once the branch is gone, and also while main
 * holds an unbooked automatic merge (F7): the lowering emptied main's record.
 * `owed`: that merge's review owes a check and main records none.
 */
function liveCheckState(root, loc, { merged, bookkept }) {
  const redAuto = merged && !bookkept && isAutoMerge(root, String(loc.metadata.id));
  const ref = loc.branchExists && !redAuto ? loc.branch : 'main';
  const meta = redAuto ? parseMetadata(recordText(root, loc, 'main')) : loc.metadata;
  // §116 A3: a by-auto record without its level counts as not recorded, so a person's words replace it. F3, F6: `approvalProblem`.
  const recorded = parseGate(meta.live_checked).state === 'recorded' && !staleAutoLiveCheck(meta) && !approvalProblem(root, ref, loc.dir);
  return { recorded, owed: redAuto && !recorded && readReview(root, 'main', loc.dir).header?.['live-check'] === 'owed' };
}

function readState(root, id, loc, opts) {
  const merged = !loc.branchExists || gitOk(root, 'merge-base', '--is-ancestor', loc.branch, 'main');
  const wt = loc.branchExists ? worktreeRowOf(root, loc.branch) : undefined;
  let bookkept = false;
  if (merged && existsSync(join(root, loc.dir, 'metadata.yml'))) {
    const meta = parseMetadata(readFileSync(join(root, loc.dir, 'metadata.yml'), 'utf8'));
    bookkept = isBookkept(meta);
  }
  const originMain = (() => {
    try {
      return git(root, 'rev-parse', '--verify', '-q', 'origin/main');
    } catch {
      return null;
    }
  })();
  const live = liveCheckState(root, loc, { merged, bookkept });
  return {
    wt,
    state: {
      liveCheckRequested: opts.liveChecked !== null,
      liveCheckRecorded: live.recorded,
      liveCheckOwed: live.owed,
      merged,
      bookkept,
      // Not "pushed" before the bookkeeping commit: main will still move.
      pushed: bookkept && originMain !== null && originMain === git(root, 'rev-parse', 'main'),
      cleanedUp: !wt && !loc.branchExists && !leftoverFolder(root, id, loc),
    },
  };
}

// ---- preconditions ------------------------------------------------------------

function readReview(root, branch, dir) {
  try {
    const text = git(root, 'show', `${branch}:${dir}/review.md`);
    return { text, header: parseReviewHeader(text) };
  } catch {
    return { text: '', header: null };
  }
}

/**
 * The commits after `rc` on the branch's first-parent line, oldest first, each with the files it
 * changes. A merge commit is flagged, and accepted only when it is a clean update from main (§123 B14).
 */
function commitsAfter(root, rc, branch) {
  const lines = git(root, 'log', '--first-parent', '--reverse', '--format=%H %P', `${rc}..${branch}`).split(/\r?\n/).filter(Boolean);
  return lines.map((line) => {
    const [hash, ...parents] = line.split(' ');
    if (parents.length > 1) return { hash, files: [], merge: true, ...cleanUpdateMerge(root, hash, parents) };
    const files = git(root, 'diff-tree', '--root', '-r', '--no-commit-id', '--name-only', hash).split(/\r?\n/).filter(Boolean);
    return { hash, files };
  });
}

function preconditionInputs(root, loc) {
  const review = readReview(root, loc.branch, loc.dir);
  const rc = review.header?.['reviewed-commit'];
  const isAncestor = !!rc && gitOk(root, 'merge-base', '--is-ancestor', rc, loc.branch);
  const commits = isAncestor ? commitsAfter(root, rc, loc.branch) : [];
  return { reviewHeader: review.header, isAncestor, commits, konmariText: readKonmari(root, loc), intentDir: loc.dir, reviewText: review.text };
}

/** Evaluates preconditions; `withCheck` false evaluates the review part only (before anything is written). */
function evaluatePreconditions(root, loc, withCheck) {
  const input = preconditionInputs(root, loc);
  const checkIntent = withCheck ? runCheckIntent(root, loc.branch, input.reviewText) : undefined;
  const result = checkPreconditions({ ...input, checkIntent });
  return { result, checkIntent, commits: input.commits };
}

// ---- steps --------------------------------------------------------------------

const owedOnMain = (id) =>
  `the review of §${id} owes a live check and main's record holds no approval that counts (lowering empties a by-auto record). Do the steps in review.md, then re-run with --live-checked "<your words>", or undo it (undo §${id}).`;

/** F7: finishing a red automatic merge needs the approval, written to main's record before anything else. */
function approveOnMain(root, loc, opts) {
  if (!loc.state.liveCheckOwed) return;
  const id = loc.metadata.id;
  if (opts.liveChecked === null) throw new Stop('live-check', owedOnMain(id));
  const file = join(root, loc.dir, 'metadata.yml');
  writeFileSync(file, markLiveChecked(readFileSync(file, 'utf8'), stampNow(), me, opts.liveChecked));
  const hash = commitPaths(root, [`${loc.dir}/metadata.yml`], commitMessage(`§${id}: live check recorded (on ${me}'s word)`, opts.trailers));
  say('done', 'live-check', `recorded live_checked: by-agent ${me} on main (${hash})`);
}

function recordLiveCheck(root, loc, wt, opts, trailers) {
  if (!wt) throw new Stop('live-check', `${loc.branch} has no worktree to commit the live check in. Spawn one (npm run spawn -- ${loc.metadata.id}) or record live_checked: by hand.`);
  const file = join(wt.path, loc.dir, 'metadata.yml');
  if (git(wt.path, 'status', '--porcelain', '--', `${loc.dir}/metadata.yml`)) {
    throw new Stop('live-check', `${loc.dir}/metadata.yml has uncommitted changes in ${wt.path}.`);
  }
  writeFileSync(file, markLiveChecked(readFileSync(file, 'utf8'), stampNow(), me, opts.liveChecked));
  const hash = commitPaths(wt.path, [`${loc.dir}/metadata.yml`], commitMessage(`§${loc.metadata.id}: live check recorded (on ${me}'s word)`, trailers));
  return `recorded live_checked: by-agent ${me} on ${loc.branch} (${hash})`;
}

function mergeBranch(root, loc, trailers) {
  const before = git(root, 'rev-parse', 'HEAD');
  const message = (note = '') => mergeMessage(loc.metadata.id, loc.metadata.title, trailers, note);
  try {
    withMessageFile(message(), (file) => git(root, 'merge', '--no-ff', loc.branch, '-F', file));
  } catch (e) {
    // B5/B6: the shared counts are settled here; any other conflict aborts the merge (main stays as it was) and stops with the commands
    const opts = { into: 'main', from: loc.branch, before, id: loc.metadata.id, branch: loc.branch, step: 'merge', message, cause: errText(e) };
    say('note', 'merge', onMergeConflict(root, opts));
  }
  return git(root, 'rev-parse', 'HEAD');
}

/** The merge commit of `branch` on main: the commit whose second parent is the branch tip. */
function findMergeCommit(root, branch) {
  const tip = git(root, 'rev-parse', branch);
  const lines = git(root, 'rev-list', '--merges', '--parents', '--ancestry-path', `${tip}..main`).split(/\r?\n/).filter(Boolean);
  const found = lines.map((l) => l.split(' ')).filter((p) => p[2] === tip);
  if (!found.length) throw new Stop('bookkeeping', `cannot find the merge commit of ${branch} on main (was it merged without --no-ff?).`);
  return found.at(-1)[0];
}

/** The bookkeeping edit: `merged:` and `status: done` in metadata.yml (old and new text; bookkeeping() writes them). */
function bookkeepMetadata(root, loc, hash, auto, holdPush) {
  const file = join(root, loc.dir, 'metadata.yml');
  const before = readFileSync(file, 'utf8');
  let after = markMerged(before, hash, stampNow(), me, auto);
  if (holdPush) after = insertAfterKey(after, 'delivered', 'auto_stopped', 'delivered, push pending'); // §116 A2: replaces the red-verify stop
  return { rel: `${loc.dir}/metadata.yml`, file, before, after };
}

/**
 * All or nothing: the new text is computed before anything is written, and a
 * failed write or commit puts the file back and unstages it, so the leftover
 * is never mistaken for another session's work by the next run.
 */
function bookkeeping(root, loc, { trailers, holdPush }, output, auto) {
  const id = loc.metadata.id;
  const hash = findMergeCommit(root, loc.branch).slice(0, 7);
  let shared;
  let edits;
  try {
    shared = sharedCountEdits(root, loc, output, { auto: !!auto }); // B8, B9: the cap, the baseline and `sampled:` join this commit
    edits = [bookkeepMetadata(root, loc, hash, auto, holdPush), ...shared.edits];
  } catch (e) {
    throw new Stop('bookkeeping', `could not prepare the bookkeeping (nothing was written): ${errText(e)}`);
  }
  const commit = commitEdits(root, edits, commitMessage(`§${id}: merged (${hash}); status done; delivered by ${me}${holdPush ? PUSH_PENDING : ''}`, trailers));
  return [`merged: ${hash}, status done (${commit})`, ...shared.lines].join('; ');
}

// ---- the run ------------------------------------------------------------------

const log = [];
const say = (status, id, text) => log.push(`  ${status.padEnd(8)} ${id.padEnd(13)} ${text}`);

/** The intent's konmari.md from its branch (or main once the branch is gone), or null. */
function readKonmari(root, loc) {
  for (const ref of loc.branchExists ? [loc.branch] : ['main']) {
    try {
      return git(root, 'show', `${ref}:${loc.dir}/konmari.md`);
    } catch {
      // no record on that ref
    }
  }
  return null;
}

function dryRun(root, loc, steps) {
  const ev = evidenceFolders(root, loc.metadata.id)[1].join(', ');
  // check:intent would fail only because the live check is not recorded yet; the run records it first.
  const pending = loc.state.liveCheckRequested && !loc.state.liveCheckRecorded;
  const push = branchPushDryNote(root, loc, pending && !loc.state.merged);
  for (const s of steps) {
    const first = push ? `; would push ${loc.branch} first` : '';
    const extra = s.id === 'remove' ? `${ev ? `; would delete live-check evidence ${ev}` : ''}; ${remoteDryNote(root, loc)}${first}` : '';
    say(s.status === 'done' || s.status === 'n/a' ? s.status : 'would', s.id, s.label + extra);
  }
  // The KonMari step informs and never blocks (§61 B19).
  const konmari = konmariLine({ type: loc.metadata.type, metadata: loc.metadata, konmariText: readKonmari(root, loc) });
  if (konmari) say('note', 'konmari', konmari.replace(/^konmari: /, ''));
  if (push) say('note', 'push-branch', push);
  if (loc.state.liveCheckOwed && !loc.state.liveCheckRequested) say('WOULD STOP', 'live-check', owedOnMain(loc.metadata.id));
  if (loc.state.merged) return;
  const { result, checkIntent, commits } = evaluatePreconditions(root, loc, !pending);
  for (const l of acceptedUpdateLines(commits)) say('note', 'update', l);
  const note = pending ? ' (review only; check:intent runs after the live check is recorded)' : ` (check:intent ${checkIntent.verdict})`;
  if (result.ok) say('ok', 'preconditions', `hold${note}`);
  else say('WOULD STOP', 'preconditions', `${result.failed}: ${result.message}`);
}

/** A hint for a refusal: main may already carry a merge of an older tip of this branch (a red verify, then more commits). */
function priorMergeHint(root, id) {
  try {
    const found = git(root, 'log', 'main', '--merges', '--format=%h', `--grep=^Merge §${id}:`).split(/\r?\n/).filter(Boolean);
    return found.length ? `\nNote: main already carries ${found[0]} "Merge §${id}: …", a merge of an earlier tip of this branch. Decide with the owner what to do with it; the script changes nothing.` : '';
  } catch {
    return '';
  }
}

/** §127 G1, G2: pushes the intent's branch before the merge; rejected or refused stops while main is untouched. */
function pushBeforeMerge(root, loc) {
  const pushed = pushBranchIfBehind(root, loc);
  if (!pushed) return;
  const v = branchPushVerdict({ ...pushed, branch: loc.branch, id: loc.metadata.id, at: 'merge' });
  if (v.kind === 'stop') throw new Stop('push-branch', v.text);
  say(v.kind, 'push-branch', v.text);
}

/** Steps 1 to 3: live check, preconditions, merge. Throws Stop. */
function beforeMerge(root, loc, opts, wt) {
  if (loc.state.merged) {
    approveOnMain(root, loc, opts);
    return say('skipped', 'merge', 'already merged into main');
  }
  const id = loc.metadata.id;
  // Review-only preconditions first, so a refusal happens before anything is written.
  const first = evaluatePreconditions(root, loc, false).result;
  if (!first.ok) throw new Stop('preconditions', `${first.failed}: ${first.message}${priorMergeHint(root, id)}`);
  if (opts.liveChecked !== null && !loc.state.liveCheckRecorded) {
    say('done', 'live-check', recordLiveCheck(root, loc, wt, opts, opts.trailers));
  }
  if (!opts.auto) pushBeforeMerge(root, loc); // §116 B8, G4: `--auto` sends nothing; "push main" pushes the branch in its remove step
  const { result, checkIntent, commits } = evaluatePreconditions(root, loc, true);
  if (!result.ok) throw new Stop('preconditions', `${result.failed}: ${result.message}\n${checkIntent?.output ?? ''}${priorMergeHint(root, id)}`);
  for (const l of acceptedUpdateLines(commits)) say('note', 'update', l);
  say('done', 'preconditions', `hold (check:intent ${checkIntent.verdict})`);
  const behind = branchBehindNote(root, loc.branch);
  if (behind) say('note', 'merge', behind); // B4: a behind branch is merged as reviewed, never rebased
  say('done', 'merge', `merged ${loc.branch} into main (${mergeBranch(root, loc, opts.trailers).slice(0, 7)})`);
}

/** Steps 4 to 6: verify, bookkeeping, push. `auto` is `autoGate`'s result for `--auto`. */
function afterMerge(root, loc, opts, auto) {
  const resumed = loc.state.bookkept;
  if (resumed) {
    say('skipped', 'bookkeeping', 'already on main');
  } else {
    const verified = runVerify(root);
    say('done', 'verify', verified.text);
    say('done', 'bookkeeping', bookkeeping(root, loc, opts, verified.output, auto));
  }
  if (opts.auto || opts.holdPush) return say('n/a', 'push', 'push pending: say "push main"'); // §116 B8, B11, A2
  // pushed is only ever true once the bookkeeping is on main, so a run that just booked always pushes
  if (loc.state.pushed) say('skipped', 'push', 'origin/main is already at main');
  else {
    const ctx = { id: loc.metadata.id, stamp: stampNow(), trailers: opts.trailers, loc, branch: loc.branch };
    // F1: a resumed push (bookkept earlier, never pushed) is re-checked first, so B7 holds before every push
    if (resumed) say('done', 'verify', `re-checked before the resumed push: ${recheckBeforeResume(root, ctx)}`);
    say('done', 'push', pushWithRetry(root, ctx));
  }
}

function execute(root, id, loc, opts, wt) {
  if (!opts.cleanup) {
    const auto = opts.auto ? autoGate(root, loc, loc.state) : null; // §116 B8: before anything is written
    beforeMerge(root, loc, opts, wt);
    afterMerge(root, loc, opts, auto);
  }
  if (opts.auto || opts.holdPush) {
    say('n/a', 'remove', 'the worktree and branch stay until "push main", so the change can be undone');
    return null;
  }
  const c = cleanup(root, id, loc);
  say(c.left ? 'LEFT' : 'done', 'remove', c.text);
  return c.left;
}

function main() {
  let opts;
  try {
    opts = parseShipArgs(process.argv.slice(2));
  } catch (e) {
    console.error(`ship: ${e.message}`);
    process.exit(1);
  }
  if (!opts.id && !opts.push) {
    console.error('usage: npm run deliver -- <id> [--live-checked "<maintainer\'s words>"] [--dry-run] [--cleanup] [--auto] [--trailer "<line>"]...\n       npm run deliver -- --push | <id> --undo --words "<maintainer\'s words>"');
    process.exit(1);
  }
  const root = mainCheckout(process.cwd());
  let step = 'start';
  let left = null;
  try {
    if (opts.push || opts.undo) {
      step = 'run';
      left = opts.push ? runPush(root, opts, say) : runUndo(root, opts.id, opts, say);
    } else {
      const loc = locate(root, opts.id);
      const { holdPush } = checkStart(root, loc, opts);
      const run = { ...opts, holdPush };
      const { wt, state } = readState(root, opts.id, loc, opts);
      loc.state = state;
      if (opts.dryRun) {
        dryRun(root, loc, planSteps({ ...state, auto: holdPush }));
      } else {
        step = 'run';
        left = execute(root, opts.id, loc, run, wt);
      }
    }
    finish(root, opts, 'shipped', opts.dryRun ? 'dry run' : left?.split('\n')[0] ?? 'complete', left);
  } catch (e) {
    const stop = e instanceof Stop ? e : new Stop(step, errText(e));
    say('STOPPED', stop.step, stop.message);
    finish(root, opts, 'ship-stopped', `${stop.step}: ${stop.message.split('\n')[0]}`, null, true);
  }
}

function finish(root, opts, event, detail, left, failed = false) {
  const what = opts.push ? 'push main' : `§${opts.id}`;
  const title = opts.dryRun ? `${what} dry run (nothing changed)` : `${what} ${failed ? 'ship stopped' : 'ship report'}`;
  console.log([title, ...log].join('\n'));
  if (left) console.log(`\nLeft for you: ${left}`);
  if (!opts.dryRun) {
    try {
      appendEvent(root, { event, id: String(opts.id ?? ''), detail: detail.slice(0, 200) });
    } catch {
      // the log is a convenience; a missing one must not hide the report
    }
  }
  process.exit(failed ? 1 : 0);
}

main();
