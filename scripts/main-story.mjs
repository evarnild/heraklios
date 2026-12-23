// §116: the git half of an intent's story on main. Deliver, undo, push, the
// autonomy checks, check:intent and the inbox all read what happened to an
// intent from here (storyOf in deliver-batch-lib.mjs decides), so an intent is
// judged by main and not by its branch tip. It never writes.
import { parseAutonomy } from './autonomy-lib.mjs';
import { automatic, isOpen, mainRefusal, mergedIds, storyOf, undoneLiveCheck } from './deliver-batch-lib.mjs';
import { gitOk } from './deliver-cleanup.mjs';
import { isBookkept } from './deliver-lib.mjs';
import { parseMetadata } from './intent-check-lib.mjs';
import { findIntentDir, git } from './session-io.mjs';

const lines = (text) => text.split(/\r?\n/).filter(Boolean);

/** `{hash, subject}` of the commits in `range`, newest first, children before parents. */
export function commitsIn(root, range, ...flags) {
  return lines(git(root, 'log', '--topo-order', ...flags, '--format=%H%x09%s', range)).map((l) => {
    const [hash, ...subject] = l.split('\t');
    return { hash, subject: subject.join('\t') };
  });
}

/** All of main: what was ever merged and undone. */
export const historyOf = (root) => (gitOk(root, 'rev-parse', '--verify', '-q', 'main') ? commitsIn(root, 'main') : []);

export const originKnown = (root) => gitOk(root, 'rev-parse', '--verify', '-q', 'origin/main');

/** `main`'s metadata.yml text for intent `id`, or ''. */
export function recordOnMain(root, id) {
  const dir = findIntentDir(root, id);
  return dir && gitOk(root, 'cat-file', '-e', `main:${dir}/metadata.yml`) ? git(root, 'show', `main:${dir}/metadata.yml`) : '';
}

export const metaOnMain = (root, id) => parseMetadata(recordOnMain(root, id));

/**
 * What main holds and origin does not (as last fetched): `commits` of the
 * first-parent line, their `subjects`, and the records of the intents they
 * merge. Empty when origin/main is unknown: a step that acts on it refuses
 * that case first.
 */
export function unpushed(root) {
  const commits = originKnown(root) ? commitsIn(root, 'origin/main..main', '--first-parent') : [];
  const subjects = commits.map((c) => c.subject);
  return { commits, subjects, metaById: Object.fromEntries(mergedIds(subjects).map((id) => [id, metaOnMain(root, id)])) };
}

/** `dir`'s metadata.yml at `ref`, or ''. */
const recordAt = (root, ref, dir) => (gitOk(root, 'cat-file', '-e', `${ref}:${dir}/metadata.yml`) ? git(root, 'show', `${ref}:${dir}/metadata.yml`) : '');

/** Was the open merge of `id` an automatic one? A hand-written `supervised` on main does not change what was merged (F10). */
export function isAutoMerge(root, id, story = storyOf(historyOf(root), id)) {
  if (automatic(recordOnMain(root, id))) return true;
  const dir = findIntentDir(root, id);
  if (!dir || isBookkept(metaOnMain(root, id))) return false;
  return story.live.some((m) => /^autonomy:.*\bdeliver\b/m.test(recordAt(root, `${m.hash}^2`, dir)));
}

const timeOf = (root, ...args) => Number(git(root, 'log', '-1', '--format=%ct', ...args)) || 0;

/** When main last lowered or undid `id` (seconds since the epoch), or 0. */
function loweredSince(root, id, story) {
  const dir = findIntentDir(root, id);
  const text = recordOnMain(root, id);
  const level = parseMetadata(text).autonomy;
  const lowered = /^autonomy:[^\r\n]*#\s*(lowered by|undone:)/m.test(text) || (story.merges.length > 0 && !!level && parseAutonomy(level).state !== 'deliver');
  const line = lowered ? timeOf(root, '-G^autonomy:', 'main', '--', `${dir}/metadata.yml`) : 0;
  return Math.max(line, story.revert ? timeOf(root, story.revert) : 0);
}

