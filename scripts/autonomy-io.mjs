// §116: the git half of the autonomy level. Reads what the pure checks in
// autonomy-lib.mjs need from an intent's branch: its review, the time of the
// reviewed commit and the changed paths and lines. It never writes.
import { execFileSync } from 'node:child_process';
import { parseReviewHeader, parseZeroContextDiff, withPaths } from './autonomy-lib.mjs';

/** Runs git in `cwd`; stdout trimmed, or null when git exits non-zero. */
export function tryGit(cwd, ...args) {
  try {
    return execFileSync('git', args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 64 * 1024 * 1024 }).trim();
  } catch {
    return null;
  }
}

/** Does the branch's tree carry the autonomy code? A branch that predates §116 gets "autonomy not applied". */
export const branchHasAutonomy = (root, branch) => tryGit(root, 'cat-file', '-e', `${branch}:scripts/autonomy-lib.mjs`) !== null;

/**
 * What a by-auto live check or delivery is judged on, from `branch`:
 * `{ reviewText, header, reviewedAt, changes }`. `reviewText` is null when the
 * branch has no committed review.md; `reviewedAt` is null when its
 * `reviewed-commit` is missing or not a commit. `changes` covers every path
 * changed since the merge base with `base`, with the `-U0` lines of the
 * three watched paths.
 */
export function evidenceOf(root, branch, dir, base = 'main') {
  const reviewText = tryGit(root, 'show', `${branch}:${dir}/review.md`);
  const header = reviewText === null ? {} : parseReviewHeader(reviewText);
  const commit = header['reviewed-commit'];
  const reviewedAt = commit && /^[0-9a-f]{4,40}$/.test(commit) ? tryGit(root, 'log', '-1', '--format=%cI', commit) : null;
  const mergeBase = tryGit(root, 'merge-base', base, branch);
  const paths = mergeBase ? (tryGit(root, 'diff', '--name-only', '--no-renames', mergeBase, branch) ?? '').split(/\r?\n/).filter(Boolean) : [];
  const zero = mergeBase ? (tryGit(root, 'diff', '-U0', '--no-renames', mergeBase, branch, '--', 'package.json', 'eslint.config.js', 'src') ?? '') : '';
  const metadataText = tryGit(root, 'show', `${branch}:${dir}/metadata.yml`) ?? '';
  return { reviewText, header, reviewedAt, changes: withPaths(paths, parseZeroContextDiff(zero)), metadataText };
}
