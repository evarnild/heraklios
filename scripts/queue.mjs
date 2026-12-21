#!/usr/bin/env node
// `npm run queue [-- --json | --next-id]`
//
// The intent queue (§47), generated on demand from each intent's
// metadata.yml and git; nothing is written to disk and nobody edits a queue
// by hand. Lists every intent in intents/ on `main`, taking status and gates
// from the intent's branch while that branch exists and is not merged (an
// implementer sets `in-review` there), else from main. `--next-id` prints the
// id `/intent` should take next: one more than the highest §N in
// plan-history.md, OVERVIEW.md, the intents/ of main and of every local
// branch, and the intents/ folders on disk here (a draft /intent has not
// committed yet). §111: `--next-id` first fetches origin (§112's fetch: --prune, 15 s
// cap, never a push; `--no-fetch` skips it) and also counts origin/main, the
// remote intent branches and origin's plan-history.md and OVERVIEW.md, so two
// computers do not draft the same id. The warning goes to stderr, stdout stays
// one number. The listing shows committed intents only (those on main, plus
// those another computer pushed, §112); it fetches origin first too. The pure half is queue-lib.mjs.
import { formatQueue, queueData } from './queue-lib.mjs';
import { queueIo } from './queue-io.mjs';
import { git } from './session-io.mjs';
import { fetchOrigin } from './branch-copy-io.mjs';

const args = process.argv.slice(2);
const root = git(process.cwd(), 'rev-parse', '--show-toplevel');
const { collectEntries, allIntentIds, nextIdNow } = queueIo(root);

// B7: fetch first, the failure line to stderr so --json stays JSON
const fetched = fetchOrigin(root, { noFetch: args.includes('--no-fetch') });
if (fetched.line && !args.includes('--next-id')) console.error(fetched.line);

if (args.includes('--next-id')) {
  const id = nextIdNow();
  // B4: one stderr line when nothing was fetched (a failure, or no origin); --no-fetch stays silent
  const why = !fetched.ok ? fetched.line : fetched.skipped && !args.includes('--no-fetch') ? 'no origin remote' : null;
  if (why) console.error(`not fetched (${why}): \u00a7${id} is unclaimed until npm run claim -- ${id} succeeds`);
  console.log(id);
} else if (args.includes('--json')) {
  console.log(JSON.stringify(queueData(collectEntries(), { knownIds: allIntentIds() }), null, 2));
} else {
  process.stdout.write(formatQueue(collectEntries(), { knownIds: allIntentIds() }));
}
