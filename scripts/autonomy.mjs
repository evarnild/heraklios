#!/usr/bin/env node
// `npm run autonomy -- <command>` (§116): the coordinator's side of the
// autonomy level. It decides nothing itself (autonomy-lib.mjs does) and never
// writes a `deliver` level: only a maintainer's words raise it.
//   check <id> live-check --recheck <n,m>   may the live check be recorded by-auto?
//   check <id> deliver                       may `deliver --auto` merge it?
//   record-live-check <id> --recheck <n,m> --run "<message>" [--trailer <line>]...
//   lower <id> --reason "<reason>"          write `autonomy: supervised`, uncommitted
// Exit: 0 eligible/done, 1 refused or error, 2 not eligible, 3 the branch predates the level.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { branchHasAutonomy, evidenceOf, tryGit } from './autonomy-io.mjs';
import { byAutoLiveCheckedValue, deliverEligible, emptyAutoLiveCheck, liveCheckRecordable, liveCheckSteps, loweredValue, parseAutonomy, parseAutonomyArgs, tierOfPaths } from './autonomy-lib.mjs';
import { runCheckIntent } from './deliver-auto.mjs';
import { worktreeRowOf } from './deliver-cleanup.mjs';
import { storyOf } from './deliver-batch-lib.mjs';
import { commitMessage, insertAfterKey, setKeys, isBookkept } from './deliver-lib.mjs';
import { approvalProblem, owedRefusal } from './live-approval.mjs';
import { historyOf, holdsReverted, metaOnMain, originUndoProblem, refusalOnMain } from './main-story.mjs';
import { parseMetadata } from './intent-check-lib.mjs';
import { whoami, readMaintainersText } from './maintainers-io.mjs';
import { parseMaintainers, stampNow } from './maintainers-lib.mjs';
import { commitPaths, git, mainCheckout, readIntentMetadataFromBranch } from './session-io.mjs';

const done = (code, text) => {
  (code === 0 ? console.log : console.error)(text);
  process.exit(code);
};

const args = parseAutonomyArgs(process.argv.slice(2));
if (args.error) done(1, args.error);
const root = mainCheckout(process.cwd());
const people = parseMaintainers(readMaintainersText(root)).people;

let found = null;
try {
  found = readIntentMetadataFromBranch(root, args.id);
} catch (e) {
  done(1, e.message);
}

/** The path of the worktree (not the main checkout) holding the branch, or null. */
const worktreeOf = (branch) => worktreeRowOf(root, branch)?.path ?? null;

/**
 * Does main hold a merge of this intent that is not undone, or an undone one the
 * branch is not yet rebuilt from? Then main's record is the one written (F2, F8).
 */
function mergedOnMain() {
  const story = storyOf(historyOf(root), args.id);
  return story.live.length > 0 || (!!found && holdsReverted(root, story, found.branch));
}

/** Where intent `id`'s metadata.yml lives now: its worktree once spawned and until it is merged, else the main checkout. */
function metadataFile(dir) {
  const wt = found && !mergedOnMain() ? worktreeOf(found.branch) : null;
  return { file: join(wt ?? root, dir, 'metadata.yml'), wt };
}

function judge() {
  const ev = evidenceOf(root, found.branch, found.dir);
  const evidence = { reviewText: ev.reviewText, reviewedAt: ev.reviewedAt, changes: ev.changes };
  // F2: for both kinds, main's record counts, and (A6) an undo that origin/main, as last fetched, holds
  const held = originUndoProblem(root, args.id) ?? refusalOnMain(root, args.id, found.metadata);
  if (held) return { ok: false, reason: held };
  if (args.what === 'deliver') {
    const owed = owedRefusal(root, found.branch, found.dir, ev.header); // F6: an earlier round's approval does not count
    if (owed) return { ok: false, reason: owed };
    return deliverEligible({ metadata: found.metadata, reviewHeader: ev.header, reviewText: ev.reviewText ?? '', checkIntent: runCheckIntent(root, found.branch, ev.reviewText ?? ''), tier: tierOfPaths(ev.changes), people });
  }
  return liveCheckRecordable({ metadata: found.metadata, people, evidence, recheck: args.recheck });
}

