#!/usr/bin/env node
// `npm run push-branch -- <id>` (§112 B1, B2): pushes intent <id>'s own branch
// to origin, under the same name, and nothing else. Never forced, never main,
// never another branch, never with a prompt (a missing credential ends as
// "origin not reached", exit 3). It does not fetch. The rules are in
// push-branch-lib.mjs; this file only reads facts from git and runs the push.
import { spawnSync } from 'node:child_process';
import { whoami } from './maintainers-io.mjs';
import { mainCheckout, readIntentMetadataFromBranch, git } from './session-io.mjs';
import { branchFor } from './session-lib.mjs';
import { classifyPush, pushPlan, EXIT, PROMPT_FREE_ENV, PUSH_TIMEOUT_MS } from './push-branch-lib.mjs';
import { holderVerdict } from './holder-lib.mjs';
import { describeBranch, hasOrigin, intentRefs } from './branch-copy-io.mjs';

const tryGit = (cwd, ...args) => {
  try {
    return git(cwd, ...args);
  } catch {
    return null;
  }
};

const id = process.argv.slice(2).find((a) => /^\d+$/.test(a));
const refuse = (message, code = EXIT.refused) => {
  console.error(`push-branch: refused: ${message}`);
  process.exit(code);
};
if (!id) refuse('usage: npm run push-branch -- <id>');

const root = mainCheckout(process.cwd());
let found;
try {
  found = readIntentMetadataFromBranch(root, id);
} catch (e) {
  refuse(e.message);
}
if (!found) refuse(`there is no local branch for \u00a7${id}`);
const who = whoami(root);
// B9: the holder this computer sees (the speaking copy, as last fetched; push-branch never fetches).
const seen = describeBranch(root, id, intentRefs(root).get(id), { me: who.ok ? who.who : null });
const verdict = holderVerdict({ id, holder: seen?.holder, me: who.ok ? who.who : null });
const plan = pushPlan({
  id,
  branch: found.branch,
  intentBranch: branchFor(found.metadata),
  verdict,
  hasOrigin: hasOrigin(root),
  who,
  hasUpstream: Boolean(tryGit(root, 'config', '--get', `branch.${found.branch}.remote`)),
});
if (plan.refused) refuse(plan.refused);

const tip = () => tryGit(root, 'rev-parse', '--verify', '--quiet', `refs/remotes/origin/${found.branch}`);
const before = tip();
const r = spawnSync('git', plan.args, {
  cwd: root,
  encoding: 'utf8',
  env: { ...process.env, ...PROMPT_FREE_ENV },
  timeout: PUSH_TIMEOUT_MS,
});
const done = classifyPush({ code: r.error ? 1 : r.status, stderr: r.error ? String(r.error.message) : r.stderr, before, after: tip(), branch: found.branch });
(done.code === 0 ? console.log : console.error)(`push-branch: ${done.text}`);
process.exit(done.code);
