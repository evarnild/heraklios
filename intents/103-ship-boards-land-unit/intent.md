<!-- generated-by: heraklios/intent@0.1.5 -->
# §103 — A ship can "board" an adjacent enemy land unit

**Type:** fix
**Originator:** the owner (2026-12-13): "yes intent for the fix", on §93's round 1 review finding 2.
**Source:** `intents/93-unity-playable-board/review.md` → Findings, item 2 (HIGH, pre-existing). It was first flagged by §93's implementer.

## Problem

In the combat phase, a ship can be ordered to board an enemy **land** unit
on an adjacent coast hex, and the attack resolves on the naval boarding
table.

- `validTargets` (`src/engine/combat.ts:442-453`) gives a naval attacker
  every enemy at distance 1 that passes `canBoard`
  (`:450`, `if (t.domain === 'naval') return dist === 1 && canBoard(attacker, u);`).
  It never checks the target's domain.
- `canBoard` (`:462-464`) reads only distance and facings
  (`areFacingsParallel(attacker.facing, defender.facing)`).
- Every land unit is deployed with facing 0
  (`src/engine/deployment.ts:329`, `facing: naval ? facing! : 0`). So a ship
  facing 0 or 3 (parallel to 0) next to a coastal enemy land unit qualifies.
- `legalActions` then lists a `board` action against it
  (`src/engine/actions.ts:474-477`), and `applyAction` resolves it.
- The web game already highlights and accepts it: `BoardScene.toggleDefender`
  checks `validTargets(attackGroup[0])`, and `refreshCombatHighlights` uses
  the union. The heuristic agent and the fuzz harness take it from
  `legalActions`, so computer seats can do it too. §93's Unity shell offers
  whatever the engine lists.
- `validTargets`' own comment (`:437`) promises "domain rules for naval",
  but the code has none.

The rulebook allows boarding between two ships only:
`docs/research/05-rules-french-original.md:407-412`, "**l'abordage** se
produit lorsqu'à la suite d'un mouvement, deux vaisseaux ennemis se trouvent
côte à côte. Ils combattent alors en utilisant la table de résultats des
combats maritimes pour l'abordage. Précisons que l'abordage nécessite que les
vaisseaux se présentent parallèlement sur des hexagones contigus." The
English transcription is `docs/research/02-rules-transcription.md`, the naval
combat section around `:232-274`.

**Impact:** a rules violation in every game with fleets and a coast near
the armies. It corrupts no save: the state stays valid. It can destroy or
weaken a land unit through a combat the rules don't allow, and the AI may
choose it.

**Since when:** the naval combat commit `20b4379` (2026-07-25, "Add ship
facing, movement, ramming, and boarding for naval combat"), before the
intent system. There is no causing intent to name in `follows_up`.

## Reproduction

1. A two-player state in the combat phase, player 0 active: a player-0 ship
   (any naval type) facing 0 on a sea hex, and a player-1 land unit (facing 0,
   as deployed) on the adjacent land hex.
2. `validTargets(state, ship)` contains the land unit, and
   `legalActions(state, ...)` contains
   `{ kind: 'board', attackerId: ship.id, defenderId: landUnit.id }`.
3. `applyAction` with that action resolves a boarding on the naval table.

The existing boarding tests (`src/engine/combat.test.ts:1315`, `:1321`,
`:1394`) use two ships only, so none catches this.

## Outcome

- A land unit's combat-phase targets are enemy **land** units only (the owner's (b)).
- A ship's combat-phase targets are enemy **ships** only: `validTargets`
  for a naval attacker requires the defender's domain to be naval.
  `legalActions` therefore never lists a `board` against a land unit.
- Ship-against-ship boarding behaves exactly as today, facings rule
  included.
- The web Board's highlights and §93's shell follow automatically, since both
  read the engine's targets.
- `validTargets`' doc comment says what the code does.

## Constraints

- **Engine only** (`src/engine/combat.ts`, plus its tests). No scene change,
  so no live check is owed by the path rule.
- **Seeded traces:** computer seats may have taken such boardings in pinned
  seeded games (`fuzzHarness.test.ts`, `harnessPinned.test.ts`,
  `heuristicSoak.test.ts`, the Unity parity seeds). If a pinned trace
  changes, that proves the bug was reachable. The plan says which traces
  move, and re-pins them only with that explanation recorded, never silently.
- **Unity parity:** `npm run unity:parity` hashes seeded games. If they
  change, rebuild the bundle (`npm run unity:bundle`) and report the parity
  result.
- **A code comment** at the fix records the rulebook passage, per the
  convention for rule interpretations (`CLAUDE.md`).

## Type-specific questions

### Fix
- **What broke:** a ship may board an adjacent enemy land unit.
- **Since when:** `20b4379` (2026-07-25).
- **Impact:** an illegal combat in games with fleets near a coast; no save
  corruption.
- **Reproduction:** above.
- **Failing-first test:** in `src/engine/combat.test.ts`, "does not offer
  an adjacent enemy land unit as a boarding target". A ship facing 0 next to
  an enemy land unit (facing 0): `validTargets` excludes it, and
  `legalActions` holds no `board` for it. It fails today.

## Open question (settled)

**Decided 2026-12-13 by the owner: (b)** ("accept 103 with b"). Land units may not target ships either. In the combat phase, a land attacker's targets are enemy land units only. The plan cites the rulebook passages that bear on it and records the interpretation in a code comment. The question as it was put:


- **May a land unit attack a ship in the combat phase?** For a land
  attacker, `validTargets` uses `checkRangedEligibility(attacker, dist)`
  only (`combat.ts:451`), with no domain check either. So, for example, an
  archer may be able to target a ship within range, resolved on the land
  table. The rulebook passages found so far describe ship-against-ship
  combat only (ramming and boarding). The options:
  - (a) keep this fix to boarding and open a separate intent for land
    against ships;
  - (b) forbid land units from targeting ships here too, if the rulebook has
    no land-against-ship combat (the plan then cites the passage that
    settles it).

## Assumptions I made

1. **Fix, not feature:** the engine allows a combat the rulebook forbids.
2. **`follows_up` empty:** the cause, `20b4379`, predates intents.
3. **review_tier left empty:** `src/engine/**` is Attested by the path table.
   Raise it to `reviewed` if the plan finds that many pinned traces change.
