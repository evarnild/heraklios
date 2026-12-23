<!-- generated-by: heraklios/konmari@0.1.3 -->
# §126 KonMari record

outcome: kept
base: b5e8ea68

## Tidied
- f9b3068f — scripts/behind-advice-lib.mjs — the "skipped for one of these keys" test was written out three times in `behindAdvice`'s case table; one helper, `skippedFor`, replaces them, and `notHere` is gone (each case is its own row)
- d4d30df6 — scripts/main-sync-lib.mjs — `mergeRoute` filtered `git add` out of `CONFLICT_COMMANDS` and put the resolve line back by position; it now replaces that entry in place, so the order has one home (principle 6)

## Looked at and left
- `inbox-lib.mjs`'s `ID_WORDS` beside `updateItem`'s `advice.say`: both take their words from `behindAdvice`; folding them would make `makeItem` compute words only to overwrite them, and §138 changes this code.
- `sessions.mjs` scans the queue twice (`behindChecks`, then `loadInbox`): sharing it needs a wider interface, and the costly update check already runs once.
- `NOTICE`, read by no production code: the doc test holds the `/sessions` skill to it, and the plan asks for it.
- The command sequence in `NOTICE` and in the spawned brief: prose pinned by tests, not a copy of `CONFLICT_COMMANDS`.
- The paragraphs repeated in `/auto`, `/drain` and `/sessions`: pinned by tests, and §138 rewrites them.
- The sandbox helpers of `behind-route.test.mjs`: a test file changes only for a moved or renamed symbol.
- `\u00a7` beside `§` in `behind-advice-lib.mjs`: the scripts mix both forms.
- Review round 5's F1 and F2, and everything that came from `main` (§127, §128): out of reach.
- Review mutants on the moved lines (round 1's L2 to L7; MS1 and MS2 of rounds 1 and 2): not run here; the coordinator re-applies them. Round 5's R1 to R5 are not touched.

## Proposed refactor intents
- none
