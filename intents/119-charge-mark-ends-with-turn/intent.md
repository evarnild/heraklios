<!-- generated-by: heraklios/intent@0.1.5 -->
# §119 — The charge mark ends with the charger's turn, and sits at the middle of the right edge

**Type:** fix
**Originator:** the owner (2026-12-20), while playing: "lorsqu'un cavalier a chargé et que le tour est terminé, le cavalier conserve la marque de charge. Elle devrait disparaitre. Mets la marque de charge au milieu du bord droit du pion".
**Source:** none. The mark comes from §82 (`intents/82-unit-status-markers`, interpretation I5).

## Problem

A cavalry unit that charged keeps its yellow charge chevron after its player's turn has ended. It is still there through every other player's movement and combat phases, and goes only when its own player's next movement phase starts.

- `src/engine/turnManager.ts:153-160`: `resetMovementForActivePlayer` clears `u.charged` only for the units of the player whose turn is starting.
- `src/engine/state.ts:31-39`, `Unit.charged`: "Doubles `currentAttack` for the rest of the owning player's turn (through their following Combat phase), then is cleared at the start of their next Movement phase".
- `src/engine/unitStatus.ts:63`: `if (u.charged && unitCategory(u.typeId) === 'cavalry') status.charged = true;`, with no check of whose turn it is. §82's I5 says "the charge flag shows in movement and in combat (it doubles the attack until the owner's next movement phase)".

So during the other players' turns, the mark shows a doubled attack that can no longer be used: the unit only attacks in its own player's combat phase. The flag also stays set in `GameState` (and in a save) for those turns, so the unit's tooltip and readout show "charged" and "attack 6 (3)" too (README "charged for cavalry that has charged").

Separately, the owner wants the chevron moved from the top-right corner (`MARK.charge = { x: 11, y: -11 }`, `src/ui/unitMarkSpec.ts`) to the middle of the counter's right edge.

- **Since:** §82, which chose "until the owner's next movement phase" (I5). Nothing regressed: the owner now finds that choice wrong.
- **Impact:** display only. Neither the game nor a save is corrupted. The rule's effect is right: the doubled attack is used only in the charger's own combat phase.
- **Reproduction:** Menu → "Combat test mode", or any game. Move a light cavalry its full allowance in a straight line to end next to an enemy (a charge), attack or not, then end the combat phase. In the next player's movement phase the chevron is still on the cavalry, and its tooltip still says "charged".

## Outcome

- The charge flag, and so the chevron and the "charged" readout, ends when the charging player's turn ends, at the end of their combat phase. In the other players' phases no unit shows a charge it can no longer use.
- The charge still doubles the attack through the charger's own combat phase, unchanged.
- The chevron is drawn centred vertically on the counter's right edge. In the Drawn view it uses the same offset as today.
- README's "top-right corner … through the movement and combat phases" says the new place and lifetime.

## Constraints

- Rulebook: `docs/research/02-rules-transcription.md`, "Phalanxes, cavalry, and charges": a charge is "doubling its attack value". The doubling applies only to the charger's attack, which happens in its own combat phase, so ending the flag with that turn changes no rule.
- The fix must not change any combat result. The fuzz harness's pinned traces and every combat test stay green: nothing after the charger's combat phase reads its doubled attack. The plan checks the readers (`currentAttack`, `estimateAttackTotals`, the heuristic agent's look-ahead at `heuristicAgent.ts:592-603` and `:945`) and the save format.
- A live check is owed (`src/ui/**` for the position). The owner judges the chevron's new place and that it is gone after the turn.
- Other intents also edit `MARK` in `src/ui/unitMarkSpec.ts`: §117 moves the activity dot and §118 shrinks the counters. Whichever merges later takes the others' values. The chevron's new offset should be derived from the counter size, as §117's dot is, so it follows §118.

## Type-specific questions

### Fix
- **What broke:** the charge mark and the charged state outlive the charger's turn.
- **Since when:** §82's I5 (by design then; the owner now wants it to end with the turn).
- **Impact:** display only. No game or save corruption.
- **Reproduction:** above.
- **Which test fails first:** a new test in `src/engine/unitStatus.test.ts`. Set a cavalry `charged: true` in its owner's combat phase, advance the phase to the next player's movement phase (`advancePhase` + `resetMovementForActivePlayer`), and `unitStatuses` has no `charged` for it, where today it does. For the position, a test in `src/ui/unitMarkSpec.test.ts`: `MARK.charge` has `y` 0 and `x` equal to half the counter's width.

## Assumptions I made

- **The flag itself ends, not just the mark.** The owner said the mark "devrait disparaître" at turn end. Clearing `charged` when the charger's combat phase ends also fixes the "charged" readout and the save. Hiding only the chevron would leave those stale. The plan clears it where the phase leaves combat (`advancePhase`) for the units of the player whose turn ends, and keeps the existing clear at the next movement phase as a no-op guard.
- **"Au milieu du bord droit" means centred on the right border line** (x = half the counter's width, y = 0), straddling it, like §117's dot on the bottom border.
- **A fix, not a feature:** the state is stale for the owner. `follows_up` is left empty, because §82's code does what its spec said and introduced no defect.
- **Not blocked** by §117 or §118: they are listed in links, and the `MARK` lines conflict only textually.
