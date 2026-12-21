<!-- generated-by: heraklios/build-plan@0.2.0 -->
# §119 plan — The charge mark ends with the charger's turn, and sits at the middle of the right edge

Intent: [intent.md](intent.md)

Approved before any code exists. If the plan turns out wrong mid-execution,
stop, fix the plan, and re-approve — don't push through.

## Goal

A cavalry unit's `charged` flag is cleared when its owner's combat phase ends, in `advancePhase`, so the chevron, the "charged" readout and a save made in another player's turn no longer show a charge that can't be used. The charge still doubles the attack through the charger's own combat phase. The chevron moves to the middle of the counter's right edge, its offset derived from `BOARD_COUNTER_WIDTH`.

## Risks

- **A changed combat result.** Clearing the flag earlier must change no die roll and no attack total. Nothing after the charger's combat phase reads its doubled attack, because only the active player attacks. The heuristic's threat probes already clear `charged` on their clones (`normalizedThreatProbeClone`, `swapScoring`). The fuzz harness's pinned traces must stay byte-identical. If one moves, stop: that is a reader this plan missed.
- **The clear lands on the wrong player's units.** It must run before `activePlayerIndex` moves on, for the units of the player whose combat phase is ending. If it ran after, it would clear the next player's units, and those are already cleared by `resetMovementForActivePlayer` anyway, so a test would see no difference. The failing-first test must place a charged cavalry of player A, end A's combat phase, and assert the flag is gone in B's movement phase. It also needs a second, positive case: the flag is still set during A's own combat phase.
- **The game-over branch.** `advancePhase` returns early on game over. The clear goes before that return so a final save has no stale flag. It only matters for display, since nothing plays on.
- **Tests that pass whatever the code does.** The position test asserts values derived from the constants, and also that the chevron is centred on the right edge (`x === W/2`, `y === 0`). A plain "inside the counter" check is not enough.
- **The §118 test asserts the old chevron place** (`unitMarkSpec.test.ts:35-36`: `charge` `{ x: 9, y: -9 }`, and `charge.x + radius ≤ W/2`). Both lines must change. The second contradicts "straddling the edge" by design.
- **Textual conflict with §117**, which is in rework on the same `MARK` table and test file. Whichever merges second keeps §117's `activity` and §119's `charge`. Not a blocker (intent).
- **Stale line citations.** Re-read below at `c2347b9`.
- **Lint cap 17.** `turnManager.test.ts` is 705 lines, so the new tests go in `unitStatus.test.ts` (182) and `turnManager.ts` stays far under 500.

## Verified against the codebase

Re-read on `main` at `c2347b9`.

