// §116 B13, B14: what waits to be pushed after automatic deliveries, whether it
// may go, and how an undo rewrites an intent's record. Pure: the git half is
// deliver-push.mjs.
import { isBookkept, insertAfterKey, setKeys } from './deliver-lib.mjs';
import { parseMetadata } from './intent-check-lib.mjs';
import { parseNamedStamp } from './maintainers-lib.mjs';

/** G2, B16: the stop of any other push of `main` while the batch waits. */
export const BATCH_WAITS = 'auto-delivered changes wait to be pushed: say `push main` first';

const mergeIdOf = (subject) => /^Merge §(\d+):/.exec(subject)?.[1] ?? null;

/** The ids of the `Merge §<id>:` subjects, each once, in the order given. */
export const mergedIds = (subjects) => [...new Set(subjects.map(mergeIdOf).filter(Boolean))];

/** Was `meta` (a parsed metadata.yml on main) delivered by auto? */
const byAuto = (meta) => parseNamedStamp(typeof meta?.delivered === 'string' ? meta.delivered : '')?.by === 'auto';

/** A2: how the bookkeeping subject of a finished auto merge ends: a person booked it, and it waits for "push main". */
export const PUSH_PENDING = '; push pending';

const commitsOfSubjects = (subjects) => subjects.map((subject) => ({ subject }));

/** One commit of the story, applied to it: a merge opens, a booking closes what is open, a revert undoes what is not yet undone. */
function tell(story, id, { hash, subject }) {
  if (subject.startsWith(`Merge §${id}:`)) {
    story.merges.push({ hash, state: 'open', books: [] });
    Object.assign(story, { undone: false, pending: false });
  } else if (subject.startsWith(`§${id}: merged (`)) {
    for (const m of story.merges) if (m.state === 'open') m.state = 'booked';
    story.merges.findLast((m) => m.state === 'booked')?.books.push(hash);
    story.pending = subject.endsWith(PUSH_PENDING);
  } else if (subject.startsWith(`Revert §${id}:`)) {
    story.group = story.merges.filter((m) => m.state !== 'undone');
    for (const m of story.group) m.state = 'undone';
    Object.assign(story, { undone: true, revert: hash, pending: false });
  }
}

/**
 * What `commits` (`{hash, subject}`, newest first: a range of main) say happened
 * to intent `id`. Every script that asks whether a delivery of an intent is
 * open, booked or undone asks here, never the branch tip or the newest merge
 * alone. `merges` (oldest first, each `open`, `booked` or `undone`), `live` (not
 * undone: what an undo must revert), `group` (what the newest revert undid),
 * `revert` (its hash), `undone` (the newest of merge and revert is the revert),
 * `pending` (finished by a person while a batch waited, A2).
 */
export function storyOf(commits, id) {
  const story = { merges: [], group: [], revert: null, undone: false, pending: false };
  for (let i = commits.length - 1; i >= 0; i -= 1) tell(story, id, commits[i]);
  story.live = story.merges.filter((m) => m.state !== 'undone');
  return story;
}

/**
 * Is a delivery in `story` merged and never booked? A record that says booked,
 * in a story with no booking subject, was booked by hand.
 */
export function isOpen(story, meta) {
  const booked = story.merges.some((m) => m.state === 'booked');
  return story.merges.some((m) => m.state === 'open') && !(isBookkept(meta ?? {}) && !booked);
}

/** The ids whose only deliveries in `commits` are undone ones: they and their reverts are safe to publish (A4). */
export function undoneOnly(commits) {
  return mergedIds(commits.map((c) => c.subject)).filter((id) => {
    const story = storyOf(commits, id);
    return story.undone && !story.live.length;
  });
}

/**
 * The push batch: the ids merged in `subjects` (`origin/main..main`) whose
 * record on main says `delivered: … by-auto …` (an undone one has that line
 * emptied, so it drops out), and those a maintainer finished after a red verify
 * while the batch waited (A2). `metaById` maps an id to its parsed record.
 */
