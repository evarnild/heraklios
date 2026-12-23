// §116 B8: the git half of `deliver --auto`'s gate. It reads what the branch
// holds and lets autonomy-lib.mjs's `deliverEligible` decide; it writes
// nothing, so a refusal leaves the repository as it was.
import { spawnSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { branchHasAutonomy, evidenceOf } from './autonomy-io.mjs';
import { deliverEligible, parseAutonomy, tierOfPaths } from './autonomy-lib.mjs';
import { Stop } from './deliver-cleanup.mjs';
import { routeReasonStated } from './deliver-lib.mjs';
import { owedRefusal } from './live-approval.mjs';
import { refusalOnMain } from './main-story.mjs';
import { readMaintainersText } from './maintainers-io.mjs';
import { parseMaintainers } from './maintainers-lib.mjs';

const CHECK_INTENT = join(dirname(fileURLToPath(import.meta.url)), 'check-intent.mjs');

/** `npm run check:intent -- <branch>` as deliver reads it: `{verdict, reasonStated, output}`. */
export function runCheckIntent(root, branch, reviewText) {
  const r = spawnSync(process.execPath, [CHECK_INTENT, branch], { cwd: root, encoding: 'utf8' });
  const verdict = r.status === 0 ? 'PASS' : r.status === 2 ? 'ROUTE' : 'FAIL';
  return { verdict, reasonStated: routeReasonStated(reviewText), output: (r.stdout || r.stderr || '').trim() };
}

/**
 * May `--auto` merge this intent (`loc` from deliver's `locate`)? Returns
 * `{ setter, levelStamp }` for the bookkeeping, or throws a Stop. An automatic
 * run only ever makes a fresh merge: one left unbooked by a red verify is
 * finished (or undone) by a maintainer.
 */
export function autoGate(root, loc, { merged, bookkept }) {
  const id = loc.metadata.id;
  if (merged && bookkept) return null; // already delivered: nothing to merge or book
  // F2: main, not the branch tip, says whether a merge is open, and whether the level was lowered or undone.
  const held = refusalOnMain(root, id, loc.metadata);
  if (held) throw new Stop('preconditions', `not eligible for --auto: ${held}`);
  if (!branchHasAutonomy(root, loc.branch)) throw new Stop('preconditions', 'branch predates §116: autonomy not applied');
  const ev = evidenceOf(root, loc.branch, loc.dir);
  const owed = owedRefusal(root, loc.branch, loc.dir, ev.header); // F6: an earlier round's approval does not count
  if (owed) throw new Stop('preconditions', `not eligible for --auto: ${owed}`);
  const people = parseMaintainers(readMaintainersText(root)).people;
  const verdict = deliverEligible({
    metadata: loc.metadata,
    reviewHeader: ev.header,
    reviewText: ev.reviewText ?? '',
    checkIntent: runCheckIntent(root, loc.branch, ev.reviewText ?? ''),
    tier: tierOfPaths(ev.changes),
    people,
  });
  if (!verdict.ok) throw new Stop('preconditions', `not eligible for --auto: ${verdict.reason}`);
  const level = parseAutonomy(loc.metadata.autonomy, people);
  return { setter: level.who, levelStamp: level.stamp };
}
