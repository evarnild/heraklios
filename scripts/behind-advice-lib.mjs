// §126: the next action for an intent branch that is behind `main`, in the
// words every tool prints (`npm run sessions`, the inbox, §113's delivery stop,
// the spawned brief). Pure and a leaf: no git, no fs, no import.

/** The commands of the conflict route, run in the intent's worktree: verify before commit, as `update-branch` does. Never a rebase: push-branch never forces (§112). */
export const CONFLICT_COMMANDS = Object.freeze(['git merge --no-commit main', 'git add <resolved files>', 'npm run verify', 'git commit --no-edit', 'npm run push-branch -- <id>']);

/** The step between the merge and verify, in the notice and in the spawned brief: without the `git add`, the commit fails. */
export const RESOLVE_ANY = 'resolve any conflict and `git add` the resolved files';

/** The merge notice a coordinator drafts and sends only on the owner's word. */
export const NOTICE =
  'main moved (§<merged id> delivered by <who>). Merge `main` into `<branch>` (`git merge --no-commit main`, never a rebase), ' +
  RESOLVE_ANY +
  ', `npm run verify`, `git commit --no-edit`, then `npm run push-branch -- <id>`.';

/** A test for `CASES`: the check skipped the branch for one of these `UPDATE_REASONS` keys. */
const skippedFor = (keys) => (c) => c?.result === 'skipped' && keys.includes(c.key);

/** Skips only a maintainer can clear (§123 B19); `npm run sessions` and the inbox both say them by hand. */
const BY_HAND_SKIPS = ['origin-ahead', 'diverged', 'in-progress', 'prior-merge'];

/** First match wins. `check` is `update-branch --check`'s decision; anything unknown is an update, never a conflict route. */
const CASES = [
  [(c) => c?.result === 'conflict', 'merge-main'],
  [skippedFor(['session']), 'notice'],
  [(c) => c?.result === 'up to date', null],
  [skippedFor(['no-own-commits', 'holder']), null],
  [skippedFor(BY_HAND_SKIPS), 'by-hand'],
  [() => true, 'update'],
];

/** Per action: the words to say, the line label, and what a committed review adds. */
const ACTIONS = {
  update: { say: (id) => `update ${id}`, label: '', joint: ': ', reviewed: 'keeps the review; deliver also merges it as is' },
  'merge-main': { say: (id) => `merge main into ${id}`, label: 'conflicts', joint: ', ', reviewed: 'then /review: a new round' },
  notice: { say: (id) => `send §${id} the merge notice`, label: 'held by a session', joint: ', ', reviewed: '' },
  'by-hand': { say: (id, reason) => `update \u00a7${id} by hand: ${reason}`, label: 'by hand', joint: ', ', reviewed: '' },
};

const adviceFor = (action, id, reviewed, reason) => ({ action, say: ACTIONS[action].say(id, reason), clause: reviewed ? ACTIONS[action].reviewed : '' });

/** `{ action, say, clause }` for intent `id`, or null when nothing is due. */
export function behindAdvice({ id, reviewed = false, check }) {
  const action = CASES.find(([test]) => test(check))[1];
  return action === null ? null : adviceFor(action, id, reviewed, check?.reason);
}

/** The head of one behind line, e.g. `Behind main, conflicts (merge main into <id>)`. */
export function lineHead(action, reviewed) {
  const { say, clause } = adviceFor(action, '<id>', reviewed, '<reason>');
  const { label, joint } = ACTIONS[action];
  const states = [reviewed ? 'reviewed' : '', label].filter(Boolean).map((s) => `, ${s}`).join('');
  return `Behind main${states} (${say}${clause ? `${joint}${clause}` : ''})`;
}

/** Every line head, in the order `npm run sessions` prints the lines. */
export const LINE_HEADS = Object.freeze(Object.keys(ACTIONS).flatMap((action) => [lineHead(action, false), lineHead(action, true)]));
