// What waits on a maintainer (§115 B8), one generated list: `npm run inbox`,
// the "Waiting on you" section of `npm run sessions` and the orchestrator
// page's panel all print this, none keeps its own copy. Pure: the queue's
// `--json` rows in, ranked items out. The git half is inbox-io.mjs.
import { behindAdvice } from './behind-advice-lib.mjs';
import { blockerIds, heldByOther, gateClearsStop, idKey, inScope } from './drain-lib.mjs';
import { branchFor } from './session-lib.mjs';
import { isBrokenRecord, parseAutoColumn, stopKind } from './stops-lib.mjs';

/** B8's order: a blocker of another open intent first, then answers that unblock a run, spec_accepted, live checks, out of rounds, deliveries, uncovered intents, behind branches. */
export const RANKS = {
  whoami: 0,
  blocker: 1,
  unblock: 2,
  'spec-gate': 3,
  'live-check': 4,
  'by-hand': 5,
  ready: 6,
  uncovered: 7,
  draft: 7,
  behind: 8,
  update: 8,
  'merge-main': 8,
  'merge-notice': 8,
  'update-by-hand': 8,
  held: 9,
};

/**
 * The place a `needs-answer` stop is answered, by stop (§124 B23): the spec and
 * plan questions live in their own `## Decisions`, an unapproved plan is
 * approved or redrafted, the rest are review findings.
 */
function needsAnswerWords(stop) {
  if (stop.startsWith('spec questions')) return 'answer in spec.md → Decisions, then `/drain`';
  if (stop.startsWith('plan found the spec incomplete')) return 'answer in plan.md → Decisions, then `/drain`';
  if (stop.startsWith('plan exists unapproved')) return 'approve plan.md (`plan_approved`) or say redraft, then `/drain`';
  return 'answer in review.md → Findings, then `/drain`';
}

/** `behindAdvice`'s words for a check decision (§126). */
const sayFor = (check) => (id) => behindAdvice({ id, check }).say;
const mergeWords = sayFor({ result: 'conflict' });
const updateWords = sayFor({ result: 'would update' });

/** The words for the kinds that need nothing but the id: a branch behind `main` and its conflict stop. */
const ID_WORDS = {
  behind: updateWords,
  update: updateWords,
  'merge-main': mergeWords,
  'merge-notice': sayFor({ result: 'skipped', key: 'session' }),
  conflict: (id) => `${mergeWords(id)}, then \`/drain\``,
};

/** The words to type, per stop kind (`<id>` is the intent). The maintainer copies them. */
export function answerWords(kind, id, entry, stop = '') {
  if (ID_WORDS[kind]) return ID_WORDS[kind](id);
  switch (kind) {
    case 'spec-gate':
      return `spec accepted ${id}`;
    case 'needs-answer':
      return needsAnswerWords(stop);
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
    case 'broken-record':
      return `fix \`blocked_by\` in §${id}'s metadata.yml, then \`/drain\``;
    case 'whoami':
      return 'fix it as the message says (`npm run whoami` prints this clone\'s person)';
    case 'held':
      return `npm run hold -- ${id}`;
    case 'draft':
      return `accept ${id}`;
    case 'needs-you':
      return `answer the session for §${id}`;
    default: {
      const open = entry?.blocked_by_open ?? [];
      return open.length ? `/auto ${id} after ${open.map((b) => `§${b}`).join(', ')} merges` : `say /drain or /auto ${id}`;
    }
  }
}

const KIND_RANK = { conflict: 'unblock', 'needs-answer': 'unblock', 'diff-read': 'unblock', red: 'unblock', 'broken-record': 'unblock', 'needs-you': 'unblock' };

/** An open draft whose `intent_accepted` is not recorded: it waits for `accept <id>`. */
const awaitsAcceptance = (e) => e.status === 'draft' && !String(e.gates ?? '').startsWith('I');

/**
 * The `{ id, behind }` rows for `inboxItems`: each open intent, with `countOf(branch)`
 * the commits `main` has that its branch lacks (not finite when the branch is missing).
 */
export function behindRows(entries, countOf) {
  const rows = [];
  for (const e of entries) {
    if (!inScope(e) || !e.type || !e.slug) continue;
    let behind = Number.NaN;
    try {
      behind = countOf(branchFor(e));
    } catch {
      continue; // a type with no branch prefix
    }
    if (Number.isFinite(behind)) rows.push({ id: Number(e.id), behind });
  }
  return rows;
}

/** One inbox item for intent `e`, with `id` as its row names it (the answer quotes that id). */
const makeItem = (id, e, stop, kind, rank) => ({ id: Number(id), title: e.title ?? '', stop, kind, answer: answerWords(kind, id, e, stop), rank });

/** The item for an intent's stop, or null when the drain moves it or no maintainer answer is due. */
function stopItem(e, blockers, reviewLinks) {
  const auto = parseAutoColumn(e.auto);
  let kind = auto.authorized ? stopKind(auto.stopped) : 'uncovered';
  if (kind === 'blocker' && isBrokenRecord(auto.stopped)) kind = 'broken-record'; // only a maintainer's fix clears it
  if (kind === 'none' || kind === 'blocker') return null; // the drain moves it, or it waits for a merge, not a maintainer
  if (gateClearsStop(e, kind)) return null; // the gate is recorded: the drain moves it
  const stop = auto.authorized ? auto.stopped : 'no run yet';
  const rank = blockers.has(idKey(e.id)) ? RANKS.blocker : RANKS[KIND_RANK[kind] ?? kind];
  const item = makeItem(e.id, e, stop, kind, rank);
  if (kind === 'live-check' && reviewLinks[e.id]) item.link = reviewLinks[e.id];
  return item;
}

