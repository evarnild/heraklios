// `npm run update-branch -- <id>` (§123): the pure decisions of bringing an
// intent branch up to date with main by MERGING main into it, never rebasing.
// No git, no fs here; the git half is update-branch-io.mjs and the CLI is
// update-branch.mjs. Spec: intents/123-auto-update-branch-from-main/spec.md.
import { commitMessage } from './deliver-lib.mjs';

/** merge-tree --write-tree needs git 2.38 (B3, Interpretations). */
export function gitVersionOk(text) {
  const m = /(\d+)\.(\d+)/.exec(String(text));
  if (!m) return false;
  const [major, minor] = [Number(m[1]), Number(m[2])];
  return major > 2 || (major === 2 && minor >= 38);
}

/**
 * `<id> [--check] [--trailer <line>]... [--run "<who> <words>"] [--no-merge-check]`.
 * `--no-merge-check` is for the inbox only (G2): it skips B2.7.
 */
export function parseUpdateArgs(argv) {
  const out = { id: null, check: false, trailers: [], run: null, noMergeCheck: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--check') out.check = true;
    else if (a === '--no-merge-check') out.noMergeCheck = true;
    else if (a === '--trailer') out.trailers.push(argv[++i] ?? '');
    else if (a === '--run') {
      out.run = (argv[++i] ?? '').trim();
      if (!out.run) throw new Error('--run needs "<who> <words>" (quoted), not an empty string');
    } else if (/^\d+$/.test(a) && out.id === null) out.id = a;
    else throw new Error(`unexpected argument "${a}"`);
  }
  if (out.id === null) throw new Error('usage: npm run update-branch -- <id> [--check] [--trailer "<line>"]... [--run "<who> <words>"]');
  return out;
}

/**
 * B2.1-B2.6, in order: `[key, failsWhen(facts), text(facts)]`. The first that
 * fails is the result's reason. A table, not an if chain, so each check is one
 * row and none can fall through to a later one.
 */
export const UPDATE_REASONS = [
  ['whoami', (f) => !f.whoamiOk, (f) => `whoami failed${f.whoamiError ? `: ${f.whoamiError}` : ''}`],
  ['holder', (f) => f.holderState === 'other', (f) => `held by ${f.holder}`],
  ['no-worktree', (f) => !f.hasWorktree, () => 'no worktree here'],
  ['wrong-branch', (f) => f.hasWorktree && f.worktreeBranch !== f.branch, (f) => `worktree is on ${f.worktreeBranch ?? 'no branch'}, not ${f.branch}`],
  ['dirty', (f) => !f.leftoverUpdate && f.dirty, () => 'uncommitted change in the worktree'],
  ['in-progress', (f) => !f.leftoverUpdate && Boolean(f.operation), (f) => `in progress: ${f.operation}`],
  ['session', (f) => f.sessionHeld, () => 'session holds it'],
  ['origin-ahead', (f) => /^behind origin/.test(f.originNote ?? ''), (f) => `origin ahead (${f.originNote})`],
  ['diverged', (f) => f.originNote === 'diverged', () => 'diverged from origin'],
];

/**
 * B2 as one decision from facts. Returns
 *  - `{ result: 'skipped', key, reason }` for the first failing check of B2.1-B2.6,
 *    and for "no own commits" and "prior merge" after a branch that is behind;
 *  - `{ result: 'up to date' }` when main has nothing the branch lacks;
 *  - `{ result: 'conflict', paths }` when B2.7 found one;
 *  - `{ result: 'would update', restart?, unchecked? }` otherwise.
 * `facts.merge` is `{ conflict, paths }` or null when B2.7 was not run (`--no-merge-check`).
 */
export function updateDecision(facts) {
  for (const [key, fails, text] of UPDATE_REASONS) {
    if (fails(facts)) return { result: 'skipped', key, reason: text(facts) };
  }
  if (!(facts.behind > 0)) return { result: 'up to date' };
  if (!(facts.ahead > 0)) return { result: 'skipped', key: 'no-own-commits', reason: 'no commits of its own (a fresh spawn is re-spawned, not merged)' };
  if (facts.priorMerge) return { result: 'skipped', key: 'prior-merge', reason: `main carries a Merge \u00a7${facts.id}: commit` };
  if (facts.merge?.conflict) return { result: 'conflict', paths: facts.merge.paths ?? [] };
  const out = { result: 'would update' };
  if (facts.leftoverUpdate) out.restart = true;
  if (!facts.merge) out.unchecked = true;
  return out;
}

