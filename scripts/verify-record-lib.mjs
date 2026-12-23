// The pure half of the verify record (§128 B1, B3): reads the counts out of
// verify's own output and decides whether a record written by `npm run verify`
// covers the reviewed commit. No git and no fs; verify-record-io.mjs has those.
import { stripVTControlCharacters } from 'node:util';
import { warningCount } from './deliver-lib.mjs';

/** What `npm run verify` runs, in order (the old `build && lint && test`). */
export const STEPS = ['npm run build', 'npm run lint', 'npm test'];

/** The parenthesised total of the last `Test Files` or `Tests` summary line, else 'unreadable'. */
function total(output, label) {
  const all = [...output.matchAll(new RegExp(`^\\s*${label}\\s+.*\\((\\d+)\\)\\s*$`, 'gm'))];
  return all.length ? Number(all.at(-1)[1]) : 'unreadable';
}

/** `{files, tests, warnings}` from the test step's and the lint step's output; each can be 'unreadable'. */
export function parseCounts({ testOutput, lintOutput }) {
  const test = stripVTControlCharacters(testOutput ?? '').replace(/\r\n/g, '\n');
  return {
    files: total(test, 'Test Files'),
    tests: total(test, 'Tests'),
    warnings: warningCount(stripVTControlCharacters(lintOutput ?? '')),
  };
}

const short = (hash) => String(hash).slice(0, 7);

/** The one line of a covering record (B3). */
export function coveredLine(r) {
  return `covered: ${short(r.head)} tree ${short(r.tree)}, green, ${r.files} files, ${r.tests} tests, ${r.warnings} warnings, ${r.end}`;
}

/** Reasons the latest record on HEAD is not a green, clean, readable run of the three steps. */
function recordReasons(r) {
  const reasons = [];
  const redStep = r.steps?.find((s) => s.exit !== 0);
  if (redStep) reasons.push(`the latest run on HEAD is red (${redStep.command} exit ${redStep.exit})`);
  else if (r.steps?.map((s) => s.command).join('\n') !== STEPS.join('\n')) reasons.push('the latest run on HEAD did not run build, lint and test');
  if (r.clean !== true) reasons.push('the worktree was not clean at that run');
  for (const key of ['files', 'tests', 'warnings']) {
    if (!Number.isInteger(r[key])) reasons.push(`unreadable ${key} count`);
  }
  return reasons;
}

/** Reasons the machine no longer matches the run: node_modules and node. */
function machineReasons(r, { modulesNow, nodeNow }) {
  const reasons = [];
  if (!r.modules || !modulesNow) reasons.push('no node_modules marker (node_modules/.package-lock.json)');
  else if (r.modules !== modulesNow) reasons.push('node_modules changed since that run');
  if (r.node !== nodeNow) reasons.push(`node changed (${r.node} at the run, ${nodeNow} now)`);
  return reasons;
}

/** Reasons no record is on HEAD. */
function missingReason(records, head) {
  const last = records.at(-1);
  if (!last) return 'no verify record';
  return `no verify run on HEAD ${short(head)} (the latest was on ${short(last.head)}: a commit or merge since then)`;
}

/**
 * Whether the records cover the commit (B3 rules 1-5). `records` are the lines
 * of verify-runs.jsonl, oldest first; `commit` is `--commit` resolved to a full
 * hash (null when unknown), `commitText` as typed; `dirtyNow` the porcelain
 * lines; `mutant` the mutant record or null.
 *
 * @returns {{covered: boolean, line: string}}
 */
export function coveredVerdict({ records, head, commit, commitText, dirtyNow, mutant, modulesNow, nodeNow }) {
  const reasons = [];
  if (commit !== head) reasons.push(`--commit ${commitText} is not HEAD ${short(head)}`);
  const latest = records.filter((r) => r.head === head).at(-1);
  if (latest) reasons.push(...recordReasons(latest), ...machineReasons(latest, { modulesNow, nodeNow }));
  else reasons.push(missingReason(records, head));
  if (dirtyNow.length) reasons.push(`the worktree is not clean now: ${dirtyNow.slice(0, 5).map((l) => l.slice(3)).join(', ')}`);
  if (mutant) reasons.push(`a mutant record exists (${mutant.file})`);
  if (reasons.length) return { covered: false, line: `not covered: ${reasons.join('; ')}` };
  return { covered: true, line: coveredLine(latest) };
}
