<!-- generated-by: heraklios/build-plan@0.2.0 -->
# §103 plan: a ship can "board" an adjacent enemy land unit

Intent: [intent.md](intent.md) (fix, accepted 2026-12-13 with the owner's (b))

Approved before any code exists. If the plan turns out wrong mid-execution,
stop, fix the plan, and re-approve. Don't push through.

## Goal

In the combat phase, units fight only within their own domain. A ship's
targets are enemy ships only, so `validTargets` never offers a land unit for
boarding and `legalActions` never lists a `board` against one. A land unit's
targets are enemy land units only (the owner's (b)), so no archer, infantry or
elephant attacks a ship on the land table. Ship-against-ship boarding works as
it does today, facings rule included, and so does land-against-land combat.
The fix is one domain check in `validTargets`, with a comment that records the
rulebook passages behind it. Everything that reads targets from the engine
picks it up without other changes: `commonValidTargets`, `unionValidTargets`,
`attackerCanJoin`, `defenderCanJoin`, `pruneIllegalSelections`,
`legalActions`, the heuristic agent, the fuzz harness, `BoardScene`'s
highlights and clicks, and §93's shell.

## Risks

- **A test that passes whatever the code does.** A fixture where the
  cross-domain target is already excluded for another reason (wrong distance,
  non-parallel facing, a unit with no melee) would go green before the fix.
  Each failing-first test sets up a target that today's code **does** return,
  and the subtask confirms it fails before the fix (Subtask 1). Each test also
  holds a same-domain enemy that must still be offered, so `return []` can't
  pass it.
- **Fixing one direction only.** The intent's title is about ships, but (b)
  adds land against ships. Both directions get a failing-first test, and the
  mutants below remove each half separately.
- **Stale comments.** Three comments describe the rule as it stands today and
  would be false after the fix:
  - `cavalryMayAttack`'s doc says the phalanx rule "is the ONLY unit-vs-unit
    targeting restriction beyond range/adjacency" (`combat.ts:425`).
  - `validTargets`' doc promises "domain rules for naval" (`:437`), which the
    code doesn't have yet.
  - The ramming comment inside `validTargets` (`:448-449`).

  All three get updated in the same commit.
- **Pinned seeded traces.** Measured in this plan, below: no pinned or parity
  game moves. If one fails all the same (because `main` moved after
  `2bf7466`), the rule under "Pinned traces" applies: explain, then re-pin.
  Never re-pin silently.
- **The lint cap and the size budget.** `src/engine/combat.ts` is at its
  ceiling (1135 lines in `scripts/size-baseline.json:2`). The fix plus its
  comment adds lines, so a budget line follows. No new lint warning: the
  `validTargets` arrow callback gets one more `if` and stays far below
  complexity 20.
- **Stale line citations.** Every line below was read at `2bf7466`. §93
  touches none of these files (see "Interaction with §93"), but re-check the
  citations if `main` moves before launch.
- **Drift-machine fall-through.** Doesn't apply: no change to `drift.ts` or
  `combatResolution.ts`.

## Verified against the codebase

Re-read on `main` at `2bf7466`.

**Engine (`src/engine/`)**

- `src/engine/combat.ts:419-433`: `cavalryMayAttack`. Its doc at `:425-426`
  says "This is the ONLY unit-vs-unit targeting restriction beyond
  range/adjacency".
- `src/engine/combat.ts:435-453`: `validTargets`.
  - Its doc (`:436-437`) says "right range for archers, adjacency for melee,
    domain rules for naval".
  - The body filters out destroyed, own and `defendedThisPhase` units, then
    checks `cavalryMayAttack`. After that:
    `:450 if (t.domain === 'naval') return dist === 1 && canBoard(attacker, u);`
    and `:451 return checkRangedEligibility(attacker, dist).canAttack;`.
    The defender's domain is never read.
- `src/engine/combat.ts:455-464`: `canBoard`, which checks distance and
  `areFacingsParallel` only. Its only caller is `validTargets` (grep over
  `src/`).
- `src/engine/combat.ts:471-493`: `commonValidTargets` and
  `unionValidTargets`. Both are built on `validTargets` alone.
- `src/engine/combat.ts:509-522`: `attackerCanJoin`, which calls
  `validTargets(state, candidate)` (`:517`).
- `src/engine/combat.ts:533-544`: `defenderCanJoin`, which calls
  `commonValidTargets` or `unionValidTargets`.
- `src/engine/combat.ts:583-597`: `pruneIllegalSelections`, which is built on
  the two join gates.
- `src/engine/combat.ts:607-617`: `checkRangedEligibility(attacker, distance)`.
  It knows nothing about the defender.
- `src/engine/state.ts:120-130`: the comment "naval units never make a ranged
  attack in this implementation (`validTargets` reduces every naval attack to
  an adjacent boarding)". It stays true.
- `src/engine/deployment.ts:329`: `facing: naval ? facing! : 0`. Every land
  unit has facing 0, which is parallel to a ship facing 0 or 3.
- `src/engine/actions.ts:371-382`: `applyAction`'s `landAttack`. It checks that
  both lists are non-empty, then `requireLivingUnit` for each id, then rolls.
  **It validates no target**: no reachability, no domain, no owner.
- `src/engine/actions.ts:384-394`: `applyAction`'s `board`. It runs
  `requireLivingUnit` twice, then rolls. **It validates nothing either**: no
  `canBoard`, no domain.
- `src/engine/actions.ts:420-484`: `legalActions`. In the combat phase
  (`:470-481`), a naval unit gets one `board` per `validTargets` entry
  (`:474-477`), and a land unit gets one singleton `landAttack` per
  `validTargets` entry (`:479-481`).
- `src/engine/heuristicAgent.ts:304-307`: `combatCandidates` gates land
  attackers through `attackerCanJoin`. At `:319-325` it scores every `board`
  in `legal`. At `:595` `bestAttackValueFrom` calls `validTargets` to score
  movement destinations. That is a second way the fix reaches the AI, besides
  `legalActions`, and the trace measurement below covers it because it
  instruments `validTargets` itself.
- `src/engine/fuzzHarness.ts:12, :973`: the harness's pairing invariant uses
  `attackerCanJoin`.

**Scene and text**

- `src/scenes/BoardScene.ts:1802-1814`: `toggleAttacker`. A naval candidate,
  or a naval group, resets the attack group to the one unit, so groups never
  mix domains.
- `src/scenes/BoardScene.ts:1902-1908`: `toggleDefender`. For a naval
  attacker it checks `validTargets(this.attackGroup[0]!)`. Otherwise it
  checks `defenderCanJoin` (`:1915`).
- `src/scenes/BoardScene.ts:1934-1948`: `refreshCombatHighlights`, which
  reads `commonValidTargets` or `unionValidTargets` filtered by
  `defenderCanJoin`. **No scene change is needed**: every check reads the
  engine.
- `src/ui/i18n/en.ts:294`: `notBoardable`, "isn't adjacent with a parallel
  facing — not a legal boarding target." `src/ui/i18n/en.ts:297`:
  `notReachable`. The French texts are at `fr.ts:278` and `:281`.

**Existing tests**

- `src/engine/combat.test.ts:49-66`: the `makeUnit` and `makeState` helpers
  (`createInitialState([], 'multi-defender')`, no map needed).
- `src/engine/combat.test.ts:1314-1339`: the `canBoard` tests, ships only.
- `src/engine/combat.test.ts:1393-1405`: `validTargets (naval)`, ships only.
  The intent cited the boarding tests as `:1315`, `:1321` and `:1394`. They
  are here.
- `src/engine/actions.test.ts:29-38`: `makeState(units, phase)` with two
  players. `:130-136` is the existing ship-vs-ship `board` test in
  `legalActions`.

**Pinned traces, parity, the demo and §93**

- `src/engine/harnessPinned.test.ts:96-117`: the 66 pinned games, as SPECS.
  The fixture is `src/engine/fixtures/72-harness-traces.json`, written by the
  gated writer at `:181-185`
  (`HERAKLIOS_WRITE_FIXTURES=72`). Earlier re-pins are recorded in the
  comment at `:70-89`.
- `src/engine/heuristicSoak.test.ts:145-150`: the four seed-7 swaps-off
  fingerprints. The re-pin history is in the comment at `:139-144`. The
  series (`:61`, 12 seeds) back strength claims.
- `scripts/unity-reference.vitest.mjs:21-24`: the parity seeds 7, 42 and 2026
  at turnCap 7. The reference is recomputed on every run and never committed,
  so the parity gate compares Node against .NET and pins no hash.
- `scripts/unity-demo-lib.mjs:79-85`: the demo is re-found at every bundle
  (the first seed up to 50 that answers a retreat), not pinned.
- `.gitignore:50`: the bundle in `StreamingAssets/engine/` is gitignored, so a
  rebundle commits nothing.
- §93, on `feat/93-unity-playable-board`, is unmerged.
  - It adds `src/engine/combatGroup.ts`: `eligibleDefenders` and
    `checkAttackGroup`, both built on `commonValidTargets`,
    `unionValidTargets`, `attackerCanJoin`, `defenderCanJoin` and
    `cavalryMayAttack`.
  - It does not touch `combat.ts`, `actions.ts` or either test file this plan
    edits (`git diff --stat main...feat/93-unity-playable-board -- src/engine`).

**Rulebook**

- `docs/research/05-rules-french-original.md:187-188`: "La mer n'est pas
  accessible aux armées de terre."
- `docs/research/05-rules-french-original.md:300`: the heading
  "**déplacements et combats sur mer :**".
- `docs/research/05-rules-french-original.md:329-334`: "pour bien assimiler
  les combats maritimes, on retiendra deux notions : l'abordage et
  l'éperonnage. Notons dès à présent deux différences avec les combats
  terrestres : les tables des résultats sont différentes ; et les vaisseaux
  n'ont pas de zone de contrôle."
- `docs/research/05-rules-french-original.md:407-412`: "**l'abordage** se
  produit lorsqu'à la suite d'un mouvement, deux vaisseaux ennemis se trouvent
  côte à côte. […] Précisons que l'abordage nécessite que les vaisseaux se
  présentent parallèlement sur des hexagones contigus. Celui qui aborde est
  l'attaquant."
- `docs/research/05-rules-french-original.md:194-196` (land combat):
  "plusieurs unités d'une même armée peuvent attaquer une seule unité adverse
  […] Il faut cependant qu'elles remplissent les conditions de proximité
  inhérentes à leurs types d'armes." It does not name the defender's kind.
  That silence is why (b) is recorded as an interpretation, not a quotation.
- `docs/research/05-rules-french-original.md:487-489`: "Le joueur dont les
  vaisseaux restent seuls en mer obtient […] une bonification de 30 points."
  Sea and land are scored apart.
- `docs/research/02-rules-transcription.md:115`: "Sea is impassable to land
  armies entirely."
- `docs/research/02-rules-transcription.md:207-211`: "Two distinct
  sub-systems apply to ship-vs-ship combat: **ramming** (éperonnage) and
  **boarding** (abordage)."
- `docs/research/02-rules-transcription.md:259-261`: "Boarding occurs when,
  after movement, two enemy ships end up side-by-side".
- `README.md:852-857`: "**Boarding** is a Combat-phase action instead, and
  requires the two ships to be adjacent with *parallel* facings".

## Measurement: do any pinned traces change? (key question 1)

**No pinned trace, parity seed or demo moves.** Measured at `2bf7466` with a
read-only one-off outside the repo.

How it was measured:

1. `src/engine` and `src/data` were copied into the scratchpad.
2. In the copy, `validTargets` was instrumented to record every time it
   returns a defender whose domain differs from the attacker's.
3. The copy was bundled with the repo's own `vite` and run under Node.
4. It replayed 447 games:
   - all 66 `harnessPinned` SPECS;
   - the 4 `heuristicSoak` swaps-off seed-7 games, the seed-4242 replay, all
     ten `playSeries` pairings over seeds 1-12, and greedy-vs-ev seed 211;
   - the parity seeds 7, 42 and 2026 at turnCap 7;
   - the `fuzzHarness.test.ts` soaks: default seeds 0-99, 12345 and 777;
     push 0-99; elephant 0-39; swaps-off 0-9.

Separately, the Unity demo finder (`findDemo(createHostJson())`) was run on
the instrumented copy.

Because this instruments `validTargets` itself, it covers every way the fix
can reach a game: `legalActions`, the join gates, and the heuristic's movement
scoring (`heuristicAgent.ts:595`). It does not depend only on which actions
an agent chose.

| Measure | Result |
| --- | --- |
| Games in which `validTargets` ever returned a cross-domain target | **1 of 447**: `fuzz/default/seed60`, once (`p1-elephant(land) -> p0-galley` at (21,8), turn 3). Not a pinned game. |
| Cross-domain `board` or `landAttack` actually chosen by any agent | **0** |
| `fuzz/default/seed60` with the fix applied (domain check added in a second copy) | Identical trace: 136 actions, same sha256 prefix `f973385a84fc748e`, same winners. |
| Demo finder | Seed 1, 51 steps, 0 cross-domain targets |

What follows from this:

- `harnessPinned`, the `heuristicSoak` fingerprints and strength series, and
  `parity.test.ts` stay green without a re-pin.
- The parity reference hashes for seeds 7, 42 and 2026 are unchanged.
- The `fuzzHarness.test.ts` soaks assert only thresholds and invariants
  (`toBeGreaterThan(0)`, `gameOver`), not traces, and seed 60 plays the same
  game anyway.
- The bug is real (one game reached it) but rare in self-play. The fuzz
  armies deploy ships in open sea far from the land units
  (`fuzzHarness.ts:54-66`).

## Where this goes

- **Modules touched:**
  - `src/engine/combat.ts`: the check in `validTargets`, plus the three
    comment updates under Risks.
  - `src/engine/combat.test.ts` and `src/engine/actions.test.ts`: the tests.
  - `README.md` "Naval movement and combat": one sentence. See Assumptions.
- **New modules:** none.
- **Why there:** `validTargets` is the one predicate every consumer reads
  (`docs/architecture.md`: rules live in `src/engine/` with tests, and
  scenes only wire them up).
  - Putting the check in `canBoard` would fix only the ship side, and
    `canBoard` is named and documented as a ship-and-ship facing test.
  - Putting it in `checkRangedEligibility` would need the defender, which that
    function deliberately doesn't take (`combat.ts:426-428`).
  - Putting it in `applyAction` would leave the highlights, `legalActions` and
    the AI wrong.
  - It is not split out as a separate exported predicate like
    `cavalryMayAttack`. That predicate exists because the phalanx rule must
    be re-checked group-wide in `attackerCanJoin`/`defenderCanJoin`. A
    domain rule needs no group-wide re-check: a group never mixes domains
    (`BoardScene.ts:1802-1814`; §93's `checkAttackGroup` refuses a naval
    attacker), so the per-attacker filter is enough.
- **Budget lines:**
  - budget: `src/engine/combat.ts` +20: the domain check in `validTargets` and the rulebook comment recording the (b) interpretation, which CLAUDE.md requires at the point of implementation

## Subtasks

Each subtask ends with `npm run verify` green. Subtask 1 is the exception:
it is the failing-first step, committed together with Subtask 2.

1. **Failing-first tests.** Write the tests listed under "Tests" (T1 to T6).
   Run `npx vitest run src/engine/combat.test.ts src/engine/actions.test.ts`
   and confirm that **T1, T2, T4 and T5 fail** on today's code, and that T3
   and T6 pass. Note the failures in Progress. Don't commit a red tree on its
   own.
2. **The fix.**
   - In `validTargets` (`combat.ts:442-453`), add a rule before the
     domain-specific checks: a defender whose `unitType(u).domain` differs
     from the attacker's `t.domain` is never a target.
   - Write the interpretation comment at that line. It quotes:
     - `05-rules-french-original.md:329-334` (sea combat is "l'abordage et
       l'éperonnage", with tables of its own);
     - `:407-412` ("deux vaisseaux ennemis … côte à côte");
     - `:187-188` ("La mer n'est pas accessible aux armées de terre").

     It also says that the land-combat paragraph (`:194-196`) does not name
     the defender's kind, so "land units attack land units only" is the
     owner's (b) of 2026-12-13 (§103), an interpretation and not a quotation.
   - Rewrite `validTargets`' doc to say what the code does: same-domain enemies
     only; for ships, adjacency plus parallel facings; for land units, range
     or adjacency.
   - Fix `cavalryMayAttack`'s "ONLY unit-vs-unit targeting restriction"
     sentence (`:425-428`) so it names the domain rule as the other one.
   - Keep the ramming comment (`:448-449`), still true, next to the naval
     branch.
   - Run the two test files again: T1 to T6 pass. Then run `npm run verify`.
     The pinned tests must pass unchanged. If any pinned test fails, apply
     "Pinned traces" below before you go on.
   - Commit Subtasks 1 and 2 together: "§103: ships and land units never
     target each other in combat".
3. **README.** In "Naval movement and combat", next to the Boarding paragraph
   (`README.md:852-857`), add one sentence: ships and land units never attack
   each other in the combat phase. Boarding is ship against ship, and an
   archer or any other land unit cannot target a ship. Run `npm run verify`
   and commit.
4. **Bookkeeping.** Record the trace result in Progress, with the commits and
   the test counts. Set `status: in-review` in `metadata.yml`, and no gate.

### Pinned traces (only if one fails despite the measurement)

- Find the first trace line that differs. It must be a cross-domain
  `validTargets` result that is now missing: a `board` or `landAttack` that
  was listed or chosen, or the heuristic's movement score
  (`heuristicAgent.ts:595`).
- Name that line in a comment above the pins, in the style of
  `harnessPinned.test.ts:70-89` and `heuristicSoak.test.ts:139-144`: which
  games moved and why. Re-pin with the gated writer (for `harnessPinned`,
  `HERAKLIOS_WRITE_FIXTURES=72`), or by editing that one fingerprint.
- If more than a handful of games move, set `review_tier: reviewed` and say
  so in Progress.
- If a parity seed (7, 42, 2026) moves, run `npm run unity:bundle` and then
  `npm run unity:parity`, and report MATCH or MISMATCH in Progress.
  Coordinate with the coordinator first, because this is a heavy step.

## Tests

The new tests go in `combat.test.ts`, in the `validTargets (naval)` describe
(`:1393`) or a new `validTargets — domains (§103)` describe next to it, using
the existing `makeUnit` and `makeState`. They use no map: `validTargets`
doesn't read terrain.

- **T1** (the intent's failing-first test), "does not offer an adjacent
  enemy land unit as a boarding target".
  - Setup: ship `galeres` at (0,0) facing 0; enemy `fantassins` at (1,0)
    facing 0; enemy `galeres` at (-1,0) facing 0.
  - Expect: `validTargets(ship)` ids equal `[enemyShip]`.
  - Fails today: the land unit is listed.
- **T2**, "a land unit never targets an adjacent enemy ship".
  - Setup: `fantassins` at (0,0); enemy `galeres` at (1,0); enemy
    `fantassins` at (0,1).
  - Expect: ids equal `[enemyLand]`.
  - Fails today.
- **T3**, ship against ship is unchanged: the existing `:1394` and `:1400`
  tests stay green. Add one more where the enemy ship faces 3 (opposite) and
  is still offered.
- **T4**, "an archer never targets an enemy ship at its range".
  - Setup: `archers` at (0,0); enemy `galeres` at (2,0); enemy `fantassins`
    at (-2,0).
  - Expect: ids equal `[enemyLand]`. Also `unionValidTargets(state, [archer])`
    excludes the ship, and `defenderCanJoin(state, ship, [archer],
    'multi-defender')` is false.
  - Fails today.
- **T5**, in `actions.test.ts` "combat phase" (next to `:130`).
  - Setup: in `makeState(..., 'combat')`, a player-0 ship at `SEA_CENTER`
    facing 0, a player-1 `fantassins` at the forward hex facing 0, and a
    player-1 ship at another adjacent hex with a parallel facing. A
    player-0 `fantassins` sits next to that enemy ship.
  - Expect:
    - `legalActions` holds `board` against the enemy ship;
    - it holds no `board` whose `defenderId` is the land unit;
    - it holds no `landAttack` whose `defenderIds` include the ship.
  - Fails today.
  - Pick hexes so the geometry holds: the land unit's position need not be
    land terrain, because `legalActions` combat enumeration reads no terrain.
    Check each hex distance in a comment.
- **T6**, land against land is unchanged: the existing
  `validTargets / commonValidTargets / unionValidTargets` tests
  (`combat.test.ts:505-544`), `checkRangedEligibility` tests and
  `actions.test.ts:104-128` stay green.

Mutants, and the tests that kill them:

| Mutant in `validTargets` | Killed by |
| --- | --- |
| Domain check removed | T1, T2, T4, T5 |
| Check only when the attacker is naval (the intent's original scope, without (b)) | T2, T4, T5 (the `landAttack` half) |
| Check only when the attacker is land | T1, T5 (the `board` half) |
| `!==` flipped to `===` (only cross-domain allowed) | T1, T2, T4 (the same-domain enemy disappears), T3, T6 |
| Attacker's domain compared with itself (a typo, `t.domain !== t.domain`) | Same as removed |
| Check placed after `return` in the naval branch, so it is dead for ships | T1, T5 |
| `return []` / everything filtered | T1 to T4 (each expects one same-domain target) |

If a mutation pass runs, its result goes in Progress.

Not added: a heuristic-agent or harness test. Both take targets from
`legalActions` and `validTargets`, which T1 to T5 cover. The trace measurement
shows no pinned behaviour depends on them.

## Interaction with §93 (key question 3)

- §93 (`feat/93-unity-playable-board`, unmerged) adds `combatGroup.ts`. Its
  `eligibleDefenders` and `checkAttackGroup` call the join gates and
  `*ValidTargets`. After §103 they refuse a land group against a ship
  (`defenderUnreachable`) without any edit.
- §93's tests use ship and ship (`navalAttacker`), and in "a one-ship group
  gets exactly its parallel adjacent enemy ship and no land unit" the land
  unit is at distance 2. No §93 test expects a cross-domain target.
- The two branches edit disjoint files, so neither blocks the other:
  **no `blocked_by`**. Whichever merges second rebases onto the first and runs
  `npm run verify`. Its tests should pass unchanged.
- If §93 merges first, re-check `combat.ts`'s line citations: §93 doesn't
  edit it, so they should hold.
- §93's review finding 2 is the origin, already in `links:`.

## Gaps for the owner (not a stop)

**Should `applyAction` reject a target it shouldn't accept? (key question 2,
defence in depth.)** It does not validate today.

- `applyAction`'s `landAttack` (`actions.ts:371-382`) checks only that both
  lists are non-empty and living.
- `board` (`:384-394`) checks only that both units are living.

So a caller that builds an action by hand, such as a test, a future bot, or a
crafted call into §93's facade that bypasses `checkAttackGroup`, can still
resolve a ship boarding a land unit, or any other illegal pairing. §93's
`checkAttackGroup` hardens its own facade's `landAttack` path, but nothing
hardens `board`.

The intent does not settle this. Its Outcome is stated in terms of
`validTargets` and `legalActions`, and its Constraints say "Engine only
(`src/engine/combat.ts`, plus its tests)". This plan therefore **leaves
`applyAction` unchanged**.

The options for the owner, to decide outside this plan:

- (i) Accept it as is: every committed caller goes through `legalActions`,
  the join gates or `checkAttackGroup`.
- (ii) A follow-up intent that makes `applyAction` throw on an illegal
  `board` (not in `validTargets`) or `landAttack`. Its tests would have to
  check that no seeded trace moves.
- (iii) Widen §103 to include (ii). That would amend the intent, and it is
  not this plan's call.

This doesn't block the fix: the intent's outcomes are all met without it.

## Validation

- `npm run verify` green, with `harnessPinned`, `heuristicSoak`,
  `parity.test.ts` and `fuzzHarness.test.ts` unchanged and passing.
- `npm run check:intent` PASS. The budget line above covers `combat.ts`'s
  growth.
- `npm run unity:parity`: **not owed**. No parity seed moves (measured), and
  the reference is recomputed from the same source on both sides. If the
  coordinator wants one anyway after the merge, run `npm run unity:bundle`
  then `npm run unity:parity` (heavy, so stagger it). The bundle is
  gitignored, so a stale local bundle commits nothing.
- `npm run e2e`: not needed by path (`src/engine/**` and `README.md` only).
  The e2e PUSH fixture (`e2e/combatScenarios.ts:76-90`) puts player-0 galleys
  next to player-1 land units, but it attacks only land against land.
- Live check: **none owed by path.** No file under `src/scenes/`, `src/ui/`
  or the other live-check paths changes. The web game's highlights follow the
  engine. If the owner wants to see it, it's optional: in a test-mode board,
  a ship next to a coastal enemy land unit no longer shows that unit
  highlighted in the combat phase, and clicking it logs `notBoardable`.

## Not checked

- **The wording of `notBoardable`** ("isn't adjacent with a parallel facing —
  not a legal boarding target") when the clicked unit is a land unit. It is
  now refused for its domain, so the reason given is wrong. A land group
  clicking a ship gets `notReachable`, which is vague but not wrong. Fixing
  the text means changing `BoardScene` and i18n, which owes a live check and
  is outside the intent's "no scene change". Worth a small follow-up
  adjustment if the owner minds.
- **Whether a land unit and a ship can ever share a hex or stand adjacent in
  ordinary play,** beyond the measured seed 60 and the intent's reproduction.
  The fix doesn't depend on it.
- **Charges and ZOC.** Whether a cavalry charge's "ending adjacent to an
  enemy" or zone of control treats a ship as an enemy is not targeting, is
  out of scope and was not examined.
- **The `.claude`/Codex mirrors** of anything. Not touched.

## Assumptions I made

1. **One check in `validTargets`, not in `canBoard` or a new exported
   predicate.** The intent asks for the check in `validTargets`, and a domain
   rule needs no group-wide re-check (Where this goes).
2. **The README sentence (Subtask 3)** is inside the intent's "engine only"
   constraint in spirit. It is player documentation of a rule, not code, and
   no live-check path. CLAUDE.md asks that finished behaviour be documented
   in the README. Drop it if the owner reads the constraint strictly.
3. **review_tier: attested.** By the path table (`REVIEW-POLICY.md:27`),
   `src/engine/**` and `README.md` are Attested. No pinned trace moves, so the
   intent's condition for raising it to `reviewed` is not met. The
   implementer raises it only if "Pinned traces" fires widely.
4. **The (b) comment cites `:187-188`, `:329-334` and `:407-412`.** It says
   plainly that the land-combat paragraph `:194-196` doesn't name the
   defender's kind, so "land against land only" rests on the owner's decision
   and not on a verbatim rule.
5. **`applyAction` hardening is not part of this fix.** See "Gaps for the
   owner". This was not decided here, only kept out of scope by the intent's
   constraints.

## Progress

<!-- The implementer appends here, one entry per phase: date, commits, what
shipped, test counts, anything that diverged from the plan. Nothing above
this line is the implementer's to edit. -->

### 2026-12-13 — all subtasks

- Failing-first: on unchanged code T1, T2, T4, T5 failed (4 failed, 151 passed); T3 and T6 passed. After the fix, 155 of 155 in `combat.test.ts` + `actions.test.ts`.
- Fix: one domain check in `validTargets` with the rulebook comment; the three stale comments updated. `applyAction` left unchanged (option (i)). `scripts/size-baseline.json` raised for `combat.ts` only. README sentence added next to Boarding.
- `npm run verify`: lint 17 warnings (cap unchanged), 124 files, 1975 passed, 2 skipped. No pinned trace moved (`harnessPinned`, `heuristicSoak`, `parity.test.ts` unchanged and green), as measured. `unity:parity` and e2e not run (not owed).
- Divergences from the plan: none.

### 2026-12-13 — round 1 rework

- Review findings fixed: the comment in `validTargets` now quotes `05-rules-french-original.md:407-408` verbatim ("lorsqu'à la suite d'un mouvement, deux vaisseaux ennemis se trouvent côte à côte"); `cavalryMayAttack`'s doc says "one of two unit-type targeting restrictions" and is reflowed; the README sentence marks the land-against-ship half as this edition's reading, not the rulebook's. `combat.ts` stays at 1147 lines, so the size baseline did not change.
- Correction to the entry above: Subtask 3 (README) went into f34e4b6 with the fix, not into its own commit. And `applyAction` was left unchanged as the plan's "Gaps for the owner" prescribes; the owner's choice among (i), (ii) and (iii) is still open, so it was not "option (i) chosen".
