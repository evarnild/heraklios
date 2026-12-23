// §116: whether a recorded `live_checked:` approval still counts. Delivery,
// the autonomy checks, check:intent and the queue (and so the inbox, the drain
// and the orchestrator page) all ask here, never whether the field is filled
// in. It never writes. §137 makes a wider rule of this for every delivery:
// `approvalProblem(root, ref, dir)` is the place it takes over.
import { gitOk } from './deliver-cleanup.mjs';
import { parseGate, parseMetadata, parseReviewHeader } from './intent-check-lib.mjs';
import { liveCheckUndone } from './main-story.mjs';
import { git } from './session-io.mjs';

const show = (root, ref, path) => (gitOk(root, 'cat-file', '-e', `${ref}:${path}`) ? git(root, 'show', `${ref}:${path}`) : '');

const liveLine = (text) => /^live_checked:[^\r\n]*/m.exec(text)?.[0].trimEnd() ?? '';

/** The level is `deliver`, or was until a lowering or an undo, whose comments say so. */
const UNDER_LEVEL = /^autonomy:.*(\bdeliver\b|#\s*undone:)/m;

const NOT_ON_REVIEW = 'was not given on the current review (under the autonomy level an approval counts for the review it was made after)';

/** The full hash of the `reviewed-commit` that `review.md` of `dir` names at `ref`, or null. */
function reviewedAt(root, ref, dir) {
  const commit = parseReviewHeader(show(root, ref, `${dir}/review.md`))['reviewed-commit'];
  return commit && gitOk(root, 'rev-parse', '--verify', '-q', `${commit}^{commit}`) ? git(root, 'rev-parse', `${commit}^{commit}`) : null;
}

/** The commit that gave the approval: the oldest one in `ref`'s history that wrote this very line. */
function givenIn(root, ref, path, line) {
  const touched = git(root, 'log', '--no-merges', '--full-history', '--reverse', '--topo-order', '--format=%H', `-S${line}`, ref, '--', path);
  return touched.split(/\r?\n/).filter(Boolean).find((c) => liveLine(show(root, c, path)) === line) ?? null;
}

/**
 * Is `line` an approval of the current review? It is when the `review.md` beside
 * it, in the commit that gave it, names the `reviewed-commit` the current one
 * names: so it was made after that commit, and not on an earlier review's steps.
 */
function onCurrentReview(root, ref, dir, line) {
  const path = `${dir}/metadata.yml`;
  if (liveLine(show(root, ref, path)) !== line) return true; // not committed yet: it is being given now
  const current = reviewedAt(root, ref, dir);
  const given = current && givenIn(root, ref, path, line);
  return !!given && reviewedAt(root, given, dir) === current;
}

/**
 * Why the approval of the intent in `dir` does not count at `ref`, or null (also
 * when none is recorded). It does not count when main has since undone the work
 * (A3), or, under the autonomy level, when it was not given on the current
 * review (B6, B8). `text` is the record being judged; `ref`'s own by default.
 */
export function approvalProblem(root, ref, dir, { text = show(root, ref, `${dir}/metadata.yml`) } = {}) {
  if (parseGate(parseMetadata(text).live_checked).state !== 'recorded') return null;
  const id = /^intents\/(\d+)-/.exec(dir)?.[1];
  if (liveCheckUndone(root, id, dir, text)) return 'is from before an undo of this intent';
  if (!UNDER_LEVEL.test(text)) return null;
  return onCurrentReview(root, ref, dir, liveLine(text)) ? null : NOT_ON_REVIEW;
}

/** The refusal of an automatic step when the review at `ref` owes a check and the recorded approval does not count, else null. */
export function owedRefusal(root, ref, dir, header) {
  if (header?.['live-check'] !== 'owed') return null;
  const why = approvalProblem(root, ref, dir);
  return why ? `a live check is owed and not recorded: the live_checked value ${why}` : null;
}
