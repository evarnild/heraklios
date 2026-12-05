<!-- generated-by: heraklios/review@0.2.0 -->
# §85 review — A Unity shell hosts the engine through its supported entry, with a parity gate

verdict: rework
tier: reviewed
reviewed-commit: a6df0681bd538055db168fe014ce3182a54b7b58
round: 1
sampled: no
run: auto
live-check: owed

Tier: Reviewed, set by input 2 (`review_tier: reviewed` in `metadata.yml`).
The path table alone gives Attested (`src/engine/**`, `scripts/**`, build
config); no CRITICAL or HIGH finding raises it further.

Verdict: rework. Everything the implementer claimed reproduced (verify,
check:intent, e2e, the .NET and Unity-player parity gates, AC7, AC9), but pass 4
left 22 mutants alive, three of them named by the plan ("ignore `listingId`",
"seed ignored when loading", a stale listing after a game change). Finding 6 was
a "Needs decision:"; the owner answered it on 2026-12-05 (below).

## Passes
| # | Pass | Result |
| --- | --- | --- |
| 1 | Intent and plan match | findings (1): the recorded divergences, for the owner's read (finding 19) |
| 2 | Type check | pass |
| 3 | Rulebook fidelity | pass: no rulebook passage involved (spec "Sources": digital-only); no C# file decides a rule, it draws, hit-tests, routes clicks and compares hashes; demo choices come from `demo.json` |
| 4 | Tests prove the rule, not only pass | findings (7): findings 1-5, 8-11 |
| 5 | Engine/presentation boundary and conventions | pass: `hostJson.ts` and `parity.ts` import only engine and data modules; `GameState` shape, save format and undo untouched |
| 6 | Numbers in prose | findings (2): findings 6, 7 |
| 7 | Documentation | findings (3): findings 12-14 |
| 8 | Guardrails and hygiene | pass: lint 17 warnings, cap 17 on main and branch; no new npm dependency; NuGet pinned exactly; no `innerHTML` or `eval` of user text |
| 9 | Repository-specific footguns | pass: drift and `combatResolution` untouched; harness traces unchanged (parity MATCH against the unbundled Node reference) |
| 10 | Architecture | findings (1): finding 15 |

## Type check
```
> heraklios@0.1.0 check:intent
> node scripts/check-intent.mjs

type-check: PASS (intent 85, feature)
  note:  110 file(s), 7029 line(s) changed outside intents/.
exit: 0
```

