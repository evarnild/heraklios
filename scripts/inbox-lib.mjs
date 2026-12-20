// What waits on the owner (§115 B8), one generated list: `npm run inbox`,
// the "Waiting on you" section of `npm run sessions` and the orchestrator
// page's panel all print this, none keeps its own copy. Pure: the queue's
// `--json` rows in, ranked items out. The git half is inbox.mjs.
import { inScope, blockerIds } from './drain-lib.mjs';
import { parseAutoColumn, stopKind } from './stops-lib.mjs';

/** B8's order: a blocker of another open intent first, then answers that unblock a run, spec_accepted, live checks, out of rounds, deliveries, uncovered intents, rebases. */
export const RANKS = {
  blocker: 1,
  unblock: 2,
  'spec-gate': 3,
  'live-check': 4,
  'by-hand': 5,
  ready: 6,
  uncovered: 7,
  behind: 8,
};

/** The words to type, per stop kind (`<id>` is the intent). The owner copies them. */
function answerWords(kind, id, entry) {
  switch (kind) {
    case 'spec-gate':
      return `spec accepted ${id}`;
    case 'needs-answer':
      return 'answer in review.md, then `/drain`';
    case 'diff-read':
      return `read the diff, then /auto ${id}`;
    case 'red':
      return 'say the cause is cleared, then `/drain`';
    case 'live-check':
      return `live check approved ${id}, then /deliver ${id}`;
    case 'ready':
      return `/deliver ${id}`;
    case 'by-hand':
      return `say how to continue §${id} by hand`;
    case 'behind':
      return `rebase ${id}`;
    default: {
      const open = entry?.blocked_by_open ?? [];
      return open.length ? `/auto ${id} after ${open.map((b) => `§${b}`).join(', ')} merges` : `say /drain or /auto ${id}`;
    }
  }
}

const KIND_RANK = { 'needs-answer': 'unblock', 'diff-read': 'unblock', red: 'unblock' };

/**
 * Ranked items `{ id, title, stop, kind, answer, rank, link? }` for every
 * intent that waits on the owner, from queue rows. Options: `behind`, the
 * sessions rows `{ id, behind }` (a row with `behind > 0` is a `rebase <id>`
 * item); `reviewLinks`, `{ [id]: url }` of a live-check stop's evidence page.
 * Within a rank, an intent with fewer open ancestors comes first (a blocker
 * before the intents it blocks, B8's delivery order), then by id.
 */
export function inboxItems(entries, { behind = [], reviewLinks = {} } = {}) {
  const blockers = blockerIds(entries);
  const items = [];
  const byId = new Map(entries.map((e) => [String(Number(e.id)), e]));
  for (const e of entries) {
    if (!inScope(e)) continue;
    const auto = parseAutoColumn(e.auto);
    let kind = auto.authorized ? stopKind(auto.stopped) : 'uncovered';
    if (kind === 'none' || kind === 'blocker') continue; // the drain moves it, or it waits for a merge, not the owner
    const stop = auto.authorized ? auto.stopped : 'no run yet';
    const isBlocker = blockers.has(String(Number(e.id)));
    const rank = isBlocker ? RANKS.blocker : RANKS[KIND_RANK[kind] ?? kind];
    const item = { id: Number(e.id), title: e.title ?? '', stop, kind, answer: answerWords(kind, e.id, e), rank };
    if (kind === 'live-check' && reviewLinks[e.id]) item.link = reviewLinks[e.id];
    items.push(item);
  }
  for (const row of behind) {
    const e = byId.get(String(Number(row.id)));
    if (!(row.behind > 0) || !e || !inScope(e)) continue;
    items.push({ id: Number(row.id), title: e.title ?? '', stop: `behind main by ${row.behind}`, kind: 'behind', answer: answerWords('behind', row.id), rank: RANKS.behind });
  }
  const depth = (item) => (byId.get(String(item.id))?.blocked_by_open ?? []).length;
  return items.sort((a, b) => a.rank - b.rank || depth(a) - depth(b) || a.id - b.id);
}

/** The list as text: one block per item, or "Nothing waits on you." */
export function formatInbox(items) {
  if (!items.length) return 'Nothing waits on you.';
  return items
    .map((i) => [`§${i.id}  ${i.title}`, `    stop:  ${i.stop}`, `    say:   ${i.answer}`, ...(i.link ? [`    page:  ${i.link}`] : [])].join('\n'))
    .join('\n');
}

/** The "Waiting on you" block `npm run sessions` prints: a heading and the list, or '' when nothing waits. */
export function waitingSection(items) {
  return items.length ? `Waiting on you\n${formatInbox(items)}` : '';
}