export const batchOf = ({ subjects, metaById }) => mergedIds(subjects).filter((id) => byAuto(metaById[id]) || storyOf(commitsOfSubjects(subjects), id).pending);

/** Is the newest of `Merge §<id>:` and `Revert §<id>:` (subjects newest first) the revert? */
export const wasUndone = (subjects, id) => storyOf(commitsOfSubjects(subjects), id).undone;

/**
 * The ids with a merge in `subjects` (newest first) that is neither booked nor
 * undone: a delivery stopped by a red verify. A push would publish it, so it
 * blocks one.
 */
export const unfinishedOf = ({ subjects, metaById }) => mergedIds(subjects).filter((id) => isOpen(storyOf(commitsOfSubjects(subjects), id), metaById[id]));

/** B13: may the batch go out? A refusal names every change whose sampled read is owed. */
export function pushPlan({ batch, owedReads }) {
  const owed = batch.filter((id) => owedReads.includes(id));
  if (!owed.length) return { ok: true };
  const each = owed.map((id) => `§${id} (say \`sampled read §${id} clean\`, or \`found — <what>\`)`).join(', ');
  return { ok: false, message: `a sampled diff read is owed before the push: ${each}. Nothing was changed or pushed.` };
}

/**
 * F4: what to tell whoever holds an undone branch. Its commits are already in
 * `main` under the revert, so a plain rebase drops them; `base` is the merge
 * base of the undone merge's two parents, `where` the branch's worktree or null.
 */
export function rebaseAdvice({ base, branch, where, commits = null }) {
  const at = where ? `in ${where}` : 'with the branch checked out';
  if (commits) {
    return [
      `Rebuild the branch first (a maintainer's "rebase <id>"), ${at}. It took main in, so a rebase would replay what that brought, the undo among it, and drop work:`,
      `  git switch -C ${branch} main`,
      ...(commits.length ? [`  git cherry-pick --allow-empty --keep-redundant-commits ${commits.join(' ')}`] : []),
      "These are the branch's own commits, oldest first. A conflict in metadata.yml or review.md is expected: keep main's `autonomy:`, `live_checked:` and `auto_round:` lines; redo any conflict you settled in an update merge. Then a new review round.",
    ].join('\n');
  }
  return [
    `Rebase it first (a maintainer's "rebase <id>"), ${at}:`,
    `  git rebase --reapply-cherry-picks --onto main ${base} ${branch}`,
    "A plain rebase drops the work: these commits are already in main, under the revert. A conflict in metadata.yml or review.md is expected: keep main's `autonomy:`, `live_checked:` and `auto_round:` lines. Then a new review round.",
  ].join('\n');
}

const emptyKey = (text, key) => text.replace(new RegExp(`^${key}:[^\\r\\n]*`, 'm'), `${key}:`);

/** `key: value`, after `after` (or after `status:` in a record without that line). */
function setAfter(text, after, key, value) {
  try {
    return insertAfterKey(text, after, key, value);
  } catch {
    return insertAfterKey(text, 'status', key, value);
  }
}

/** Was the merge of this record an automatic one: booked by-auto, or left unbooked under a `deliver` level (lowered or not)? */
export function automatic(text) {
  const meta = parseMetadata(text);
  return byAuto(meta) || (!isBookkept(meta) && /^autonomy:.*\bdeliver\b/m.test(text));
}

const UNDONE_STOP = 'undone, rebase needed';
const undoneAutonomy = (who, words) => `supervised    # undone: ${who}: "${words.replace(/\s+/g, ' ').replace(/"/g, "'")}"`;

