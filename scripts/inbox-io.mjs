// The git half of the inbox (§115 B8): reads the queue, each branch's distance
// behind main, the sessions waiting on the owner and the live-check evidence
// links, and hands them to inbox-lib. Shared by inbox.mjs and sessions.mjs, so
// both list the same items (B9).
import { undoneProblem, waitingBatch } from './deliver-push.mjs';
import { parseBranch } from './intent-check-lib.mjs';
import { RANKS, answerWords, behindRows, inboxItems, readOwed } from './inbox-lib.mjs';
import { whoami } from './maintainers-io.mjs';
import { queueData } from './queue-lib.mjs';
import { queueIo } from './queue-io.mjs';
import { git, readEvents } from './session-io.mjs';
import { branchFor, latestEventByWorktree, parseWorktreeList, pathKey, sessionState } from './session-lib.mjs';
import { parseAutoColumn, stopKind } from './stops-lib.mjs';
import { updateCheck } from './update-branch-io.mjs';

/** The text of review.md's `## Live check` section (up to the next `## ` heading), or ''. */
function liveCheckSection(text) {
  const m = /^##[ \t]+Live check[ \t]*\r?\n([\s\S]*?)(?=^##[ \t]|(?![\s\S]))/im.exec(text ?? '');
  return m ? m[1] : '';
}

/**
 * The live checker's private page: the last http(s) URL inside review.md's
 * `## Live check` section (a later round's page replaces an earlier one), or
 * null. Reads both `page: <url>` and `Evidence page (private): <url>`.
 */
export function reviewPageLink(text) {
  const urls = liveCheckSection(text).match(/https?:\/\/[^\s<>)\]]+/g) ?? [];
  const last = urls.at(-1);
  return last ? last.replace(/[.,;:]+$/, '') : null;
}

/** `{ id, session }` for every worktree on an intent branch, from the shared hook event log. */
function sessionRows(root) {
  const latest = latestEventByWorktree(readEvents(root));
  return parseWorktreeList(git(root, 'worktree', 'list', '--porcelain'))
    .map((wt) => ({ id: wt.branch ? (parseBranch(wt.branch)?.id ?? null) : null, session: sessionState(latest.get(pathKey(wt.path))) }))
    .filter((r) => r.id);
}

/** `updateCheck`, never throwing: a failure is read as a skip the maintainer sees (`update <id>` with the reason). */
function checkedUpdate(root, id, noMergeCheck) {
  try {
    return updateCheck(root, String(id), { noMergeCheck });
  } catch (e) {
    return { result: 'refused', reason: e.message };
  }
}

/** Does the branch of entry `e` still hold work that was undone on main? Never throws. */
function stillUndone(root, e) {
  try {
    return undoneProblem(root, { metadata: e, branch: branchFor(e), branchExists: true }) !== null;
  } catch {
    return false; // no such branch: nothing to rebase
  }
}

/**
 * §116 B13, G5: the shipped intents whose review on main owes a sampled read,
 * only those merged at or after §116's own merge (the older backlog is counted
 * by `sdlc:scan`, not listed). Before §116 is merged there are none. "At or
 * after" is by the `merged:` commit's date: a delivery made on the other
 * computer is not on main's first-parent line.
 */
export function owedReadsOf(root, io, shipped) {
  const cut = (shipped.find((e) => Number(e.id) === 116)?.merged ?? null);
  if (!cut) return [];
  const dateOf = (hash) => Number((hash ? io.tryGit('log', '-1', '--format=%ct', hash) : null) ?? Number.NaN);
  const since = dateOf(cut);
  return shipped
    .filter((e) => dateOf(e.merged) >= since) // NaN (no such commit) is never at or after
    .filter((e) => readOwed(io.tryGit('show', `main:intents/${e.id}-${e.slug}/review.md`)))
    .map((e) => ({ id: e.id, title: e.title }));
}

/**
 * The inbox items for the repository at `root`. `behind` is computed here
 * (`git rev-list --count <branch>..main` per open intent with a branch), so
 * `npm run inbox` and `npm run sessions` list the same `rebase <id>` items.
 * Each behind branch also carries what `update-branch --check` decides (§123 B19), read-only;
 * `noMergeCheck` (the orchestrator's poll, G2) skips its merge-tree.
 * A live-check stop's evidence link is read from review.md on the intent's
 * branch, else from main.
 */
export function loadInbox(root, { noMergeCheck = false } = {}) {
  const io = queueIo(root);
  const who = whoami(root);
  const myself = who.ok ? who.who : null; // no person for this clone: no holder is judged (as before §110)
  const data = queueData(io.collectEntries(), { knownIds: io.allIntentIds() });
  const { problems: _problems, ...groups } = data;
  const entries = Object.values(groups).flat();
  const behind = behindRows(entries, (branch) => {
    const n = io.tryGit('rev-list', '--count', `${branch}..main`);
    return n === null ? Number.NaN : Number(n);
  });
  for (const row of behind) {
    // §116 F4: an undone branch that was not rebuilt is told to rebase, never to update from main, which would not help.
    if (stillUndone(root, entries.find((e) => Number(e.id) === row.id))) row.update = { result: 'undone' };
    else if (row.behind > 0) row.update = checkedUpdate(root, row.id, noMergeCheck);
  }
  const reviewLinks = {};
  for (const e of entries) {
    if (stopKind(parseAutoColumn(e.auto).stopped) !== 'live-check') continue;
    const path = `intents/${e.id}-${e.slug}/review.md`;
    const text = io.tryGit('show', `${branchFor(e)}:${path}`) ?? io.tryGit('show', `main:${path}`);
    const link = reviewPageLink(text);
    if (link) reviewLinks[e.id] = link;
  }
  // §116 B11, F10: the merges waiting in origin/main..main, and the stop (a failed push has already emptied it, G3).
  const waiting = waitingBatch(root).map(Number);
  const pushPending = (groups.shipped ?? []).filter((e) => waiting.includes(Number(e.id)) || stopKind(parseAutoColumn(e.auto).stopped) === 'delivered');
  const items = inboxItems(entries, { behind, reviewLinks, sessions: sessionRows(root), me: myself, pushPending, owedReads: owedReadsOf(root, io, groups.shipped ?? []) });
  // An unknown clone must not look normal (§110 R6-3): one item first, naming what whoami says.
  if (!who.ok) items.unshift({ id: 0, title: 'This clone has no known person', stop: who.error, kind: 'whoami', answer: answerWords('whoami', 0), rank: RANKS.whoami });
  return items;
}
