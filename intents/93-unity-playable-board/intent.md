<!-- generated-by: heraklios/intent@0.1.5 -->
# §93 — A whole hotseat game is playable on the Unity shell's flat board, with a setup panel and save/load

**Type:** feature
**Originator:** the owner (2026-12-12): "next step for unity version of the game"; scope chosen in the question round: "Playable board", with "Save and load, Computer seats, Undo/redo".
**Amended 2026-12-12** (the owner, answering `/auto 93`'s spec question round): "Split in three". Computer seats moved to §96 and undo/redo to §97, each engine-first with "BoardScene moves too". This intent keeps hotseat play, save/load ("Slots + autosave + log") and a "Small setup panel". The outcome and assumptions below are narrowed to match; the problem text still describes all three gaps, for the record.
**Source:**
- `intents/70-unity-front-end-probe/result.md` → "Proposed next intent", step 3: "*Playable flat board* (menu, army builder, placement, play, save/load via the engine's `saveGame`), then a 3D board as a view-only change."
- §72 (`intents/72-engine-host-seams/`), step 1, and §85 (`intents/85-unity-shell/`, merged e9d2377), step 2.

## Problem

The Unity shell (§85) hosts the engine and proves the protocol, but nobody can
play a game in it. Its scene runs a scripted demo, plus one hand-played move
("click a red unit, click a yellow hex, then End phase", §85 live check
step 5). After that, nothing works: no attack the player builds, no answer to
a question, no naval play, no end of game. Each part of the engine behind a
game is reachable through `src/engine/hostJson.ts`, but no front end besides
Phaser uses it.

Three things the web game has are missing from the host altogether:

- **Computer seats.** `host.ts:57-58`: `seatControls` is "Only recorded into
  `save()`; the host itself plays no seat." The `HeuristicAgent`
  (`src/engine/heuristicAgent.ts:203`, `implements PlayerAgent, ActionChooser`)
  and `seatRouter.ts` are driven from `BoardScene`, not from the host.
- **Undo/redo.** The `Host` interface (`host.ts:80-92`) has no undo. The web
  game's undo is `engine/history.ts`'s `History<T>`, but the boundary rule ("a
  die roll is an undo/redo boundary … clears the history stack outside test
  mode", `CLAUDE.md`) is applied in the scene.
- **Save and load to disk.** `host.save()`/`load()` exist, but the shell
  writes no file, and the web save API (`server/`) is the dev server's, not
  the Unity app's.

Step 3 can't become a game until these exist. The 3D board (the probe's "then
a 3D board as a view-only change") has nothing to be a view of.

## Outcome

- **A hotseat game, start to finish, in the Unity shell.** From a seeded
  `newGame` with each seat's default army deployed by `autoDeploy`, 2-4
  players can:
  - select a unit and move it, with its legal destinations shown;
  - build and resolve a land attack, including a combined attack, in the
    combat mode the config sets;
  - answer every question the host opens (retreat, push, advance, exchange
    sacrifice, elephant drift and trample), each addressed to the seat it
    belongs to;
  - rotate, move, ram and board with ships;
  - end each phase and turn, and reach game over with the result shown.

  Every choice offered is one of `legal()`'s entries. No rule is decided in
  C#.
- **A small setup panel** starts the game: number of players (2-4), the
  game options the host takes, and a seed. Each seat gets its default army
  through `autoDeploy`. (Computer seats join this panel in §96.)
- **Save and load,** in slots 1-6 plus an autosave, like the web game. A
  game saved from the shell, in today's `SavedGame` format, loads in the
  shell and in the web game, and a web save loads in the shell.
- **A message log** in English shows what happened (moves, combat results,
  questions answered), built from the engine's structured results and
  events.
- **The web game is unchanged** except for engine seams moved into the
  engine: `npm run verify`, `npm run e2e` and the existing parity gate stay
  green.

## Constraints

- **The engine stays the single source of rules** (§85's constraint). Every
  new seam (computer seat play, undo with its boundaries, anything else the
  spec finds) is a tested `src/engine` change, exposed through
  `host.ts`/`hostJson.ts`. When `BoardScene` already does the same thing, the
  seam should be shared rather than duplicated (`docs/architecture.md`
  principle 6).
- **Save format.** No `GameState` shape change is expected. If there is one,
  it updates `saveGame.ts`, `saveStorage.ts` and `SAVE_VERSION`
  (`CLAUDE.md`, "Save format"), and moves the intent to the Reviewed tier.
- **Undo.** Snapshots, not inverse operations (`CLAUDE.md`: "`GameState` is
  mutated in place … the undo/redo system works by snapshotting whole-state
  copies"). Rerolling by undo must be impossible outside test mode.
- **§70's conditions hold:** the engine stays on its worker thread,
  `legalActions` is never called per frame, and JSON is not handled by
  `JsonUtility`. The computer seat's thinking runs on that worker thread, and
  the UI stays responsive meanwhile.
- **Scope: Windows desktop** (§85). Out: the Menu, Army Builder and
  Placement screens (a later intent; the shell starts from a fixed or
  configurable `HostConfig`), the 3D board, the Tables panel, French text,
  mobile and WebGL.
- **Machine load:** Unity runs one at a time, never beside an e2e run
  (§85).
- **Live check owed:** the owner plays a hotseat game in Unity, including a
  save, a load and an autosave.

## Type-specific questions

### Feature
- **Users:** the owner, as the developer and first player of the Unity front
  end; later, Windows desktop hotseat players and players against the
  computer.
- **Rulebook basis:** digital-only. This hosts the existing rules; the
  rules themselves are bound by `docs/research/` through the engine and are
  untouched.
- **Known simplification it removes:** none.
- **Open design questions (for the spec):**
  1. **Split.** One feature, or a sequence (board play; then computer
     seats; then undo and save/load)? The engine seams for computer seats and
     undo could be their own intents, landing in the web game first.
  2. **Computer seat in the engine.** Should the host step a computer seat
     itself (for example `host.playComputer()` returning the steps it took),
     or should it expose `HeuristicAgent`'s choice for the front end to
     apply? Does `BoardScene` move onto the same seam?
  3. **Undo in the host.** Is `History` kept inside `Host`, with
     `undo()`/`redo()`/`canUndo()`, and the boundary rule moved out of the
     scene so that both front ends share it? Is test mode a host option?
  4. **Save location and slots** on disk for the Unity app
     (`Application.persistentDataPath`?), mirroring the web game's 1-6 plus
     autosave? Is there an autosave?
  5. **Game setup** without the Menu: a fixed default config (2 players,
     `defaultConfig()`), or a small config panel (players 2-4, combat mode,
     computer seats)?
  6. **What "shown" means** for combat results and questions: the
     message-log lines the web game writes, or a minimal panel? The web
     game's text lives in `src/ui/i18n/`, which the shell can't read.
  7. **How far the parity gate grows:** a seeded game with computer seats,
     or an undo/redo replay?

## Assumptions I made

1. **Split (amended):** the owner chose to split it. Computer seats are §96
   and undo is §97. Questions 2 and 3 move with them.
2. **Default armies only**, through `autoDeploy`: the owner's choice ("No
   Menu/Army Builder/Placement yet").
3. **Computer seats and undo need engine seams.** `host.ts` plays no seat
   and has no undo (quoted above). That makes this feature partly engine
   work, which the web game can share.
4. **Save files are interchangeable** with the web game, because both use
   `saveGame.ts`'s format. Moving a file between them is by hand.
5. **review_tier left empty:** the path table decides. A change to
   `src/engine/history.ts` or `saveGame.ts` would raise it to Reviewed by
   path; the spec should say whether either is touched.
6. **No `blocked_by`:** §85 is merged (e9d2377), so nothing open blocks this.
