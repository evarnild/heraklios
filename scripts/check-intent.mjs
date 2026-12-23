#!/usr/bin/env node
// `npm run check:intent [-- <branch>] [--base <ref>]`
//
// Verifies a change carries an intent id, that its intents/<id>-*/ folder
// holds what the declared type requires, that the required gates are
// recorded, and that the change's shape matches the declared type.
// Exit code: 0 PASS, 2 ROUTE (type does not fit — take the fuller path), 1 FAIL.
// The rules themselves live in intent-check-lib.mjs.
//
// Without <branch>: checks the working tree — committed, uncommitted and
// untracked changes since the merge base — against the working tree's intents/.
// With <branch>: checks that branch's commits against that branch's intents/,
// read from git, so it can run from any checkout.
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { blockerState, parseBlockers } from './blockers-lib.mjs';
import { withPaths, parseZeroContextDiff } from './autonomy-lib.mjs';
import { readMaintainersText } from './maintainers-io.mjs';
import { parseMaintainers, unionPeople } from './maintainers-lib.mjs';
import { checkChange, formatResult, parseArgs, parseBranch, parseMetadata, parseReviewHeader } from './intent-check-lib.mjs';
import { approvalProblem } from './live-approval.mjs';
import { lintCapOf, sharedFilesCheck } from './main-sync-lib.mjs';
import { measureRef } from './main-sync.mjs';
import { budgetVerdict, checkBudget, countLines, isBudgeted } from './size-budget-lib.mjs';
import { countUpdateMerges } from './update-branch-lib.mjs';

let opts;
try {
  opts = parseArgs(process.argv.slice(2));
} catch (e) {
  console.error(`check-intent: ${e.message}`);
  process.exit(1);
}
const git = (...a) => execFileSync('git', a, { encoding: 'utf8' }).trim();
const fromBranch = opts.branch !== null;
const branch = opts.branch ?? git('rev-parse', '--abbrev-ref', 'HEAD');
if (fromBranch) {
  try {
    git('rev-parse', '--verify', '--quiet', `${branch}^{commit}`);
  } catch {
    console.error(`check-intent: no such branch or commit "${branch}"`);
    process.exit(1);
  }
}
const parsed = parseBranch(branch);

/** The intents/ listing and file reader, from the named branch or the working tree. */
const source = fromBranch
  ? {
      dirs: () => git('ls-tree', '--name-only', `${branch}:intents`).split('\n').filter(Boolean),
      files: (dir) => git('ls-tree', '--name-only', `${branch}:${dir}`).split('\n').filter(Boolean),
      read: (path) => git('show', `${branch}:${path}`),
    }
  : {
      dirs: () => (existsSync('intents') ? readdirSync('intents') : []),
      files: (dir) => readdirSync(dir),
      read: (path) => readFileSync(path, 'utf8'),
    };

let intentDir = null;
let metadata = null;
let intentFiles = [];
let review = null;
let reviewText = null;
if (parsed) {
  let dirs = [];
  try {
    dirs = source.dirs();
  } catch {
    // No intents/ on that branch — checkChange reports the missing folder.
  }
  const dir = dirs.find((d) => d.startsWith(`${parsed.id}-`));
  if (dir) {
    intentDir = `intents/${dir}`;
    intentFiles = source.files(intentDir);
    if (intentFiles.includes('metadata.yml')) metadata = parseMetadata(source.read(`${intentDir}/metadata.yml`));
    if (intentFiles.includes('review.md')) {
      reviewText = source.read(`${intentDir}/review.md`);
      review = parseReviewHeader(reviewText);
    }
  }
}

// --no-renames: a rename would otherwise print as `a/{x => y}.ts`, which no
// path rule can classify.
const mergeBase = git('merge-base', opts.base, fromBranch ? branch : 'HEAD');
const numstat = fromBranch
  ? git('diff', '--numstat', '--no-renames', mergeBase, branch)
  : git('diff', '--numstat', '--no-renames', mergeBase);
const diff = numstat
  .split('\n')
  .filter(Boolean)
  .map((line) => {
    const [a, d, path] = line.split('\t');
    // Binary files report "-"; count them as one line so they are not invisible.
    return { path, added: a === '-' ? 1 : Number(a), deleted: d === '-' ? 0 : Number(d) };
  });
if (!fromBranch) {
  // A new file nobody has `git add`ed yet is still code arriving before its gate.
  for (const path of git('ls-files', '--others', '--exclude-standard').split('\n').filter(Boolean)) {
    const lines = readFileSync(path, 'utf8').split('\n').length;
    diff.push({ path, added: lines, deleted: 0 });
  }
}