- `src/engine/turnManager.ts:57` — `advancePhase(state, rng)`. `:60-67`: movement → combat (resets `defendedThisPhase`). `:69-78`: "Finished a combat phase", the elimination and game-over checks, with an early `return` at `:77`. `:91-132`: on to the next living player, `state.phase = 'movement'`.
- `src/engine/turnManager.ts:135-160` — `resetMovementForActivePlayer`, which clears `u.charged` for the new active owner's units. Its doc comment says the charge is "cleared here, at the start of that player's NEXT Movement phase". It stays as a guard, and the comment is updated.
- `src/engine/actions.ts:286-292` — `endPhase` calls `advancePhase` then `resetMovementForActivePlayer`. It is the only caller of `advancePhase` in `src/` outside tests.
- `src/engine/actions.ts:192, 210-211` — where `charged` is set by a land move and cleared by a swap.
- `src/engine/state.ts:31-40` — `Unit.charged`'s doc comment: "through their following Combat phase, then is cleared at the start of their next Movement phase". It is updated to the new lifetime.
- `src/engine/state.ts:100-104` — `currentAttack` doubles a charged cavalry's attack.
- `src/engine/unitStatus.ts:55-63` — `unitStatuses` sets `status.charged` for any charged cavalry, whoever is active. Left unchanged: once the flag ends with the turn, this is right.
- `src/engine/heuristicAgent.ts:588-603` (`bestAttackValueFrom` sets and restores `charged`), `:928-947` (`normalizedThreatProbeClone` clears it on every clone unit), `src/engine/swapScoring.ts:50-58` (same). None reads a stale flag of a non-active player.
- `src/engine/fuzzHarness.ts:535-546` — the invariant "no `charged` at the start of a fresh movement phase". It still holds, now trivially.
- `src/engine/saveGame.ts:42-48` — `charged` is a plain boolean in a save. No shape change, no `SAVE_VERSION` bump.
- `src/ui/unitMarkSpec.ts` — `CORNER` (§118, 9 px), `MARK.radius` 4, `MARK.charge: { x: CORNER, y: -CORNER }`, and the doc comment "opposite top corners".
- `src/ui/unitMarkGraphics.ts:54-67` — `drawChevron` draws round `MARK.charge`, about `±r` wide. No change.
- `src/ui/hexRender.ts:9` — `BOARD_COUNTER_WIDTH = HEX_SIZE * 1.28`. `src/ui/counterArt/silhouettes.ts:6` — `COUNTER_ASPECT = 1.0364`.
- `src/ui/unitMarkSpec.test.ts:26-37` — "the charge chevron is independent of the activity and in the opposite corner" (asserts opposite signs of x) and the §118 test asserting `charge` `{9,-9}`.
- `README.md:213-214` — "a yellow chevron in the top-right corner, through the movement and combat phases"; `README.md:193` — the "charged" readout.

## Where this goes

- **Modules touched:** `src/engine/turnManager.ts` (the clear), `src/engine/state.ts` (doc comment), `src/engine/unitStatus.test.ts` (tests), `src/ui/unitMarkSpec.ts` and its test (position), `README.md`.
- **New modules:** none.
- **Why there:** the flag's lifetime is a turn-sequencing rule, so it lives in `engine/turnManager.ts` beside the other per-phase resets, and is unit-tested. The position is presentation data in the pure `ui/unitMarkSpec.ts`, which `unitMarkGraphics.ts` draws from (`docs/architecture.md`: logic in the engine, scenes and ui only wire it).
- **Budget lines:** none.

## Subtasks

1. **Failing-first test, then the clear.** In `unitStatus.test.ts`, add the tests below. Then, in `advancePhase`'s "Finished a combat phase" branch, before the elimination and game-over checks, clear `charged` on every unit owned by `state.seatOrder[state.activePlayerIndex]`. Update the doc comments of `Unit.charged`, `resetMovementForActivePlayer` (its clear is now a guard) and `advancePhase`. `npm run verify` green, with the fuzz traces unchanged.
2. **The chevron at the middle of the right edge.** `MARK.charge = { x: BOARD_COUNTER_WIDTH / 2, y: 0 }`, centred on the right border line. Keep `CORNER` for `activity`, or drop it if §117 has since merged and nothing uses it. Update the doc comment, the "opposite corner" test and the §118 test's `charge` lines.
3. **README.** Lines 213-214: "a yellow chevron at the middle of the right edge, until the end of its player's combat phase". Check line 193's readout sentence still reads right.

## Tests

- **Failing first** (`unitStatus.test.ts`): two players, a charged light cavalry of player A (`charged: true`), A's combat phase. `unitStatuses` reports `charged` for it. Then `advancePhase` + `resetMovementForActivePlayer` into B's movement phase: no `charged` in `unitStatuses`, and `unit.charged === false`. Fails today: the flag survives B's turn.
- **Still doubled in its own combat phase:** in A's combat phase, `currentAttack` of the charged cavalry is twice its printed attack. This kills a mutant that clears the flag at movement → combat instead.
- **The right player's units:** in the same set-up, B's cavalry with `charged: true` (a hand-made stale flag) is untouched when A's combat phase ends. This kills a mutant that clears every unit's flag.
- **Game over:** with B having no living units, ending A's combat phase sets `gameOver` and still clears A's flag. This kills the mutant that puts the clear after the early return.
- **Position** (`unitMarkSpec.test.ts`): `MARK.charge` equals `{ x: BOARD_COUNTER_WIDTH / 2, y: 0 }`. This kills `x → CORNER`, `y → -CORNER` and a literal.
- Mutants for the reviewer: drop the clear (the failing-first test); clear at the wrong index, the next player (the "right player's units" test); move it after the game-over return (the game-over test).
- The existing `turnManager.test.ts:104` ("refills … and clears charged") still passes: the guard stays.

