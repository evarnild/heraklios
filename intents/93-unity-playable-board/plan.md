<!-- generated-by: heraklios/build-plan@0.2.0 -->
# §93 plan — A whole hotseat game is playable on the Unity shell's flat board, with a setup panel and save/load

Intent: [intent.md](intent.md) · Spec: [spec.md](spec.md) (accepted 2026-12-12;
amended 2026-12-12 at `7fb669a` in B6, B10 and AC4, answering this plan's
first draft's three gaps)

Approved before any code exists. If the plan turns out wrong mid-execution,
stop, fix the plan, and re-approve — don't push through.

## Goal

Turn the §85 shell into a game. A setup panel starts a seeded 2-4 player
hotseat game, with default armies placed by `autoDeploy`. The players move,
swap, sail, ram, board, build and resolve land attacks (combined ones too),
answer every question, end phases and reach game over. They save to six slots
and an autosave, in today's `SavedGame` format, and read a log of what
happened. The rules stay in the engine. Four new facade calls
(`setupConfig`, `attackTargets`, `applyLandAttack`, `describeSave`) sit on
three small new engine modules, all tested. `applyLandAttack` first runs a
new engine check of the whole group, so a group the rules don't allow is
refused as data before any die is rolled (B6 as amended). The web game
changes in one place: `BoardScene` takes its combat highlight from the same
engine function the shell uses. The C# holds the screens, the save files and
the log's wording. It decides no rule: any own unit can be clicked into a
group, and the engine refuses a bad group at "Attack".

## Risks

- **Tests that pass whatever the code does.** A facade test that compares
  `attackTargets` with the facade's own state run through the same new
  function proves nothing. Each seam has hand-built cases with expected ids
  written out (the fixtures in `combat.test.ts:518-532` and `:585-616`), and
  each behavioural line in "Tests" names the mutant that must fail.
- **The highlight equivalence (AC3).** The proof that `BoardScene` highlights
  as before is the engine test against the pre-change expression, frozen in
  the test with its citation. No e2e scenario reads the combat highlight (the
  dev hook exposes retreat options and the Tables panel only,
  `src/ui/devHook.ts:74-79`, `:160-161`). So `npm run e2e` shows only that
  the scene still runs. The web live check covers the look.
- **The stale listing protocol** (§85 B9). `attackTargets` and `describeSave`
  must not bump the facade's revision, or a click on a still-valid listing is
  refused. `applyLandAttack` must bump it on success, or the shell applies an
  index from a listing that no longer matches the game. A refused
  `applyLandAttack` changes nothing, so it keeps the listing (assumption 7).
  Tests for all three below.
- **A refusal that still rolls** (AC4). The group check must run before
  `host.apply`, because `applyAction` rolls the die as soon as the ids are
  living (`actions.ts:378`). A check placed after the roll, or one that
  calls anything taking the host's rng, would shift every later die. The
  check takes no rng by signature, and a twin-facade test proves that no draw
  happened (Tests, subtask 4).
- **The group check restating rules.** `checkAttackGroup` must call the
  existing predicates (`attackerCanJoin`, `defenderCanJoin`,
  `cavalryMayAttack`, which use `commonValidTargets`/`unionValidTargets`),
  not re-derive adjacency or range (spec B6: "reuses the existing combat
  rules rather than restating them"). Pass 10 judges it as duplication
  otherwise.
- **The main-thread guard and the legal counter** (§70, B17, AC10). Every new
  call goes through `EngineWorker.Post`. `EngineWorker.Invoke` already throws
  and counts a call from another thread (`EngineWorker.cs:178-188`). The
  `applied` counter today counts only `applyLegal` (`:226-229`). A successful
  `applyLandAttack` must count too, or the panel's "legal = changes" check
  is wrong.
- **A refused save written to disk.** `EngineWorker.Fill` returns the text of
  `save` without looking for `ok: false` (`EngineWorker.cs:218`). With a
  question open, `hostJson.save` returns `{ok:false,…}` and the shell would
  write that to a slot. Subtask 8 makes `save` go through `ErrorOf` first.
- **§85 demo and parity drift.** `defaultConfig()` feeds the demo finder
  (`scripts/unity-demo-lib.mjs:80`). If `setupConfig` is written by
  refactoring `defaultHostConfig` (`hostJson.ts:129-137`), the demo can move.
  `defaultHostConfig` stays as it is, a new test pins its exact text, and
  `scripts/unity-demo.test.mjs:101-103` (seed 1, 51 steps) must stay green.
- **C# re-serialising engine data.** The setup panel writes names and options
  onto the engine's config. Through the `HostConfig` DTO, Newtonsoft would
  write `null` for absent fields and doubles for army counts. Today those
  happen to be harmless (`host.ts:150`, `:178-186`), but `placements: []`
  instead of absent would deploy no units. The edit is done on the engine's
  JSON text with `JObject`, never through the DTO (assumption 4). No `Action`
  is ever serialised by C# (§85 risk; AC11's grep, extended to
  `SerializeObject`).
- **Size budget.** `BoardScene.ts` sits exactly at its ceiling, 2826
  (`scripts/size-baseline.json`). Subtask 2 shrinks it, and rule 5 of
  `checkBudget` fails until the ceiling is lowered
  (`scripts/size-budget-lib.mjs:105`). So the same commit runs
  `npm run size:baseline -- --write`. `combat.ts` (ceiling 1135) is not
  edited: the shared function goes into a new module.
- **Lint cap.** `package.json:12` is `--max-warnings 17`. New files stay under
  500 lines and 80-line functions. If the BoardScene change removes a
  warning, lower the cap in the same commit. Never raise it.
- **Stale line citations.** The spec was written at `4d01f9d` and amended at
  `7fb669a`. No file under `src/`, `scripts/`, `unity/`, `docs/`,
  `README.md`, `CLAUDE.md` or `package.json` changed between `4d01f9d` and
  `7fb669a` (the commits since touch intents only). One spec citation is off
  by one: `refreshCombatHighlights`'s expression runs to line 1948, not 1947.
- **Drift-machine fall-through** (this repo's known class): not touched.
  `drift.ts`, `combatResolution.ts` and `gameSession.ts` are not edited.
- **Compiles under .NET, not under Unity.** The new `Host/` files compile in
  `npm run unity:parity`'s `dotnet build` at C# 9 (`unity/Parity/Parity.csproj:9`,
  `:19`). The `Shell/` files compile only in Unity.
- **Machine memory.** One heavy process at a time (§85 Validation, runbook §5).

## Verified against the codebase

Re-read on `main` at `7fb669a` (first drafted at `186a570`; `git diff --stat
186a570 7fb669a` lists only files under `intents/`, so every line below
stands).

- `src/engine/hostJson.ts:78-92` — the `HostJson` interface: `newGame`, `load`,
  `legal`, `applyLegal`, `question`, `state`, `save`, `board`,
  `defaultConfig`, `distance`, `stamp`, `parity`.
- `src/engine/hostJson.ts:102-110` — `failure` (adds `kind` for a
  `HostDeployError`) and `refuse`, both `{ ok: false, error }`.
- `src/engine/hostJson.ts:129-137` — `defaultHostConfig`: Red/W and White/E,
  `defaultArmySelection()` each.
- `src/engine/hostJson.ts:149-154` — `replace` bumps `revision` and drops the
  listing.
- `src/engine/hostJson.ts:180-193` — `applyLegal`: stale check (`:183`), index
  check (`:186`), `h.apply`, then `revision += 1; listing = null` (`:190-191`).
- `src/engine/hostJson.ts:196` — `save` passes `host.save()`'s error through
  `guarded`, so it returns `{ ok: false, … }` with a question open.
- `src/engine/hostJson.test.ts:12-50` — `CONFIG`, `started`, `legal`, `pick`,
  `pushScenarioSave()` (a save of `buildPushScenarioGameState()`); `:229-233`
  checks `defaultConfig` edges and armies only, not its exact text.
- `src/engine/host.ts:45-59` — `HostConfig`; `seatControls` "Only recorded into
  `save()`; the host itself plays no seat".
- `src/engine/host.ts:84-86` — "A turn action is checked only by
  `applyAction`'s own errors, so a combined attack is accepted (A3)."
- `src/engine/host.ts:80-91` — the `Host` interface exposes no session
  context (`attackedThisPhase` is reachable only inside `save()`).
- `src/engine/host.ts:104-108` — `requireSeed` (not exported).
- `src/engine/host.ts:110-137` — `hostFor`: each accessor returns `copy(...)`.
- `src/engine/gameSession.ts:35-40` — `SessionContext` (`attackedThisPhase`,
  `rammedThisTurn`).
- `src/engine/host.ts:119-120` — `save()` throws while `session.pending`.
- `src/engine/host.ts:148-159` — `deployAll`: `if (!player.placements)` →
  `autoDeploy` (`:150`).
- `src/engine/host.ts:168-200` — `newGame`; option defaults `multi-defender`,
  `false`, `null`, `null`, `true` (`:178-186`).
- `src/engine/host.ts:207-223` — `load(savedJson, seed)` through
  `parseSavedGame`, with the save's attacked/rammed sets.
- `src/engine/actions.ts:163-168` — `requireLivingUnit` throws on an unknown or
  destroyed id.
- `src/engine/actions.ts:215-221` — `swapActionsFor`: each pair once, the lower
  id as `unitId`.
- `src/engine/actions.ts:371-382` — `landAttack`: non-empty lists and living
  ids, then `rollDie` (`:378`); no rule of the group is checked (the reason
  for B6's amended check).
- `src/engine/actions.ts:472-483` — the combat-phase listing skips units in
  `attackedThisPhase` and lists ships as `board`, land units as `landAttack`.
- `src/engine/actions.ts:420-431` — combat-phase enumeration is one vs one; a
  caller may build a larger group.
- `src/engine/gameSession.ts:120-121` — a `landAttack` adds its attackers to
  `attackedThisPhase` after `applyAction` returns.
- `src/engine/gameSession.ts:180-183` — a turn action with a question open
  throws before `applyAction`.
- `src/engine/combat.ts:430-433` — `cavalryMayAttack`.
- `src/engine/combat.ts:442-453` — `validTargets`: excludes own units,
  `defendedThisPhase` and cavalry-vs-phalanx; naval is boarding only.
- `src/engine/combat.ts:471` `commonValidTargets`, `:487` `unionValidTargets`,
  `:509-522` `attackerCanJoin` (single: reaches every defender; multi: some),
  `:533-544` `defenderCanJoin` (single: common; multi: union), `:583`
  `pruneIllegalSelections`.
- `src/engine/combat.test.ts:518-532` — the archer/melee fixture where union and
  common differ; `:585-616` — the phalanx-with-cavalry cases.
- `src/scenes/BoardScene.ts:45-59` — imports from `combat` (`unionValidTargets`
  at `:50` is used only in `refreshCombatHighlights`; `commonValidTargets` is
  also used at `:1826`).
- `src/scenes/BoardScene.ts:1787-1835` — `toggleAttacker` (`:1813` a naval group
  also calls `refreshCombatHighlights`; `:1819` `attackerCanJoin`;
  `:1823-1829` the single-defender common-target check).
- `src/scenes/BoardScene.ts:1870-1882` — `pruneIllegalCombatSelections`.
- `src/scenes/BoardScene.ts:1884-1932` — `toggleDefender` (`:1911-1914` one
  defender in single-defender mode; `:1921` cavalry-vs-phalanx reported apart
  from "not reachable"). These clicks are why `BoardScene` needs no group
  check (spec B6, amended).
- `src/scenes/BoardScene.ts:1934-1955` — `refreshCombatHighlights`; the
  eligibility expression is `:1936-1948`.
- `src/scenes/BoardScene.ts:765`, `:883-888`, `:2605-2614` — the web autosave:
  at `create()`, guarded by `this.pending()`, and when a movement phase begins.
- `src/engine/combatResolution.ts:48-52` — `Question` (each with `player`);
  `:55-59` `AnswerAction`; `:61-73` `SessionEvent`; `:228-242`
  `questionAnswers` (advance adds `unitId: null`).
- `src/engine/saveGame.ts:17` — `SAVE_VERSION = 3`; `:128-145` `SavedGame`;
  `:292-304` `parseSavedGame` (errors as data: `invalidJson`, `notASave`,
  `unsupportedVersion`); `:307-321` `buildSavedGame`; `:325-327`
  `activePlayerIdOf`.
- `src/engine/army.ts:67-80` — `defaultArmySelection()`.
- `src/engine/rng.ts:19` — `createSeededRng(seed)`.
- `src/engine/deployment.ts:18` — `Edge`; `:367-368` `autoDeploy` requires an rng.
- `src/engine/state.ts:182` — `gameOver`; `:184-195` — `winnerIds`: 1 a win,
  2+ a draw, 0 nobody left.
- `src/scenes/GameOverScene.ts:15-18` — the same three cases.
- `src/ui/saveStorage.ts:21-41` — `captureCurrentGame` (the web capture path,
  from `session`); `:48-71` `applySavedGame` (the web load path).
- `src/ui/session.ts:108` — `resetSession`; `:121-129` — `assignEdgesRandomly`
  (`Math.random`).
- `src/ui/i18n/format.ts:50-55` — `describeSlot`: turn, active player's name,
  phase, from a `SavedGame`.
- `scripts/size-baseline.json` — `BoardScene.ts` 2826, `combat.ts` 1135.
- `scripts/size-budget-lib.mjs:8`, `:10` — `LIMIT` 500, `ALLOWANCE` 50; `:105`
  rule 5 (a file under its ceiling fails until the ceiling is lowered).
- `package.json:12` — `--max-warnings 17`; `:22-25` — the four `unity:*` scripts.
- `scripts/unity-dtos-lib.mjs:25-39` — `DEFAULT_ROOTS`, the DTO generator's
  input (five `hostJson.ts` types today).
- `scripts/unity-engine-entry.ts:6` — the bundle exposes `createHostJson()` as `H`.
- `scripts/unity-demo-lib.mjs:80` — the demo finder reads `H.defaultConfig()`.
- `scripts/unity-demo.test.mjs:101-103` — pins seed 1 and 51 steps.
- `unity/Heraklios/Assets/Heraklios/Host/EngineWorker.cs:178-188` — the thread
  guard; `:216-230` `Fill` (`:218` `save` bypasses `ErrorOf`; `:226-229`
  counts only `applyLegal`); `:233-242` `ErrorOf`; `:244-259` `Parse`.
- `unity/Heraklios/Assets/Heraklios/Host/JsonHelper.cs:5` — "There is no write
  path (B9)."
- `unity/Heraklios/Assets/Heraklios/Host/DemoScript.cs:34-35` — config handed
  back as raw text, not a DTO (the pattern subtask 7 follows).
- `unity/Heraklios/Assets/Heraklios/Shell/ShellBoard.cs:122-159` — `Handle`
  dispatches by method name; `:161-168` `NewGame` (seed counter); `:180-188`
  `Apply` by index.
- `unity/Heraklios/Assets/Heraklios/Shell/ShellGui.cs:61-74` — board click
  routing; `:172-185` the buttons; `:220-241` the last-step text.
- `unity/Heraklios/Assets/Heraklios/Shell/BoardDrawing.cs:110-134` — `Draw` with
  one highlight set and one option set.
- `unity/Parity/Parity.csproj:9`, `:19` — `LangVersion` 9.0; compiles
  `Host/**/*.cs` by link.
- `unity/Heraklios/ProjectSettings/ProjectSettings.asset:15-16` —
  `DefaultCompany`, `Heraklios` (so `Application.persistentDataPath` is
  `%USERPROFILE%\AppData\LocalLow\DefaultCompany\Heraklios`).
- `README.md:193-194` — slot file names; `:226-227` — autosave timing;
  `:1037-1054` — the "Unity shell (experimental)" section ("It is not a
  playable game yet").
- `docs/runbook.md:276` — `## 5. The Unity shell and its parity gate (§85)`.
- `CLAUDE.md:34-37`, `:305` — the `unity:*` commands and the `unity/` bullet.
- `scripts/spawn-intent.mjs:126` — the worktree dev command
  `npm run dev -- --port <port> --strictPort --host 127.0.0.1`.
- `e2e/helpers.ts:18` — `MENU_CLOSE_COMBAT`; `src/ui/i18n/en.ts:101-102` — the
  Menu's two combat-mode labels.

## Where this goes

- **Modules touched:**
  - `src/engine/hostJson.ts`: four calls and two result types (about +70
    lines, to about 280);
  - `src/engine/host.ts`: `export` on `requireSeed`, and a read-only
    `context(): SessionContext` on `Host` (a copy, like every other accessor),
    so the group check can see `attackedThisPhase` (about +4 lines);
  - `src/scenes/BoardScene.ts`: `refreshCombatHighlights` calls the shared
    function; one import drops (about −13 lines);
  - `scripts/size-baseline.json`: the lowered `BoardScene.ts` ceiling;
  - `scripts/unity-dtos-lib.mjs`: two roots;
  - `unity/Heraklios/Assets/Heraklios/Host/Generated/HostDtos.g.cs`: regenerated;
  - `unity/.../Host/EngineWorker.cs`: `Parse` cases, the `applied` count, the
    `save` error check;
  - `unity/.../Shell/ShellBoard.cs`, `ShellGui.cs`, `BoardDrawing.cs`: the
    screens, split into the new files below;
  - `README.md`, `docs/runbook.md`, `CLAUDE.md`.
- **New modules:**
  - `src/engine/combatGroup.ts`: the rules of a land-attack group, built on
    `combat.ts`'s predicates: which defenders a group may take on
    (`eligibleDefenders`, the one rule both front ends highlight from), and
    whether a whole group may attack (`checkAttackGroup`, a refusal as data
    or null);
  - `src/engine/hostSetup.ts`: builds a 2-4 seat `HostConfig` from a player
    count and a seed (default armies, no placements, seeded edges);
  - `src/engine/saveSummary.ts`: validates a save's text and returns its
    turn, phase, active player and time, or the validation error;
  - `src/ui/saveInterchange.test.ts` (test only): the AC6 round trip between
    the web capture/load path and the facade;
  - `unity/.../Host/ConfigEdit.cs`: writes the panel's names and options onto
    the engine's config text, through `JObject`;
  - `unity/.../Host/SaveSlots.cs`: the slot files under a root folder (list,
    read, write by temp file and replace);
  - `unity/.../Host/PlayLog.cs`: the English log lines built from steps,
    events, questions, answers and refusals, kept to the last N;
  - `unity/.../Shell/SetupPanel.cs`, `PlayPanel.cs`, `SavePanel.cs`: the three
    IMGUI panels, as `partial class ShellBoard`;
  - `unity/.../Shell/CombatGroup.cs`: the attackers and defenders being chosen
    (presentation state only): toggling an attacker clears the defenders.
  - Each new `.cs` gets a `.meta` with a fresh GUID, as §85 wrote them.
- **Why there:**
  - The three engine modules are rules or data the shell must not compute
    (principles 5, 15). They are new files, not additions to `combat.ts`
    (1135, at its ceiling) or `saveGame.ts` (a Reviewed path whose format is
    unchanged), so each has one job (principle 12).
  - `combatGroup.ts` is the shared seam: `BoardScene` and `attackTargets`
    both call `eligibleDefenders` (principle 6, B19). `checkAttackGroup` is
    called by the facade only; `BoardScene` prevents the same groups through
    its clicks and does not call it (spec B6, amended). It calls
    `attackerCanJoin`, `defenderCanJoin` and `cavalryMayAttack` and restates
    no range or adjacency rule (principle 6).
  - `Host.context()` sits in `host.ts` because the host owns the session; the
    facade reads it instead of parsing `save()` (which also refuses with a
    question open).
  - `hostJson.ts` stays a facade with no rule: each new call parses its
    arguments, calls an engine function and returns JSON (§85 B10).
  - `hostSetup.ts` draws edges from `createSeededRng`, never `Math.random`
    (principle 9). The I1 comment goes there (principle 16).
  - The engine returns data, not text (principle 8). `setupConfig` leaves
    names empty and the shell writes "Player N" (I3; assumption 2).
    `describeSave` returns fields, not a sentence.
  - The AC6 test sits in `src/ui/` because the web capture path is
    `src/ui/saveStorage.ts`, and `src/engine` may not import `src/ui`
    (principles 1, 2, enforced).
  - The C# that needs no `UnityEngine` goes in `Host/`, so the .NET parity
    build compiles it at C# 9. Screens go in `Shell/`. No rule in either
    (the §85 row in `docs/architecture.md`).
  - Principle 10: every turn action is still an `Action` that
    `applyAction` knows. A combined attack is an `Action` too, and the engine
    checks it before applying it. Principle 9: the check takes no rng, so a
    refusal leaves the seeded stream where it was. Principle 11: no
    `GameState` change, no undo.
  - Principle 6, known duplication: `saveSummary.ts` reads the same three
    fields `describeSlot` (`format.ts:50-55`) reads. B19 allows no `src/ui`
    change, so `describeSlot` is left alone (assumption 11).
  - Principle 17: no new layer, boundary or exception.
- **Budget lines:** none. `BoardScene.ts` shrinks and its ceiling is lowered
  in the same commit. No other file over 500 lines is edited (`combat.ts` is
  only imported from). `combatGroup.ts` stays well under 500 lines.
- **Dependencies (principle 14):** none added.

## Subtasks

Each is its own commit, with `npm run verify` green. Subtasks 1-6 are engine
and tests, and come first. Who: **A** is the implementer agent; **O** is the
owner, or a reviewer on the owner's machine.

1. **`setupConfig`** (B2, I1, AC1, AC2). `src/engine/hostSetup.ts`
   `setupConfig(playerCount, seed): HostConfig`: refuses a count that is not
   an integer from 2 to 4, and a seed `requireSeed` refuses; shuffles
   `['W','E','N','S']` (Fisher–Yates) with `createSeededRng(seed)` and takes
   the first `playerCount`; each seat gets `defaultArmySelection()`, name
   `''`, and no `placements` key. The I1 comment is at the shuffle.
   `hostJson.setupConfig(playerCount, seed)` returns the config JSON or
   `{ ok: false, error }`. `defaultHostConfig` is not touched. Tests in
   `hostSetup.test.ts` and `hostJson.test.ts`. Who: A.
2. **Shared eligibility, and `BoardScene` on it** (B6, B19, AC3, AC7).
   `src/engine/combatGroup.ts` `eligibleDefenders(state, attackGroup, mode):
   Unit[]`, exactly the expression at `BoardScene.ts:1936-1948` (empty group
   → `[]`; common or union by mode; then `defenderCanJoin`).
   `refreshCombatHighlights` calls it; `unionValidTargets` leaves the scene's
   import. Run `npm run size:baseline -- --write` and commit the lowered
   ceiling. Test in `combatGroup.test.ts`. Then `npm run e2e`, once, alone.
   Who: A.
3. **`attackTargets`** (B6, AC4 part). `hostJson.attackTargets(attackerIdsJson)`:
   parses a JSON array of strings (anything else is `{ ok: false }`), looks
   each id up as a living unit (else `{ ok: false }`), and returns
   `{ ok: true, defenderIds }` from `eligibleDefenders` on the host's state
   and its combat mode. It never touches `revision` or the listing. New
   exported type `AttackTargetsJson { ok; defenderIds?; error? }`. Who: A.
4. **The group check and `applyLandAttack`** (B6, AC4). One commit:
   - `src/engine/host.ts`: `context(): SessionContext` on `Host`, returning
     `copy(session.context)`; a `host.test.ts` case.
   - `src/engine/combatGroup.ts` `checkAttackGroup(state, attackedThisPhase,
     attackerIds, defenderIds): AttackGroupRefusal | null`. Pure: no rng
     parameter, no mutation. A refusal is `{ kind, unitId? }`, checked in
     this order, first failure wins:
     1. `notCombatPhase`: `state.phase !== 'combat'`;
     2. `emptyGroup`: either list empty;
     3. `duplicateUnit`: an id twice, or in both lists;
     4. `unknownUnit`: an id that is not a living unit;
     5. `notActivePlayers`: an attacker not owned by
        `state.seatOrder[state.activePlayerIndex]`;
     6. `navalAttacker`: a ship as attacker (ships fight by `board`);
     7. `alreadyAttacked`: an attacker in `attackedThisPhase`;
     8. `notEnemy`: a defender owned by the active player;
     9. `singleDefenderOnly`: more than one defender in `'single-defender'`;
     10. `cavalryVsPhalanx`: `cavalryMayAttack(a, d)` false for some pair
         (before 11-12, so it is reported as itself, as `BoardScene.ts:1921`
         does);
     11. `defenderUnreachable`: `defenderCanJoin(state, d, attackers, mode)`
         false for a defender (this covers range, adjacency and
         `defendedThisPhase`, through `common`/`unionValidTargets`);
     12. `attackerUnreachable`: `attackerCanJoin(state, a, defenders, mode)`
         false for an attacker (in multi-defender mode, an attacker that
         reaches none of the defenders; in single, one that misses it).
     Test in `combatGroup.test.ts`.
   - `hostJson.applyLandAttack(attackerIdsJson, defenderIdsJson)`: parses
     both arrays as in 3; calls `checkAttackGroup(h.state(),
     h.context().attackedThisPhase, …)`; a refusal returns `{ ok: false,
     error: { message: 'landAttack refused: <kind> <unitId>', kind } }` with
     nothing applied. Otherwise it calls `current().apply({ kind:
     'landAttack', attackerIds, defenderIds })`. On success: `revision += 1;
     listing = null`, and `{ ok: true, step }` (`ReplyJson`). A throw from
     `apply` (a question open) is `{ ok: false, error }`. On every refusal,
     `revision` and the listing are unchanged.
   Who: A.
5. **`describeSave`** (B14, AC5). `src/engine/saveSummary.ts`
   `describeSavedGame(text)`: `parseSavedGame`, then `{ turnNumber, phase,
   activePlayerId: activePlayerIdOf(gameState), activePlayerName,
   playerCount, savedAt }`, or `{ error: SaveError }`.
   `hostJson.describeSave(savedJson)` returns `{ ok: true, … }` or `{ ok:
   false, error: { message, kind } }`, and touches no game. New exported type
   `SaveSummaryJson`. Who: A.
6. **AC6 round trip** (B16, AC6). `src/ui/saveInterchange.test.ts`: web →
   shell and shell → web, as in "Tests". Who: A.
7. **DTOs and bundle** (B18, AC8). Add `AttackTargetsJson` and
   `SaveSummaryJson` to `DEFAULT_ROOTS`; `npm run unity:dtos`; commit
   `HostDtos.g.cs`; `npm run unity:bundle`, then `npm run unity:bundle --
   --check` passes. The DTO drift test in `scripts/unity-dtos.test.mjs` is
   green. Who: A.
8. **C# host** (B11, B12, B13, B17, AC10). In `Host/`:
   - `EngineWorker.cs`: `Parse` for `setupConfig` (`HostConfig`),
     `attackTargets`, `applyLandAttack` (`ReplyJson`), `describeSave`; `Fill`
     counts a successful `applyLandAttack` in `applied`; `save` goes through
     `ErrorOf` before its text is kept;
   - `ConfigEdit.cs`: `Apply(configJson, names, combatMode,
     randomizedTurnOrder, allowSwaps, roundLimit)` → text, via `JObject`;
     writes only `players[i].name` and `options.*`;
   - `SaveSlots.cs`: folder `<root>/saves`, files `slot-1.json` …
     `slot-6.json` and `autosave.json`; `List()` (name, exists, text, last
     write time), `Write(slot, text)` (temp file, then replace), `Read(slot)`;
     errors as values, never thrown to the caller;
   - `PlayLog.cs`: one line per applied action, event, question, answer,
     refusal, save and load, from the DTOs (B11). Units are named by type id
     and unit id, players by name (assumption 8). A refused attack is worded
     from its `kind` (one English line per refusal kind of subtask 4, the
     unit id appended), and an unknown kind falls back to the engine's
     message. The game-over line follows B10 as amended: one winner "<name>
     wins", two or more "Draw between <names>", none "Nobody is left".
   Compiled by `npm run unity:parity` (its `dotnet build`). Who: A.
9. **Shell screens** (B1, B3-B10, B17). In `Shell/`, the scene moves through
   three modes: Setup, Playing, Over.
   - `SetupPanel.cs` (B1): players 2/3/4 (default 2), a name field per seat
     (default "Player N"), combat mode (default several-vs-several), the
     randomized-order and swaps toggles (off, on), round limit (off or a
     number), a seed (a random integer, editable); Start, Load, and §85's
     "Run demo" (kept as it is). Start posts `setupConfig`, runs
     `ConfigEdit.Apply`, then `newGame(config, seed)`.
   - `PlayPanel.cs`: active player, phase, turn (B3); End phase (B9, disabled
     with a question open or the game over); ship buttons from the listing:
     turn left, turn right, ram (B5); Attack and Clear (B6); the question
     prompt naming `question.player` (B7), with "Don't advance" and the
     sacrifice buttons; game over with the result (B10 as amended, worded by
     `PlayLog`) and "New game"; the log (B11); the counters (AC10).
   - Board clicks (B3-B7): an open question's answer first (a retreat hex, a
     push or advance candidate's hex), then a listed move, swap (either unit
     of the pair, since only the lower id is listed, `actions.ts:215-221`)
     or board for the selected unit, then combat-group building in the combat
     phase, then selection. Every choice is a listed index, except the
     group's ids, which come from engine output.
   - `CombatGroup.cs` (B6 as amended): the chosen attackers and defenders.
     In the combat phase a click on any of the active player's own units
     toggles it as an attacker; the shell asks nothing about whether it may
     join. A ship that the listing offers a `board` for is the exception:
     clicking it selects it for boarding (B5), read from the listing, not
     from its type. Every attacker change clears the chosen defenders, then
     posts `attackTargets` with the new attackers and highlights the answer
     (none with no attackers). A click on a highlighted enemy toggles it as a
     defender; an enemy that is not highlighted is ignored. "Attack" posts
     `applyLandAttack` with both lists; a refusal is logged by `PlayLog` and
     the group is kept, so the player can change it. "Clear" empties both.
   - `BoardDrawing.cs`: highlight layers for the attackers, the eligible
     defenders and the chosen defenders (the web's three colours).
   - Results are matched by request id where a method can be in flight
     twice (`describeSave` for seven slots).
   Who: A writes; Unity compiles (O, or A in batch mode per subtask 12).
10. **Saves and autosave** (B12-B16). `SavePanel.cs`: the slot list from
    `SaveSlots.List()` and one `describeSave` per filled slot (turn, active
    player, phase, `savedAt`; or the error, with Load disabled); Save (posts
    `save`, writes the slot, logs it; disabled with a question open); Load
    (a new random seed, `load(text, seed)`, logs the seed: I2). Autosave after
    `newGame` and after each `endPhase` step whose new phase is `movement`
    and the game is not over; skipped with a log line while a question is
    open (assumption 6). The log shows the saves folder path once at start.
    Who: A writes; O runs.
11. **Counters** (AC10). The panel shows `engine calls N, main thread M,
    legal L, changes C` from `EngineWorker` (`EngineCalls`, `OffThreadCalls`,
    `LegalCalls`, `AppliedCount + GamesStarted`). Who: A.
12. **Compile and player build** (B17, AC10). `npm run unity:parity` (the .NET
    console: `Host/` at C# 9, `PARITY OK`), then, alone, with
    `HERAKLIOS_UNITY` set, `npm run unity:parity -- --unity` (builds the
    player, so `Shell/` compiles; `PARITY OK (Unity player)`, "main thread
    made 0"). Who: A when memory allows, else O; record "not run" in
    Progress otherwise.
13. **Docs** (B1-B18). `README.md` "Unity shell": playable hotseat, the setup
    panel, saves folder and interchange, the log, and what it still lacks
    (Menu/Army Builder/Placement, computer seats §96, undo §97, the clock,
    3D). `docs/runbook.md` §5: the saves folder, copying saves both ways, the
    counter line. `CLAUDE.md`: the module map (`combatGroup.ts`,
    `hostSetup.ts`, `saveSummary.ts`, the new facade calls) and the `unity/`
    bullet. Who: A.
14. **Hygiene** (§85 B4). After 7, 12 and the live check, `git status
    --porcelain unity` lists nothing but the intended files. Who: A, then O.

## Tests

Each line names the mutant that must make a test fail. A test that passes on
its mutant is rewritten.

**`src/engine/hostSetup.test.ts` and `hostJson.test.ts` (subtask 1, AC1, AC2).**
- For n = 2, 3, 4 and seeds 1-20: `edges` has n entries, all distinct, all in
  W/E/N/S. Mutants: pick each edge with replacement; slice before shuffling
  only W/E.
- For n = 2, some seed in 1-20 gives an N or S edge. Mutant: shuffle only the
  first two.
- The same seed gives byte-equal configs; some seed in 1-20 differs from seed
  1. Mutants: `Math.random`; ignore the seed.
- Every seat's `army` equals `defaultArmySelection()`. Mutant: `emptySelection()`.
- No seat has a `placements` key, and `newGame(setupConfig(n, s), s)` gives each
  seat as many living units as its army counts. Mutant: `placements: []`
  (deploys nothing).
- Every name is `''` (assumption 2). Mutant: "Player N" in the engine.
- n = 1, 5, 2.5, NaN and seed 1.5 return `{ ok: false }` through the facade.
  Mutants: drop `< 2`; drop `> 4`; drop the integer check; skip `requireSeed`.
- `defaultConfig()` equals a pinned literal: names Red and White, edges W and
  E, default armies, no other key. Mutant: route `defaultConfig` through
  `setupConfig`.
- `scripts/unity-demo.test.mjs` (unchanged) still finds seed 1 with 51 steps.

**`src/engine/combatGroup.test.ts` (subtask 2, AC3).**
- The `combat.test.ts:518-532` fixture: single-defender gives `[shared]`;
  multi-defender gives `shared` and `archerOnly`. Mutants: always union;
  always common; mode test inverted.
- The phalanx fixture (`:585-600`), group `[infantry, cavalry]`,
  multi-defender: the phalanx is not in the result, though
  `unionValidTargets` holds it. Mutant: drop the `defenderCanJoin` filter.
- A one-ship group gives exactly its parallel adjacent enemy ship, and no land
  unit. Mutant: filter to land units (breaks `BoardScene.ts:1813`'s call).
- An empty group gives `[]`.
- Equivalence: the pre-change expression, copied into the test verbatim with
  "BoardScene.ts:1936-1948 at 186a570", equals `eligibleDefenders` on 30
  seeded positions (the push and elephant scenario states, and
  `buildFuzzGameState` games played some steps with a seeded `RandomAgent`)
  and every one- and two-unit own group, in both modes. This is AC3's "same
  ids as before". The hand-written cases above are what kill the mutants.
- `npm run e2e` passes (it runs the highlight path in `attacks.spec.ts`,
  `combat-resolution.spec.ts` and `attack-log.spec.ts`, though none asserts
  the hexes).

**`hostJson.test.ts`, `attackTargets` (subtask 3, AC4).**
- On a save built in its combat phase from the `combat.test.ts:518` fixture
  (both combat modes): `defenderIds` for `[archer, melee]` is `[shared]` in
  single and `shared, archerOnly` in multi. Mutants: use only the first
  attacker; ignore the state's combat mode.
- Malformed JSON, an object, a number array, an unknown id and a destroyed id
  each give `{ ok: false }` and no throw. Mutant: `JSON.parse` outside
  `guarded`.
- Between `legal()` and `applyLegal`, an `attackTargets` call leaves the
  listing current: the `applyLegal` succeeds. Mutant: bump `revision`.

**`src/engine/combatGroup.test.ts`, `checkAttackGroup` (subtask 4, AC4).**
Fixtures are small hand-built states (`makeUnit`/`makeState` style, as in
`combat.test.ts`), in the combat phase, seat 0 active, unless a case says
otherwise. Each refusal kind has one failing case, and each case also has a
twin that differs only in the point under test and is accepted (`null`), so
a check that always refuses is caught too.
- `notCombatPhase`: a legal group with `phase: 'movement'`. Mutant: drop the
  phase check.
- `emptyGroup`: no attackers; no defenders. Mutant: drop it (no attackers
  then reports `defenderUnreachable`, and no defenders passes every other
  check).
- `duplicateUnit`: an attacker listed twice; a unit in both lists. Mutant:
  drop it (a doubled attacker would count twice in the odds).
- `unknownUnit`: an id not in the state; a destroyed unit. Mutant: look up
  without `!destroyed`.
- `notActivePlayers`: seat 1's unit as attacker while seat 0 is active. Its
  twin: `seatOrder` `[1, 0]` with `activePlayerIndex` 0, where seat 1 is the
  active player and the same group (mirrored) is accepted. Mutants: compare
  the owner with `activePlayerIndex` instead of
  `seatOrder[activePlayerIndex]`; drop the check.
- `navalAttacker`: a ship next to an enemy land unit. Mutant: drop it.
- `alreadyAttacked`: an attacker in `attackedThisPhase`. Mutant: ignore the
  argument.
- `notEnemy`: one's own unit as defender. Mutant: drop it.
- `singleDefenderOnly`: two adjacent enemies, two attackers that can each
  reach both, `'single-defender'`; the same group is accepted in
  `'multi-defender'`. Mutants: drop it; test the state's mode inverted.
- `cavalryVsPhalanx`: infantry and cavalry against a phalanx the infantry
  reaches (`combat.test.ts:585-600`'s layout), in both modes, reported as
  this kind and not `defenderUnreachable`. Mutants: drop the check (then 11
  refuses with the other kind); move it after 11.
- `defenderUnreachable`: a defender three hexes from a melee attacker; a
  defender with `defendedThisPhase`; in `'single-defender'`, the
  `combat.test.ts:518` `archerOnly` unit against `[archer, melee]` (reached
  by one, not both). Mutants: use `unionValidTargets` in single mode; drop
  the check.
- `attackerUnreachable`: in `'multi-defender'`, `[archer, farAway]` against
  `shared`, where `farAway` reaches nothing. Mutant: drop the check (the
  stranded attacker would join at 0, the §15 defect `pruneIllegalSelections`
  guards against).
- Accepted: the `[archer, melee]` vs `[shared]` group in both modes, and
  `[archer, melee]` vs `[shared, archerOnly]` in multi. Mutant: any check
  that refuses a legal group.
- Purity: for every case above, `JSON.stringify(state)` is equal before and
  after the call. Mutant: a check that marks `defendedThisPhase`.

**`hostJson.test.ts`, `applyLandAttack` (subtask 4, AC4).**
- A two-attacker attack on one defender (a crafted combat-phase save, both
  combat modes): `ok`, `step.result.kind` is `landAttack` with two
  `attackers`, and the step equals `load(saved, seed).apply(...)` with the
  same seed. Mutants: pass only the first attacker; swap the two lists.
- After success the old `listingId` is refused, and the fresh listing offers
  no `landAttack` from either attacker; a second `applyLandAttack` with one
  of them gives `alreadyAttacked` (the facade passes the host's context).
  Mutants: no `revision` bump; no `listing = null`; pass `[]` as
  `attackedThisPhase`.
- An attack that opens a question returns it in `step.question`, and `legal()`
  then lists its answers. A call made then gives `{ ok: false }` (the host's
  "question open" throw).
- Each refusal kind AC4 names comes through the facade with its `kind`:
  `notCombatPhase` (the save in its movement phase), `notActivePlayers`,
  `alreadyAttacked`, `defenderUnreachable`, `singleDefenderOnly`,
  `cavalryVsPhalanx`. For each: `state()` is byte-equal, and the listing
  taken before the call still applies. Mutants: call `apply` first and catch;
  bump `revision` on a refusal; drop `kind` from the error.
- **No rng draw on a refusal.** Two facades load the same save with the same
  seed. On the first, every refusal above is tried in turn; on the second,
  none. Then both apply the same legal combined attack, and then the same
  listed `endPhase` and the next listed attack: the steps (die rolls
  included) and the final `state()` are equal. Mutants: run the check after
  `apply`; draw an rng value before checking (for example a check that calls
  anything with the host's rng); roll and undo.
- Malformed JSON, a non-array and a number array in either argument give
  `{ ok: false }`, not a throw.

**`host.test.ts`, `context()` (subtask 4).** After a land attack the
context lists its attackers, and after `endPhase` it is empty again; mutating
the returned arrays changes nothing. Mutants: return the live context; return
a fresh empty one.

**`src/engine/saveSummary.test.ts` and `hostJson.test.ts` (subtask 5, AC5).**
- A valid save with `seatOrder` `[1, 0]` and `activePlayerIndex` 0: the active
  player is seat 1 and its name. Mutants: use `activePlayerIndex` as the id;
  `players[activePlayerIndex]`.
- `turnNumber`, `phase` and `savedAt` come back as saved (mutant: a field from
  the wrong place, for example `turnNumber` from `playerCount`).
- `'{'` gives `invalidJson`, `{}` gives `notASave`, version 99 gives
  `unsupportedVersion`, each as `{ ok: false, error: { kind } }`. Mutant:
  `JSON.parse` without `parseSavedGame`.
- A version-1 save (migrated) is described. Mutant: skip the migration.
- `describeSave` between `legal()` and `applyLegal` leaves the listing current.

**`src/ui/saveInterchange.test.ts` (subtask 6, AC6).**
- Web → shell: a game from `newGame(CONFIG, 3)` played into its combat phase
  with one attack, copied into `session` (`resetSession(2)`, then the
  fields `captureCurrentGame` reads), captured with the attacker in
  `attackedThisPhase`. `JSON.stringify` of the capture loads through
  `createHostJson().load(text, 3)`: `state()` equals the captured `gameState`,
  and `legal()` offers no attack from that attacker. Mutant: `load` drops
  `attackedThisPhase`.
- Shell → web: `hostJson.save()` passes `parseSavedGame`; `applySavedGame` puts
  the same `gameState` in `session` and returns the same attacked set.
  Mutant: a facade `save` that writes a non-`SavedGame` shape (for example
  `{ ok: true, save }`).

**DTOs (subtask 7, AC8).** `scripts/unity-dtos.test.mjs`'s drift test fails
until `HostDtos.g.cs` is regenerated (the mutant is "new root, no
regeneration"). `npm run unity:bundle -- --check` reports fresh.

**C# (subtasks 8-12).** There is no C# unit-test project (as in §85). The
checks are:
- the `dotnet build` inside `npm run unity:parity` compiles `Host/` at C# 9;
- `npm run unity:parity` still prints `PARITY OK` (AC2), and with `--unity`
  "main thread made 0";
- a grep of `unity/` finds `V8ScriptEngine` only in `EngineWorker.cs`, and no
  `JsonUtility`, `Jint` or `SerializeObject`;
- the live check (AC9, AC10), which includes a refused group (B6 as
  amended) and the game-over text (B10 as amended).

**Map of B and AC to subtasks and checks.**
B1 → 9 (AC9); B2 → 1, 9 (AC1, AC2); B3 → 9 (AC9, AC10); B4 → 9 (AC9);
B5 → 9 (AC9); B6 → 2, 3, 4, 9 (AC3, AC4, AC9); B7 → 9 (AC9);
B8 → 8, 9 (AC9); B9 → 9 (AC9); B10 → 8, 9 (AC9); B11 → 8, 9 (AC9);
B12 → 8, 10 (AC9); B13 → 8, 10 (AC9); B14 → 5, 10 (AC5, AC9); B15 → 10
(AC9); B16 → 6, 10 (AC6, AC9); B17 → 8, 11, 12 (AC10); B18 → 7 (AC8);
B19 → 2 (AC3, AC7, the web live check). I1 → 1; I2 → 10; I3 → 9.
AC7 → Validation.

## Validation

**One heavy command at a time** (runbook §5): never Unity, `dotnet`, `vitest`,
`npm run verify`, `npm run e2e`, a dev server and a browser together. Look at
free memory and `tasklist` before a Unity process.

- Per subtask: `npx vitest run <the new test file>`, then `npm run verify`
  before each commit.
- `npm run lint`: at or under 17 warnings (`package.json:12`); the cap is
  lowered if the count falls, never raised.
- `npm run check:intent` PASS on the branch (the size budget included, with
  the lowered `BoardScene.ts` ceiling).
- `npm run e2e`, once, alone, after subtask 2 (BoardScene). All scenarios
  pass, as on `main`.
- `npm run unity:bundle -- --check` fresh after subtask 7.
- `npm run unity:parity` → `PARITY OK` after subtasks 7 and 8 (AC2).
- `npm run unity:parity -- --unity` → `PARITY OK (Unity player)` after
  subtask 9 (O, or A when memory allows).
- `git status --porcelain unity` after each Unity run lists nothing
  unintended.

### Live check (owed)

Owed by rule 1 (`src/scenes/BoardScene.ts`) and rule 3 (the Unity shell's
runtime). The smoke suite cannot stand in: the shell is new, and no scenario
asserts the highlight. Worktree: `C:\Users\eric\src\heraklios-wt\93-unity-playable-board`,
dev port 5293.

**A. The Unity shell (AC9, AC10).** Close any browser and dev server first.
1. In the worktree: `npm run unity:setup` (the DLLs and bundle are not
   tracked, so a fresh worktree needs it once).
2. Unity Hub: Add → `unity\Heraklios` in the worktree, open with 6000.6.12f1
   (`D:\Unity\Editors\6000.6.12f1`), open `Assets/Scenes/Shell.unity`, press
   Play. The log's first lines give the saves folder
   (`%USERPROFILE%\AppData\LocalLow\DefaultCompany\Heraklios\saves`).
3. Setup panel: 3 players, keep the defaults, note the seed, Start.
4. Movement: click a land unit, click a highlighted hex. Click a ship, "Turn
   left", then "Turn right", then move it to a highlighted hex.
5. End phase into combat. Click two own units next to one enemy, click the
   highlighted enemy, Attack. The log shows the odds column, the die and the
   result. Then build a group the rules refuse (for example add an own unit
   far from the target: the chosen target clears as the attackers change;
   pick it again, Attack). The log says why it was refused, and nothing on
   the board changes.
6. A retreat for the defender: if step 5 gave none, save to slot 1 in the
   next combat phase before attacking, attack, and load slot 1 again (each
   load draws a new seed, logged) until a retreat comes. The prompt names the
   defender's seat; click an orange hex.
7. End phases until the next player's movement phase: the log says
   "autosaved", and `autosave.json` is in the folder.
8. Save to slot 2. "New game", Start, then Load → slot 2: same turn, phase
   and units.
9. With the web game (part B, step 12), copy the worktree's
   `saves\slot-1.json` into the shell's folder as `slot-3.json`; Load it. Copy
   the shell's `slot-2.json` into the worktree's `saves\` as `slot-4.json`;
   load it in the web game's Save / Load panel.
10. "New game" with 2 players and round limit 1; End phase until the game
    ends. The result reads "<name> wins", or "Draw between …" when both
    armies are worth the same, and no turn action is offered. "New game"
    returns to the setup panel.
11. Throughout: while a call runs, "Engine working… <method> <ms>" and clicks
    do nothing. The counter shows main thread 0, and legal equal to changes;
    left idle for 10 s, no number moves.
12. Exit Play, close Unity. `npm run unity:parity` → `PARITY OK`.

**B. The web game (combat highlights, B19).** With Unity closed:
13. `npm run dev -- --port 5293 --strictPort --host 127.0.0.1`, open
    `http://127.0.0.1:5293/`.
14. Menu: set "Group attacks: several units vs. several units", then "Combat
    test mode (units face to face, 2 hexes)". End the movement phase. Click
    one own unit: the enemies it can reach are orange. Add a second: the
    orange set grows to what either can reach. Click a target: it turns red.
    Remove an attacker: the prune line and highlights follow. If a cavalry
    unit is in the group, a phalanx is never orange.
15. Back to the Menu, set "Group attacks: several units vs. one unit
    (rulebook)", same test mode. With two attackers, only the enemies both
    can reach are orange; a second target is refused.
16. Save to slot 1 for step 9, stop the server, `git status --short`.

You should see: (3-10) each step as written, with every choice coming from
highlighted hexes or listed buttons; (11) the counter as stated; (12)
`PARITY OK`; (14, 15) the same highlights as on `main` (to compare, run the
main checkout's `npm run dev` on 5173 the same way, one server at a time);
(16) nothing unexpected listed. Record `live_checked:` only if all of A and B
behave so. An agent's run is evidence, not the gate.

## Assumptions I made

Beyond the spec's own eight (accepted, not repeated):

1. **The AC6 test is in `src/ui/`, not `src/engine`.** The spec says "a
   round-trip test in `src/engine`", but the web capture path is
   `src/ui/saveStorage.ts`, which an engine file may not import (principles
   1, 2, enforced by `no-restricted-imports`).
2. **`setupConfig` returns empty names.** I3 puts "Player N" in the shell,
   and principle 8 keeps display text out of the engine. The shell always
   writes every name before `newGame`.
3. **`setupConfig` refuses a non-integer seed** the way `newGame` does, by
   exporting `requireSeed` from `host.ts`.
4. **The shell edits the config as JSON text** (`JObject`), never through the
   `HostConfig` DTO, so every field the engine wrote survives. This is the
   shell's only write of engine JSON, and it never writes an `Action`.
5. **The slot list shows `savedAt`** from `describeSave` as the "file time"
   (as the web panel shows `formatSavedAt(save.savedAt)`), not the file
   system's write time.
6. **Autosave timing:** after `newGame` (the first movement phase) and after
   each `endPhase` step into a movement phase that is not game over. Not
   after a load, as the web game's in-place load does not autosave.
7. **A refused `applyLandAttack` keeps the listing current**, since nothing
   changed. The shell then fetches no new listing, which keeps AC10's
   "legal = changes" exact.
8. **Log naming:** units by type id and unit id (`cavalerie-legere p0u4`),
   players by the name in the config. The web's unit names are in
   `src/ui/i18n/`, which C# cannot read (I3's reason).
9. **The shell's random seeds** (the setup default and each load's) come from
   `System.Random` in C#. They are not game behaviour until handed to the
   engine, and every one is shown or logged (I2).
10. **A loaded save's computer seats are played by hand** (computer seats are
    §96), and a loaded clock limit does not run (the clock is out of scope).
    The host carries both into its saves unchanged.
11. **`describeSlot` stays as it is.** It reads the same three fields as
    `saveSummary.ts`. Moving it onto the engine function is a `src/ui`
    change that B19 does not allow; a follow-up can do it.
12. **The refusal order** in `checkAttackGroup` (subtask 4) is mine: the
    first failing rule is reported, cheapest and most general first, with
    cavalry-vs-phalanx before reachability so it is named as itself. The spec
    asks for the reason as data, not for an order.
13. **A ship with a listed `board` is a boarding selection** in the combat
    phase, not an attacker (B5). Any other own unit clicked joins the group,
    a ship included, and a ship in a group is refused at "Attack"
    (`navalAttacker`). The shell tells the two apart from the listing only.
14. **A refused group is kept** in the shell after "Attack", so the player can
    fix it rather than rebuild it. The spec does not say.
15. **`.meta` files** for new C# files are written by hand with fresh GUIDs,
    as §85 did; Unity may rewrite them on first open, and those changes are
    committed.

## Progress

<!-- The implementer appends here, one entry per phase: date, commits, what
shipped, test counts, anything that diverged from the plan. Nothing above
this line is the implementer's to edit. -->

### 2026-12-21: implementation (subtasks 1-14, except the Unity-only runs)

Commits on `feat/93-unity-playable-board`: `df428ca` (subtasks 1-2), `cdd2913`
(3-7), `05e15cd` (8, the C# host), `7334688` (9-11, the shell screens), `f91fa05` (13, docs). The size ceiling for `BoardScene.ts` went 2826 to 2815 in `df428ca`.

- **1.** `src/engine/hostSetup.ts` `setupConfig` (I1 comment at the shuffle);
  `requireSeed` exported from `host.ts`. Tests: `hostSetup.test.ts` (distinct
  edges for n = 2..4 over seeds 1-20, N/S reachable for 2 players, determinism,
  default army, empty names, no `placements`, deploys through `newGame`, bad
  count/seed refused) and `hostJsonPlay.test.ts` (`defaultConfig` pinned).
- **2.** `src/engine/combatGroup.ts` `eligibleDefenders`; `BoardScene` calls it.
  `combatGroup.test.ts`: the archer fixture, the phalanx fixture, a ship group,
  an empty group, and the equivalence to the frozen pre-change expression on 30
  positions (the push and elephant scenarios, the fuzz state, and 27 seeded
  scatterings of the fuzz state, with every one- and two-unit own group in both
  modes).
- **3-5.** `attackTargets`, `applyLandAttack` (group check before `apply`),
  `describeSave`, `Host.context()`, `checkAttackGroup` (twelve refusal kinds, in
  the plan's order), `saveSummary.ts`. Tests: `combatGroup.test.ts`
  (`checkAttackGroup`, each kind with an accepted twin and a purity check),
  `hostJsonPlay.test.ts` (14 tests: both modes, malformed JSON, the listing
  untouched by `attackTargets`/`describeSave`/a refusal, no rng draw on a
  refusal, a question opened by an attack), `saveSummary.test.ts`,
  `host.test.ts` (`context()`).
- **6.** `src/ui/saveInterchange.test.ts`: web capture to facade load (the
  attacker in `attackedThisPhase` offers no attack; without it, it does) and
  facade `save` to `parseSavedGame` and `applySavedGame`.
- **7.** `AttackTargetsJson` and `SaveSummaryJson` in `DEFAULT_ROOTS`, DTOs
  regenerated, `unity:bundle -- --check` fresh.
- **8.** `Host/ConfigEdit.cs`, `SaveSlots.cs`, `PlayLog.cs`, a string-array
  writer in `JsonHelper.cs`; `EngineWorker` parses the four new calls, counts a
  successful `applyLandAttack` in `applied`, and passes `save` through
  `ErrorOf`. `Host/` compiles at C# 9 in the parity build.
- **9-11.** `Shell/SetupPanel.cs`, `PlayPanel.cs`, `SavePanel.cs`,
  `CombatGroup.cs`, `BoardDrawing.cs` (five highlight layers), `ShellBoard.cs`,
  `ShellGui.cs`: the three modes, the counter line. `.meta` files with fresh
  GUIDs for each new file.
- **13.** README "Unity shell", runbook section 5, CLAUDE.md.

Numbers: `npm run verify` green: 147 test files, 2283 passed, 2 skipped; lint 17
warnings (cap unchanged at 17; `createHostJson` was kept under 80 lines by
moving the new calls into module functions); `npm run check:intent` PASS.
`npm run unity:parity`: `PARITY OK (.NET)` (seeds 7, 42, 2026 and the demo, all
MATCH, "main thread made 0"). `npm run e2e`: 86 passed, 1 failed
(`tables-during-combat.spec.ts` "ending the phase drops the rolled mark (B7)",
a 30 s timeout waiting for the Tables highlight); that file re-run alone: 7
passed, so it is a timing flake of a loaded machine, not a change of this
branch.

Extra checks beyond the plan: the `Shell/` and `Host/` C# were compiled together
against a hand-written stub of the `UnityEngine` calls they use (a scratch
project outside the repo), with no errors; and a scratch console drove the real
`EngineWorker` through `setupConfig`, `ConfigEdit`, `newGame`, `save`,
`describeSave`, `attackTargets`, a refused `applyLandAttack` (worded by
`PlayLog`), `load` and `SaveSlots` (write, replace, list): all as expected,
counters `main thread 0`.

**Not run (for the live check, subtask 12 and AC9/AC10):** the Unity Editor and
`npm run unity:parity -- --unity` (no Unity installation at the paths the tools
look up on this machine, `HERAKLIOS_UNITY` unset), so the shell has never been
compiled by Unity's compiler or played; the web live check (B19 highlights);
`.meta` GUIDs are hand-written and Unity may rewrite them on first open.

Divergences and choices: (a) all button and click handlers are deferred to the
next `Update` (a queue) rather than run inside `OnGUI`, so a change that adds or
removes controls cannot break IMGUI's layout/event passes; the plan did not say.
(b) `Mode` has two values, Setup and Playing; "Over" is `state.GameOver` inside
Playing. (c) The log is shown on the setup panel as well as in play, so the
saves-folder line is visible from the start. (d) The slot list's Save is
disabled on the Autosave row (the autosave is written by the shell only). (e)
The context test also checks `endPhase` empties it, as the plan asked.

### Rework round 1

Review at `d3f175f`; owner's decision "93 b".

- **HIGH (deploy failure).** `setupConfig(n, seed)` now checks, with `newGame(config, seed)`, that the
  drawn edges deploy, and if not redraws them from a derived seed
  `(seed + attempt * 0x9e3779b1) >>> 0` (attempt 1, 2, ... up to 50, then the deploy error as it is).
  The rule is an interpretation comment in `src/engine/hostSetup.ts`; the same seed still gives the
  same game, and `autoDeploy` is untouched. New test in `hostSetup.test.ts`: seeds 1-300 for 2, 3
  and 4 players all deploy. I saw it fail first on the unfixed code (`n=2 seed=43: autoDeploy: seat 1
  has no legal hex left to deploy on`), then pass.
- **MEDIUM.** `PlayPanel.cs`: "Turn left" is direction +1, "Turn right" is -1 (the web's CCW = +1).
- **LOW.** I2 comment at `SavePanel.cs` `LoadFrom`.
- **Optional, done.** `HostError.unitId` carries the refused group's unit; `PlayLog.Refusal` reads it
  instead of parsing the message (`UnitIdFromMessage` removed). Test: `hostJsonPlay.test.ts` checks
  `error.unitId`. DTOs regenerated, bundle rebuilt.

