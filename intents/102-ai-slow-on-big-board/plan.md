<!-- generated-by: heraklios/build-plan@0.2.0 -->
# §102 plan — The cautious and expected-value AI seats take seconds to minutes per move on a full board

Intent: [intent.md](intent.md) · Spec: none (fix)

Approved before any code exists. If the plan turns out wrong mid-execution,
stop, fix the plan, and re-approve — don't push through.

## Goal

Make one `ev` and one `lookahead` movement decision on the intent's fixture
(160 living units, 4 seats) finish in under 1 s, by doing less work for the
same answers: the opponent-reply probe scores only the attacks on the unit it
probes (direction A), and `pushCandidates` builds its enemy-ZOC set once
instead of once per pool unit (direction B). Every value the agent computes,
and so every action it chooses, stays the same. Directions C (per-board memo
of `wouldBeEliminatedByRetreat`) and D (hex index for `unitAt`) are not taken:
the measurement below shows A+B reach the target without them, and C carries
the cache-scope hazard the intent warns about.

## Measured evidence (before the plan; scratch probe, since deleted)

A scratch copy of the handover's probe, extended with a prototype of A (an
instance override of `enemyThreatAgainstUnit` that filters `legal` first) and
of B (a `vi.mock` of `./combat` whose `pushCandidates` passes its own ZOC set
to a copy of `legalRetreatHexes`' body), was run twice on `main` at `026bae6`
and then deleted. The machine was loaded by other jobs: the load gauge,
`pushCandidates` on a boxed unit, read **26–41 ms** against the handover's
15.3 ms, so every wall-clock number below is about 1.7–2.7× the handover's
scale.

| One movement decision on the fixture (seat 2) | Time | `evaluateAttack` calls | `pushCandidates` calls (time in them) |
| --- | --- | --- | --- |
| `ev`, today | 40 365 ms | 2 239 | 1 245 (36 374 ms) |
| `ev`, A only | 1 809 ms | 174 | 56 (1 358 ms) |
| `ev`, B only | 6 012 ms | 2 239 | 1 245 (2 273 ms) |
| `ev`, A+B | 559 ms | 174 | 56 (119 ms) |
| `lookahead`, A+B | 1 105 ms | 174 | 56 (187 ms) |
| `lookahead`, today | not run (handover: unfinished after 9.4 s; 8 decisions > 10 min) | | |

- `pushCandidates` on a boxed unit: 26.0 ms today → 1.76 ms with B (same run).
- **All four `ev` variants chose the same action** (`navalMove p2u43` to
  (33,4)), and so did `lookahead` with A+B.
- A loop of 8 decisions per tier with A+B, each action applied: `ev`
  627–1 015 ms, `lookahead` 595–1 134 ms (first run); a second run with
  timing wrappers (which add overhead) gave `ev` 869–1 125 ms and `lookahead`
  776–2 058 ms (the 2 058 ms is decision #0, the first in the process). The
  loop is not deterministic after a `ram`, because `applyAction` rolls it.
- What is left after A+B, from that breakdown (ev #0): `scoreLandMove` over
  821 destinations ≈ 330 ms, `swapCandidates` ≈ 470 ms (of which the exposure
  probes ≈ 270 ms, the rest `swappedClone`/`attackFrom`), `combatCandidates`
  ≈ 100–300 ms. None of it is in the probe's discarded-target work any more.
- Not measured: the idle-machine time after A+B, combat-phase decisions on
  the big board, and any naval-heavy position. Further measurement was
  stopped at the coordinator's request (the scratch file in `src/` was picked
  up by a `verify` on main), so the idle numbers are the implementer's to
  record (subtask 4).

## Risks

- **A changes a value through candidate order.** `combatCandidates` builds
  one candidate per defender with `order` = first index of that defender's
  attack in `legal`, and `pickBestDeterministic` breaks ties by `order`.
  Filtering `legal` changes the absolute indices. The argument that this is
  harmless is below (Subtask 1); the test pins it against a reference that
  runs the old code path.
- **A mistakes the target test.** Today's filter is `targetsUnit(c.action,
  unitId)` on the *candidate* (`defenderIds.includes`, or `board`'s
  `defenderId`). The new filter runs on `legal`, whose `landAttack`s are
  singletons (`combatCandidates` reads only `defenderIds[0]`). Using the same
  `targetsUnit` on `legal` keeps the two in step.
- **B drifts from `legalRetreatHexes`.** The rule body must exist once: the
  public `legalRetreatHexes` becomes a call to the internal variant with
  `hexesUnderZoc(state, unit.owner)`, so there is no second copy to diverge.
  The pool is filtered to `u.owner === unit.owner`, so the set
  `pushCandidates` already holds (`hexesUnderZoc(state, unit.owner)`) is the
  very set each pool unit's `legalRetreatHexes` would build.
- **Tests that pass whatever the code does.** Both failing-first tests must be
  seen red on today's code before the fix (record it in Progress), and each
  carries a calibration assertion so a broken counter can't pass silently.
- **Stale line citations.** §94 is rewriting these files' import specifiers;
  re-check the citations below before launch if §94 merges first.
- **The lint cap.** `package.json:12` has `--max-warnings 17`;
  `heuristicAgent.ts` holds 13 of them. `enemyThreatAgainstUnit` must stay
  under 80 lines and complexity 20; the new test file must not use `any`
  (`no-explicit-any` is an error — it is what failed main's `verify` on the
  scratch probe).
- **Drift-machine fall-through:** not touched by this change
  (`combatResolution.ts` keeps calling the same public functions).

## Verified against the codebase

Re-read on `main` at `026bae6`.

- `src/engine/heuristicAgent.ts:190` — `const LOOKAHEAD_CANDIDATE_LIMIT = 8;`
- `src/engine/heuristicAgent.ts:270` — `private combatCandidates(state: GameState, legal: Action[], mode: CombatScoringMode): Scored[]`; `:278-285` group attackers per defender in `legal` order, `orderByDefender` keeps the first index; `:310` `const group = mode === 'ev' ? this.buildAttackGroup(state, defender, eligible) : …`; `:315` `order: orderByDefender.get(defenderId)!`; `:319-326` one `board` candidate per `board` action, `order: index`.
- `src/engine/heuristicAgent.ts:370` — `buildAttackGroup`, the hill climb calling `evaluateAttack` (`:373`, `:381`) on `state` only; it reads, never writes, the board.
- `src/engine/heuristicAgent.ts:422` — `const enemyZoc = hexesUnderZoc(state, activeOwner);` (the movement decision's own per-call cache; untouched).
- `src/engine/heuristicAgent.ts:488-498` — `swapCandidates`; `:496` `exposure: (board, unitId) => this.enemyThreatAgainstUnit(structuredClone(board) as GameState, unitId)`.
- `src/engine/heuristicAgent.ts:588-605` — `bestAttackValueFrom` moves `unit.position`/`unit.charged` temporarily and restores them in `finally` (why C is not taken).
- `src/engine/heuristicAgent.ts:731-734` — `pickBestDeterministic`: `tied.reduce((a, b) => (a.order <= b.order ? a : b))` over `bestTied` (`:736-741`, scores within `TIE_EPSILON` of the max).
- `src/engine/heuristicAgent.ts:766-789` — `applyMovementLookahead`: baseline probe per distinct unit (`:771`), "after" probe per top-8 candidate (`:779`, `:784`).
- `src/engine/heuristicAgent.ts:823-854` — `enemyThreatAgainstUnit`; `:844-846` `this.combatCandidates(board, legalActions(board, {}), 'ev').filter((c) => targetsUnit(c.action, unitId))`; `:847` `pickBestDeterministic`; `:848` only `reply.score` is used, never `reply.action`; `:851` ram threat, unchanged.
- `src/engine/heuristicAgent.ts:1061-1065` — `function targetsUnit(action: Action, unitId: string): boolean` (`landAttack`: `defenderIds.includes`; `board`: `defenderId ===`).
- `src/engine/swapScoring.ts:48` — `export const SWAP_PROBE_LIMIT = 4;`; `:148-198` `scoreSwaps`, which caches the unswapped side's exposure per unit (`:165-174`).
- `src/engine/combatOdds.ts:213-216` — `wouldBeEliminatedByRetreat`: `legalRetreatHexes(state, unit).length === 0 && pushCandidates(state, unit).length === 0`.
- `src/engine/combatOdds.ts:228-236` — `retreatCost`, one `wouldBeEliminatedByRetreat` per unit; `:320` `evaluateAttack`, calling `retreatCost` for attackers (`:340`) and defenders (`:341`).
- `src/engine/combat.ts:127-129` — `unitAt`: `state.units.find((u) => !u.destroyed && hexEquals(u.position, hex))`.
- `src/engine/combat.ts:719-730` — `legalRetreatHexes`: `:720` `const enemyZoc = hexesUnderZoc(state, unit.owner);`, then the six-neighbour filter (map, terrain, occupied, ZOC).
- `src/engine/combat.ts:875-930` — `pushCandidates`: `:880` pool of same-owner, non-excluded units; `:881` `const enemyZoc = hexesUnderZoc(state, unit.owner);`; `:888` `pool.filter((u) => legalRetreatHexes(state, u).length > 0)` (one more ZOC build per pool unit).
- `src/engine/combat.ts:1014` — `applyLandCombatResult`'s own `legalRetreatHexes(...) || pushCandidates(...)` (a caller whose results must not change).
- `src/engine/combat.ts:1088-1104` — `hexesUnderZoc`: `for (const unit of state.units)` — the one `for…of` over `state.units` in these functions (the work-count test below counts it).
- `src/engine/combatResolution.ts:332` `legalRetreatHexes(game, unit)`, `:343` `pushCandidates(game, unit, new Set(frame.visited))`; `src/engine/driftReference.ts:46`, `:54` — the other callers; signatures stay.
- `src/engine/movement.ts:98`, `:301` — `hexesUnderZoc` callers; untouched.
- `src/engine/fuzzHarness.ts:72` — `makeUnit` (module-private); `:145` `buildFuzzGameState`, `:234` `buildPushScenarioGameState` (the style the dense position copies); `src/engine/turnManager.ts:5` `createInitialState`.
- `src/engine/heuristicSoak.test.ts:144-149` — `SWAPS_OFF_FINGERPRINTS` (sha256 per tier, seed 7, incl. `ev` and `lookahead`); `src/engine/harnessPinned.test.ts:141-147` — "pinned harness games (B15)".
- `src/engine/sessionPause.test.ts:29` — `vi.mock('./drift', async (importOriginal) => { … })`, the repo's precedent for a partial module mock that wraps one export.
- `scripts/size-baseline.json:2` `"src/engine/combat.ts": 1135`, `:4` `"src/engine/heuristicAgent.ts": 1065` — both files are at their ceiling today.
- `package.json:12` — `"lint": "eslint . --max-warnings 17"`.

## Where this goes

- **Modules touched:** `src/engine/heuristicAgent.ts` (`enemyThreatAgainstUnit`
  filters `legal` before scoring), `src/engine/combat.ts` (an internal
  `retreatHexesOutside(state, unit, enemyZoc)` holding `legalRetreatHexes`'
  body; `legalRetreatHexes` and `pushCandidates` call it).
- **New modules:** `src/engine/heuristicAgentCost.test.ts` — the work-count
  and same-values tests, with its own dense-position builder (test-only).
- **Why there:** both are pure engine logic (principle: rules and AI in
  `src/engine/` with tests). The ZOC shortcut sits next to the rule it serves,
  not in `combatOdds.ts`, so the rule body exists once. No scene, UI or save
  change.
- **Budget lines:**
  - budget: `src/engine/combat.ts` +10: the internal ZOC-taking variant of legalRetreatHexes (B) and its comment
  - budget: `src/engine/heuristicAgent.ts` +10: filtering the probe's legal list by target before scoring (A), with the order argument in a comment

## Subtasks

1. **A — the probe scores only attacks on its target.** In
   `enemyThreatAgainstUnit` (`heuristicAgent.ts:844`), replace
   `this.combatCandidates(board, legalActions(board, {}), 'ev').filter((c) => targetsUnit(c.action, unitId))`
   with
   `this.combatCandidates(board, legalActions(board, {}).filter((a) => targetsUnit(a, unitId)), 'ev')`,
   and update its doc comment (`:800-806`, "filtered down to…") and
   `targetsUnit`'s (`:1054-1060`) to say the filter now runs on `legal`.
   **Why the value is identical**, to be written as a comment at the call:
   - For the defender `unitId`, the filtered list holds the same `landAttack`
     singletons in the same relative order, so `attackersByDefender` gets the
     same attacker list in the same order; `buildAttackGroup` and
     `bestSoloAttacker` read only `state`, that list and the defender, and
     `evaluateAttack` writes nothing, so the group and its score are the
     same. Other defenders' work never fed into this one's.
   - Its `order` becomes an index in the filtered list. Filtering keeps
     relative order (indices are a monotone map), and the only other
     candidates left are `board` actions against `unitId`, whose indices map
     the same way, so the order *comparisons* `pickBestDeterministic` makes
     are unchanged, and so is its pick. Every candidate that today survives
     `targetsUnit` is built from a `legal` entry that survives it now, and
     no other candidate does.
   - Only `reply.score` is read (`:848-849`), never `order` or the action, so
     even a changed tie-break could not change the returned number; the order
     argument is there for `pickBestDeterministic`'s `TIE_EPSILON` window,
     where two tied scores may differ by up to the epsilon.
   - `chooseCombatAction` (`:251`) and every other `combatCandidates` caller
     still pass the full list.
   Commit with its failing-first test (Tests 1, 2).
2. **B — one ZOC build per `pushCandidates`.** In `combat.ts`, move
   `legalRetreatHexes`' filter into a module-private
   `retreatHexesOutside(state, unit, enemyZoc: ReadonlySet<string>)`;
   `legalRetreatHexes(state, unit)` becomes
   `return retreatHexesOutside(state, unit, hexesUnderZoc(state, unit.owner));`
   (the INTERPRETATION comment above it stays where it is), and
   `pushCandidates:888` calls `retreatHexesOutside(state, u, enemyZoc)` with
   the set it built at `:881`, with a one-line comment that the pool shares
   `unit.owner`, so it is the same set. No exported signature changes. Commit
   with Tests 3, 4.
3. **Same-choices check on a dense position.** Add the dense synthetic
   position and Test 5 (below). Commit.
4. **Measure and record.** Not committed code: re-run the handover's probe
   (`profile-repro.test.ts`, the handover's copy instructions) **in the
   worktree, never in the main checkout**, extended to 4 decisions per tier
   with each action applied; record in Progress the per-decision times, the
   `pushCandidates (boxed)` load gauge from the same run, and the
   `evaluateAttack` count if instrumented; delete the copy and leave the
   worktree clean. Target: **each of the first 4 `ev` and 4 `lookahead`
   decisions under 1 s with the load gauge within 1.5× of the handover's
   15.3 ms** (repeat when the machine is quieter if it is not). If the target
   is missed on a quiet machine, stop and send the plan back (the next
   candidates are C, and the swap scoring's per-swap `structuredClone`) —
   don't add C on the fly.
5. **Close-out.** `npm run verify`, `npm run check:intent`, Progress entry,
   `status: in-review`. No README change: this is not a rule or a "Known
   simplification", and the README does not quote AI timings (check with a
   grep for "slow"/"seconds" in its AI section and note the result).

## Tests

All in `src/engine/heuristicAgentCost.test.ts` (no `any`; private access
through one typed cast, e.g.
`agent as unknown as { enemyThreatAgainstUnit(board: GameState, unitId: string): number; combatCandidates(…): Scored-like[] }`).
No wall-clock threshold anywhere.

**The dense position** (helper in the test file, fuzzHarness style:
`createInitialState` + literal units, as `buildPushScenarioGameState` does):
two or three seats on a clean land patch, about 24–30 land units in
interlocked lines so that (a) one probed unit is attackable by 2+ enemy units,
(b) at least three *other* friendly units are also attackable (so A has
discarded work to remove), (c) at least one unit has no direct retreat, so
`pushCandidates` really runs inside `evaluateAttack`, and (d) a pool of 5+
friendlies exists for that unit. Each property is asserted in a `beforeAll`
guard (`legalRetreatHexes(...).length === 0` for (c), counts of distinct
defenders in the faked combat phase's `legalActions` for (b)), so the position
can't quietly decay into one that proves nothing. A tie between two
candidates against the same unit needs a ship (`board` candidates), which is
out of this position's scope, so the tie-break argument is pinned by Test 2's
unit-level case instead.

1. **Failing first — the probe scores only its target.** `vi.mock('./combatOdds')`
   partially (precedent `sessionPause.test.ts:29`), wrapping `evaluateAttack`
   to record `defenders.map((d) => d.id)`. Call `enemyThreatAgainstUnit` on a
   normalized clone of the dense position for the probed unit. Assert every
   recorded call's defenders equal `[probedId]`, and (calibration) that at
   least one call was recorded. **Red today** (other defenders are scored),
   green after Subtask 1. Mutant killed: dropping the `.filter` on `legal`
   (or filtering with `() => true`).
2. **Same value as the old path.** For every living unit of the probed side
   on the dense position, compare `enemyThreatAgainstUnit(clone, id)` with a
   reference computed in the test the old way: for each enemy seat, fake the
   combat phase, `combatCandidates(board, legalActions(board, {}), 'ev')`,
   filter by target afterwards, `pickBestDeterministic`, gate by
   `minAttackValue`, max; `toBe` equality (same floating-point operations).
   Plus a unit-level tie case: a hand-built `Scored[]` with two scores within
   `TIE_EPSILON`, whose `order`s are renumbered by a monotone map, gives the
   same pick from `pickBestDeterministic`. Mutants killed: filtering with a
   wrong predicate (e.g. `attackerIds.includes`), or reversing the tie
   `order` comparison — the first gives a different value; the second is
   caught by the existing pinned traces.
3. **Failing first — one ZOC build per `pushCandidates`.** Wrap the dense
   position's `units` array in a `Proxy` that counts `Symbol.iterator` reads
   (only `hexesUnderZoc`'s `for…of` iterates `state.units` in these
   functions; `unitAt` uses `find`, the pool `filter`). Calibration:
   `hexesUnderZoc(proxied, owner)` alone counts exactly 1. Then
   `pushCandidates(proxied, boxedUnit)` counts **1** after the fix; **red
   today** at `1 + pool.length`. Mutants killed: calling `legalRetreatHexes`
   again in the pool filter.
4. **B gives the same answers.** On the dense position, for every living
   unit: `pushCandidates` ids (in order) equal a reference built in the test
   by the old algorithm's observable definition — or, simpler and stronger,
   snapshot the answers on today's code first (record ids per unit in the
   test as literals, taken before Subtask 2), then keep them. Plus every
   existing push test in `combat.test.ts` and the push scenario
   (`buildPushScenarioGameState`) stays green. Mutant killed: passing an
   empty set (or the other owner's set) to `retreatHexesOutside` from
   `pushCandidates` — a unit beside enemy ZOC flips to "can make room".
5. **Same choices on the dense position.** For `ev` and `lookahead`, set the
   dense position to movement phase, run `chooseNextAction` for a few
   decisions (applying each; no `ram`, so no die), and compare the action
   sequence with literals recorded on today's code **before** Subtasks 1–2
   (written in the same commit as Test 1, from a run on unchanged code; say
   so in the test's comment). Mutant killed: any change to a value the agent
   uses (e.g. A filtering out the `board` branch would not show on land, so
   Test 2's reference is what guards values; this test guards the end
   result).
6. **Existing guards, unchanged:** `heuristicSoak.test.ts:144-149`
   (`SWAPS_OFF_FINGERPRINTS`, sha256 per tier including `ev` and
   `lookahead`), `harnessPinned.test.ts` (pinned harness games),
   `fuzzHarness.test.ts`, `heuristicAgent.test.ts`, `combat.test.ts`,
   `combatOdds.test.ts`, `swapScoring.test.ts`. None of their expected
   values may change; a changed pin is a plan failure, not a re-pin.

## Validation

- `npm run verify` green (build + lint at `--max-warnings 17`, no new
  warning; tests).
- `npm run check:intent` PASS (or ROUTE with a reason recorded in review.md).
- `npm run e2e`: not owed (engine only); `/review` may run it.
- Manual browser check: none owed by path (engine only). The owner may
  confirm "the AI no longer looks stuck" in a 4-seat full-army game; that is
  not a gate.
- `review_tier`: Attested (`src/engine/**`, not `history.ts` or the save
  format; REVIEW-POLICY.md:27).

## Not checked

- That the AI no longer looks stuck in the browser (needs a live 4-seat game;
  the Board's `AI_MOVE_DELAY_MS`/`AI_COMBAT_DELAY_MS` are unchanged).
- Naval-heavy positions: `enemyRamThreatAgainstUnit` and
  `findRammingContacts` are untouched and unmeasured beyond the fixture (where
  the ram threat cost 1–31 ms per decision).
- Combat-phase decisions on the big board (unmeasured; `chooseCombatAction`
  keeps the full list and does not benefit from A).
- The idle-machine time after A+B (measured only under load; Subtask 4
  records it).
- The remaining cost after A+B (land scoring ≈ 330 ms, swap scoring ≈ 470 ms
  under load) — left as is unless the target is missed.
- Whether the owner's real fixture keeps its choices: the save is not
  committed (intent default); the same-choices evidence on it is the scratch
  run above (one decision per tier and variant, same action).

## Assumptions I made

1. **A+B only.** The measurement shows them sufficient under load; C is
   declined for its cache-scope risk next to `bestAttackValueFrom`'s
   temporary move and the small gain left (`pushCandidates` is ≈ 119–290 ms
   of a decision after A+B); D is declined (wide change, not needed).
2. **The wall-clock target is recorded, not tested**, with a load gauge in
   the same run, because the machine's load varied 1.7–2.7× during planning.
3. **`legalRetreatHexes`' public signature stays**; the new variant is
   module-private (not exported), so no new public API needs a test of its
   own beyond the two callers.
4. **Same-choices literals are recorded from unchanged code** in the same
   commit as the failing-first tests, so the check compares before and after
   rather than after with itself.
5. **§94** touches the same files' import specifiers only; whoever merges
   second rebases. Not a `blocked_by`.

## Progress

<!-- The implementer appends here, one entry per phase: date, commits, what
shipped, test counts, anything that diverged from the plan. Nothing above
this line is the implementer's to edit. -->

### Phase 1 — A and B (2026-12-12)

- Commit `629438b`: A (`enemyThreatAgainstUnit` filters `legal` with
  `targetsUnit` before `combatCandidates`) and B (private
  `retreatHexesOutside(state, unit, enemyZoc)` in `combat.ts`;
  `legalRetreatHexes` calls it with `hexesUnderZoc(state, unit.owner)`,
  `pushCandidates` with its own set). C and D not taken. Exported signatures
  unchanged.
- `src/engine/heuristicAgentCost.test.ts`, 8 tests: the dense position
  (guards), Test 1 (probe scores only its target), Test 2 (same value as the
  old score-then-filter path for all 21 seat-0 units, plus the monotone-renumber
  tie case), Test 3 (one `units` iteration per `pushCandidates`, calibrated
  against one `hexesUnderZoc`), Test 4 (`pushCandidates` ids for all 40 units, as
  literals), Test 5 (4 `ev` and 4 `lookahead` movement choices, as literals).
- Failing-first: the literals for Tests 4 and 5 were recorded on UNCHANGED code
  first; then the file was run on unchanged code with exactly Tests 1 and 3
  red (Test 1: `expected ['p0u14_3'] to equal ['p0u14_5']`; Test 3: `expected 21
  to be 1`) and the other six green. The tests are committed together with the
  fix, not as `it.fails`.
- Tests: `npm run verify` green at `629438b` (125 files, 1978 passed, 2 skipped;
  lint 17 warnings, cap 17, none new). `heuristicSoak`, `harnessPinned`,
  `fuzzHarness` unchanged and green.
- Measured on the fixture (seat 2, movement; scratch probe copied into this
  worktree and deleted, `git status` clean; each action applied with a seeded
  rng; machine not idle, another review running). Load gauge, one boxed
  `pushCandidates`: 1.52 ms before and 0.83 ms after the decisions (with B; the
  handover's 15.3 ms was without it, so the 1.5x gauge test has nothing to
  compare to: the gauge itself shows B's effect, 10x down).

  | Decision | `ev` | `lookahead` |
  | --- | --- | --- |
  | #1 | navalMove 280 ms | navalMove 378 ms |
  | #2 | ram 253 ms | ram 299 ms |
  | #3 | ram 240 ms | ram 289 ms |
  | #4 | ram 241 ms | ram 262 ms |

  Before (planning, loaded machine): `ev` 40 365 ms, `lookahead` unfinished.
  Target (< 1 s per decision, first 4 each) met with margin.
- Divergence: `npm run check:intent` FAILS on the size budget, because the plan's
  two `budget:` lines in "Where this goes" are wrapped in backticks that open
  before `budget:` (`` `budget: src/engine/combat.ts +10: ...` ``), and
  `scripts/size-budget-lib.mjs`'s `BUDGET_RE` (`^[\s>*-]*budget:`) does not allow
  a backtick before `budget:`. The code is within the stated budgets
  (`combat.ts` 1140, +5; `heuristicAgent.ts` 1068, +3). Plan above Progress not
  edited; the lines need the opening backtick removed (e.g.
  `- budget: src/engine/combat.ts +10: ...`).
- README: grepped the AI section for "slow"/"seconds"; no timing claims, no
  change.

### Round 1 rework (2026-12-13)

- Review finding 1 (MEDIUM, mutant B_empty: `pushCandidates`' pool filter
  `retreatHexesOutside(state, u, enemyZoc)` -> `new Set()`): added a test to
  `combat.test.ts`'s "cascading push" block. A pool friend `b` is beside the
  defender `a`, every `a` neighbour but `b` is a galley, `b`'s only free
  neighbour is under a land enemy's ZOC (the enemy is two hexes from `b`, `b`'s
  own hex clear of ZOC); expects `pushCandidates(a)` to be `[]`. The first free
  hex tried had a river between it and the enemy (no ZOC), so the test uses the
  second free hex. Proof: with B_empty applied the FULL `npx vitest run` gave
  1 failed | 1978 passed | 2 skipped, the one failure being this new test;
  `combat.ts` restored by copy.
- Review finding 2 (LOW): reworded `targetsUnit`'s doc comment (it filters
  `legalActions`' `landAttack`/`board` entries before `combatCandidates` scores
  them); kept to 7 lines, so `heuristicAgent.ts` shrank by one line (1067; its ceiling in size-baseline.json lowered 1068 -> 1067) and
  `combat.ts` is untouched (1140).
- Finding 3 (A_noBoard): left, as instructed.
