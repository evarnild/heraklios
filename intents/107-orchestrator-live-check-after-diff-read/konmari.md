<!-- generated-by: heraklios/konmari@0.1.0 -->
# §107 KonMari record

outcome: kept
base: f694335

## Tidied
- 57c5565 — tools/orchestrator/orchestrator-lib.mjs — the "result the owner can approve" test (`liveResult === 'pass' || liveResult === 'pass pending owner'`) was written twice, in `liveCheckGate` and `reviewStep`; folded into one `livePassed` helper, so the gate and the next step cannot drift apart. Mutant note for the re-run: O7 (the pass test in `reviewStep` → `!== null`) now lives in `livePassed`; there it also hits the gate, where the same change was the equivalent O3, so it is still killed by the `reviewStep` cases.

## Looked at and left
- `review === null ? null : liveCheckResult(review)` in `state.mjs` and `actions.mjs`: it mirrors the `parseReviewHeader` line beside it in both files, the neighbours' own pattern; making `liveCheckResult` accept null would differ from them.
- The local `no` helper in both `liveCheckGate` and `gateAllowed`: `liveCheckGate` was split out to keep `gateAllowed` small; sharing `no` means a module-level helper used across the file's other functions, beyond this diff.
- The readDiff branches in `reviewStep`: each line is pinned by a test and a killed mutant (M7, round 1); restructuring them is not a tidy-up worth the risk after three review rounds.
- `liveCheckResult` in `scripts/intent-check-lib.mjs`: placed next to `parseReviewHeader` and `diffReadNeeded` (review pass 10); no duplicate parser of `## Live check` exists elsewhere.

## Proposed refactor intents
- none
