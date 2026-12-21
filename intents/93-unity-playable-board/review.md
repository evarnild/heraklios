<!-- generated-by: heraklios/review@0.3.0 -->
# §93 review: A whole hotseat game is playable on the Unity shell's flat board, with a setup panel and save/load

verdict: rework
tier: reviewed
reviewed-commit: b282037
round: 1
sampled: no
run: auto
live-check: owed
diff-read: not-needed

- **Verdict: rework.**
  - One HIGH finding needed a decision; the owner chose **(b)**, "93 b" (2026-12-21).
  - One MEDIUM and one LOW finding are mechanical.
- **Engine:** the new engine seams are well tested. 19 of the 20 mutants were killed. The survivor, M20, sits in the scene, and only the web live check can see it.
- **Not run:** the Unity shell has not been compiled by Unity or played.
  - The project pins Unity 6000.6.12f1, and this computer has only 6000.6.10f1.
  - The live check is mostly owner only, on the computer that has the pinned version.
- **Merge:** `merge-tree` against `main` 7b61c8b is clean, and the merged `BoardScene.ts` is 2815 lines, at its ceiling.

## The change

- **`src/engine/hostSetup.ts`** (new): `setupConfig(n, seed)` builds a 2-4 seat config with the default army. The edges are the first n of a seeded shuffle of W/E/N/S, and I1 is commented. B2, I1, AC1.
- **`src/engine/combatGroup.ts`** (new):
  - `eligibleDefenders` is the highlight rule, moved out of `BoardScene`.
  - `checkAttackGroup` returns 12 refusal kinds, built on `combat.ts`'s predicates. It is pure and takes no rng.
  - B6, B19, AC3, AC4.
- **`src/engine/saveSummary.ts`** (new): `describeSavedGame` reports turn, phase, the active player by seat order, the player count and `savedAt`, or the error. B14, AC5.
- **`src/engine/host.ts` and `hostJson.ts`:**
  - `Host.context()`.
  - `attackTargets`.
  - `applyLandAttack`: the group is checked before `apply`, and the revision is bumped only on success.
  - `describeSave` and `setupConfig`, with two DTO roots. B6, B14, B18.
- **`src/scenes/BoardScene.ts`:** `refreshCombatHighlights` calls `eligibleDefenders`. The ceiling went from 2826 to 2815. B19.
- **`src/ui/saveInterchange.test.ts`:** the save round trip from web to shell and back. AC6.
- **DTOs and bundle:** `scripts/unity-dtos-lib.mjs` and `HostDtos.g.cs`. AC8.
- **`unity/.../Host/`:** `ConfigEdit`, `SaveSlots`, `PlayLog`, `JsonHelper.StringArray`, and the `EngineWorker` changes. B11-B13, B17.
- **`unity/.../Shell/`:** `SetupPanel`, `PlayPanel`, `SavePanel`, `CombatGroup`, and the five highlight layers. B1, B3-B10, B15.
- **Docs:** README, runbook §5, CLAUDE.md.

## Read before approving

1. `src/engine/hostJson.ts`, `landAttackText`:
   ```ts
   const refusal = checkAttackGroup(h.state(), h.context().attackedThisPhase, attackerIds, defenderIds);
   if (refusal) { ... return { text: JSON.stringify({ ok: false, error }), applied: false }; }
   const step = h.apply({ kind: 'landAttack', attackerIds, defenderIds });
   ...
   if (result.applied) { revision += 1; listing = null; }
   ```
   The group is checked before the die is rolled (`actions.ts:378`). M8-M11 are killed, including by "draws nothing from the rng on a refusal".
2. `src/engine/combatGroup.ts:58-95`, `checkAttackGroup`. It refuses every group that `BoardScene.toggleAttacker`/`toggleDefender` prevent (`:1787-1931`), and it restates no range rule. All 11 mutants on it are killed.
3. `src/scenes/BoardScene.ts:1934-1937`: `const eligible = eligibleDefenders(state, this.attackGroup, state.combatMode);`. This is the same expression as before, and an equivalence test freezes the old one. M20 survives: only the web live check covers this line.
4. `unity/.../Host/EngineWorker.cs:216-230`: `save` goes through `ErrorOf`, so a `{ok:false}` reply is never written to a slot.
5. `unity/.../Shell/PlayPanel.cs:62`: the Turn direction (finding 2).

