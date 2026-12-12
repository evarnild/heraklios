<!-- generated-by: heraklios/review@0.2.0 -->
# §94 review — Vite's config loads without the configLoader native warnings, and under the native loader

verdict: rework
tier: reviewed
reviewed-commit: 65ecf3e
round: 1
sampled: no
run: auto
live-check: owed

Tier: Reviewed, set by input 1 (paths: `src/data/map.ts` is Reviewed) and
input 2 (`review_tier: reviewed`).

Verdict: rework. One MEDIUM finding (the guard can't see the configLoader
warning) and one LOW finding that the same fix resolves.

## Passes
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

## Type check
```
type-check: PASS (intent 94, fix)
  note:  24 file(s), 230 line(s) changed outside intents/.
```

## Findings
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

## Mutants (full `npx vitest run` each; restored by backup copy)
| Mutant | Target | Result |
| --- | --- | --- |
| M1 | `vite.config.ts:2`, `.ts` dropped | killed by the guard, `ERR_MODULE_NOT_FOUND` |
| M2 | `src/engine/heuristicAgent.ts:3`, `'../data/terrain.ts'` → `'../data/terrain'` | killed by the guard, `ERR_MODULE_NOT_FOUND` |
| M3 | `src/engine/randomAgent.ts:23-29`, parameter property restored | killed by the guard, `ERR_UNSUPPORTED_TYPESCRIPT_SYNTAX` |
| M4 | `tsconfig.json:14`, `allowImportingTsExtensions` removed | killed by `tsc -b --force` (TS5097), so `verify`'s build step fails |
| M5 | `src/map-editor/serialize.ts:18` → `'./terrain'` | killed by `serialize.test.ts` "emits the same import line as the shipped src/data/map.ts" |
| M6 | `src/engine/randomAgent.ts:3`, `'./actions.ts'` → `'./actions'` (type-only) | **survived**; `vite build` prints 1 configLoader warning |

## Not checked
- Main's test count before the change: the "+2 cases" claim is taken from the
  diff, which adds 2 `it` blocks.
- `npm run dev` and `npm run preview` terminal output: warnings were counted
  only through `vite build`, which loads the same config.
- `npm run e2e` not rerun by the reviewer or the coordinator; the implementer
  reports 81 passed.
- A byte-for-byte comparison of the map editor's export with
  `src/data/map.ts`: it needs the live editor (live check step 2).

## Live check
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

## Verified myself vs. taken on trust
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
