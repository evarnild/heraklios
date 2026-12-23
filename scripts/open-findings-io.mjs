// §129 B14: the git half of the open-findings rule: whether a hash is in the
// reviewed code, and what main says about a follow-up intent. Any git error
// answers "no", so the finding stays open.
import { konmariCommits } from './deliver-lib.mjs';
import { parseMetadata } from './intent-check-lib.mjs';
import { openFindings, ruleApplies, UNSTAMPED_NOTE } from './open-findings-lib.mjs';
import { git, intentDirsAt } from './session-io.mjs';

function facts(root, { reviewedCommit, konmariText }) {
  const listed = konmariCommits(konmariText);
  return {
    isFixed(hash) {
      if (listed.some((h) => h.startsWith(hash) || hash.startsWith(h))) return true;
      try {
        git(root, 'merge-base', '--is-ancestor', hash, reviewedCommit);
        return true;
      } catch {
        return false;
      }
    },
    followUp(id) {
      const dir = intentDirsAt(root, 'main').find((d) => d.startsWith(`${id}-`));
      if (!dir) return null;
      try {
        const metadata = parseMetadata(git(root, 'show', `main:intents/${dir}/metadata.yml`));
        const merged = typeof metadata.merged === 'string' && metadata.merged !== '';
        return { status: metadata.status, merged, intent: git(root, 'show', `main:intents/${dir}/intent.md`) };
      } catch {
        return null;
      }
    },
  };
}

/**
 * `{ open, openNote }` for the intent's committed review.md: the unsettled
 * findings and survivors, or the note when the report has no readable stamp.
 */
export function openFor(root, { reviewText, reviewHeader, konmariText, intentDir }) {
  if (!reviewHeader) return { open: [], openNote: null };
  const applies = ruleApplies(reviewText);
  if (applies !== 'yes') return { open: [], openNote: applies === 'unstamped' ? UNSTAMPED_NOTE : null };
  const id = /^intents\/(\d+)-/.exec(intentDir)[1];
  const reviewedCommit = reviewHeader['reviewed-commit'];
  return { open: openFindings({ text: reviewText, id, facts: facts(root, { reviewedCommit, konmariText }) }), openNote: null };
}
