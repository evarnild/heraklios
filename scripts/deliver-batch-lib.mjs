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

/** Was the newest merge of `id` (subjects newest first) booked with the A2 mark? */
function finishedUnpushed(subjects, id) {
  const booked = subjects.findIndex((s) => s.startsWith(`§${id}: merged (`) && s.endsWith(PUSH_PENDING));
  return booked >= 0 && booked < subjects.findIndex((s) => s.startsWith(`Merge §${id}:`)) && !wasUndone(subjects, id);
}

/**
 * The push batch: the ids merged in `subjects` (`origin/main..main`) whose
 * record on main says `delivered: … by-auto …` (an undone one has that line
 * emptied, so it drops out), and those a maintainer finished after a red verify
 * while the batch waited (A2). `metaById` maps an id to its parsed record.
 */
export const batchOf = ({ subjects, metaById }) => mergedIds(subjects).filter((id) => byAuto(metaById[id]) || finishedUnpushed(subjects, id));

/** Is the newest of `Merge §<id>:` and `Revert §<id>:` (subjects newest first) the revert? */
export function wasUndone(subjects, id) {
  const re = new RegExp(`^(Merge|Revert) §${id}:`);
  return subjects.map((s) => re.exec(s)?.[1]).find(Boolean) === 'Revert';
}

/**
 * The merges in `subjects` (newest first) that are neither booked nor undone:
 * a delivery stopped by a red verify. A push would publish it, so it blocks one.
 */
export const unfinishedOf = ({ subjects, metaById }) => mergedIds(subjects).filter((id) => !isBookkept(metaById[id] ?? {}) && !wasUndone(subjects, id));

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
export function rebaseAdvice({ base, branch, where }) {
  return [
    `Rebase it first (a maintainer's "rebase <id>"), ${where ? `in ${where}` : 'with the branch checked out'}:`,
    `  git rebase --reapply-cherry-picks --onto main ${base} ${branch}`,
    "A plain rebase drops the work: these commits are already in main, under the revert. A conflict in metadata.yml or review.md is expected: keep main's `autonomy:` and `live_checked:` lines. Then a new review round.",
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

/**
 * B14 and G1: what `undo §<id>` writes. The record goes back to review at
 * `supervised`, with `merged:`, `delivered:` and `live_checked:` empty and the `undone` stop;
 * the subject says `(auto-delivered` so the scan counts the revert. Refuses a
 * merge origin already has, and one a person delivered (`waiting`: it is in the
 * push batch all the same, A2).
 * @returns {{ok:true, text:string, subject:string}|{ok:false, message:string}}
 */
export function undoPlan({ metadataText, id, title, who, words, mergeOnOrigin, waiting = false }) {
  if (mergeOnOrigin) return { ok: false, message: `the merge of §${id} is on origin/main: the forward fix is a new intent.` };
  if (!waiting && !automatic(metadataText)) return { ok: false, message: `§${id} was not delivered by auto, so there is nothing for --undo to do.` };
  let text = setKeys(metadataText, { status: 'in-review' });
  for (const key of ['merged', 'delivered', 'live_checked']) text = emptyKey(text, key); // A3: the new round's live check is approved again
  text = setAfter(text, 'review_tier', 'autonomy', `supervised    # undone: ${who}: "${words.replace(/\s+/g, ' ').replace(/"/g, "'")}"`);
  text = setAfter(text, 'auto_round', 'auto_stopped', 'undone, rebase needed');
  return { ok: true, text, subject: `Revert §${id}: ${title} (auto-delivered, undone before push)` };
}

/** G3: the record of a pushed change no longer says `delivered, push pending`. */
export function clearPushedStops(text) {
  return String(parseMetadata(text).auto_stopped ?? '').startsWith('delivered') ? emptyKey(text, 'auto_stopped') : text;
}