/** B7. `updated`, `up to date`, `skipped` and `would update` exit 0; `conflict`, `not clean`, `would conflict` 4; `red` 5; `refused` 1. */
export function exitCode(result) {
  const kind = typeof result === 'string' ? result : result.result;
  switch (kind) {
    case 'conflict':
    case 'would conflict':
    case 'not clean':
      return 4;
    case 'red':
      return 5;
    case 'refused':
      return 1;
    default:
      return 0;
  }
}

/** B5. Subject, an optional `Run:` line, then the attribution trailers. */
export function updateMessage({ id, mainShort, run = null, trailers = [] }) {
  const subject = `\u00a7${id}: update from main (${mainShort})`;
  const body = run ? [`Run: ${run.replace(/^(\S+)\s+(.*)$/, (_, who, words) => `${who} "${words.replace(/"/g, "'")}"`)}`] : [];
  if (!body.length) return commitMessage(subject, trailers);
  const lines = trailers.map((t) => t.trim()).filter(Boolean);
  return `${subject}\n\n${body[0]}${lines.length ? `\n\n${lines.join('\n')}` : ''}\n`;
}

/** The update merge's subject: `§<id>: update from main (` (B18). One home, the scan and check:intent import it. */
export const updateSubjectRe = (id = null) => new RegExp(`^\u00a7${id === null ? '(\\d+)' : String(id)}: update from main \\(`);

/** `{ total, byId }` of update-merge subjects; with `id`, only that intent's. */
export function countUpdateMerges(subjects, id = null) {
  const re = updateSubjectRe(id);
  const byId = {};
  let total = 0;
  for (const s of subjects) {
    const m = re.exec(s);
    if (!m) continue;
    const who = id === null ? m[1] : String(id);
    byId[who] = (byId[who] ?? 0) + 1;
    total++;
  }
  return { total, byId };
}

/**
 * `git merge-tree --write-tree --name-only --no-messages` output: the tree OID
 * on the first line, and after it (a conflict) the conflicted paths. Exit 0 is
 * clean, 1 a conflict, anything else throws.
 */
export function parseMergeTree(stdout, code) {
  if (code !== 0 && code !== 1) throw new Error(`git merge-tree failed (exit ${code})`);
  const [tree, ...rest] = String(stdout).split(/\r?\n/);
  const paths = [];
  for (const line of rest) {
    if (!line.trim()) break;
    if (!paths.includes(line)) paths.push(line);
  }
  return { tree: tree.trim(), conflict: code === 1, paths: code === 1 ? paths : [] };
}

/**
 * B14. Whether the merge commit on the branch's first-parent line is a clean
 * update merge: two parents, `P2` from main (an ancestor of it, or, for commits
 * §113 rebased, a commit that merges into main with main's own tree, G1 b), its parents merge without conflict
 * and its tree is exactly that merge's tree. The subject is not checked.
 */
export function mergeVerdict({ parents, p2InMain, p2AddsNothing = false, conflict, treeEqual }) {
  if (parents.length !== 2) return { clean: false, why: `${parents.length} parents` };
  const [, p2] = parents;
  if (!p2InMain && !p2AddsNothing) return { clean: false, why: `second parent ${p2.slice(0, 7)} is not in main` };
  if (conflict) return { clean: false, why: 'its parents conflict' };
  if (!treeEqual) return { clean: false, why: "its tree is not git's merge of its parents" };
  return { clean: true, p2 };
}

/**
 * B11's lines for a conflict: the paths, then each main commit since the merge
 * base that touched them (`{hash, subject}`), with its `§<id>` from the subject.
 */
export function conflictReport(paths, commits) {
  const lines = [`conflict: ${paths.join(', ') || '(no paths reported)'}`];
  for (const c of commits) {
    const id = /^\u00a7(\d+)\b/.exec(c.subject)?.[1];
    lines.push(`  main ${c.hash.slice(0, 7)} ${id ? `\u00a7${id} ` : ''}${c.subject}`);
  }
  return lines;
}

/** The one result line. */
export function resultLine(r) {
  switch (r.result) {
    case 'skipped':
      return `skipped: ${r.reason}`;
    case 'conflict':
    case 'would conflict':
      return `${r.result}: ${(r.paths ?? []).join(', ')}`;
    case 'updated':
      return `updated ${r.old}..${r.new} (main ${r.mainShort}, +${r.count} commits from main)`;
    case 'refused':
      return `refused: ${r.reason}`;
    default:
      return r.reason ? `${r.result}: ${r.reason}` : r.result;
  }
}
