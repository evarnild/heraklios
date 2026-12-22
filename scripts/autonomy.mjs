#!/usr/bin/env node
// `npm run autonomy -- <command>` (§116): the coordinator's side of the
// autonomy level. It decides nothing itself (autonomy-lib.mjs does) and never
// writes a `deliver` level: only a maintainer's words raise it.
//   check <id> live-check --recheck <n,m>   may the live check be recorded by-auto?
//   check <id> deliver                       may `deliver --auto` merge it?
//   record-live-check <id> --recheck <n,m> --run "<message>" [--trailer <line>]...
//   lower <id> --reason "<reason>"          write `autonomy: supervised`, uncommitted
// Exit: 0 eligible/done, 1 refused or error, 2 not eligible, 3 the branch predates the level.
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { branchHasAutonomy, evidenceOf, tryGit } from './autonomy-io.mjs';
import { byAutoLiveCheckedValue, deliverEligible, emptyAutoLiveCheck, liveCheckRecordable, liveCheckSteps, loweredValue, parseAutonomy, parseAutonomyArgs, tierOfPaths } from './autonomy-lib.mjs';
import { commitMessage, insertAfterKey, setKeys } from './deliver-lib.mjs';
import { parseMetadata } from './intent-check-lib.mjs';
import { whoami, readMaintainersText } from './maintainers-io.mjs';
import { parseMaintainers, stampNow } from './maintainers-lib.mjs';
import { commitPaths, git, mainCheckout, readIntentMetadataFromBranch } from './session-io.mjs';
import { parseWorktreeList } from './session-lib.mjs';

const here = dirname(fileURLToPath(import.meta.url));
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

/** The worktree path holding the branch, or null. */
const worktreeOf = (branch) => parseWorktreeList(git(root, 'worktree', 'list', '--porcelain')).find((w) => w.branch === branch)?.path ?? null;

/** Has main merged this intent's branch? Then main's record is the one the queue reads (after `--auto`). */
const mergedOnMain = (branch) =>
  tryGit(root, 'merge-base', '--is-ancestor', branch, 'main') !== null && !!tryGit(root, 'log', 'main', '--merges', '--format=%h', `--grep=^Merge \u00a7${args.id}:`);

/** Where intent `id`'s metadata.yml lives now: its worktree once spawned and until it is merged, else the main checkout. */
function metadataFile(dir) {
  const wt = found && !mergedOnMain(found.branch) ? worktreeOf(found.branch) : null;
  return { file: join(wt ?? root, dir, 'metadata.yml'), wt };
}

function runCheckIntent(branch) {
  const r = spawnSync(process.execPath, [join(here, 'check-intent.mjs'), branch], { cwd: root, encoding: 'utf8' });
  return { verdict: r.status === 0 ? 'PASS' : r.status === 2 ? 'ROUTE' : 'FAIL' };
}

function judge() {
  const ev = evidenceOf(root, found.branch, found.dir);
  const evidence = { reviewText: ev.reviewText, reviewedAt: ev.reviewedAt, changes: ev.changes };
  if (args.what === 'deliver') {
    const onMain = tryGit(root, 'show', `main:${found.dir}/metadata.yml`);
    return deliverEligible({ mainMetadata: onMain === null ? null : parseMetadata(onMain), metadata: found.metadata, reviewHeader: ev.header, reviewText: ev.reviewText ?? '', checkIntent: runCheckIntent(found.branch), tier: tierOfPaths(ev.changes), people });
  }
  return liveCheckRecordable({ metadata: found.metadata, people, evidence, recheck: args.recheck });
}

function requireBranch() {
  if (!found) done(1, `autonomy: there is no local branch for \u00a7${args.id}`);
  if (!branchHasAutonomy(root, found.branch)) done(3, 'branch predates \u00a7116: autonomy not applied');
}

function recordLiveCheck() {
  requireBranch();
  const verdict = judge();
  if (!verdict.ok) done(2, `not eligible: ${verdict.reason}`);
  const wt = worktreeOf(found.branch);
  if (!wt) done(1, `autonomy: ${found.branch} has no worktree to commit in`);
  const file = join(wt, found.dir, 'metadata.yml');
  if (git(wt, 'status', '--porcelain', '--', `${found.dir}/metadata.yml`)) done(1, `autonomy: ${found.dir}/metadata.yml has uncommitted changes in ${wt}`);
  const text = readFileSync(file, 'utf8');
  const meta = parseMetadata(text);
  if (typeof meta.live_checked === 'string' && meta.live_checked !== '') done(1, 'autonomy: live_checked is already recorded');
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
  const verdict = judge();
  done(verdict.ok ? 0 : 2, verdict.ok ? 'eligible' : `not eligible: ${verdict.reason}`);
}
