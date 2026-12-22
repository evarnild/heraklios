// §126: the next action for an intent branch that is behind `main`, in the
// words every tool prints (`npm run sessions`, the inbox, §113's delivery stop,
// the spawned brief). Pure and a leaf: no git, no fs, no import.

/** The commands of the conflict route, run in the intent's worktree. The route never rebases: push-branch never forces (§112). */
export const CONFLICT_COMMANDS = Object.freeze(['git merge main', 'git commit', 'npm run verify', 'npm run push-branch -- <id>']);

/** The merge notice a coordinator drafts and sends only on the owner's word. */
export const NOTICE =
  'main moved (§<merged id> delivered by <who>). Merge `main` into `<branch>` (`git merge main`, never a rebase), resolve any conflict, `npm run verify`, commit, then `npm run push-branch -- <id>`.';

const notHere = (c) => c?.result === 'up to date' || (c?.result === 'skipped' && ['no-own-commits', 'holder'].includes(c.key));

/** First match wins. `check` is `update-branch --check`'s decision; anything unknown is an update, never a conflict route. */
const CASES = [
  [(c) => c?.result === 'conflict', 'merge-main'],
  [(c) => c?.result === 'skipped' && c.key === 'session', 'notice'],
  [notHere, null],
  [() => true, 'update'],
];

/** Per action: the words to say, the line label, and what a committed review adds. */
const ACTIONS = {
  update: { say: (id) => `update ${id}`, label: '', joint: ': ', reviewed: 'keeps the review; deliver also merges it as is' },
  'merge-main': { say: (id) => `merge main into ${id}`, label: 'conflicts', joint: ', ', reviewed: 'then /review: a new round' },
  notice: { say: (id) => `send §${id} the merge notice`, label: 'held by a session', joint: ', ', reviewed: '' },
};

const adviceFor = (action, id, reviewed) => ({ action, say: ACTIONS[action].say(id), clause: reviewed ? ACTIONS[action].reviewed : '' });

/** `{ action, say, clause }` for intent `id`, or null when nothing is due. */
export function behindAdvice({ id, reviewed = false, check }) {
  const action = CASES.find(([test]) => test(check))[1];
  return action === null ? null : adviceFor(action, id, reviewed);
}

/** The head of one behind line, e.g. `Behind main, conflicts (merge main into <id>)`. */
export function lineHead(action, reviewed) {
  const { say, clause } = adviceFor(action, '<id>', reviewed);
  const { label, joint } = ACTIONS[action];
  const states = [reviewed ? 'reviewed' : '', label].filter(Boolean).map((s) => `, ${s}`).join('');
  return `Behind main${states} (${say}${clause ? `${joint}${clause}` : ''})`;
}

/** Every line head, in the order `npm run sessions` prints the lines. */
export const LINE_HEADS = Object.freeze(Object.keys(ACTIONS).flatMap((action) => [lineHead(action, false), lineHead(action, true)]));
