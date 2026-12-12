<!-- generated-by: heraklios/intent@0.1.5 -->
# §102 — The cautious and expected-value AI seats take seconds to minutes per move on a full board

**Type:** fix
**Originator:** the owner (2026-12-12), while playing a 4-seat game in which the "IA — prudente" seat looked hung. Diagnosed in a separate session in `heraklios-stable` at the owner's request.
**Source:** the handover `C:\Users\eric\src\tmp\heraklios-ai-perf\HANDOVER.md` (outside the repo), with its fixture `repro-autosave.json` and probe `profile-repro.test.ts` in the same folder.

## Problem

On a large, crowded board, the computer seats at the two upper tiers take so
long per decision that the game looks frozen:

- The position: 4 seats (`human`, `ai-ev`, `ai-lookahead`, `ai-greedy`), 160
  living units (about 40 per side), movement phase.
- `ai-lookahead` ("AI — cautious"): one `chooseNextAction` had not finished
  after 9.4 s (5 threat probes). A loop of 8 decisions ran for more than
  10 minutes without finishing. A movement phase takes one decision per
  action, so tens of decisions per seat per turn.
- `ai-ev` ("Expected value"): one movement decision takes **26.1 s**.
- On the fuzz harness's small armies (`playRandomGame(7)`, turn cap 6), a
  `lookahead` decision averages 12 ms (max 54 ms) and an `ev` decision 3 ms.
  That is why no test or soak has shown this: the cost grows with the
  board's size and crowding.
- The Board's pauses between AI actions (`AI_MOVE_DELAY_MS` 160,
  `AI_COMBAT_DELAY_MS` 700) are the same for every tier and are not the
  cause.

**Impact:** no game state or save is corrupted. The game is unplayable on a
full board against these two tiers, and with a human seat in the game the
browser tab stalls on each AI turn.

**Since when:** the costs built up over several changes (see
`follows_up` below), and became visible once armies grew to full size.

## Root cause (from the handover, citations checked on `main` at `f41faa7`)

Two costs multiply.

1. **The opponent-reply probe scores every attack on the board, then keeps
   one target.**
   - `HeuristicAgent.enemyThreatAgainstUnit` (`src/engine/heuristicAgent.ts:823`)
     fakes a combat phase for each enemy seat. It calls
     `this.combatCandidates(board, legalActions(board, {}), 'ev')` (`:270`),
     which hill-climbs an attack group with `evaluateAttack` for **every**
     defender, and only then filters with `targetsUnit(c.action, unitId)`.
     About 95% of the work is for targets it discards. One probe takes
     about 2.3 s here.
   - It runs from `applyMovementLookahead` (`:766`, lookahead only): one
     baseline per moved unit, plus one "after" probe for each of the top
     `LOOKAHEAD_CANDIDATE_LIMIT` (8, `:190`) candidates.
   - It also runs from `swapCandidates` (`:488`, `ev` and `lookahead`, added
     by §59): one exposure probe per swap considered. That is the 26 s for
     `ev`: 11 calls, 25.3 s.
2. **Each `evaluateAttack` recomputes an expensive retreat check.**
   - `evaluateAttack` (`src/engine/combatOdds.ts:320`) → `retreatCost`
     (`:228`) → `wouldBeEliminatedByRetreat` (`:213`) for each unit. When
     there is no direct retreat, that calls `pushCandidates`
     (`src/engine/combat.ts:875`), which costs **15.3 ms** here.
   - `pushCandidates` calls `legalRetreatHexes` (`:719`) for every friendly
     unit in the pool (about 40). Each of those rebuilds `hexesUnderZoc`
     (`:1088`) from scratch, over all 160 units, although `pushCandidates`
     already holds that set.
   - It also uses the linear `unitAt` (`:127`) inside its fixpoint loop.
   - The board doesn't change during one `combatCandidates` call or one
     probe, yet the same answer is recomputed for every group tried, against
     every defender, in every probe. 20 of the 160 units here have no direct
     retreat.

Other measurements:

| What | Time |
| --- | --- |
| `legalActions`, movement, active seat (821 actions) | 50–76 ms |
| one `evaluateAttack` | 0.66 ms |
| `attackOutcomeDistribution` | 0.03 ms |
| `legalRetreatHexes` | 0.31 ms |
| `hexesUnderZoc` | 0.32 ms |

