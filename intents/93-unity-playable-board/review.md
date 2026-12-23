<!-- generated-by: heraklios/review@0.3.0 -->
# §93 review, round 2: A whole hotseat game is playable on the Unity shell's flat board, with a setup panel and save/load

verdict: attest
tier: reviewed
reviewed-commit: eb782b9
round: 2
sampled: no
run: auto
live-check: owed
diff-read: not-needed

- **All four round-1 findings are resolved** by the rework b10b4b9. The HIGH one followed the owner's decision (b), "93 b".
- **The tests prove the fix.**
  - The new test over seeds 1-300 fails on b282037 and passes now.
  - 6 of 7 new mutants are killed. M27 survives on the "all 50 draws failed" path, which nothing reaches: across seeds 1-1000 the highest attempt needed was 6.
- **No finding needs rework or a decision.** Four LOW notes follow.
- **Second reading** (launched by the coordinator for round 2): agrees on all five hunks.
- **Merge:** `merge-tree` against `main` 00a239c is clean.
- **Live check:** owed, mostly by the owner on the computer with Unity 6000.6.12f1.

## The change (b10b4b9 against b282037)

- **`src/engine/hostSetup.ts`:**
  - `setupConfig` draws edges with `drawConfig(n, edgeSeed)` and test-deploys each draw with `newGame(config, seed)`.
  - On a throw it redraws from `(seed + attempt * 0x9e3779b1) >>> 0`. Attempt 0 uses the seed itself and attempts 1-49 use derived seeds, so there are 50 draws.
  - After that it throws the last deploy error. The interpretation comment is at `:22-28`.
- **`src/engine/hostSetup.test.ts`:** the test over seeds 1-300 for 2, 3 and 4 players, and a determinism test.
- **`src/engine/hostJson.ts:41, 205`:** `HostError.unitId?` is set from the refusal, and `hostJsonPlay.test.ts` asserts it.
- **Unity:**
  - `HostDtos.g.cs` gains `UnitId`, and the protocol hash changed.
  - `PlayLog.Refusal` reads `error["unitId"]`, and `UnitIdFromMessage` is removed.
  - `PlayPanel.cs:65-66`: left = +1, right = -1.
  - `SavePanel.cs:110`: the I2 comment.

## Read before approving

1. `src/engine/hostSetup.ts:29-41`:
   ```ts
   for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
     const config = drawConfig(playerCount, attempt === 0 ? seed : (seed + attempt * 0x9e3779b1) >>> 0);
     try { newGame(config, seed); return config; } catch (e) { last = e; }
   }
   throw last;
   ```
   - The check runs on a throwaway host, so no live rng stream draws anything.
   - Names and options cannot change the deploy, because `deployAll` reads only edges, armies and placements. So Start, with the same seed, deploys exactly as the check did.
   - *Second reading: agrees.*
2. `src/engine/hostJson.ts` `landAttackText`: `checkAttackGroup` runs before `h.apply`. The refusal `{ok:false, error}` now carries `unitId`, and the revision is bumped only on success. *Second reading: agrees.*
3. `src/engine/combatGroup.ts`: `eligibleDefenders` and `checkAttackGroup`. They compute what `main`'s inline expression did, and restate no rule. *Second reading: agrees.*
4. `src/scenes/BoardScene.ts:1934-1937`: `eligibleDefenders(state, this.attackGroup, state.combatMode)`, a one-line swap with the same result. *Second reading: agrees.*
5. `EngineWorker.cs:216-230`: `save` goes through `ErrorOf`, and `applyLandAttack` is counted only on success. `PlayPanel.cs:65-66`: left = +1. These match `BoardScene.ts:547/561` and `hexRender.ts:56`. *Second reading: agrees.*

## Passes

| # | Pass | Result |
| --- | --- | --- |
| 1 | Intent and plan match | pass: AC1 holds for seeds 1-1000 with 2, 3 and 4 players; (b) as decided |
| 2 | Type check | pass |
| 3 | Rulebook fidelity | pass: digital-only, recorded as an interpretation |
| 4 | Tests prove the rule | pass; M27 survives on a path never reached |
| 5 | Boundary and conventions | pass |
| 6 | Numbers in prose | pass (LOW 4) |
| 7 | Documentation | pass (LOW 2) |
| 8 | Guardrails | pass: lint 17, cap 17 |
| 9 | Footguns | pass: parity unchanged; DTOs and bundle fresh |
| 10 | Architecture | pass |

## Type check

```
type-check: FAIL (intent 93, feature)
  error: A live check is owed and not recorded. Do the steps in intents/93-unity-playable-board/review.md → ## Live check, then set live_checked: <date> in intents/93-unity-playable-board/metadata.yml.
  note:  37 file(s), 2556 line(s) changed outside intents/.
```

The only error is the owed live check, which is a maintainer's.

## Findings

All are LOW, and none blocks the merge.

