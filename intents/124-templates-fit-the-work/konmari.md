<!-- generated-by: heraklios/konmari@0.1.1 -->
# §124 KonMari record

outcome: kept
base: 527a649

## Tidied
- 0825c7c — scripts/deliver-lib.mjs — `routeReasonStated`'s flag `inTypeCheck` renamed `skipped`: since B19 it skips `## Earlier rounds` too, so the old name no longer said what it held (architecture principle on names matching their neighbours; no behaviour change).

## Looked at and left
- `scripts/check-intent.test.mjs` sandbox guard (`inside`, `inSandbox`): no `scripts/test-support/` folder or other path-containment helper exists on this branch, so there is nothing to reuse; the guard is local to the one test file that runs git.
- The own-file list in `deliver-lib.mjs` (`commitAccepted`'s set and the `unreviewed-changes` message) and in `check-intent.mjs` (the `git status` paths and its error message): each pair repeats the names, but deriving the message from the list would change no behaviour only if the wording stays exact; left, as the duplication is two lines each and the messages are asserted text.
- `templates-docs.test.mjs` exports its helpers (`templateHeadings`, `skillHeadings`, `withoutTrailingKonMari`) from a test file: the same pattern as its neighbour `gate-forms-docs.test.mjs` (`OLD_FORM`); no other file imports them yet.
- `review-layout.test.mjs`: a read-only fixture builder used only there; no existing helper builds review.md text.
- `inbox-lib.mjs` `needsAnswerWords`: one new function with its own reason to change; no duplicate.
- Templates, skills and policy prose: reworded by the intent itself, reviewed over three rounds; no dead text found.

## Proposed refactor intents
- none