## Validation

- `npm run verify` green, lint ≤ 17, fuzz traces unchanged.
- `npm run check:intent` PASS.
- `npm run e2e` (the change touches `src/ui/**`).
- **Live check** (owed by `src/ui/**`, and the position is visual):
  1. Combat test mode: a light cavalry charges (a full straight move ending next to an enemy). The chevron shows at the middle of the counter's right edge in movement and in the combat phase, in both counter styles and in the Drawn view. The owner judges the place.
  2. End the combat phase. In the next player's movement phase the chevron is gone and the unit's tooltip no longer says "charged".
  3. A charging cavalry's attack is still doubled in its own combat (the Tables panel, or the attack total shown before the roll).

## Assumptions I made

- The clear goes in `advancePhase`, not in `actions.ts`'s `endPhase`, so every caller (the session and the fuzz harness through `applyAction`, tests calling it directly) gets it. `advancePhase`'s doc comment says it keeps no movement-reset side effect. Clearing the ending player's charge is end-of-turn bookkeeping, like `defendedThisPhase` at the start of combat, so it belongs there. No test of `advancePhase` asserts that `charged` survives.
- A save made before this fix in another player's turn may still hold `charged: true` for a unit. It shows until that unit's next movement phase, as today. No migration.
- "Centred on the right border line" (intent): `y = 0`, `x = W/2`, so the chevron straddles the edge like §117's first dot did.

## Progress

<!-- The implementer appends here, one entry per phase: date, commits, what
shipped, test counts, anything that diverged from the plan. Nothing above
this line is the implementer's to edit. -->

### Phase 1 (2026-12-21)

- Commits: fb8ed1d (clear in `advancePhase`, chevron to `{ W/2, 0 }`, tests, README, doc comments), then a follow-up extracting `clearCharges` (`advancePhase` hit complexity 21, which would have broken the lint cap of 17).
- Shipped: the cavalry `charged` flag is cleared for the ending player when their combat phase ends, before the game-over return; `resetMovementForActivePlayer`'s clear stays as a guard. `MARK.charge` is `{ x: BOARD_COUNTER_WIDTH / 2, y: 0 }`. README lines updated.
- Tests: 2118 passed, 2 skipped (was 2114 + 2; 4 new engine tests in `unitStatus.test.ts`, 1 position test, the "opposite corner" test loosened and the §118 charge lines removed). Fuzz traces unchanged. Lint 17 warnings. e2e 87 passed.
- Mutants: drop the clear, clear the next player's units: killed by the 3 failing-first tests (next player, own-units-only, game over). Clear after the game-over return: killed by "is cleared on game over too". `MARK.charge` back to the corner: killed by the "§119 centred on the right edge" test.
- Divergences: the `clearCharges` helper (lint). The "still doubled in its own combat phase" test passes both before and after, as intended (it guards the other mutant).

### Phase 1, rework round 1 (2026-12-21)

- Correction: the earlier claim that the "still doubled in its own combat phase" test "guards the other mutant" was wrong. It built its state directly in `'combat'`, so a mutant that also cleared charges in `advancePhase`'s movement branch survived the whole suite. The test now starts in `'movement'`, calls `advancePhase` once, asserts the phase is `'combat'`, then asserts `charged` in `unitStatuses` and on the unit and that `currentAttack` is doubled.
- Also: README line rewrapped to the paragraph width.
- Mutant alsoMovement (clear charges in the movement branch as well): killed by "is still set and doubles the attack in its own combat phase" (1 failed, 2117 passed in the full suite).