/** F2: why main's record of `id` stops an automatic step on a branch whose record is `metadata`, or null. */
export function refusalOnMain(root, id, metadata) {
  const story = storyOf(historyOf(root), id);
  const meta = metaOnMain(root, id);
  const stamps = [metadata?.autonomy, meta.autonomy].map((v) => parseAutonomy(v)).filter((l) => l.state === 'deliver').map((l) => l.stamp);
  return mainRefusal({ id, open: isOpen(story, meta), since: loweredSince(root, id, story), stamps });
}

const liveLine = (text) => /^live_checked:[^\r\n]*/m.exec(text)?.[0].trimEnd() ?? '';

/** F3: is the `live_checked:` in `text` (a metadata.yml) an approval of work main has since undone? */
export function liveCheckUndone(root, id, dir, text) {
  const reverts = historyOf(root)
    .filter((c) => c.subject.startsWith(`Revert §${id}:`))
    .map((c) => ({ at: timeOf(root, c.hash), line: liveLine(recordAt(root, `${c.hash}^`, dir)) }));
  return undoneLiveCheck(liveLine(text), reverts);
}

/**
 * F4, F5: does `branch` still hold commits that the newest undo in `story`
 * reverted? While the second parent of an undone merge is on the branch's own
 * first-parent line, a merge would bring back only what was committed after it,
 * whatever was added since. (Every branch rebased onto `main` also holds that
 * commit, through the merge, so plain ancestry cannot tell them apart.)
 */
export function holdsReverted(root, story, branch) {
  if (!story.undone || !story.group.length) return false;
  const own = lines(git(root, 'rev-list', '--first-parent', branch, `^${story.group[0].hash}^1`));
  return story.group.some((m) => own.includes(git(root, 'rev-parse', `${m.hash}^2`)));
}

/**
 * Does main's record of `id` speak for it, not `branch`'s? It does while main
 * holds an automatic merge of it that is not undone (the stops of such a
 * delivery are written there only), and after an undo until the branch is
 * rebuilt. The queue (and so the inbox and the drain), `npm run sessions` and
 * the orchestrator read the record this says.
 */
export function mainSpeaks(root, id, branch, history = historyOf(root)) {
  const story = storyOf(history, id);
  return story.live.length ? isAutoMerge(root, id, story) : holdsReverted(root, story, branch);
}

/**
 * §116 F1, F2 (A6): does origin/main, as last fetched, hold an undo of `id` that
 * main lacks? The one answer for "push main" and every merge of origin/main, for
 * `--auto` and for both `autonomy check` kinds. Nothing is fetched here, and an
 * origin/main that is only ahead answers no. Returns why it stops, with the way
 * out, or null.
 */
export function originUndoProblem(root, id) {
  if (!originKnown(root) || !commitsIn(root, 'main..origin/main').some((c) => c.subject.startsWith(`Revert §${id}:`))) return null;
  const held = `origin/main (as last fetched) holds an undo of §${id} that main lacks.`;
  const story = storyOf(unpushed(root).commits, id);
  if (story.live.length && !isAutoMerge(root, id, storyOf(historyOf(root), id))) {
    return `${held} main holds a delivery of it by hand that is not pushed, and merging origin/main would drop its work, so do not merge it. \`--undo\` reverts only an automatic delivery: what becomes of this one is the maintainer's to decide.`;
  }
  if (story.live.length) {
    return `${held} main holds a delivery of it that is not pushed, and merging origin/main would drop its work, so do not merge it by hand. Say "undo §${id}" (\`npm run deliver -- ${id} --undo --words "<your words>"\`), then "push main".`;
  }
  return `${held} Bring main up to date first (\`git merge --ff-only origin/main\` in the main checkout); \`npm run deliver -- ${id}\` then says what is left to do.`;
}

/** The same for every delivery main holds and origin does not: what a merge of origin/main would drop, or null. */
export function originUndoOfUnpushed(root) {
  const state = unpushed(root);
  const held = mergedIds(state.subjects).filter((id) => storyOf(state.commits, id).live.length);
  return held.map((id) => originUndoProblem(root, id)).find(Boolean) ?? null;
}
