<!-- generated-by: heraklios/intent@0.1.5 -->
# §97 — The engine host owns undo/redo and its boundaries, and both front ends use it

**Type:** feature
**Originator:** the owner (2026-12-12), splitting §93 in its spec question round: "Split in three", and "Yes, BoardScene moves too".
**Source:** `intents/93-unity-playable-board/intent.md` (undo/redo, split out of it).

## Problem

Undo lives in the Phaser scene. `engine/history.ts`'s `History<T>` is the
snapshot primitive, but when to push and when to clear are decided in
`src/scenes/BoardScene.ts`. `clearHistoryOnRoll` (`:1166`) applies the rule
`CLAUDE.md` states ("A die roll is an undo/redo boundary. Rolling for land
combat, ramming, boarding, or an elephant's drift direction clears the
history stack outside test mode … Phase changes are also a boundary"), along
with an unconditional clear at `:1023`, one at `:2591`, and twelve history
sites in the scene in all.

The host has no undo (`src/engine/host.ts:80-92`'s `Host` interface: no
`undo`). So the Unity shell would have to re-implement both the snapshots and
the boundary rule in C#, and a missed boundary there would let a player
reroll a die by undoing. In the web game, that rule is tested only through
e2e.

## Outcome

- **The host undoes and redoes.** Through `host.ts` and `hostJson.ts`, a
  front end can ask whether undo or redo is possible, and do it.
- **The boundaries are the engine's:** a die roll (land combat, ram,
  boarding, drift direction) and a phase change clear the history, except in
  test mode. Unit tests pin each boundary, and that an undo can never re-roll.
- **The web game undoes through the same seam.** `BoardScene` keeps only the
  buttons, the keys and the redraw, and undo behaves as before (the existing
  e2e and tests pin it).
- **The Unity shell has Undo and Redo**, using the seam.

## Constraints

- **Snapshots, not inverse operations** (`CLAUDE.md`: "`GameState` is
  mutated in place … the undo/redo system works by snapshotting whole-state
  copies").
- **The rule is unchanged:** the same boundaries as today. Any case where
  the scene and the rule as written disagree is recorded as an
  interpretation, not silently picked.
- **Path tier:** `src/engine/history.ts` is Reviewed by path
  (`REVIEW-POLICY.md`). If it is changed, the owner reads the diff.
- `src/scenes/**` is touched, so `npm run e2e` runs and a web live check is
  owed. A Unity live check is owed too.

## Type-specific questions

### Feature
- **Users:** hotseat players in the web game and in Unity.
- **Rulebook basis:** digital-only (undo has no print rule; the boundary
  rule is the project's, `CLAUDE.md`).
- **Known simplification it removes:** none.
- **Open design questions (for the spec):**
  1. **What one undo step is:** one `apply` (a move, an attack with its
     whole resolution), or each click-level change the web game records today
     (group building, rotation)?
  2. **Test mode** as a host option (`newGame`/`load`), and whether the save
     records it (the save already has a `testMode` field, `host.ts`'s
     `SaveSetup`).
  3. **Undo while a question is open:** refused, or rolls back to before the
     action that opened it (which would re-roll, so it is presumably refused)?
  4. **What else the scene snapshots** beside `GameState` (the attacked and
     rammed context lives in the session).

## Assumptions I made

1. **blocked_by §93:** the Unity half needs §93's board. The engine and web
   half don't.
2. **review_tier: reviewed,** because the work very likely touches
   `src/engine/history.ts` (Reviewed by path). Lower it in the spec if
   `history.ts` is left alone.