## Reproduction

1. Copy `C:\Users\eric\src\tmp\heraklios-ai-perf\profile-repro.test.ts` into
   `src/engine/` as `zzprofile.test.ts`.
2. Run `npx vitest run src/engine/zzprofile.test.ts`. It loads
   `repro-autosave.json` (sha256 prefix `d8ea7c5321d55bb6`, a copy of the
   owner's autosave) and prints the times above.
3. Delete the file afterwards.

In the game: a 4-seat game with full default armies, one seat at "AI —
cautious". Its movement phase does not finish in reasonable time.

## Outcome

- On the fixture position, one `lookahead` movement decision and one `ev`
  movement decision each finish in **under 1 s**, measured with the probe.
  The plan sets the exact target and reports before and after.
- **The agents choose the same actions as before.** The values are the
  same, computed with less work. The pinned seeded traces
  (`fuzzHarness.test.ts`, `harnessPinned.test.ts`) and `heuristicSoak.test.ts`
  stay green unchanged, and the plan adds a same-choices check on a dense
  position.
- A failing-first test guards the cost by **counting work, not wall-clock
  time**. For example: the reply probe scores only attacks on its target,
  and `hexesUnderZoc` is built at most once per `pushCandidates`. A timing
  threshold would be flaky on this machine.

## Constraints

- **No rule change.** `legalRetreatHexes`, `pushCandidates` and
  `hexesUnderZoc` are used by the combat machine
  (`src/engine/combatResolution.ts`). Their public signatures and results
  stay the same; any shortcut is an internal variant or a cache.
- **Engine only** (`src/engine/`). No scene change, so no live check is owed
  by the path rule. "The AI no longer looks stuck in the browser" goes in the
  plan's Not-checked list.
- **Cache scope:** any memo must not outlive an unchanged board.
  `bestAttackValueFrom` moves a unit temporarily, so a cache must not span
  that.
- **Fixture privacy:** `repro-autosave.json` carries the owner's player
  names. Committing it is the owner's call. The default is a synthetic dense
  position built in the style of `fuzzHarness.ts`, which also keeps the
  test independent of the save format.
- **Lint cap:** `heuristicAgent.ts` already carries guardrail warnings
  (13 of the 17). The fix must not add one.
- **§94** adds `.ts` extensions to these same files' imports (specifiers
  only). Whichever merges second rebases.

## Type-specific questions

### Fix
- **What broke:** AI decision time on large, crowded boards: tens of seconds
  per decision for `ev`, minutes for `lookahead`.
- **Since when:** gradually. `pushCandidates`' per-unit `legalRetreatHexes`
  with its ZOC rebuild dates from `ed03d3e` (early). §90 added another ZOC
  build per call, §59 added the per-swap exposure probes, and the
  score-then-filter probe dates from plan-history §6.14/§6.15.
- **Impact:** no corruption; the game is unplayable against those tiers on a
  full board.
- **Reproduction:** above.
- **Failing-first test:** a work-counting test in `src/engine/`, for example
  `heuristicAgentCost.test.ts`. It spies on `evaluateAttack` (or a seam) for
  one `enemyThreatAgainstUnit`-driven decision on a dense synthetic
  position, and asserts that only attacks on the probed unit are scored. It
  fails today, because every defender is scored. A second case counts
  `hexesUnderZoc` calls per `pushCandidates` (today one per pool unit, then
  at most one).

## Assumptions I made

1. **Fix, not refactor:** user-visible behaviour (the game hangs) is wrong,
   and the change keeps every choice the same.
2. **`follows_up` left empty:** no single causing intent is confirmed. §59,
   §90 and the early `ed03d3e` all added to the cost, so they go in `links`
   (`intents/README.md`: only a real cause).
3. **Directions for the plan:** filter before scoring in the probe (A) and
   build the ZOC set once in `pushCandidates` (B) are likely enough. A
   per-board memo of the retreat answer (C) and a hex index for `unitAt` (D)
   are optional. The plan picks and measures.
4. **Naval positions not investigated:** `enemyRamThreatAgainstUnit` and
   `findRammingContacts` weren't measured. This position's cost was all land.
   Combat-phase decisions weren't measured on the big board either.
5. **review_tier left empty:** `src/engine/**` is Attested by the path
   table. Raise it if the plan touches `history.ts` or the save format (it
   shouldn't).
