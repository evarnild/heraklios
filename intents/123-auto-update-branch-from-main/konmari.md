<!-- generated-by: heraklios/konmari@0.1.1 -->
# §123 KonMari record

outcome: kept
base: 22a4e028

## Tidied
- 6e9abd73 — scripts/update-branch-io.mjs — dropped a private copy of `withMessageFile` (same temp file, write, `fn(file)`, cleanup) and imported session-io's, with the `node:fs`/`node:os`/`node:path` imports only it used
- 68ffae41 — scripts/update-branch-lib.mjs — `updateMessage` hand-built the "subject, note, trailers" layout that `commitMessage(subject, trailers, note)` already builds; it now passes its `Run:` line as the note (same output with and without `--run`)
- d1d36667 — scripts/update-branch-io.mjs — the left-over update merge's subject test (`startsWith('§<id>: update from main (')`) uses `updateSubjectRe(id)`, the subject's one home (principle 6)
- 8b5c36ef — scripts/update-branch-io.mjs — `cleanUpdateMerge` repeated `mergeTreeOf`'s `merge-tree --write-tree --name-only --no-messages` call and parse; it calls `mergeTreeOf` inside the same try (a throw still reads as not clean)

## Looked at and left
- `scan-lib.mjs`'s `updateMergeCounts`, an alias of `countUpdateMerges`: `scan-lib.test.mjs` calls it, so removing it would change a test beyond an import.
- `update-branch-io.mjs`'s `run` beside `main-sync.mjs`'s `run`: different result shapes (`code` vs `ok`) and environment (main-sync sets `GIT_TERMINAL_PROMPT`); separate reasons to change.
- `inbox-lib.mjs`'s `runCovers` parses `e.auto` twice: cheap, readable, not a duplicate of other code.
- The `setup()` helpers of `update-branch.test.mjs` and `deliver-update.test.mjs`: they build different sandboxes.
- Everything that came from `main` through d5bb20d (§113's sync code, §125's `dora-lib`): out of reach.
- Review mutants R2, R3, M6, J1-J7, N1, N8: their lines are unchanged in text; the R3 line moved by one line, and its killing tests (deliver-update) pass.

## Proposed refactor intents
- none