// The size budget (§61, scripts/size-budget-lib.mjs): rules the lint cap can't see.
const BASELINE = 'scripts/size-baseline.json';
const tryGit = (...a) => {
  try {
    return execFileSync('git', a, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  } catch {
    return null;
  }
};
/** Lines of every budgeted file, from the branch's tree or the working tree. */
function measureBudgeted() {
  if (!fromBranch) {
    const tracked = git('ls-files', '--cached', '--others', '--exclude-standard').split('\n');
    const out = {};
    for (const path of tracked.filter((p) => p && isBudgeted(p))) {
      if (existsSync(path)) out[path] = countLines(readFileSync(path, 'utf8'));
    }
    return out;
  }
  return measureRef(process.cwd(), branch); // the same measuring deliver's post-merge check uses (§113 B7)
}
function checkSizeBudget(type) {
  const branchText = fromBranch ? tryGit('show', `${branch}:${BASELINE}`) : existsSync(BASELINE) ? readFileSync(BASELINE, 'utf8') : null;
  const baseText = tryGit('show', `${mergeBase}:${BASELINE}`);
  if (branchText === null && baseText === null) return { errors: [], routes: [] }; // this branch predates the budget
  const planFile = intentFiles.includes('plan.md') ? source.read(`${intentDir}/plan.md`) : '';
  const failures = checkBudget({
    measured: measureBudgeted(),
    baseline: branchText === null ? {} : JSON.parse(branchText),
    baseBaseline: baseText === null ? null : JSON.parse(baseText),
    planText: planFile,
  });
  return budgetVerdict(failures, type);
}

// blocked_by: whether a blocker is merged is read from main, never from this branch.
const mainIntentDirs = () => {
  try {
    return git('ls-tree', '--name-only', 'main:intents').split('\n').filter(Boolean);
  } catch {
    return [];
  }
};
const mainMetaOf = (blockerId) => {
  const dir = mainIntentDirs().find((d) => d.startsWith(`${blockerId}-`));
  if (!dir) return null;
  try {
    return parseMetadata(git('show', `main:intents/${dir}/metadata.yml`));
  } catch {
    return null;
  }
};
const onSomeBranch = (blockerId) =>
  git('for-each-ref', '--format=%(refname:short)', 'refs/heads')
    .split('\n')
    .some((b) => parseBranch(b)?.id === blockerId);
const blockers = parsed
  ? parseBlockers(metadata, parsed.id).items.map((b) => ({ ...b, state: blockerState(b.id, mainMetaOf, onSomeBranch) }))
  : [];

// The list a B4 stamp is checked against: main's and the checked tree's, united,
// so a handle added on main is valid on an older branch and this branch's own
// list counts before it merges. A missing file is an empty list.
const treeList = fromBranch ? tryGit('show', `${branch}:maintainers.yml`) ?? '' : readMaintainersText(process.cwd());
const maintainers = unionPeople(parseMaintainers(tryGit('show', 'main:maintainers.yml') ?? '').people, parseMaintainers(treeList).people);

// §116 B6, B9: what a by-auto live_checked is checked against, read only when one is recorded.
let evidence = null;
if (typeof metadata?.live_checked === 'string' && metadata.live_checked.includes(' by-auto ')) {
  const zero = tryGit('diff', '-U0', '--no-renames', mergeBase, ...(fromBranch ? [branch] : []), '--', 'package.json', 'eslint.config.js', 'src');
  const commit = review?.['reviewed-commit'];
  evidence = {
    reviewText,
    reviewedAt: commit && /^[0-9a-f]{4,40}$/.test(commit) ? tryGit('log', '-1', '--format=%cI', commit) : null,
    changes: withPaths(diff.map((d) => d.path), parseZeroContextDiff(zero ?? '')),
  };
}
// §116 F3, F6: an approval from before an undo, or (under the level) not given on the current review, does not count.
const recordText = intentDir ? (fromBranch ? tryGit('show', `${branch}:${intentDir}/metadata.yml`) : existsSync(`${intentDir}/metadata.yml`) ? readFileSync(`${intentDir}/metadata.yml`, 'utf8') : null) ?? '' : '';
const voidApproval = intentDir ? approvalProblem(process.cwd(), fromBranch ? branch : 'HEAD', intentDir, { text: recordText }) : null;
const judged = voidApproval ? { ...metadata, live_checked: [] } : metadata; // [] is an empty field
const result = checkChange({ branch, metadata: judged, intentDir, intentFiles, diff, review, blockers, maintainers, evidence });
if (voidApproval) result.notes.push(`live_checked ${voidApproval}: it counts as not recorded`);
if (parsed) {
  // §123 B18: update merges from main, information only: never an error, a route or part of the verdict.
  const tip = fromBranch ? branch : 'HEAD';
  const updates = countUpdateMerges(git('log', '--first-parent', '--merges', '--format=%s', `${mergeBase}..${tip}`).split('\n').filter(Boolean), parsed.id);
  if (updates.total > 0) result.notes.push(`updates from main: ${updates.total}`);
}
if (intentDir && result.type) {
  const budget = checkSizeBudget(result.type);
  result.errors.push(...budget.errors);
  result.routes.push(...budget.routes);
}
// §113 B17, B18: the lint cap only goes down on a branch; OVERVIEW.md and the grid are edited on main only.
{
  const pkgNow = fromBranch ? tryGit('show', `${branch}:package.json`) : existsSync('package.json') ? readFileSync('package.json', 'utf8') : null;
  const pkgBase = tryGit('show', `${mergeBase}:package.json`);
  const shared = sharedFilesCheck({ diff, capBranch: pkgNow === null ? null : lintCapOf(pkgNow), capBase: pkgBase === null ? null : lintCapOf(pkgBase) });
  result.errors.push(...shared.errors);
  result.routes.push(...shared.routes);
}
if (fromBranch && intentDir && git('rev-parse', '--abbrev-ref', 'HEAD') === branch) {
  // Branch mode reads git, so a review.md or live_checked: date still sitting
  // uncommitted in this checkout would be invisible to the merge check
  // (REVIEW-POLICY.md → "Merging": both are committed before it runs).
  const pending = git('status', '--porcelain', '--', `${intentDir}/review.md`, `${intentDir}/review-history.md`, `${intentDir}/metadata.yml`);
  if (pending) {
    result.errors.push(`${intentDir}: review.md, review-history.md or metadata.yml has changes not committed to ${branch}. Commit them, then re-run.`);
  }
}
const { verdict, text } = formatResult(result);
console.log(text);
process.exit(verdict === 'FAIL' ? 1 : verdict === 'ROUTE' ? 2 : 0);
