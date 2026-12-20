<!-- generated-by: heraklios/intent@0.1.5 -->
# §120 — Clicking an empty hex the selected unit cannot reach deselects it

**Type:** adjustment
**Originator:** the owner (2026-12-20), while playing: "lorsqu'une unité est sélectionnée, cliquer sur un hexagone vide non atteignable par l'unité devrait désélectionner l'unité".
**Source:** none.

## Problem

In the movement phase, with a unit selected, a click on an empty hex it cannot reach does nothing. The unit stays selected with its reachable hexes highlighted. The only ways to drop the selection are to click the unit itself again, select another friend, or end the phase.

- Land units, `src/scenes/BoardScene.ts:1380-1393`: `if (reachable.has(key)) { … move … this.deselectMovement(); } return;`. An unreachable empty hex falls through to `return`.
- Ships, `BoardScene.ts:1629-1668` (`handleNavalMoveClick`): `if (!dest) return;` for the forward hex, and `if (!resolved) return;` for an auto-path click that has no path.

## Outcome

- In the movement phase, with a unit selected, a click on an **empty** hex the unit cannot move to deselects it, the same way a click on the unit itself does (`deselectMovement()`): the highlights and a ship's movement controls go.
- This applies to land units and ships. For a ship, "cannot move to" means: the forward hex with no move possible there, or an auto-path click with no path.
- Unchanged:
  - clicks on reachable hexes (they move);
  - clicks on a friend (swap or select);
  - clicks on an enemy-occupied hex (still ignored);
  - the combat phase;
  - a part-moved unit's movement left: deselecting moves nothing and costs nothing.
- README's board-controls text says so.

## Constraints

- No rule code. Reachability still comes from `reachableHexes`, `reachableNavalHexes` and `resolveNavalAutoPathClick`.
- Deselecting is not an undoable action today (`deselectMovement` records nothing), and stays that way.
- A live check is owed (`src/scenes/**`). As an alternative, a new `npm run e2e` scenario can cover it: select a land unit, click an empty hex out of its reach, and the selection is gone, read through the dev hook. The live check would still need the owner for the ship case.

## Type-specific questions

### Adjustment
- **Exactly what changes:**
  - In `BoardScene`'s movement branch, an unreachable empty hex calls `this.deselectMovement()` instead of returning.
  - In `handleNavalMoveClick`, the two `return`s for "no move" become `this.deselectMovement(); return;`.
  - One README sentence.
  - A new e2e test in `e2e/land-move.spec.ts`.
- **Blast radius:** 3 files (`BoardScene.ts`, `README.md`, `e2e/land-move.spec.ts`), under 30 lines, no rule code.

## Assumptions I made

- **Movement phase only.** "Non atteignable par l'unité" is about movement. A click on an empty hex in the combat phase is not changed here.
- **Ships included,** for one behaviour across unit kinds. A ship part-way through its move keeps its remaining points when deselected, as it does today when the owner clicks it again.
- **A hex off the board or under fog** is not a case: every board hex is clickable, and a click outside the board hits no hex.
- **An adjustment:** a small presentation change in one scene, under the limits.
