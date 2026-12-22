// The pure half of `npm run claim` (§111): which commits a claim may push,
// whether the draft is still a draft, whether its id was taken, how to
// renumber it, and the words the person reads. No git, no fs. The git half is
// claim.mjs and main-sync.mjs.
import { GATE_FIELDS, parseGate, parseMetadata } from './intent-check-lib.mjs';
import { heldBy, holderVerdict } from './holder-lib.mjs';

const S = '\u00a7';

/** The filter given to `syncPlan`: a commit is a record when every path is under `intents/` (B6 step 2). */
export function recordOnly(commit) {
  if (commit.parents.length > 1) return 'is a merge commit, not a record';
  const other = commit.files.find((f) => !f.path.startsWith('intents/'));
  return other ? `touches ${other.path}, outside intents/` : null;
}

/**
 * The one unpushed commit that adds `intents/<id>-<slug>/metadata.yml`, as
 * `{commit, dir}` (dir is the folder name, `7-slug`), or null when there is
 * none. A commit that adds files in two folders, or touches anything outside
 * its one folder, comes back as `{commit, dir, problem}`.
 */
export function claimCommit(commits, id) {
  const re = new RegExp(`^intents/(${id}-[^/]+)/metadata\\.yml$`);
  const hit = commits.find((c) => c.files.some((f) => f.status === 'A' && re.test(f.path)));
  if (!hit) return null;
  const dir = re.exec(hit.files.find((f) => f.status === 'A' && re.test(f.path)).path)[1];
  const outside = hit.files.find((f) => !f.path.startsWith(`intents/${dir}/`));
  const problem = outside ? `the commit for ${S}${id} also touches ${outside.path}; the draft must be committed alone` : null;
  return { commit: hit, dir, problem };
}

/**
 * Why this `metadata.yml` is not a clean draft (B8): a gate recorded, a
 * holder that is another's or empty, a status other than `draft`. Empty list
 * when it is a draft. Applied only to a folder new to origin/main.
 */
export function draftProblems(metadataText, me) {
  const m = parseMetadata(metadataText);
  const out = [];
  for (const g of GATE_FIELDS) if (parseGate(m[g]).state !== 'empty') out.push(`${g} is set (a claim never carries a gate)`);
  if (!heldBy(m.holder)) out.push('holder: is empty (/intent sets it to this clone)');
  else if (holderVerdict({ id: m.id, holder: m.holder, me }).state === 'other') out.push(`holder: is ${m.holder}, not ${me}`);
  if (m.status !== 'draft') out.push(`status is "${m.status}", not draft`);
  return out;
}

/**
 * The first ref whose intents/ holds `<id>-*` that is not our own folder.
 * `dirsByRef` is `{ref: ['7-a', ...]}`. Returns `{ref, dir}` or null.
 */
export function takenElsewhere(id, dirsByRef, ownDir) {
  for (const [ref, dirs] of Object.entries(dirsByRef)) {
    const other = dirs.find((d) => d.startsWith(`${id}-`) && d !== ownDir);
    if (other) return { ref, dir: other };
  }
  return null;
}

/** A reason the draft cannot be renumbered any more ("nothing else exists yet"), or null. */
export function pastClaiming({ files = [], branches = [], worktrees = [], laterCommitsTouching = [] }) {
  const extra = files.filter((f) => f !== 'intent.md' && f !== 'metadata.yml');
  if (extra.length) return `the folder holds more than the draft (${extra.join(', ')}), so something may cite the id`;
  if (branches.length) return `a branch carries the id (${branches.join(', ')})`;
  if (worktrees.length) return `a worktree carries the id (${worktrees.join(', ')})`;
  if (laterCommitsTouching.length) return `a later unpushed commit touches the folder (${laterCommitsTouching.join(', ')})`;
  return null;
}

/**
 * Renumbers a draft: the folder prefix, the `id:` line, and `\u00a7<old>` (not
 * followed or preceded by a digit, so `\u00a71110` stays; `\u00a7<old>.2` is renamed)
 * in both texts and the commit message. Every other byte stays.
 */
export function renumber({ oldId, newId, dir, intentText, metadataText, message }) {
  const swap = (t) => t.replace(new RegExp(`(?<!\\d)${S}${oldId}(?!\\d)`, 'g'), `${S}${newId}`);
  return {
    dir: dir.replace(new RegExp(`^${oldId}-`), `${newId}-`),
    intentText: swap(intentText),
    metadataText: swap(metadataText).replace(new RegExp(`^id:([ \\t]*)${oldId}\\b`, 'm'), `id:$1${newId}`),
    message: swap(message),
  };
}

/** B12's sentence, word for word. */
export const unclaimedText = (id) =>
  `${S}${id} is unclaimed: the other computer may take the same id. Claim it with npm run claim -- ${id} before you start its spec or plan.`;

/** B11's renumbering line. */
export const renumberedText = (oldId, newId, otherHolder) =>
  `renumbered ${S}${oldId} \u2192 ${S}${newId} (${S}${oldId} was claimed from ${otherHolder || 'holder unknown'} first)`;

/** B10: git's own words, then the state of the draft and the retry command. */
export const rejectedText = (stderr, id) =>
  `The push was rejected, and not as a race:\n${String(stderr).trim()}\n${S}${id} is committed on main here and unclaimed. This rejection renumbered or rewrote nothing. Retry with: npm run claim -- ${id}`;

/** B6 step 2: every commit that is not a record, and where code on main goes. */
export const refusalText = (refused) =>
  [
    'claim pushes only record commits (files under intents/). These unpushed commits are something else, so nothing was pushed:',
    ...refused.map((r) => `  ${r.hash.slice(0, 7)} ${r.subject}: ${r.reason}`),
    `Code on main goes out with npm run deliver (${S}113), not with a claim.`,
    // §116 B16: a delivery waiting to be pushed has its own words.
    ...(refused.some((r) => /^Merge §\d+:/.test(r.subject)) ? ['auto-delivered changes wait to be pushed: say `push main` first, or `--no-claim`'] : []),
  ].join('\n');
