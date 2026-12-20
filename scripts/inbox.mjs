#!/usr/bin/env node
// `npm run inbox [-- --json]`
//
// Every intent that waits on the owner (§115 B8), ranked, with the words that
// move it. Generated from the queue's metadata and, for a live-check stop, the
// evidence page named in that intent's review.md; nothing is stored. The
// ranking and the text are inbox-lib.mjs, which `npm run sessions` and the
// orchestrator page read as well.
import { formatInbox } from './inbox-lib.mjs';
import { loadInbox } from './inbox-io.mjs';
import { git } from './session-io.mjs';

const root = git(process.cwd(), 'rev-parse', '--show-toplevel');
const items = loadInbox(root);
if (process.argv.includes('--json')) console.log(JSON.stringify(items, null, 2));
else console.log(formatInbox(items));
