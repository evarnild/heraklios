#!/usr/bin/env node
// `npm run deliver -- <id> [--live-checked "<maintainer's words>"] [--dry-run] [--cleanup] [--trailer "<line>"]...`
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
// Run it from the main checkout, on main. It never forces, resets, deletes with
// -D, stages anything but the files a step wrote, or stops a process. It pushes
// the intent's branch only through push-branch, before the merge and before
// `git branch -d`, when origin's copy is behind it (§127).
//
// Test seam, not an option: HERAKLIOS_SHIP_VERIFY, a command line that runs in
// place of `npm run verify` (deliver.test.mjs sets it in a throwaway repository).
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { evidenceFolders } from './deliver-evidence.mjs';
import { branchPushDryNote, cleanup, errText, gitOk, leftoverFolder, pushBranchIfBehind, remoteDryNote, remoteStartProblem, Stop, worktreeRowOf } from './deliver-cleanup.mjs';
import { parseGate, parseMetadata, parseReviewHeader } from './intent-check-lib.mjs';
import { branchBehindNote, commitEdits, onMergeConflict, pushWithRetry, recheckBeforeResume, runVerify, sharedCountEdits, syncMain } from './main-sync.mjs';
import { whoami } from './maintainers-io.mjs';
import { mutantProblem } from './mutant-io.mjs';
import { openFor } from './open-findings-io.mjs';
import { cleanUpdateMerge } from './update-branch-io.mjs';
import { stampNow } from './maintainers-lib.mjs';
import { appendEvent, commitPaths, findIntentDir, git, mainCheckout, readIntentMetadataFromBranch, withMessageFile } from './session-io.mjs';
import { branchFor, pathKey } from './session-lib.mjs';
import {
  acceptedUpdateLines,
  branchPushVerdict,
  checkPreconditions,
  commitMessage,
  isBookkept,
  konmariLine,
  markLiveChecked,
  markMerged,
  mergeMessage,
  parseShipArgs,
  planSteps,
  routeReasonStated,
} from './deliver-lib.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const CHECK_INTENT = join(here, 'check-intent.mjs');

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
function checkStart(root, loc, dryRun) {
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
  // §113: fetch, then fast-forward, carry or stop (a --dry-run fetches nothing: origin/main is as last fetched).
  const branch = loc.branchExists ? loc.branch : null;
  for (const [status, id, text] of syncMain(root, { id: loc.metadata.id, dryRun, branch })) say(status, id, text);
  const behind = remoteStartProblem(root, loc); // §112 B17: the other computer pushed to the intent's branch
  if (behind) throw new Stop('start', behind);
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
  return {
    wt,
    state: {
      liveCheckRequested: opts.liveChecked !== null,
      liveCheckRecorded: parseGate(loc.metadata.live_checked).state === 'recorded',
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
  const konmariText = readKonmari(root, loc);
  const input = { reviewHeader: review.header, isAncestor, commits, konmariText, intentDir: loc.dir, reviewText: review.text };
  return { ...input, ...openFor(root, input) }; // §129 B14
}

function runCheckIntent(root, branch, reviewText) {
  const r = spawnSync(process.execPath, [CHECK_INTENT, branch], { cwd: root, encoding: 'utf8' });
  const verdict = r.status === 0 ? 'PASS' : r.status === 2 ? 'ROUTE' : 'FAIL';
  return { verdict, reasonStated: routeReasonStated(reviewText), output: (r.stdout || r.stderr || '').trim() };
}

/** Evaluates preconditions; `withCheck` false evaluates the review part only (before anything is written). */
function evaluatePreconditions(root, loc, withCheck) {
  const input = preconditionInputs(root, loc);
  const checkIntent = withCheck ? runCheckIntent(root, loc.branch, input.reviewText) : undefined;
  const result = checkPreconditions({ ...input, checkIntent });
  return { result, checkIntent, commits: input.commits, openNote: input.openNote };
}

// ---- steps --------------------------------------------------------------------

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
function bookkeepMetadata(root, loc, hash) {
  const file = join(root, loc.dir, 'metadata.yml');
  const before = readFileSync(file, 'utf8');
  return { rel: `${loc.dir}/metadata.yml`, file, before, after: markMerged(before, hash, stampNow(), me) };
}

/**
 * All or nothing: the new text is computed before anything is written, and a
 * failed write or commit puts the file back and unstages it, so the leftover
 * is never mistaken for another session's work by the next run.
 */
function bookkeeping(root, loc, trailers, output) {
  const id = loc.metadata.id;
  const hash = findMergeCommit(root, loc.branch).slice(0, 7);
  let shared;
  let edits;
  try {
    shared = sharedCountEdits(root, loc, output); // B8, B9: the cap, the baseline and `sampled:` join this commit
    edits = [bookkeepMetadata(root, loc, hash), ...shared.edits];
  } catch (e) {
    throw new Stop('bookkeeping', `could not prepare the bookkeeping (nothing was written): ${errText(e)}`);
  }
  const commit = commitEdits(root, edits, commitMessage(`§${id}: merged (${hash}); status done; delivered by ${me}`, trailers));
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
  if (loc.state.merged) return;
  const { result, checkIntent, commits, openNote } = evaluatePreconditions(root, loc, !pending);
  for (const l of acceptedUpdateLines(commits)) say('note', 'update', l);
  if (openNote) say('note', 'open-findings', openNote);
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
  if (loc.state.merged) return say('skipped', 'merge', 'already merged into main');
  const id = loc.metadata.id;
  // Review-only preconditions first, so a refusal happens before anything is written.
  const first = evaluatePreconditions(root, loc, false).result;
  if (!first.ok) throw new Stop('preconditions', `${first.failed}: ${first.message}${priorMergeHint(root, id)}`);
  if (opts.liveChecked !== null && !loc.state.liveCheckRecorded) {
    say('done', 'live-check', recordLiveCheck(root, loc, wt, opts, opts.trailers));
  }
  pushBeforeMerge(root, loc);
  const { result, checkIntent, commits, openNote } = evaluatePreconditions(root, loc, true);
  if (openNote) say('note', 'open-findings', openNote);
  if (!result.ok) throw new Stop('preconditions', `${result.failed}: ${result.message}\n${checkIntent?.output ?? ''}${priorMergeHint(root, id)}`);
  for (const l of acceptedUpdateLines(commits)) say('note', 'update', l);
  say('done', 'preconditions', `hold (check:intent ${checkIntent.verdict})`);
  const behind = branchBehindNote(root, loc.branch);
  if (behind) say('note', 'merge', behind); // B4: a behind branch is merged as reviewed, never rebased
  say('done', 'merge', `merged ${loc.branch} into main (${mergeBranch(root, loc, opts.trailers).slice(0, 7)})`);
}

/** Steps 4 to 6: verify, bookkeeping, push. */
function afterMerge(root, loc, opts) {
  const resumed = loc.state.bookkept;
  if (resumed) {
    say('skipped', 'bookkeeping', 'already on main');
  } else {
    const verified = runVerify(root);
    say('done', 'verify', verified.text);
    say('done', 'bookkeeping', bookkeeping(root, loc, opts.trailers, verified.output));
  }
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
    beforeMerge(root, loc, opts, wt);
    afterMerge(root, loc, opts);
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
  if (!opts.id) {
    console.error('usage: npm run deliver -- <id> [--live-checked "<maintainer\'s words>"] [--dry-run] [--cleanup] [--trailer "<line>"]...');
    process.exit(1);
  }
  const root = mainCheckout(process.cwd());
  let step = 'start';
  let left = null;
  try {
    const loc = locate(root, opts.id);
    checkStart(root, loc, opts.dryRun);
    const { wt, state } = readState(root, opts.id, loc, opts);
    loc.state = state;
    if (opts.dryRun) {
      dryRun(root, loc, planSteps(state));
    } else {
      step = 'run';
      left = execute(root, opts.id, loc, opts, wt);
    }
    finish(root, opts, 'shipped', opts.dryRun ? 'dry run' : left?.split('\n')[0] ?? 'complete', left);
  } catch (e) {
    const stop = e instanceof Stop ? e : new Stop(step, errText(e));
    say('STOPPED', stop.step, stop.message);
    finish(root, opts, 'ship-stopped', `${stop.step}: ${stop.message.split('\n')[0]}`, null, true);
  }
}

function finish(root, opts, event, detail, left, failed = false) {
  const title = opts.dryRun ? `§${opts.id} dry run (nothing changed)` : `§${opts.id} ${failed ? 'ship stopped' : 'ship report'}`;
  console.log([title, ...log].join('\n'));
  if (left) console.log(`\nLeft for you: ${left}`);
  if (!opts.dryRun) {
    try {
      appendEvent(root, { event, id: String(opts.id), detail: detail.slice(0, 200) });
    } catch {
      // the log is a convenience; a missing one must not hide the report
    }
  }
  process.exit(failed ? 1 : 0);
}

main();
