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
// committed yet). §111: `--next-id` first fetches origin (never --prune, never
// a push; `--no-fetch` skips it) and also counts origin/main and the remote
// intent branches, so two computers do not draft the same id. The warning
// goes to stderr, stdout stays one number. The listing never fetches.
// The listing shows committed intents only (those on main). The pure half is queue-lib.mjs.
import { formatQueue, queueData } from './queue-lib.mjs';
import { queueIo } from './queue-io.mjs';
import { git } from './session-io.mjs';
import { fetchOrigin } from './main-sync.mjs';

const args = process.argv.slice(2);
const root = git(process.cwd(), 'rev-parse', '--show-toplevel');
const { collectEntries, allIntentIds, nextIdNow } = queueIo(root);

if (args.includes('--next-id')) {
  const fetched = args.includes('--no-fetch') ? { ok: true } : fetchOrigin(root);
  const id = nextIdNow();
  if (!fetched.ok) console.error(`not fetched (${fetched.reason}): \u00a7${id} is unclaimed until npm run claim -- ${id} succeeds`);
  console.log(id);
} else if (args.includes('--json')) {
  console.log(JSON.stringify(queueData(collectEntries(), { knownIds: allIntentIds() }), null, 2));
} else {
  process.stdout.write(formatQueue(collectEntries(), { knownIds: allIntentIds() }));
}
