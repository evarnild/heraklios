// The stop reasons /auto writes into `auto_stopped` (.claude/skills/auto/SKILL.md,
// steps 1 and 9), sorted by who can clear them. One home for the lists, shared by
// the orchestrator's Auto button (`autoLaunch`), the drain (`canMove`) and the
// inbox, so the three cannot drift (§115 B5). Pure: no fs, no git.

/**
 * Stops whose resume needs the owner's *answer*, which an Auto click (it sends
 * only `/auto <id>`, to a headless session) cannot carry. The strings are the
 * ones .claude/skills/auto/SKILL.md writes, matched as prefixes (a stop may add detail).
 */
export const NEEDS_ANSWER = [
  'spec questions',
  'decision needed',
  'spec or plan amendment needed',
  'critical finding',
  'plan exists unapproved',
  'plan found the spec incomplete',
];
/** Stops the skill does not resume at all: the intent continues by hand. */
export const BY_HAND = ['out of rounds'];
/** Stops /auto writes at step 4 for an unmerged prerequisite or a broken blocked_by record (§71 B8, B16). */
export const BLOCKER_STOPS = ['blocked by', 'blocked_by record broken'];
/** The stop waiting for the owner's `spec_accepted`. */
export const SPEC_GATE = ['spec drafted'];
/** The stop waiting for the owner's approval of the live-check result. */
export const LIVE_CHECK = ['live check owed'];
/** The stop waiting for the owner to read the diff. */
export const DIFF_READ = ['escalate'];
/** The end state: the dry run is done and `/deliver <id>` is the owner's. */
export const READY = ['ready for /deliver', 'ready for /ship'];
/**
 * §116: an auto-delivered change is merged into local `main` and waits for the
 * maintainer's "push main". Written on `main` by the coordinator after
 * `npm run deliver -- <id> --auto`. Not a red: nothing needs fixing, and the
 * drain does not move it.
 */
export const DELIVERED = ['delivered'];
/**
 * Stops the owner clears by saying the cause is gone (/auto step 1's last row):
 * a red, an agent error, a mismatch, a mutant left in the worktree, a held
 * worktree, too many sessions.
 */
export const RED = [
  'red verify',
  'red check:intent',
  'agent error',
  're-check mismatch',
  'mutant left in worktree',
  'live check mismatch',
  'ship dry-run blocked',
  'branch push rejected',
  'branch push refused',
  'update from main red',
  'worktree held by another session',
  'too many sessions',
  'undone', // §116 B14: an auto-delivered merge was reverted before the push; the branch needs a rebase
];

/**
 * The stop of a conflict at one of /auto's update points (§123 B11, B20): only a
 * maintainer's rebase clears it. The update never resolves a conflict.
 */
export const CONFLICT = ['update from main conflict'];

export const startsWithAny = (text, list) => list.some((p) => text.startsWith(p));

/**
 * What kind of stop a reason is: `none` (no stop), `needs-answer`, `spec-gate`,
 * `live-check`, `diff-read`, `by-hand`, `blocker`, `delivered`, `ready`, `conflict` or `red`. A reason
 * no list knows is `red` too: the safe reading is that the owner must look,
 * never that it may be resumed unseen.
 */
export function stopKind(autoStopped) {
  const stop = typeof autoStopped === 'string' ? autoStopped.trim() : '';
  if (stop === '') return 'none';
  if (startsWithAny(stop, NEEDS_ANSWER)) return 'needs-answer';
  if (startsWithAny(stop, SPEC_GATE)) return 'spec-gate';
  if (startsWithAny(stop, LIVE_CHECK)) return 'live-check';
  if (startsWithAny(stop, DIFF_READ)) return 'diff-read';
  if (startsWithAny(stop, BY_HAND)) return 'by-hand';
  if (startsWithAny(stop, BLOCKER_STOPS)) return 'blocker';
  if (startsWithAny(stop, DELIVERED)) return 'delivered';
  if (startsWithAny(stop, READY)) return 'ready';
  if (startsWithAny(stop, CONFLICT)) return 'conflict';
  return 'red';
}

/** True when some list names the reason (as `stopKind` would not fall back to `red` for it). */
export function isKnownStop(reason) {
  return [NEEDS_ANSWER, SPEC_GATE, LIVE_CHECK, DIFF_READ, BY_HAND, BLOCKER_STOPS, DELIVERED, READY, CONFLICT, RED].some((l) => startsWithAny(reason, l));
}

/**
 * §116 B5: does a stop lower the autonomy level to `supervised`? Every stop
 * that needs a person does. Only no stop, a blocker (waiting for a merge), the
 * spec gate (the drafted spec waits for its gate by design) and `delivered`
 * (the success) do not. A reason no list knows lowers it: fail safe.
 */
export const lowersAutonomy = (reason) => !['none', 'blocker', 'spec-gate', 'delivered'].includes(stopKind(reason));

/**
 * Reads the queue's `auto` column (`auto · r2 · live check owed`, queue-lib's
 * autoSummary): `{ authorized, round, stopped }`. An empty column is not
 * authorised; `auto` alone is a run with no stop yet.
 */
export function parseAutoColumn(text) {
  const parts = typeof text === 'string' && text !== '' ? text.split(' · ') : [];
  if (parts[0] !== 'auto') return { authorized: false, round: null, stopped: null };
  let rest = parts.slice(1);
  let round = null;
  if (/^r\d+$/.test(rest[0] ?? '')) {
    round = Number(rest[0].slice(1));
    rest = rest.slice(1);
  }
  return { authorized: true, round, stopped: rest.length ? rest.join(' · ') : null };
}

/** The broken-record stop (`blocked_by record broken`): only the owner fixing `blocked_by` clears it (§115 F2). */
export const isBrokenRecord = (stop) => typeof stop === 'string' && stop.trim().startsWith('blocked_by record broken');