function requireBranch() {
  if (!found) done(1, `autonomy: there is no local branch for \u00a7${args.id}`);
  if (!branchHasAutonomy(root, found.branch)) done(3, 'branch predates \u00a7116: autonomy not applied');
}

const ALREADY = 'autonomy: live_checked is already recorded; nothing to check or record';

/** Is a live check that still counts recorded in `text`? (`approvalProblem`: F3, F6.) */
function recorded(dir, text) {
  const value = parseMetadata(text).live_checked;
  return typeof value === 'string' && value !== '' && !approvalProblem(root, found.branch, dir, { text });
}

function recordLiveCheck() {
  requireBranch();
  if (recorded(found.dir, evidenceOf(root, found.branch, found.dir).metadataText)) done(1, ALREADY);
  const verdict = judge();
  if (!verdict.ok) done(2, `not eligible: ${verdict.reason}`);
  const wt = worktreeOf(found.branch);
  if (!wt) done(1, `autonomy: ${found.branch} has no worktree to commit in`);
  const file = join(wt, found.dir, 'metadata.yml');
  if (git(wt, 'status', '--porcelain', '--', `${found.dir}/metadata.yml`)) done(1, `autonomy: ${found.dir}/metadata.yml has uncommitted changes in ${wt}`);
  const text = readFileSync(file, 'utf8');
  const meta = parseMetadata(text);
  if (recorded(found.dir, text)) done(1, ALREADY);
  const me = whoami(root);
  if (!me.ok) done(1, `autonomy: ${me.error}`);
  const ev = evidenceOf(root, found.branch, found.dir);
  const value = byAutoLiveCheckedValue({
    stamp: stampNow(), level: parseAutonomy(meta.autonomy, people), round: ev.header.round ?? '?', steps: liveCheckSteps(ev.reviewText), recheck: args.recheck, me: me.who, message: args.run,
  });
  writeFileSync(file, setKeys(text, { live_checked: value }));
  const hash = commitPaths(wt, [`${found.dir}/metadata.yml`], commitMessage(`\u00a7${args.id}: live check recorded (by-auto, autonomy: deliver)`, args.trailers));
  done(0, `recorded live_checked by-auto in ${hash}`);
}

function lower() {
  const dir = found?.dir ?? tryGit(root, 'ls-files', `intents/${args.id}-*/metadata.yml`)?.split(/\r?\n/)[0]?.replace(/\/metadata\.yml$/, '');
  if (!dir) done(1, `autonomy: no intent \u00a7${args.id} found`);
  // F6: a booked delivery's `delivered: by-auto` rests on its level and its live check, so nothing after it lowers either
  if (isBookkept(metaOnMain(root, args.id))) done(0, `autonomy: \u00a7${args.id} is delivered and booked on main: nothing is lowered`);
  const { file } = metadataFile(dir);
  if (!existsSync(file)) done(1, `autonomy: ${file} does not exist`);
  const text = readFileSync(file, 'utf8');
  const current = parseMetadata(text).autonomy;
  const emptied = emptyAutoLiveCheck(text); // A3: a by-auto record is invalid without the level
  if (parseAutonomy(current).state !== 'deliver') {
    if (emptied === text) done(0, `autonomy: \u00a7${args.id} is already supervised; nothing to lower`);
    writeFileSync(file, emptied);
    done(0, `\u00a7${args.id} is already supervised; emptied its by-auto live_checked in ${file} (not committed)`);
  }
  const value = loweredValue({ by: 'auto', reason: args.reason, was: current });
  let next;
  try {
    next = insertAfterKey(emptied, 'review_tier', 'autonomy', value);
  } catch {
    next = insertAfterKey(emptied, 'status', 'autonomy', value);
  }
  writeFileSync(file, next);
  done(0, `lowered \u00a7${args.id} to supervised in ${file} (not committed: the stop commit carries it)`);
}

if (args.cmd === 'lower') lower();
else if (args.cmd === 'record-live-check') recordLiveCheck();
else {
  requireBranch();
  if (args.what === 'live-check' && recorded(found.dir, evidenceOf(root, found.branch, found.dir).metadataText)) done(1, ALREADY);
  const verdict = judge();
  done(verdict.ok ? 0 : 2, verdict.ok ? 'eligible' : `not eligible: ${verdict.reason}`);
}
