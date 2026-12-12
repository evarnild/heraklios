<!-- generated-by: heraklios/review@0.2.0 -->
# §94 review — Vite's config loads without the configLoader native warnings, and under the native loader

verdict: escalate
tier: reviewed
reviewed-commit: 8e89c0f
round: 2
sampled: no
run: auto
live-check: owed

Tier: Reviewed, set by input 1 (paths: `src/data/map.ts` is Reviewed) and
input 2 (`review_tier: reviewed`).

Verdict: escalate. Both round 1 findings are fixed (rework `08f08d4`). No new
finding. The owner reads the diff, chiefly `src/data/map.ts:3` and
`src/map-editor/serialize.ts:18`.

Merge with main: `git merge-tree --write-tree main HEAD` exits 0. The
branch's `vite.config.ts:2` sits beside §95's `chunkSizeWarningLimit: 1600`.
Since the merge base `ec9d2c5`, main has touched no file on the config's
import chain.

## Passes
| # | Pass | Result |
| --- | --- | --- |
| 1 | Intent and plan match | pass. Checked by script: the 74 changed lines outside `randomAgent.ts` and `serialize.test.ts` differ only by an added `.ts` on a relative specifier (73 imports plus the `serialize.ts:18` emitted line). `randomAgent.ts` has 5 specifier edits and the declared-field constructor. Rework `08f08d4` touches only the guard, `docs/runbook.md` §6 and plan.md Progress |
| 2 | Type check | FAIL, and its only error is the owed live check: the owner's gate, not rework (below) |
| 3 | Rulebook fidelity | not run: tooling and import specifiers only |
| 4 | Tests prove the rule | pass. All 9 mutants are killed (below), including M6, which survived in round 1 |
| 5 | Boundary and conventions | pass. No `GameState` or save change; `RandomAgent` behaves the same (pinned traces green) |
| 6 | Numbers in prose | pass. Progress counts match the runs |
| 7 | Documentation | pass. `docs/runbook.md:334-343` is now accurate: type-only imports trip the guard (M6-M8) |
| 8 | Guardrails and hygiene | pass. Lint 17, cap 17; the bundle load leaves no temp files |
| 9 | Repository footguns | pass. `map.ts` changes at line 3 only; `serialize.ts:18` emits the identical line, tied by `serialize.test.ts` (M5) |
| 10 | Architecture | pass. The guard lives in `scripts/`; no layer change |

## Type check
```
type-check: FAIL (intent 94, fix)
  error: A live check is owed and not recorded. Do the steps in intents/94-vite-config-import-extensions/review.md → ## Live check, then set live_checked: <date> in intents/94-vite-config-import-extensions/metadata.yml.
  note:  24 file(s), 237 line(s) changed outside intents/.
```
That error is the owner's to clear (`/review` step 1's one exception).

## Findings
None. Worth a look (not a finding): `scripts/vite-native-config.test.mjs:39`
matches `/ERR_|Error|configLoader/` on stderr, which is broad. An unrelated
"Error" word from a future Vite would fail the guard loudly, not silently.

## Mutants (full `npx vitest run` each, except M4; restored by backup copy)
| Mutant | Target | Result |
| --- | --- | --- |
| M1 | `vite.config.ts:2`, `.ts` dropped | killed by the guard `:39` (ERR_MODULE_NOT_FOUND) |
| M2 | `src/engine/heuristicAgent.ts:3` → `'../data/terrain'` | killed by the guard `:39` |
| M3 | `src/engine/randomAgent.ts:23-29`, parameter property restored | killed by the guard |
| M4 | `tsconfig.json:14`, `allowImportingTsExtensions` removed | killed by `tsc -b --force` (TS5097) |
| M5 | `src/map-editor/serialize.ts:18` → `'./terrain'` | killed by `serialize.test.ts` "emits the same import line as the shipped src/data/map.ts" |
| M6 | `src/engine/randomAgent.ts:3` → `'./actions'` (type-only) | **killed** by the guard `:43` (survived in round 1); warning `import "./actions" without a file extension (src/engine/randomAgent.ts:3:29)` |
| M7 | `src/engine/hex.ts:1` → `'../data/map'` (type-only) | killed by the guard `:43` |
| M8 | `src/engine/score.ts:1` → `'./state'` (type-only) | killed by the guard `:43` |
| M9 | `server/fileSaveFs.ts:8` → `'./saveApi'` (value import with inline `type`) | killed by the guard `:39` |