/** F5: the commands of an undo by hand. The commit subject is what every guard reads it from. */
export function byHandUndo({ reverts, dir, who, words, subject }) {
  return [
    'By hand in the main checkout. After a conflict: resolve it, `git add` the files, then `git revert --quit`, and go on.',
    ...reverts.map((args) => `  git revert --no-commit ${args.join(' ')}`),
    `Then in ${dir}/metadata.yml write these lines:`,
    '  status: in-review',
    '  merged:',
    '  delivered:',
    '  live_checked:',
    `  autonomy: ${undoneAutonomy(who, words)}`,
    `  auto_stopped: ${UNDONE_STOP}`,
    `  git add ${dir}/metadata.yml`,
    `  git commit -m "${subject.replace(/["$`\\]/g, '\\$&')}"`,
  ].join('\n');
}

const minuteOf = (ms) => Math.floor(ms / 60000);

/**
 * F3 (A3): is the `live_checked:` line `line` an approval from before one of
 * `reverts` (`{at: seconds, line}`, `line` the record the revert took out)? A
 * rebase replays the branch's commit that recorded it, so it counts as not
 * recorded. A date-only stamp is compared by day.
 */
export function undoneLiveCheck(line, reverts) {
  const stamp = /^live_checked:[ \t]*(\d{4}-\d{2}-\d{2})(T\d{2}:\d{2}Z)?/.exec(line);
  if (!stamp) return false;
  return reverts.some((r) => {
    if (r.line === line) return true;
    if (!stamp[2]) return stamp[1] < new Date(r.at * 1000).toISOString().slice(0, 10);
    return minuteOf(Date.parse(`${stamp[1]}${stamp[2].slice(0, -1)}:00Z`)) < minuteOf(r.at * 1000);
  });
}

/**
 * F2: why main's record stops an automatic step, or null. `open` as `isOpen`
 * says; `since` is when main last lowered or undid the intent (seconds, 0 when
 * never); `stamps` are the stamps of the `deliver` levels on the branch and on
 * main: one set after `since` is a maintainer raising it again (B5).
 */
export function mainRefusal({ id, open, since, stamps }) {
  if (open) return `a merge of §${id} is on main without its bookkeeping (a red verify?). A maintainer finishes it (/deliver ${id}) or undoes it (undo §${id}).`;
  if (since && !stamps.some((s) => minuteOf(Date.parse(s.replace(/Z$/, ':00Z'))) > minuteOf(since * 1000))) {
    return `main records §${id} as lowered or undone, and no later level: only a maintainer raises it to autonomy: deliver again (B5).`;
  }
  return null;
}

/**
 * B14 and G1: what `undo §<id>` writes. The record goes back to review at
 * `supervised`, with `merged:`, `delivered:` and `live_checked:` empty and the `undone` stop;
 * the subject says `(auto-delivered` so the scan counts the revert. Refuses a
 * merge origin already has, and one a person delivered (`waiting`: it is in the
 * push batch all the same, A2).
 * @returns {{ok:true, text:string, subject:string}|{ok:false, message:string}}
 */
export function undoPlan({ metadataText, id, title, who, words, mergeOnOrigin, waiting = false, auto = automatic(metadataText) }) {
  if (mergeOnOrigin) return { ok: false, message: `the merge of §${id} is on origin/main: the forward fix is a new intent.` };
  if (!waiting && !auto) return { ok: false, message: `§${id} was not delivered by auto, so there is nothing for --undo to do.` };
  let text = setKeys(metadataText, { status: 'in-review' });
  for (const key of ['merged', 'delivered', 'live_checked']) text = emptyKey(text, key); // A3: the new round's live check is approved again
  text = setAfter(text, 'review_tier', 'autonomy', undoneAutonomy(who, words));
  text = setAfter(text, 'auto_round', 'auto_stopped', UNDONE_STOP);
  return { ok: true, text, subject: `Revert §${id}: ${title} (auto-delivered, undone before push)` };
}

/** G3: the record of a pushed change no longer says `delivered, push pending`. */
export function clearPushedStops(text) {
  return String(parseMetadata(text).auto_stopped ?? '').startsWith('delivered') ? emptyKey(text, 'auto_stopped') : text;
}
