#!/usr/bin/env node
// `npm run update-branch -- <id> [--check] [--trailer "<line>"]... [--run "<who> <words>"]`
//
// Brings intent <id>'s branch up to date with main by MERGING main into it
// (never a rebase), in the intent's worktree: `git merge --no-ff --no-commit`,
// `npm run verify` on the uncommitted merge, then the commit; on a red it
// aborts the merge, so nothing is reset or left red. Run from the main
// checkout, on main. Never pushes (npm run push-branch does), never resolves a
// conflict. Spec: intents/123-auto-update-branch-from-main/spec.md. The
// decisions are update-branch-lib.mjs, the git half update-branch-io.mjs.
import { gitVersionOk, exitCode, parseUpdateArgs, resultLine, conflictReport } from './update-branch-lib.mjs';
import { gitVersionText, runUpdate, updateCheck } from './update-branch-io.mjs';
import { git, mainCheckout } from './session-io.mjs';
import { pathKey } from './session-lib.mjs';

const refuse = (why) => {
  console.error(`update-branch: refused: ${why}`);
  process.exit(1);
};

let opts;
try {
  opts = parseUpdateArgs(process.argv.slice(2));
} catch (e) {
  refuse(e.message);
}
if (!gitVersionOk(gitVersionText())) refuse('git 2.38 or later is needed (merge-tree --write-tree)');
const root = mainCheckout(process.cwd());
if (pathKey(git(process.cwd(), 'rev-parse', '--show-toplevel')) !== pathKey(root)) refuse('run it from the main checkout, not from a worktree');
if (git(root, 'rev-parse', '--abbrev-ref', 'HEAD') !== 'main') refuse('the main checkout is not on main');

let result;
try {
  result = opts.check ? updateCheck(root, opts.id, opts) : runUpdate(root, opts.id, opts);
} catch (e) {
  refuse(e.message);
}
if (opts.check && result.result === 'conflict') result = { ...result, result: 'would conflict' };
console.log(`update-branch: \u00a7${opts.id} ${resultLine(result)}`);
if (result.result === 'conflict' && result.commits) for (const l of conflictReport(result.paths, result.commits).slice(1)) console.log(l);
process.exit(exitCode(result));