*Second reading:* deferred to round 2, so that it reads the reworked hunks (`hostSetup.ts` changes with the owner's (b)). It is owed before the round's verdict.

## Passes

| # | Pass | Result |
| --- | --- | --- |
| 1 | Intent and plan match | finding 1: AC1 does not hold for every seed |
| 2 | Type check | pass |
| 3 | Rulebook fidelity | pass: digital-only; the group rules reuse `combat.ts`'s predicates |
| 4 | Tests prove the rule | the engine passes (19/19 killed); the scene mutant M20 survives (live check) |
| 5 | Boundary and conventions | finding 3: the I2 comment is missing |
| 6 | Numbers in prose | pass |
| 7 | Documentation | pass |
| 8 | Guardrails | pass: lint 17, cap 17, no new dependency |
| 9 | Footguns | pass: drift, `combatResolution` and `gameSession` untouched; parity unchanged |
| 10 | Architecture | pass: one shared highlight rule |

## Type check

```
type-check: PASS (intent 93, feature)
  note:  37 file(s), 2521 line(s) changed outside intents/.
```

## Findings

1. **HIGH: `src/engine/hostSetup.ts:18-31` with `deployment.ts:382-400`. AC1 fails for some seeds.**
   - `newGame(setupConfig(n, s), s)` throws `autoDeploy: seat k has no legal hex left to deploy on` for some seeds 1-300:
     - 2 players: 4 seeds, all with edges N+E (43, 110, 202, 217);
     - 3 players: 14 seeds;
     - 4 players: 30 seeds (for example seed 10, NWSE).
   - The test tries only seed 5.
   - **Decision (the owner, "93 b"):** option **(b)**. `setupConfig` or the host retries with a seed derived from the first one, so every start deploys and the same seed still gives the same game. A test over many seeds (at least 1-300, for 2, 3 and 4 players) must fail on the current code and pass after.

   **Needs rework:** implement (b) with that test. Record the interpretation, the derived-seed rule, in a code comment, and in the plan's Progress.
2. **MEDIUM: `unity/.../Shell/PlayPanel.cs:62-67`. "Turn left" and "Turn right" are reversed.**
   - The shell uses `navalRotate` -1 for left and +1 for right.
   - The web game wires counterclockwise to +1 (`BoardScene.ts:547`) and clockwise to -1 (`:561`).
   - `facingAngleRad` is `30 - 60*facing` on a y-down screen (`hexRender.ts:56`), and the shell uses the same layout (`BoardDrawing.cs:75`).

   **Needs rework:** "Turn left" must use `IndexOfRotate(selectedUnit, 1)` and "Turn right" `-1`. Live-check step 5 checks it.
3. **LOW: `unity/.../Shell/SavePanel.cs:96-108` (`LoadFrom`).** The I2 interpretation, a fresh seed on load, has no comment, though the spec says it is "recorded at the load call".

   **Needs rework:** a one-line I2 comment.
4. **LOW, worth a look:**
   - `BoardDrawing.cs:164-172`: units are drawn as plain fills, with no ship facing. The owner judges this at live-check step 5; it is a candidate for a follow-up.
   - `PlayLog.cs:213-218`: `UnitIdFromMessage` parses the engine's message text. Adding `unitId` to the refusal's error data in `landAttackText` would remove that.
   - `SetupPanel.cs:81, 90`: the shell refuses a seed below 1 and a round limit below 1, which is stricter than `requireSeed`. This is input validation only.

## Mutants

20 were run, each on the full suite, and restored by copy.

| Mutant | Target | Result | Killed by |
| --- | --- | --- | --- |
| M1 | `combatGroup.ts:30`, drop the `defenderCanJoin` filter | killed | "never offers a phalanx…", the equivalence test |
| M2 | `:29`, mode inverted | killed | "single-defender gives the common…", equivalence, `hostJsonPlay` attackTargets |
| M3 | `:74`, active player by index | killed | "notActivePlayers, using the seat order" |
| M4 | `:93`, drop `attackerUnreachable` | killed | "attackerUnreachable…", "is pure…" |
| M5 | `:87`, drop the cavalry check | killed | "cavalryVsPhalanx is named as itself" |
| M6 | `:67`, drop `duplicateUnit` | killed | "duplicateUnit" |
| M7 | `:83`, drop the single-defender limit | killed | "singleDefenderOnly…" |
| M8 | `hostJson.ts`, `[]` as `attackedThisPhase` | killed | "bumps the revision and records the attackers" |
| M9 | `hostJson.ts`, apply on a refusal | killed | "draws nothing from the rng on a refusal" |
| M10 | `hostJson.ts`, no bump on success | killed | "bumps the revision…" |
| M11 | `hostJson.ts`, bump on a refusal | killed | "refuses each kind…" |
| M12 | `attackTargets`, first attacker only | killed | "gives the common targets…" |
| M13 | `saveSummary.ts:23`, id by index | killed | `saveSummary.test` seat-order tests |
| M14 | `hostSetup.ts:25`, shuffle only the first two | killed | "can give a two-player game a north or south edge" |
| M15 | `host.ts`, `context()` returns the live object | killed | "host.context()…" |
| M16 | `combatGroup.ts:64`, drop the phase check | killed | "notCombatPhase" |
| M17 | `:78`, drop `navalAttacker` | killed | "navalAttacker" |
| M18 | `:68`, lookup without `!destroyed` | killed | "unknownUnit (absent and destroyed)" |
| M19 | `:81`, drop `notEnemy` | killed | "notEnemy" |
| M20 | `BoardScene.ts:1937`, mode forced to `'multi-defender'` | **survived** | none (web live check, steps 14-15) |

**The rework must add:** a many-seed deploy test that fails on b282037.

## Not checked

- Unity's own compile, Play in the Editor, and `unity:parity -- --unity`. This computer has Unity 6000.6.10f1, and the project pins 6000.6.12f1.
- All shell runtime behaviour: AC9, AC10, B15's autosave timing, IMGUI layout, and the save exchange through real files.
- The web combat highlight (M20).
- Whether the web game's computer seats hit the same deploy failure on `main`.

## Live check

**Owed:** rule 1 (`BoardScene.ts`) and rule 3 (the Unity runtime). The smoke suite cannot stand in, because the shell is new and M20 survives.

- **Unity steps:** owner only, on the computer with Unity 6000.6.12f1 (the plan cites `D:\Unity\Editors\6000.6.12f1`; this computer does not have it).
- **Worktree:** `C:\Users\eric\src\heraklios-wt\93-unity-playable-board`, dev port 5293.

1. **[owner only]** Close any dev server. Run `npm run unity:setup`. In Unity Hub, add `unity\Heraklios`, open it with 6000.6.12f1, open `Assets/Scenes/Shell.unity` and press Play. The log's first line names the saves folder, then the setup panel shows.
2. **[owner only]** Setup: 4 players, seed 10, Start. After the rework, the game starts; on b282037 it showed an `autoDeploy` error. Then 3 players, seed 7, Start: Turn 1, movement, and the first player's name show.
3. **[owner only]** Click a land unit, then a yellow hex. The unit moves, with one log line.
4. **[owner only]** With swaps on, click a friend whose swap is listed. The log says "swaps places with".
5. **[owner only; owner judges the facing]** Select a ship and note its facing f.
   - "Turn left" logs facing (f+1) mod 6, a counterclockwise turn on screen. Then "Turn right".
   - Move to a yellow hex.
   - Judge whether play is workable with no facing drawn on the board.
6. **[owner only]** End the phase, into combat.
   - Two own units next to one enemy: the amber enemies show. Click one (it turns red), then Attack: a log line with odds, die and result.
   - Add a far-away own unit: the defenders clear. Re-pick the defender and press Attack: "Attack refused: … (unit)", the board unchanged, and the `changes` counter does not move.
7. **[owner only]** Get a retreat: save to slot 1 before attacking, and reload until one comes. The prompt names the defender's player, orange hexes show, and a click answers it.
8. **[owner only]** End phases into the next player's movement phase. "Autosaved." shows, and `autosave.json` is in the folder.
9. **[owner only]** Save to slot 2. "New game", Start, then Load slot 2.
   - The same turn, phase and units come back, with "Loaded slot 2 (new seed N)".
   - The Autosave row offers no "Save here".
10. **[owner only]** Exchange saves with the web game, using the web save from step 16:
    - copy the worktree's `saves\slot-1.json` into the shell's folder as `slot-3.json`, and load it;
    - copy the shell's `slot-2.json` into the worktree's `saves\` as `slot-4.json`.
11. **[owner only]** "New game", 2 players, round limit 1, and End phase until the game ends.
    - It shows "<name> wins", "Draw between …" or "Nobody is left", with no turn action offered.
    - "New game" goes back to setup.
12. **[owner only]** Throughout, check that:
    - "Engine working… <method> <ms>" shows while a call runs;
    - the counter shows main thread 0, and legal = changes;
    - nothing moves after 10 s idle.

    Then exit Play, close Unity and run `npm run unity:parity`: it prints `PARITY OK`. Then `git status --porcelain unity` shows nothing unintended; commit any `.meta` Unity rewrote.
13. **[agent]** `npm run dev -- --port 5293 --strictPort --host 127.0.0.1` in the worktree, and open `http://127.0.0.1:5293/`.
14. **[agent, owner judges]** Menu: "Group attacks: several units vs. several units", then "Combat test mode". End the movement phase.
    - One unit selected: the enemies it reaches show orange.
    - A second unit: the orange set grows to the union.
    - Click a target: it turns red.
    - Remove an attacker: the prune line shows, and the highlights follow.
    - A phalanx is never orange while cavalry is in the group.
    - Compare with `main`, one server at a time.
15. **[agent, owner judges]** "several units vs. one unit (rulebook)": with two attackers, only the common targets show orange, and a second target is refused.
16. **[agent]** Save to slot 1, for step 10. Once the owner has copied it, load the shell's `slot-4.json`. Stop the server; `git status --short` is clean.

## Verified myself vs. taken on trust

**The reviewer (round 1) verified**, at b282037:
- `npm run verify`: 147 files, 2283 passed and 2 skipped, lint 17.
- `check:intent`: PASS.
- `unity:bundle -- --check`: fresh.
- `unity:parity`: `PARITY OK (.NET)`. Seeds 7, 42, 2026 and the demo match, and the main thread made 0 calls.
- `npm run e2e`: 87 passed, 0 failed.
- merge-tree against 7b61c8b: clean.
- No remote branch.
- The 20 mutants.
- The seed scan, the rotation geometry, and the numbers in the prose.

**Coordinator, re-run:**
- `npm run verify` at b282037: 147 files, 2283 passed and 2 skipped (2285), lint 0 errors and 17 warnings. This matches.
- `npm run check:intent`: PASS, with 37 files and 2521 lines. This matches.
- M20 (`BoardScene.ts`, `state.combatMode` → `'multi-defender'`) on the full suite: **survives** (2283 passed). This matches. Restored by copy; `git status --short` clean.
- Not re-run: `npm run e2e`. The reviewer's 87/87 stands, and the rework changes no `src/scenes` or `src/ui` line. Two implementers run on this machine.

**Taken on trust:**
- the implementer's scratch compile of `Shell/` against a hand-written UnityEngine stub;
- its console run of `EngineWorker`;
- the C# shell's runtime behaviour.

---