/** Skips a maintainer must clear (§123 B19): their words are `update §<id> by hand: <reason>`. */
const BY_HAND_SKIPS = new Set(['origin-ahead', 'diverged', 'in-progress', 'prior-merge']);

/** A run that reaches one of /auto's update points covers the intent: not stopped on an answer (a `ready` one is dry-run again once main moves). */
const runCovers = (e, blockers, reviewLinks) =>
  parseAutoColumn(e.auto).authorized && (['none', 'blocker', 'ready'].includes(stopKind(parseAutoColumn(e.auto).stopped)) || stopItem(e, blockers, reviewLinks) === null);

/**
 * §123 B19: the item for a behind branch whose `update-branch --check` decision is `u`
 * (`row.update`), or null when nothing waits on a maintainer.
 */
function updateItem(row, e, covered) {
  const u = row.update;
  const advice = behindAdvice({ id: row.id, check: u });
  if (!advice) return null;
  const stop = `behind main by ${row.behind}`;
  const byHand = (reason) => ({ ...makeItem(row.id, e, `${stop}; ${reason}`, 'update-by-hand', RANKS['update-by-hand']), answer: `update \u00a7${row.id} by hand: ${reason}` });
  if (advice.action === 'merge-main') return makeItem(row.id, e, `${stop}; conflict in ${u.paths.join(', ')}`, 'merge-main', RANKS['merge-main']);
  if (advice.action === 'notice') return makeItem(row.id, e, `${stop}; ${u.reason}`, 'merge-notice', RANKS['merge-notice']);
  if (u.result === 'would update') return covered ? null : makeItem(row.id, e, stop, 'update', RANKS.update);
  if (u.result === 'skipped' && BY_HAND_SKIPS.has(u.key)) return byHand(u.reason);
  return makeItem(row.id, e, `${stop}; ${u.reason ?? u.result}`, 'update', RANKS.update);
}

/** The item for a session row in `needs you`, or null. */
function sessionItem(row, e) {
  if (!e || row.session?.state !== 'needs you' || !(inScope(e) || awaitsAcceptance(e))) return null;
  const detail = row.session.detail ? `: ${row.session.detail}` : '';
  return makeItem(row.id, e, `session needs you${detail}`, 'needs-you', RANKS[KIND_RANK['needs-you']]);
}

/**
 * Ranked items `{ id, title, stop, kind, answer, rank, link? }` for every
 * intent that waits on a maintainer, from queue rows. Options: `me` (this clone's
 * `<handle>@<computer>`: an intent another person holds is listed as `held by <who>`
 * instead of its stop, since the drain skips it, §110 F2); `sessions`, rows
 * `{ id, session: { state, detail } }` (one in `needs you` is an item); `behind`, the
 * rows `{ id, behind }` (a row with `behind > 0` is a behind
 * item, in `behindAdvice`'s words); `reviewLinks`, `{ [id]: url }` of a live-check stop's evidence page.
 * Within a rank, an intent with fewer open ancestors comes first (a blocker
 * before the intents it blocks, B8's delivery order), then by id.
 */
export function inboxItems(entries, { behind = [], reviewLinks = {}, sessions = [], me = null } = {}) {
  const blockers = blockerIds(entries);
  const items = [];
  const byId = new Map(entries.map((e) => [idKey(e.id), e]));
  for (const e of entries) {
    if (awaitsAcceptance(e)) {
      items.push(makeItem(e.id, e, 'draft, waiting for intent_accepted', 'draft', RANKS.draft));
    } else if (inScope(e) && heldByOther(e, me)) {
      items.push(makeItem(e.id, e, `held by ${e.holder}`, 'held', RANKS.held));
    } else if (inScope(e)) {
      items.push(stopItem(e, blockers, reviewLinks));
    }
  }
  for (const row of behind) {
    const e = byId.get(idKey(row.id));
    if (!(row.behind > 0) || !e || !inScope(e) || heldByOther(e, me)) continue;
    if (!row.update) {
      items.push(makeItem(row.id, e, `behind main by ${row.behind}`, 'behind', RANKS.behind));
    } else if (!parseAutoColumn(e.auto).stopped?.startsWith('update from main')) {
      items.push(updateItem(row, e, runCovers(e, blockers, reviewLinks)));
    }
  }
  for (const row of sessions) items.push(sessionItem(row, byId.get(idKey(row.id))));
  const depth = (item) => (byId.get(idKey(item.id))?.blocked_by_open ?? []).length;
  return items.filter(Boolean).sort((a, b) => a.rank - b.rank || depth(a) - depth(b) || a.id - b.id);
}

/** The list as text: one block per item, or "Nothing waits on you." */
export function formatInbox(items) {
  if (!items.length) return 'Nothing waits on you.';
  return items
    .map((i) => [`${i.kind === 'whoami' ? '!' : `§${i.id}`}  ${i.title}`, `    stop:  ${i.stop}`, `    say:   ${i.answer}`, ...(i.link ? [`    page:  ${i.link}`] : [])].join('\n'))
    .join('\n');
}

/** The "Waiting on you" block `npm run sessions` prints: a heading and the list, or '' when nothing waits. */
export function waitingSection(items) {
  return items.length ? `Waiting on you\n${formatInbox(items)}` : '';
}
