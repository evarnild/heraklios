#!/usr/bin/env node
// `npm run sessions [-- --log [N]] [--no-fetch]`
//
// The coordinator's view of parallel work (§27): every worktree with its
// intent status and gates (read live from that worktree's metadata.yml),
// commits ahead/behind main, uncommitted files, and what its Claude Code
// session last did (from the hook-written event log). Sessions waiting on
// the owner sort first. `--log` tails the event log instead; `--json` prints
// the rows as data (the orchestrator's input, §52). It fetches origin first
// (§112 B7); `--no-fetch` (the orchestrator's call) touches no network. The "Waiting on you"
// section (§115) is the inbox, `npm run inbox`; `--json` stays the rows.
import { existsSync } from 'node:fs';
import { eventLogPath, git, mainCheckout, readEvents, readIntentMetadata } from './session-io.mjs';
import {
  formatEvent,
  behindLines,
  formatStatusTable,
  mutantLines,
  latestEventByWorktree,
  metadataColumns,
  originMovedLine,
  parseWorktreeList,
  pathKey,
  portFor,
  sessionState,
  sessionsData,
} from './session-lib.mjs';
import { parseBranch, parseReviewHeader } from './intent-check-lib.mjs';
import { describeBranch, elsewhereRows, fetchOrigin, intentRefs, mainIsBehindOrigin } from './branch-copy-io.mjs';
import { pushedColumn } from './branch-copy-lib.mjs';
import { whoami } from './maintainers-io.mjs';
import { behindChecks, loadInbox } from './inbox-io.mjs';
import { behindBase, originMoved } from './main-sync.mjs';
import { waitingSection } from './inbox-lib.mjs';
import { mutantSummary } from './mutant-io.mjs';

const args = process.argv.slice(2);
const root = mainCheckout(process.cwd());
const logFile = eventLogPath(root);
const events = readEvents(root);

// B7: fetch first (the failure line goes to stderr); the orchestrator calls with --no-fetch.
const fetched = fetchOrigin(root, { noFetch: args.includes('--no-fetch') });
if (fetched.line) console.error(fetched.line);
const who = whoami(root);
const me = who.ok ? who.who : null;
const refs = intentRefs(root);
const mainBehindOrigin = mainIsBehindOrigin(root);
const base = behindBase(root); // B13: origin/main when it contains main, so a delivery on the other computer shows (after the fetch)

function aheadBehind(branch) {
  if (!branch || branch === 'main') return { ahead: null, behind: null };
  const [behind, ahead] = git(root, 'rev-list', '--left-right', '--count', `${base}...${branch}`).split(/\s+/).map(Number);
  return { ahead, behind };
}

/** B14: whether the branch carries a committed review.md that attests or escalates (deliver merges it as it is). */
function isReviewed(branch, dir) {
  if (!branch || !dir) return false;
  try {
    const verdict = parseReviewHeader(git(root, 'show', `${branch}:${dir}/review.md`)).verdict;
    return verdict === 'attest' || verdict === 'escalate';
  } catch {
    return false;
  }
}

function dirtyCount(path) {
  try {
    return git(path, 'status', '--porcelain').split('\n').filter(Boolean).length;
  } catch {
    return null; // prunable: the directory is gone
  }
}

function rowFor(wt, latest) {
  const parsed = wt.branch ? parseBranch(wt.branch) : null;
  const intent = parsed && existsSync(wt.path) ? readIntentMetadata(wt.path, parsed.id) : null;
  const seen = parsed ? describeBranch(root, parsed.id, refs.get(parsed.id), { me, mainBehindOrigin }) : null;
  return {
    kind: 'worktree',
    pushed: seen && !seen.conflict ? pushedColumn(seen.remote) : null,
    holder: seen?.holder ?? null,
    staleDays: seen?.staleDays ?? null,
    id: parsed?.id ?? null,
    branch: wt.branch,
    path: wt.path,
    ...metadataColumns(intent?.metadata),
    ...aheadBehind(wt.branch),
    reviewed: isReviewed(wt.branch, intent?.dir),
    originMain: wt.branch === 'main' ? originMoved(root) : null,
    dirty: dirtyCount(wt.path),
    mutant: mutantSummary(wt.path),
    port: parsed ? portFor(parsed.id) : null,
    session: sessionState(latest.get(pathKey(wt.path))),
  };
}

function printTable(rows) {
  const moved = rows.find((r) => r.originMain)?.originMain;
  if (moved) console.log(`${originMovedLine(moved)}\n`);
  console.log(formatStatusTable(rows, Date.now()));
  // §126: one check per run, for the behind lines and the inbox below them.
  const checks = behindChecks(root);
  const checkOf = new Map(checks.map((c) => [String(c.id), c.update]));
  const lines = behindLines(rows.map((r) => (r.kind === 'worktree' ? { ...r, check: checkOf.get(String(r.id)) } : r)));
  if (lines.length) console.log(`\n${lines.join('\n')}`);
  const mutants = mutantLines(rows);
  if (mutants.length) console.log(`\n${mutants.join('\n')}`);
  const ready = rows.filter((r) => r.status === 'in-review');
  if (ready.length) console.log(`Ready for /review: ${ready.map((r) => `§${r.id} ${r.branch}`).join(', ')}`);
  // What waits on the owner (§115 B9), from the same library as `npm run inbox`.
  const waiting = waitingSection(loadInbox(root, { behind: checks }));
  if (waiting) console.log(`\n${waiting}`);
  console.log(`
Event log: ${logFile}`);
}

if (args.includes('--log')) {
  const n = Number(args[args.indexOf('--log') + 1]) || 20;
  console.log(events.slice(-n).map(formatEvent).join('\n') || '(no events yet)');
} else {
  const latest = latestEventByWorktree(events);
  const rows = parseWorktreeList(git(root, 'worktree', 'list', '--porcelain')).map((wt) => rowFor(wt, latest));
  const worktreeIds = new Set(rows.filter((r) => r.id).map((r) => r.id));
  rows.push(...elsewhereRows(root, refs, { worktreeIds, me, mainBehindOrigin }));
  if (args.includes('--json')) {
    console.log(JSON.stringify(sessionsData(rows, Date.now()), null, 2));
  } else {
    printTable(rows);
  }
}