1. **`hostSetup.ts:39`, `throw last` is untested**, so M27 survives. Across seeds 1-1000, the attempt that first deploys is:
   - 2 players: {0: 979, 1: 19, 2: 2};
   - 3 players: {0: 930, 1: 60, 2: 8, 3: 2};
   - 4 players: {0: 863, 1: 102, 2: 21, 3: 10, 4: 2, 6: 2}.

   Worth a look: inject the attempt count, or test with a config that can never deploy.
2. **`README.md` (the §93 paragraph, about line 1170)** doesn't mention the redraw. Worth a look: add "and redrawn from a seed derived from it when those edges cannot all deploy".
3. **Seeds of 2^53 or more** lose the attempt term. The shell's seed is a C# `int`, so only a direct facade caller could hit this. Worth a look: `((seed >>> 0) + attempt * 0x9e3779b1) >>> 0`.
4. **Two smaller points:**
   - the determinism test also passes on b282037, so only the 300-seed test pins the fix;
   - `plan.md` says "up to 50" attempts, but the code does attempts 1-49, 50 draws in all.

**On `newGame`'s own path.**
- A config not built by `setupConfig` still throws on a layout that cannot deploy. The only such edge pair is N then E, which fails for 61 of 300 seeds.
- That is consistent with the decision: the caller chose those edges, and `autoDeploy` is untouched.
- Whether the web game's computer seats can hit it (`ui/aiSetup.ts:47-67`) is unchanged on `main`; see Not checked.

**Cost:** Start now deploys twice. `setupConfig` takes 3.2, 7.8 and 34.4 ms for 2, 3 and 4 players, on the worker thread.

## Mutants (this round)

| Mutant | Target | Result | Killed by |
| --- | --- | --- | --- |
| M21 | `hostSetup.ts:29`, no retry | killed | "every seed from 1 to 300 …" |
| M22 | `MAX_ATTEMPTS = 1` | killed | "every seed …", "gives n distinct edges …", "is still deterministic …" |
| M23 | derived seed = `seed` | killed | the same three |
| M24 | derived seed ignores `attempt` | killed | "every seed …", "is still deterministic …" |
| M25 | `hostJson.ts:205`, `unitId` not set | killed | `hostJsonPlay` "refuses each kind of illegal group …" |
| M26 | the check deploys with seed 1 | killed | "every seed …" |
| M27 | `hostSetup.ts:39`, `throw last` → return a config | **survived** | none (finding 1) |

Round 1's M20 (`BoardScene.ts:1937`) still survives. Its line is unchanged, and the web live check covers it.

## Not checked

- Unity's compile, Play in the Editor, and `unity:parity -- --unity` (this computer has 6000.6.10f1; the project pins 6000.6.12f1).
- The shell's runtime: AC9, AC10, B15, IMGUI layout, and the file exchange.
- The web combat highlight (M20).
- The web game's computer-seat deploy on N-then-E edges. This is on `main` already, outside §93.

## Live check

**Owed:** rule 1 (`BoardScene.ts`) and rule 3 (the Unity runtime). Run round 1's steps 1-16 (see `# Round 1 (history)` → `### Live check`), with two updates:
- **Step 2:** 4 players and seed 10 now **starts** a game (Turn 1, movement, four players). On b282037 it showed an `autoDeploy` error.
- **Step 5:** "Turn left" logs facing **(f+1) mod 6**, counterclockwise on screen, and "Turn right" brings it back to f.
- **Step 6:** the refusal's "(unit)" now comes from the engine's `unitId`.

Steps 1-12 are owner only, on the computer with Unity 6000.6.12f1. Steps 13 and 16 are agent; 14 and 15 are agent, owner judges.

result: pass pending owner

Run by a fresh live checker on 2026-12-23 at 011012ae (this branch with `main` ef2fe4e6 merged in), web game only. Page: https://claude.ai/artifact/4pvLptZoZo722BT4wdSin2 (private). Copy: [`live-check/result.md`](live-check/result.md).

- Steps 1 to 12 [owner only]: open. They need Unity 6000.6.12f1. For step 10 use [`live-check/slot-1.json`](live-check/slot-1.json).
- Step 13 [agent]: pass.
- Step 14 [agent, owner judges]: the highlighted units and the log pass, the same as on `main` after every click. The look is the owner's: [union](live-check/step-14-multi-03-two-attackers-union.png), [target](live-check/step-14-multi-04-target-red.png), [attacker removed](live-check/step-14-multi-06-attacker-removed-prune.png), [cavalry joins](live-check/step-14-multi-09-cavalry-joins.png).
- Step 15 [agent, owner judges]: the units and the log pass, the same as on `main`: [common targets](live-check/step-15-single-03-two-attackers-common.png), [second target refused](live-check/step-15-single-07-second-target-refused.png). In the second picture the other enemy stays orange although it can't be chosen; `main` does the same.
- Step 16 [agent]: the save passes. Loading a save made by Unity is not done: it waits for step 9.
- **Coordinator, re-run:** the checker's script again on this branch, with its own saves folder: 46 checks, 0 failed, and the same highlighted units as both of the checker's runs.
- Not covered: the Drawn view, ship boarding highlights, the second seat as attacker.

