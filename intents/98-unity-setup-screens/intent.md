<!-- generated-by: heraklios/intent@0.1.5 -->
# §98 — The Unity shell has its own Menu, Army Builder and Placement screens

**Type:** feature
**Originator:** the owner (2026-12-12): "next step of the unity version"; in the question round: "Both" (setup screens and the 3D board).
**Source:** `intents/70-unity-front-end-probe/result.md` → "Proposed next intent", step 3: "*Playable flat board* (menu, army builder, placement, play, save/load via the engine's `saveGame`)". §93 (`intents/93-unity-playable-board/`) did the play and the save/load, and left these out: "Out: the Menu, Army Builder and Placement screens (a later intent; the shell starts from a fixed or configurable `HostConfig`)".

## Problem

After §93, a Unity game always starts from default armies placed by
`autoDeploy`, chosen on a small setup panel. A player can't buy an army or
place it, which `README.md` "How to play" steps 1-3 describe as the start of
every web game:

> 2. **Army Builder** — each player spends 400 purchase points on units from
>    the shared roster … subject to per-unit quantity caps, one player at a
>    time ("pass the device"). The budget must be spent exactly …
> 3. **Placement** — each player deploys their purchased units within their
>    randomly assigned edge's 3-hex-deep band … Ships also let the placing
>    player pick an initial facing …

The rules for these are already engine code: `src/engine/army.ts`
(`validateArmy`, `defaultArmySelection`, `filledCount`) and
`src/engine/deployment.ts` (`legalDeploymentHexes`,
`legalNavalDeploymentHexes`, `deployUnit`, `autoDeploy`). The host takes
explicit placements (`host.ts:39-42`, `placements?: DeployRequest[]`, "each
checked by `deployUnit`"). But the JSON facade only offers a whole config at
`newGame`. There's nothing for a screen that buys one unit at a time, or
places one at a time and needs each legal hex as it goes.

## Outcome

- **A Menu screen** with the game options the web Menu has and the host
  takes (players 2-4, combat mode, turn order, swaps, round limit; computer
  seats once §96 is in), plus Load. It replaces §93's setup panel.
- **An Army Builder**, one player at a time: the roster with each unit's
  cost and maximum, add and remove, add-max and remove-all, the running
  total, "Use default army", and Confirm, enabled only when the engine's
  `validateArmy` passes, with its reason shown when not.
- **A Placement screen**, one player at a time: the legal hexes for the unit
  being placed (land or naval band, and the 4-hex gap around armies already
  placed) highlighted from the engine; a ship's facing chosen; earlier
  seats' armies shown dimmed; "finish early" and an auto-place for the
  rest, as the web game offers. The player chooses which unit type to
  place next instead of following a fixed order, as §100 does for the web
  game (the owner, 2026-12-12: "Web game and §98").
- **The game then starts** through `newGame` with those armies and
  placements, and the result is the same `GameState` the web game would
  build from the same choices.
- **No rule in C#:** every cost, cap, validity check and legal hex comes
  from the engine through new facade calls, each unit-tested.
- **The web game is unchanged**, unless a seam it already has in a scene
  moves into the engine (the spec decides, as §96 and §97 did).

## Constraints

- **The rules are the engine's.** The budget ("400 purchase points", spent
  exactly), the per-unit caps, and the deployment band and gap are quoted
  from `docs/research/` in the spec and checked against `army.ts` and
  `deployment.ts`, not re-derived.
- **Unit counters:** the web game shows each unit's original counter in the
  player's colour (`public/markers/`, scanned art under the README's
  "License and credits": not MIT, a non-commercial fan preservation).
  Whether the Unity shell uses that art or its own glyphs is a spec
  question. The shell is not to be distributed beyond that same use.
- **Computer seats** buy and deploy their own army in the web game (README
  "How to play": "Steps 2 and 3 are skipped for any seat the computer is
  playing"). If §96 isn't merged yet, the screens are hotseat only.
- **Machine load:** Unity runs one at a time (§85). A Unity live check is
  owed.

## Type-specific questions

### Feature
- **Users:** hotseat players starting a Unity game.
- **Rulebook basis:** the army purchase and deployment rules, via the engine
  (`army.ts`, `deployment.ts`). The spec quotes the `docs/research/`
  passages.
- **Known simplification it removes:** none.
- **Open design questions (for the spec):**
  1. **The placement seam:** a placement session in the engine (place one
     unit, ask for legal hexes, undo the last placement), or the shell
     collecting `DeployRequest`s and the engine checking each through a
     stateless call?
  2. **Shared with the web game?** `PlacementScene` and `ArmyBuilderScene`
     hold logic today. Does any of it move into the engine so both front ends
     share it?
  3. **Counter art or glyphs** for the roster and the board.
  4. **Edges:** the web game draws them at random at the Menu. §93 seeds
     them (its I1). Placement needs each seat's edge known before placing.
  5. **Undo within placement** (the web Placement screen has its own
     history, `PlacementScene.ts:114`), before or apart from §97.

## Assumptions I made

1. **blocked_by §93:** this replaces §93's setup panel and starts a game on
   §93's board.
2. **Not blocked by §96:** computer seats in the Menu come with §96; until
   then the screens serve hotseat only.
3. **review_tier: reviewed,** as for §85 and §93: the C# shell is outside
   `npm run verify`'s tests.