## Findings
1. **MEDIUM** `src/engine/hostJson.ts:220`: B9's core check (an apply naming any listing but the latest is refused) is unproven. Mutant H10 (`if (!listing)`) survived: any `listingId` is accepted while a current listing exists; `hostJson.test.ts:73` tries the stale id only while no listing exists. The plan names this mutant. Needs rework: in `hostJson.test.ts`, call `legal()`, then `applyLegal(listingId - 1, 0)` and `applyLegal(999, 0)` while that listing is current; assert `ok:false` and a byte-equal `state()`. Kills H10.
2. **MEDIUM** `src/engine/hostJson.ts:188-189`: `newGame`/`load` invalidating the previous listing is untested. H5 (drop `revision += 1` in `replace`: the new game's listing reuses the old id, so a click from the previous game applies to the new one) and H6 (drop `listing = null`: `legal()` after `newGame` returns the previous game's actions) survived. Needs rework: `legal()`, `newGame(...)`, `legal()`; assert the new listing equals `newGame(CONFIG, seed).legalActions()`, has a different `listingId`, and the old id is refused. Kills H5, H6.
3. **MEDIUM** `src/engine/hostJson.ts:207`: H8 (`load(savedJson, 1)`, seed ignored) survived; the plan names it. `hostJson.test.ts:214` compares only the state right after the load, before any die roll. Needs rework: after `load(saved, 5)`, play on through a land attack in both the facade and a direct `load(saved, 5)` host and compare the steps. Kills H8.
4. **MEDIUM** `scripts/unity-demo.test.mjs:45`: the test "moves only seat 0 light cavalry, one hex at a time, and attacks" only checks that the demo has a `landMove`, a `landAttack` and ends on `answerRetreat`. Policy mutants (B16) D2 (leader = seat 0's first unit of any type), D3 (`gain >= best.gain`), D4 (last answer), D5 (seat 1 plays the policy), D6 (last offered `landAttack`) and D9 (seeds start at 4) survived. Needs rework: assert every `landMove` is by seat 0's first light cavalry (from the initial state), every `landAttack` is the first offered in seat 0's combat phase, every answer is index 0, and seeds below the found seed do not qualify; rename the test (the demo moves up to 5 hexes per action). Kills D2, D3, D4, D5, D6, D9.
5. **MEDIUM** `scripts/unity-bundle.mjs:135`: B6 (`gitFacts(inputs.slice(0, 1), runGit)`) survived: the injected `runGit` ignores its arguments, so nothing proves `engineCommit`/`dirty` cover the full input list, which the plan's Risks call "the most likely bug". Needs rework: in `unity-bundle.test.mjs:72`, have the spy record its arguments and assert both git calls receive every entry of `built.inputs`. Kills B6.
6. **MEDIUM** `intents/85-unity-shell/spec.md:317` (owner amendment c53108e) says the armies start "about 38 hexes apart". Measured with `newGame(defaultConfig(), seed)` and `hexDistance`, seeds 1-5: nearest seat-0 unit to nearest seat-1 unit is 14, 16, 15, 15, 14 (the original "14-16" holds); seat 0's light cavalry to its nearest enemy is 37, 40, 38, 38, 36. The same paragraph says "one step at a time", while the demo moves up to 5 hexes per action (finding 19). Needs decision: the amended B16 wording. **Owner's answer, 2026-12-05** ("/auto 85 re-check ok to run, accept your wording"): seat 0 moves one light cavalry unit (the first by id), each action taking the listed move that most shortens its distance to the nearest enemy (a move may cover several hexes); the cavalry starts about 36-40 hexes from that enemy, the armies 14-16 apart. The coordinator applies it to `spec.md` as an owner amendment.
7. **LOW** `intents/85-unity-shell/plan.md:590-591` (Progress, the implementer's text): "With the armies about 38 hexes apart … the spec's '14-16 hexes' no longer holds" is wrong for the same reason. Needs rework: correct the Progress entry (cavalry 36-40 hexes from the enemy, armies still 14-16 apart), as an appended correction.
8. **LOW** `scripts/unity-bundle.mjs:166`: B4 (drop `?? protocolMismatch(fresh.protocolHash, dtoHash)`) survived; this branch catches a type-only change absent from the bundle's module list. Needs rework: a `checkWritten` test where `written.protocolHash === dtoHash` but `fresh.protocolHash` differs, expecting the `npm run unity:dtos` message. Kills B4.
9. **LOW** `src/engine/hostJson.ts:223`: H11 (`index > length`) and H12 (no `Number.isInteger`) survived; a bad index is still refused because `host.apply(undefined)` throws inside `guarded`, but the guard the plan names ("`index <= length`") is unproven. Needs rework: assert the refusal message contains "no action at index" for -1, `length`, 1.5 and NaN. Kills H11, H12.
10. **LOW** `scripts/unity-tools-lib.mjs:134`: T6 (`env.PATH ?? ''`, dropping `env.Path`) survived; on Windows `{ ...process.env }` carries `Path`, so this is the branch real runs take. Needs rework: a lookup test with `env: { Path: 'C:\\tools\\dotnet' }`. Kills T6.
11. **LOW** `scripts/unity-dtos-lib.mjs:120, 147, 162` (and `:82`, `:117`): G3 (index signature beside properties), G4 (class-name collision), G5 (union-name collision) survived, no fixture; G1 (tuple) and G2 (mapped type) survived because a later guard throws anyway. Needs rework: fixtures for an index signature beside properties and for two different types under one name. Kills G3, G4, G5.
12. **LOW** `docs/runbook.md:293`: says Unity is looked up by "the project's version (`ProjectSettings/ProjectVersion.txt`)"; the code uses the constant `UNITY_VERSION` (`scripts/unity-tools-lib.mjs:11`) and nothing ties the two. Needs rework: a test that `UNITY_VERSION` equals `m_EditorVersion` in `ProjectVersion.txt`, and reword the runbook to name the constant.
13. **LOW** `docs/runbook.md:322`: "The first open writes the rest of `ProjectSettings/` and any `.meta` file the project did not ship; commit those once" is stale since 0659010 committed them. Needs rework: drop or reword it.
14. **LOW** `unity/Heraklios/Assets/Heraklios/Editor/BuildWindows.cs:45`: the doc comment says `Configure()` is "also applied when the project opens"; its only caller is `Build()` (`:24`). Needs rework: fix the comment.
15. **LOW** `scripts/unity-bundle.mjs:105` and `scripts/unity-dtos.mjs:9`: `DTO_FILE` is declared twice (principle 6). Needs rework: export it from `unity-dtos-lib.mjs` and import it in both. (`STAMP_GLOBAL`, duplicated in `hostJson.ts:63` and `unity-bundle.mjs:103`, is guarded by the bundle test and can stay.)
16. **LOW** `unity/Heraklios/Assets/Heraklios/Host/EngineWorker.cs:180-184`: the "main thread made 0" counter cannot become non-zero (`Invoke` is private, reached only from the worker loop; in the batch run the caller is the "Heraklios batch parity" thread). The AC8 thread line always passes; the guarantee is the encapsulation. The scene's discipline (no `legal` per frame; `Update`/`OnGUI` never post on their own) was read in `ShellBoard.cs`/`ShellGui.cs` and holds. Worth a look.
17. **LOW** `EngineWorker.cs:218`: `save` results skip `ErrorOf`, so a `{ok:false}` from `save()` with a question open would come back as a value. The shell never calls `save` today. Worth a look.
18. **LOW** `EngineWorker.cs:201`: `RunParity` builds script source from two formatted integers: safe, but against B10's wording "C# never builds script source from data". Worth a look.
19. **LOW** (pass 1) Divergences recorded in Progress, the owner's to accept: subtask 12 opened the hand-written project with `-projectPath` instead of `-createProject` (B1 "created clean"; `ProjectSettings/` is Unity-written, not copied from the probe; `manifest.json` lists 4 built-in modules, which Non-functional allows; the hand-written `.meta` GUIDs were kept by Unity); the Unity lookup checks the versioned path before `PATH` (reverse of the spec's assumption 8 order); the stamp is prepended rather than `define`d; "one step at a time" in B16 vs multi-hex moves (settled by finding 6's answer). All reasoned in Progress and harmless as far as tested. Worth a look.

### Resolution
Rework round 1 → round 2: findings 1-5 and 7-15 to the implementer; finding 6 applied by the coordinator from the owner's answer; 16-19 are "Worth a look", for the owner's diff read.

### Mutants (pass 4)
Survived (full suite green): H5 `hostJson.ts:188`, H6 `:189`, H8 `:207`, H9 `:211` (`if (true)`, no caching: equivalent), H10 `:220`, H11 `:223` (`>`), H12 `:223` (no `isInteger`), S8 `unity-stamp-lib.mjs:66` (first 12 characters of each hash: contrived), B4 `unity-bundle.mjs:166`, B6 `:135`, D2 `unity-demo-lib.mjs:33`, D3 `:44`, D4 `:50`, D5 `:53`, D6 `:55`, D9 `:82`, T6 `unity-tools-lib.mjs:134`, G1 `unity-dtos-lib.mjs:82`, G2 `:117`, G3 `:120`, G4 `:147`, G5 `:162`.

Expected killed by the rework: H5, H6, H8, H10, H11, H12, B4, B6, D2, D3, D4, D5, D6, D9, T6, G3, G4, G5.

Killed (killing test): P1 `parity.ts:28`, P2 `:31` [parity.test "equals the string built by hand"]; P3 `:24`, P4 `:23` [parity.test "depends on the turn cap and on the seed"]; H1 `hostJson.ts:136` ["turns a refused placement into data"]; H2 `:146`, H3 `:161` ["flattens the board"]; H4 `:170` ["defaults to two seats on edges W and E"]; H7 `:206` ["plays the same game as host.ts"]; H13 `:227` ["refuses a stale listing id"]; H14 `:228` ["plays the same game", unity-demo]; H15 `:213` ["describes every action by its JSON text"]; H16 `:236` ["measures distance"]; H17 `:237` [stamp tests]; H18 `:238` [parity tests]; H19 `:231` ["lists exactly the answers"]; E0 `unity-engine-entry.ts:6` [unity-bundle]; S1-S3 `unity-stamp-lib.mjs:24-25`, S4 `:33`, S5-S7 `:45-49`, S9-S10 `:79-80` [stamp and gitFacts tests]; B1 `unity-bundle.mjs:126`, B2 `:128`, B3 `:139`, B5 `:165`, B7 `:149` [unity-bundle tests]; D1 `unity-demo-lib.mjs:25`, D7 `:74`, D8 `:98` [unity-demo tests]; T1-T5, T7, T8 `unity-tools-lib.mjs` [tools tests]; C1 `eslint.config.js`, C2-C3 `vite.config.ts`, C4 `vitest.config.ts` [unity-exclusion tests]; G6-G10 `unity-dtos-lib.mjs` [dtos and bundle tests].

What covers the C#: no C# unit tests. The .NET parity console (`net11.0`, `LangVersion` 9.0), the Unity player build and its batch `-parity -demo` run, and AC7/AC9 by hand. Not covered: `ShellBoard`/`ShellGui` interaction, `PlayStampHook`, `BuildStampHook`'s stale path, `ShellSceneCreator` on an existing scene.

## Not checked
- Unity editor behaviour (AC12): entering Play, the "engine ready" panel, "Run demo" at visible pace with the 2 s retreat highlight, click-to-move, "Engine working…" swallowing clicks, Play refused on a stale bundle (`PlayStampHook`: does `isPlaying = false` during `ExitingEditMode` stop Play in 6000.6.12f1, and is `node` on the PATH of a Hub-launched editor?), and "Run parity" in the scene.
- A player build with a stale bundle (`BuildStampHook`): `unity:parity` always rebundles first.
- The dev server after Unity has filled `Library/` (live check part B): watcher ignore and dependency scan in a real `npm run dev`; the unit test checks the config only.
- AC9 "rebuilt from an edited engine file with DTOs not regenerated": the protocol-hash refusal (exit 3) and the `--check` stale path were proved, not the full rebuild-then-run sequence.
- A real `npm run unity:setup` NuGet restore: the plugins already present were used; restore and idempotence taken on trust.
- `-createProject` versus the opened project: whether a created project would differ (packages, settings) is not assessed.
- The licence note against ClearScript's `License.txt` beyond its line count (1627); no legal review.
- Whether `e2e/unit-status-markers.spec.ts:186` is flaky: it failed once in the implementer's full run and passed in the reviewer's and the coordinator's.
- The 2026-11-25 Unity 2020.3 reference-assembly compile (superseded by the 6000.6.12f1 batch compile).

## Live check
- owed: rule 1 (the diff touches `vite.config.ts`) and rule 3 (Not checked items 1, 2 and 3: the Unity editor runtime, the stale-bundle refusals, the dev server once `Library/` is populated). The smoke suite cannot stand in: the change is new and not browser code.
- steps, in `C:\Users\eric\src\heraklios-wt\85-unity-shell`, one heavy process at a time:
  - **A. The Unity shell (AC12)**
    1. Close any browser or dev server; run `npm run unity:setup` once.
    2. Unity Hub: Add → `unity/Heraklios`, open with 6000.6.12f1 (`D:\Unity\Editors\6000.6.12f1`), open `Assets/Scenes/Shell.unity`.
    3. Press Play.
    4. Click "Run demo".
    5. Click "New game", click a red unit, click a yellow hex, then "End phase".
    6. Exit Play. Append a comment line to `src/engine/hex.ts` without rebundling, press Play; then remove the line.
    7. Close Unity; `npm run unity:parity`. Optionally, with `HERAKLIOS_UNITY="D:\Unity\Editors\6000.6.12f1\Editor\Unity.exe"` set for that command, `npm run unity:parity -- --unity`.
  - **B. The web game is untouched**
    8. With Unity closed, `npm run dev` (worktree port 5285).
    9. Start a seeded test-mode game from the Menu and move a unit.
    10. Save any file under `unity/` unchanged (for example `unity/THIRD-PARTY.md`).
    11. Stop the server; `git status --short`.
- you should see: (3) no console errors, the panel showing the engine stamp and protocol and "engine ready"; (4) the red light cavalry `p0u4` moving east over about 7 turns, two attacks on `p1u13`, an advance answer, an attack on `p1u2`, then a retreat question with its option hexes in orange for about 2 s, answered to (41,-10), and "demo finished after 51 steps"; (5) destinations in yellow, and during each call "Engine working… <method> <ms>" with clicks doing nothing; (6) Play refused with "Play refused. unity-bundle: engine bundle is stale: … Run: npm run unity:bundle"; (7) `PARITY OK`, and `PARITY OK (Unity player)`; (8) the menu at `/` and the map editor at `/map-editor.html`, no dependency-scan error in the terminal; (9) the unit moves; (10) no page reload; (11) nothing listed. Record `live_checked:` only if all of A and B behave so.

## Verified myself vs. taken on trust
Reviewer (`heraklios-reviewer`, HEAD a6df068; main c58068b is an ancestor):
- `npm run verify` → exit 0; 123 files; 1957 passed, 2 skipped; lint 17 warnings, cap 17 on branch and main.
- `npm run check:intent` → PASS (above).
- `npm run e2e` → exit 0, 81 passed, including `unit-status-markers.spec.ts:186`.
- `npm run unity:parity` → exit 0: `parity seed7: MATCH b9e09c4a94656ad1`, `seed42: MATCH a2efd90add83b61f`, `seed2026: MATCH dd43208123abf930`, `demo: legal calls = state changes + 1 (52 = 51 + 1): OK`, `parity demo: MATCH 1d068e9a7542486d`, `PARITY OK`, `all 109 engine calls on the worker thread (main thread made 0)`, `unity-parity: PARITY OK (.NET)`.
- AC7: reference copied, seed42 `trace[5]` edited and hash recomputed, `npm run unity:parity -- --reference <copy>` → exit 1, `parity seed42: MISMATCH`, `first differing trace index 5`, `PARITY FAILED`. The comparison is on the reference's `hash` field (a payload-only edit would MATCH, by design).
- AC9, protocol side: stamp `protocolHash` set to `0000…` in a copy, `dotnet Parity.dll <copy> <reference> --demo` → exit 3, `REFUSED: engine bundle and C# DTOs disagree (bundle protocol 0000ef27272d, DTOs cf33ef27272d). Run: npm run unity:dtos, then npm run unity:bundle`.
- Stale check: a line appended to `src/engine/hex.ts` → `node scripts/unity-bundle.mjs --check` exit 1 "engine bundle is stale: … sourceHash differs … dirty differs"; to `README.md` → exit 0 "bundle is fresh". Restored by copy.
- `HERAKLIOS_UNITY=… npm run unity:parity -- --unity`, alone → exit 0: player built; the same four MATCH lines, `PARITY OK`, the worker-thread line, `unity-parity: PARITY OK (Unity player)`; 51 demo steps ending `{"kind":"answerRetreat","hex":{"q":41,"r":-10}}`.
- AC10: `git status --short` empty after every run, including the player build.
- AC11 grep: no `JsonUtility` or `Jint`; `V8ScriptEngine` only in `Host/EngineWorker.cs`; no `SerializeObject`/`JsonConvert.Serialize`.
- Numbers: 51 steps ✓; seed 4 at 57 ✓; 109 calls ✓; 70 classes ✓ (64 model + 5 converters + `HostProtocol`); `License.txt` 1627 lines ✓; bundle 244 KB ✓; test counts ✓; "38 hexes apart" ✗ (findings 6, 7).
- All 75 mutants above; `git status --short` empty at the end.

Coordinator, re-run (worktree; HEAD a6df068 plus metadata-only commits 53d98ee, 5c71fb5):
- **Coordinator, re-run:** `npm run verify` → exit 0; 123 files; 1957 passed, 2 skipped (1959). Matches.
- **Coordinator, re-run:** `npm run check:intent` → `type-check: PASS (intent 85, feature)`, `110 file(s), 7029 line(s) changed outside intents/`, exit 0. Matches.
- **Coordinator, re-run:** `npm run e2e` → exit 0, 81 passed (3.1 m), `unit-status-markers.spec.ts:186` ✓. Matches. (A first attempt, run back to back with the mutants, was killed by the machine's low-memory reaper with browser "Target crashed" errors; it says nothing about the code and was rerun alone.)
- **Coordinator, re-run:** the 22 surviving mutants, each backed up, applied by single-occurrence replacement, checked with `git diff --quiet`, targeted tests then the full suite, restored by copy: H5, H6, H8, H9, H10, H11, H12, S8, B4, B6, D2, D3, D4, D5, D6, D9, T6, G1, G2, G3, G4, G5 all SURVIVED (full suite green). Matches. `git status --short` empty, no `.mutbak` left.

Taken on trust: the 2026-11-25 Unity 2020.3 reference-assembly compile; the `unity:setup` NuGet restore from nuget.org and its idempotence; the replacement of the hand-written `Shell.unity` by the Unity-written one as the Progress entry describes (the scene's `m_Script` GUID matches `ShellBoard.cs.meta`, and the player ran the scene).
