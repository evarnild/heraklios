// The drain's decisions (§115 B2, B3, B7), pure: which intents the owner's
// `/drain` covers, which of them can move now, and which runs start in this
// pass. The loop itself is .claude/skills/drain/SKILL.md; this only decides.
// Entries are the rows of `npm run queue -- --json` (queue-lib's queueData):
// `{ id, status, gates, auto, merged, blocked_by, blocked_by_open, ... }`.
import { parseAutoColumn, stopKind } from './stops-lib.mjs';

/** At most this many open runs, counting runs the drain did not start (B7). */
export const RUN_LIMIT = 5;

const idKey = (id) => String(Number(id));

/** `gates` reads `I·S·P`, with `-` for a gate not recorded: the first letter is `intent_accepted`. */
const isAccepted = (entry) => entry.status !== 'draft' && String(entry.gates ?? '').startsWith('I');
const isMerged = (entry) => entry.status === 'done' || Boolean(entry.merged);
const isStopped = (entry) => entry.status === 'abandoned' || entry.status === 'deferred';

/**
 * Is the intent inside what a `/drain` message covers (B3): accepted, not
 * merged, and among the named ids when the message names any. Interpretation:
 * an abandoned or deferred intent is not open work, so it is not covered.
 */
export function inScope(entry, namedIds = []) {
  if (!isAccepted(entry) || isMerged(entry) || isStopped(entry)) return false;
  return namedIds.length === 0 || namedIds.map(idKey).includes(idKey(entry.id));
}

/** The ids to record `auto_authorized` for, ascending: B3's scope at the time of the message. */
export function drainScope(entries, namedIds = []) {
  return entries
    .filter((e) => inScope(e, namedIds))
    .map((e) => Number(e.id))
    .sort((a, b) => a - b);
}

/**
 * Can the drain start or resume `/auto` for this intent now (B2, B5)? All of:
 * in scope; no open blocker; its stop is none, a blocker stop (now clear, as
 * no blocker is open) or `ready for /deliver` (the dry run again); and no
 * session the drain did not start holds its worktree (`heldBy`: ids).
 */
export function canMove(entry, { heldBy = [], namedIds = [] } = {}) {
  if (!inScope(entry, namedIds)) return false;
  if ((entry.blocked_by_open ?? []).length !== 0) return false;
  const kind = stopKind(parseAutoColumn(entry.auto).stopped);
  if (kind !== 'none' && kind !== 'blocker' && kind !== 'ready') return false;
  return !heldBy.map(idKey).includes(idKey(entry.id));
}

/** The ids that some other open intent lists in `blocked_by` (B7: they start first). */
export function blockerIds(entries) {
  const out = new Set();
  for (const e of entries) {
    if (isMerged(e) || isStopped(e)) continue;
    for (const b of e.blocked_by ?? []) out.add(idKey(b.id));
  }
  return out;
}

/**
 * Which of the movable entries start now (B7): never past `limit` open runs,
 * blockers first (`blockers`, from blockerIds), then by id.
 * `heavyAllowed` is false while a heavy step runs: the pass may start the
 * run, but not a heavy step of it.
 * @returns {{ launches: object[], heavyAllowed: boolean }}
 */
export function nextLaunches(movable, { openRuns = 0, heavyRunning = false, limit = RUN_LIMIT, blockers = new Set() } = {}) {
  const slots = Math.max(0, limit - openRuns);
  const rank = (e) => (blockers.has(idKey(e.id)) ? 0 : 1);
  const ordered = [...movable].sort((a, b) => rank(a) - rank(b) || Number(a.id) - Number(b.id));
  return { launches: ordered.slice(0, slots), heavyAllowed: !heavyRunning };
}