## Verified myself vs. taken on trust

**The reviewer (round 2) verified**, at eb782b9:
- verify: 147 files, 2285 passed and 2 skipped (2287), lint 17;
- check:intent: only the live check is owed;
- `unity:bundle -- --check`: fresh;
- `unity:parity`: `PARITY OK (.NET)`, main thread 0 of 109 calls;
- `unity:dtos`: regenerated with no diff;
- the new test failing on b282037's `hostSetup.ts`;
- M21-M27;
- the seed measurements;
- merge-tree against 00a239c;
- no remote branch.

**Coordinator, re-run:**
- `npm run verify` at eb782b9: 147 files, 2285 passed and 2 skipped (2287), lint 0 errors and 17 warnings. This matches.
- `npm run check:intent`: only the live check is owed, with 37 files and 2556 lines. This matches.
- b282037's `hostSetup.ts` copied in: `hostSetup.test.ts` gives 1 failed ("every seed from 1 to 300 …") and 7 passed. This matches; restored by copy.
- M27 (`throw last;` → `return drawConfig(playerCount, seed);`) on the full suite: **survives**, 2285 passed. This matches; restored by copy, `git status --short` clean.
- The second reading: a fresh reviewer, given hunks 1-5, the spec and the plan only. It agrees on all five.

**Taken on trust:** the C# compiling under Unity (parity's .NET build compiles `Host/`, not `Shell/`); the shell's runtime behaviour.

## KonMari check

outcome: kept (3 tidy-ups: 6dc00b8 one `shuffled` in `rng.ts`, bcb9f21 one `livingUnitById` in `state.ts`, 71a475f one `changed()` in `hostJson.ts`; record 92ee441). `reviewed-commit` stays 01b44b7.

- **Coordinator, re-run** `npm run verify` at 92ee441: 147 files, 2285 passed, 2 skipped (2287); lint 17 warnings (cap 17). Same counts as round 2: the test count did not fall, the warning count did not rise.
- **Coordinator, re-run** `npm run check:intent`: `type-check: FAIL (intent 93, feature)`, only for the owed live check, as in round 2 (now 42 files, 2619 lines changed outside `intents/`).
- **Coordinator, re-run**: the 13 killed mutants whose target files the tidy-up changed, at their moved lines, full suite each, restored by copy, `git status --short` clean. All still killed: M14 (`rng.ts` `shuffled`; hostSetup.test.ts "can give a two-player game a north or south edge"), M18 (`state.ts` `livingUnitById`; combatGroup.test.ts "unknownUnit (absent and destroyed)"), M10 (`changed()` without the bump; hostJson.test.ts "refuses a stale listing id…"), M11 (a bump on a refusal; hostJsonPlay.test.ts "refuses each kind of illegal group"), M9, M8, M25 (hostJsonPlay.test.ts), M1, M2, M7 (combatGroup.test.ts), M21, M24, M26 (hostSetup.test.ts).
- **Coordinator, re-run** `npm run size:baseline`: `scripts/size-baseline.json` unchanged; touched files rng.ts 76, state.ts 262, hostJson.ts 302, hostSetup.ts 49, combatGroup.ts 94, turnManager.ts 259, randomAgent.ts 108, actionCue.ts 156 lines.
- No e2e: the tidy-up touches only `src/engine/` (plus `konmari.md`).
- A fresh reviewer read only `git diff 01b44b7..HEAD`: pass on reach (the reach into `turnManager.ts`, `randomAgent.ts` and `actionCue.ts` is token-for-token duplication of the diff's code), behaviour (the shuffle draws the rng the same number of times in the same order at all three sites; `shuffleSeatOrder`'s signature and `Math.random` default kept; `livingUnitById` equals each replaced lookup; `changed()` sits exactly at the three old sites), tests (none touched, no dependency, no `eslint-disable`) and principles 5-12.

---


# Round 1 (history) — §93 review: A whole hotseat game is playable on the Unity shell's flat board, with a setup panel and save/load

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

### The change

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

### Read before approving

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

### Passes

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

### Type check

```
type-check: PASS (intent 93, feature)
  note:  37 file(s), 2521 line(s) changed outside intents/.
```

### Findings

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

### Mutants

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

### Not checked

- Unity's own compile, Play in the Editor, and `unity:parity -- --unity`. This computer has Unity 6000.6.10f1, and the project pins 6000.6.12f1.
- All shell runtime behaviour: AC9, AC10, B15's autosave timing, IMGUI layout, and the save exchange through real files.
- The web combat highlight (M20).
- Whether the web game's computer seats hit the same deploy failure on `main`.

### Live check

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

### Verified myself vs. taken on trust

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
