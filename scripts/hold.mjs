#!/usr/bin/env node
// `npm run hold -- <id> [--check] [--trailer "<line>"]...` (§110 B11)
//
// Sets intent <id>'s `holder:` to this clone's <handle>@<computer> with one
// commit on main (`§<id>: held by <who>`). Run it from the main checkout, only
// on the person's explicit request in the conversation. `--check` writes
// nothing: it prints whether the intent is mine, free or held by another
// (exit 0, 0, 1). It never pushes.
import { whoami } from './maintainers-io.mjs';
import { holderVerdict } from './holder-lib.mjs';
import { commitHolder, mainHolder, mainIntent } from './holder-io.mjs';
import { mainCheckout, git } from './session-io.mjs';
import { parseBranch } from './intent-check-lib.mjs';

const args = process.argv.slice(2);
const id = args.find((a) => /^\d+$/.test(a));
const check = args.includes('--check');
const trailers = args.flatMap((a, i) => (args[i - 1] === '--trailer' ? [a] : []));

const fail = (message, code = 1) => {
  console.error(`hold: ${message}`);
  process.exit(code);
};
if (!id) fail('usage: npm run hold -- <id> [--check] [--trailer "<line>"]...');

const root = mainCheckout(process.cwd());
const me = whoami(root);
if (!me.ok) fail(me.error);
const intent = mainIntent(root, id);
// --check on an intent main has no folder for: free, with a warning, the way spawn treats it.
if (!intent && check) {
  console.warn(`hold: main has no intents/${id}-*/ folder, so nothing records a holder; treating \u00a7${id} as free.`);
  console.log(`\u00a7${id} is free (no holder yet).`);
  process.exit(0);
}
if (!intent) fail(`main has no intents/${id}-*/ folder, so there is nothing to hold. Commit the intent on main first.`);

const verdict = holderVerdict({ id, holder: mainHolder(intent), me: me.who });
if (check) {
  console.log(verdict.state === 'other' ? verdict.message : `\u00a7${id} is ${verdict.state === 'mine' ? `held by you (${me.who})` : 'free (no holder yet)'}.`);
  process.exit(verdict.state === 'other' ? 1 : 0);
}
if (verdict.state === 'mine') {
  console.log(`\u00a7${id} is already held by ${me.who}; nothing to do.`);
  process.exit(0);
}
const done = commitHolder(root, id, intent, me.who, trailers);
if (!done.ok) fail(done.why);
console.log(`\u00a7${id} is now held by ${me.who} (${done.hash} on main, not pushed).`);
console.log(`on main, not pushed: npm run claim -- ${id} pushes it (on your request)`);
const branches = git(root, 'for-each-ref', '--format=%(refname:short)', 'refs/heads').split(/\r?\n/).filter((b) => parseBranch(b)?.id === id);
if (branches.length) console.log(`A local branch for it exists here: ${branches.join(', ')}.`);
console.log(
  `Warning: work on \u00a7${id} that was never pushed from ${verdict.holder ?? 'the previous holder'}'s computer stays there. Push its branch from that computer first (or accept that it is lost); this command never pushes.`,
);