## Not checked
- `npm run e2e` not rerun: the change since round 1 is a test and a doc
  (implementer's earlier run, 81 passed, on trust).
- The `npm run dev` / `npm run preview` terminal output: warnings were
  measured only through the guard's bundle load.
- A byte-for-byte comparison of the map editor's export with
  `src/data/map.ts`: it needs the live editor (live check step 2).
- `npx vite build --configLoader native` not run this round: the guard's
  native load uses the same loader.
- The guard on the merged tree (main + branch): only checked that the merge
  is conflict-free and that main changed no chain file.

## Live check
- owed: rule 1 (`vite.config.ts`, `src/map-editor/serialize.ts`), plus the
  dev/preview output and the editor export from Not checked.
- steps, in `C:\Users\eric\src\heraklios-wt\94-vite-config-import-extensions`:
  1. `npm run dev -- --port 5294 --strictPort --host 127.0.0.1`. Open
     `http://127.0.0.1:5294/`, start a test-mode game from the Menu, save to
     a slot, and load it back.
  2. Open `http://127.0.0.1:5294/map-editor.html`, export `map.ts`, and
     compare it with `src/data/map.ts` (`git diff --no-index <export>
     src/data/map.ts`).
  3. Stop the dev server. `npm run build`, then `npm run preview`; open the
     printed address.
  4. Stop the preview. `npx vite build --configLoader native`.
- you should see: in steps 1 and 3, no "configLoader: 'native'" line, the
  Menu draws, and the save loads back as saved. In step 2 the editor draws
  the map, and its export matches `src/data/map.ts`, including line 3
  `import type { TerrainType } from './terrain.ts';`. Step 4 ends "built
  in", with no "failed to load config".

## Verified myself vs. taken on trust
Reviewer (`heraklios-reviewer`, worktree, HEAD 8e89c0f):
- `npm run verify` → exit 0; lint `✖ 17 problems (0 errors, 17 warnings)`;
  `Test Files 124 passed (124)`, `Tests 1970 passed | 2 skipped (1972)`.
- `npm run check:intent` → FAIL, only the owed live check.
- `git merge-tree --write-tree main HEAD` → exit 0.
- M1-M9 as listed, the failing assertion line read from each log.
- The diff is specifier-only (by script); no `enum`, `namespace` or
  parameter property on the chain. `git status --short` was empty at the end.

Coordinator, re-run (worktree, HEAD 8e89c0f):
- **Coordinator, re-run:** `npm run verify` → exit 0; lint `✖ 17 problems (0 errors, 17 warnings)`; `Test Files 124 passed (124)`; `Tests 1970 passed | 2 skipped (1972)`. Matches.
- **Coordinator, re-run:** `npm run check:intent` → `type-check: FAIL (intent 94, fix)`, only "A live check is owed and not recorded", `24 file(s), 237 line(s) changed outside intents/`. Matches.
- **Coordinator, re-run:** M6 (`randomAgent.ts:3` → `'./actions'`): full `npx vitest run` → `1 failed | 1969 passed | 2 skipped`, the failure `scripts/vite-native-config.test.mjs` "loads with no error, no configLoader warning, and the save API plugin". Killed, as the rework claims. Restored by copy; `git status --short` clean.

Taken on trust: e2e (81 passed, the implementer's run); the guard failing
first on main (confirmed by round 1's reviewer).

# Round 1 (history)

- verdict: rework
- tier: reviewed
- reviewed-commit: 65ecf3e
- round: 1
- sampled: no
- run: auto
- live-check: owed

Tier: Reviewed, set by input 1 (paths: `src/data/map.ts` is Reviewed) and
input 2 (`review_tier: reviewed`).

Verdict: rework. One MEDIUM finding (the guard can't see the configLoader
warning) and one LOW finding that the same fix resolves.

### Passes
| # | Pass | Result |
| --- | --- | --- |
| 1 | Intent and plan match | pass. `git diff main...HEAD --name-only`: the 19 chain files, `tsconfig.json`, `serialize.ts` and its test, the guard test, `docs/runbook.md`, plus the intent's `metadata.yml` and `plan.md` Progress. Checked by script: 78 of 78 removed import lines differ from their replacements only by the added `.ts`. The one other code change is the `RandomAgent` constructor. `agent.ts` and `army.ts` have no diff |
| 2 | Type check | pass (below) |
| 3 | Rulebook fidelity | not run: tooling and import specifiers only |
| 4 | Tests prove the rule | findings (1): mutant M6 survives |
| 5 | Boundary and conventions | pass. `RandomAgent` behaviour unchanged: `randomAgent.test.ts` and the pinned traces (`fuzzHarness.test.ts`, `harnessPinned.test.ts`) are green; no `GameState` or save change |
| 6 | Numbers in prose | pass |
| 7 | Documentation | findings (1) |
| 8 | Guardrails and hygiene | pass. Lint 17 warnings, cap 17 |
| 9 | Repository footguns | pass. `map.ts` changed at line 3 only; `serialize.ts:18` emits the same line; the new test ties them (M5) |
| 10 | Architecture | pass. The test lives in `scripts/` (principle 4); no layer change |

### Type check
```
type-check: PASS (intent 94, fix)
  note:  24 file(s), 230 line(s) changed outside intents/.
```

### Findings (both fixed in 08f08d4; round 2 confirms, M6 now killed)
- **MEDIUM** `scripts/vite-native-config.test.mjs:21,38`: the guard can't
  see the `configLoader` warning, so an extensionless `import type` on the
  chain survives.
  - Vite emits that warning only from the bundle loader: the
    `vite:native-config-compat-check` plugin is registered in
    `bundleConfigFile` (`node_modules/vite/dist/node/chunks/node.js:38011`).
    The guard loads with `'native'` only, so its `warnings` array can never
    hold a `configLoader` entry, and the assertion at :38 can never fail.
  - Node's type stripping drops `import type` lines, so an extensionless one
    doesn't break the native load either.
  - Mutant M6 (`src/engine/randomAgent.ts:3` back to `'./actions'`) passes
    the full suite, while `npx vite build` prints 1 warning. That misses the
    intent's outcome ("no configLoader warning") and the plan's guard
    contract ("fail on any error or `configLoader` warning").
  - Needs rework: in the child script, also call `loadConfigFromFile(...,
    'bundle')` with the same recording logger (keep
    `VITE_CONFIG_NATIVE_IGNORE_WARNING` empty), and assert that no recorded
    warning contains `configLoader`. Keep the native load for
    `ERR_MODULE_NOT_FOUND` and non-erasable syntax. The rework must kill M6.
- **LOW** `docs/runbook.md:341-342`: "fails on a missed extension; a new
  extensionless import on the chain trips it" isn't true today for
  `import type` lines. Needs rework: the fix above makes it true; check the
  wording after it.

### Mutants (full `npx vitest run` each; restored by backup copy)
| Mutant | Target | Result |
| --- | --- | --- |
| M1 | `vite.config.ts:2`, `.ts` dropped | killed by the guard, `ERR_MODULE_NOT_FOUND` |
| M2 | `src/engine/heuristicAgent.ts:3`, `'../data/terrain.ts'` → `'../data/terrain'` | killed by the guard, `ERR_MODULE_NOT_FOUND` |
| M3 | `src/engine/randomAgent.ts:23-29`, parameter property restored | killed by the guard, `ERR_UNSUPPORTED_TYPESCRIPT_SYNTAX` |
| M4 | `tsconfig.json:14`, `allowImportingTsExtensions` removed | killed by `tsc -b --force` (TS5097), so `verify`'s build step fails |
| M5 | `src/map-editor/serialize.ts:18` → `'./terrain'` | killed by `serialize.test.ts` "emits the same import line as the shipped src/data/map.ts" |
| M6 | `src/engine/randomAgent.ts:3`, `'./actions.ts'` → `'./actions'` (type-only) | **survived**; `vite build` prints 1 configLoader warning |

### Not checked
- Main's test count before the change: the "+2 cases" claim is taken from the
  diff, which adds 2 `it` blocks.
- `npm run dev` and `npm run preview` terminal output: warnings were counted
  only through `vite build`, which loads the same config.
- `npm run e2e` not rerun by the reviewer or the coordinator; the implementer
  reports 81 passed.
- A byte-for-byte comparison of the map editor's export with
  `src/data/map.ts`: it needs the live editor (live check step 2).

### Live check
- owed: rule 1 (`vite.config.ts`, `src/map-editor/serialize.ts`), and the
  dev/preview warnings and the editor export from Not checked. It is taken
  after the rework.
- steps, in `C:\Users\eric\src\heraklios-wt\94-vite-config-import-extensions`:
  1. `npm run dev -- --port 5294 --strictPort --host 127.0.0.1`. Open
     `http://127.0.0.1:5294/`, start a test-mode game from the Menu, save to
     a slot, and load it back.
  2. Open `http://127.0.0.1:5294/map-editor.html`, export `map.ts`, and
     compare it with `src/data/map.ts` (for example `git diff --no-index`).
  3. Stop the dev server. Run `npm run build`, then `npm run preview`, and
     open the printed address.
  4. Stop the preview. Run `npx vite build --configLoader native`.
- you should see: in steps 1 and 3, no "configLoader: 'native'" line, the
  Menu draws, and save/load round-trips. In step 2 the editor draws the map,
  and its export matches `src/data/map.ts`, including line 3
  `import type { TerrainType } from './terrain.ts';`. Step 4 ends "built
  in" with only the chunk-size notice.

### Verified myself vs. taken on trust
Reviewer (`heraklios-reviewer`, worktree, HEAD 65ecf3e):
- `npm run verify` → exit 0; lint 17 warnings; `124 passed (124)` files,
  `1970 passed | 2 skipped (1972)`.
- `npm run check:intent` → PASS.
- `npx vite build` (outDir in the scratchpad): 0 configLoader lines.
  `npx vite build --configLoader native`: exit 0, "built in 852ms".
- The guard's child script on `main` at b699547 → `ERR_MODULE_NOT_FOUND`
  for `server/saveApiPlugin`: it fails first, as the plan requires.
- Import changes checked by script as specifier-only; no other parameter
  property, `enum` or `namespace` on the chain.
- M1-M6 as listed. The fuzz soak timed out once during M6 under load, then
  passed alone (27 of 27). `git status --short` was clean.

Coordinator, re-run (worktree, HEAD 65ecf3e):
- **Coordinator, re-run:** `npm run verify` → exit 0; lint `✖ 17 problems (0 errors, 17 warnings)`; `Test Files 124 passed (124)`; `Tests 1970 passed | 2 skipped (1972)`. Matches.
- **Coordinator, re-run:** `npm run check:intent` → `type-check: PASS (intent 94, fix)`, `24 file(s), 230 line(s) changed outside intents/`. Matches.
- **Coordinator, re-run:** M6 (`randomAgent.ts:3` → `'./actions'`): full `npx vitest run` → `124 passed (124)`, `1970 passed | 2 skipped` (survived); `npx vite build` → 1 "without a file extension" warning. Restored by copy, `git status --short` clean. Matches.

Taken on trust: e2e (81 passed, the implementer's run).

## KonMari check
- outcome: nothing to tidy (`konmari.md`, record commit `78c51e7`, base `fa42906`). No tidy-up commit was made.
- **Coordinator, re-run:** `git log fa42906..HEAD` → only `78c51e7`; `git diff --stat fa42906..HEAD` → `konmari.md` only. No code changed, so the round 2 verify, lint and mutant results above stand unchanged: no test, warning or mutant to re-check, and no size ceiling touched.
- Reviewer's read of the KonMari commits: not delegated, since there are no tidy-up commits to read.
