<!-- generated-by: heraklios/intent@0.1.5 -->
# §96 — The engine host plays computer seats, and both front ends use it

**Type:** feature
**Originator:** the owner (2026-12-12), splitting §93 in its spec question round: "Split in three", and "Yes, BoardScene moves too".
**Source:** `intents/93-unity-playable-board/intent.md` (computer seats, split out of it); `intents/70-unity-front-end-probe/result.md` → "Proposed next intent", step 3.

## Problem

A computer seat is played by a loop in the Phaser scene, not by the engine.
`src/scenes/BoardScene.ts:2621-2629`:

> The AI driver (plan.md §6.4, Stage 4) … it asks the seat's `ActionChooser`
> for an action, applies it, and repeats. Everything it applies goes through
> the SAME methods a click does …

The engine host doesn't do it. `src/engine/host.ts:57-58` says `seatControls`
is "Only recorded into `save()`; the host itself plays no seat." So the Unity
shell (§85, then §93) cannot offer a computer opponent without writing a
second loop in C#. That would be a second way of sequencing a turn, outside
the engine and its tests. And the web game's loop stays untested scene code.

## Outcome

- **The host plays a computer seat.** Through `host.ts` and `hostJson.ts`,
  a front end can hand the engine a computer seat's turn. The engine picks
  each action with the seat's `ActionChooser` (`HeuristicAgent` today,
  through `seatControl.ts`'s `createSeatAgent`), applies it, answers its own
  questions with the seat's `PlayerAgent` (routed by seat, `seatRouter.ts`),
  and returns the steps it took, so a front end can show them.
- **Deterministic:** for the same seed and inputs, the steps match a Node
  run. A seeded parity case with computer seats joins `npm run unity:parity`.
- **The web game plays its computer seats through the same seam.**
  `BoardScene`'s loop becomes presentation only (pacing, log lines, cues),
  and the web game plays the same moves as before for the same seed. The
  existing AI tests and e2e pin this.
- **The Unity shell offers computer seats.** §93's setup panel gains "which
  seats the computer plays". The shell shows a computer turn's steps, and the
  UI stays responsive while the engine thinks (§70 condition 2: the worker
  thread).

## Constraints

- **No rule change.** The `HeuristicAgent`'s choices are unchanged. This
  moves where the loop lives, not what it picks.
- **A question addressed to a human seat during a computer turn** (a
  defender's retreat, a trampled unit's retreat in a third player's line,
  `seatRouter.ts:10-16`) is still asked of that human. The seam must pause
  for it, not answer it with the computer's agent.
- **Save:** saving stays refused mid-way through a computer turn
  (`README.md`: "It's also refused mid-way through a computer seat's turn").
- `src/scenes/**` is touched, so `npm run e2e` runs and a web live check is
  owed. A Unity live check is owed too.
- **Machine load:** Unity runs one at a time, never beside e2e (§85).

## Type-specific questions

### Feature
- **Users:** hotseat players with computer seats, in the web game and in
  Unity.
- **Rulebook basis:** digital-only.
- **Known simplification it removes:** none.
- **Open design questions (for the spec):**
  1. **Granularity:** one call per computer action (the front end paces and
     shows each), or one call per whole computer turn returning every step?
  2. **Pausing for a human answer** mid-computer-turn: how the step reports
     "waiting for seat N", and how the loop resumes.
  3. **The web game's pacing** (delays between AI actions, drift Continue
     beats): it stays in the scene. The spec names which parts.
  4. **Where the seat agents live:** inside the `Host` (built from
     `seatControls`), or passed in?

## Assumptions I made

1. **blocked_by §93:** the Unity half needs §93's board and setup panel. The
   engine and web half could be built first, but one intent ships both.
2. Feature, because the step granularity and the pause protocol are design
   questions.
3. **review_tier left empty:** the path table decides (`src/engine/**`,
   `src/scenes/**`: Attested).
