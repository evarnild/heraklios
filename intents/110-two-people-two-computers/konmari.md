<!-- generated-by: heraklios/konmari@0.1.0 -->
# §110 KonMari record

outcome: kept
base: 9fdf5b2

## Tidied
- 7ddea85 — scripts/holder-lib.mjs, scripts/holder-io.mjs, scripts/queue.mjs — `heldBy` (holder-lib) is exported; `mainHolder` (holder-io) and the queue's holder line were each a second copy of "a non-empty string, else null" and now call it. Mutant M28 (the holder taken from the branch) moves from `queue.mjs:75` to `queue.mjs:76` and is still killed (`heldBy(picked.metadata.holder)`: 1 failed in `scripts/queue.test.mjs`, restored by copy).
- e620833 — scripts/intent-check-lib.mjs — `holderProblem` and `deliveredProblem` repeated the same unset test (`undefined`, `''`, `[]`); one local `isUnset` now holds it. Mutant Mmsg's target (the `<stamp>` message) moves from line 307 to 310, its text unchanged.

## Looked at and left
- `parseGate`'s own empty test (`undefined` or `[]`, not `''`): it differs from `isUnset` on purpose (an empty-string gate is malformed, not empty), so it stays apart.
- The `--trailer` flatMap repeated in `scripts/hold.mjs` and `scripts/spawn-intent.mjs`: one line each, in two CLIs that parse their arguments differently (deliver has `parseShipArgs`); a shared helper would need a home neither has.
- The `<handle>@<computer>` pattern written three times (`isKnownPerson`, `NAMED_RE` in maintainers-lib, `holderProblem` in intent-check-lib): each serves a different shape (captured, embedded in a stamp, bare test); folding them is a larger change than this intent's lines.
- `maintainers-io.mjs`'s `config()` and `readMaintainersText` call `execFileSync` instead of `session-io`'s `git`: they need the swallow-on-failure behaviour `git` does not give.
- `holder-lib` importing `insertAfterKey` from `deliver-lib` (review pass 10 nit): moving the line-editing helpers is a cross-module refactor; proposed below.
- Skill, policy and README prose: settled by the round-3/4 review wording; no dead text or duplicated paragraph worth removing.

## Proposed refactor intents
- refactor: move the metadata line editors (`splitLines`, `endingOf`, `setKeys`, `insertAfterKey`) out of `deliver-lib.mjs` into a small `metadata-edit-lib.mjs`, so `holder-lib` and the orchestrator's `gateWrite` do not depend on the deliver module; one `PERSON_RE` for `<handle>@<computer>` could go with it into `maintainers-lib.mjs`.
