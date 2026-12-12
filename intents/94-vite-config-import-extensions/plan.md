<!-- generated-by: heraklios/build-plan@0.2.0 -->
# §94 plan — Vite's config loads without the configLoader native warnings, and under the native loader

Intent: [intent.md](intent.md). Scope: option 1, narrow (the owner, 2026-12-12: "1").

## Goal

`vite.config.ts` and everything it imports must load under Vite's native config
loader, which Node runs with type stripping. To get there: give every relative
import on the config's import chain an explicit `.ts` extension, let `tsc`
accept that, and make the one parameter property on the chain plain erasable
TypeScript. Then pin it with a test that loads the config the native way, so a
new extensionless import on the chain fails `npm run verify`. The rest of the
codebase keeps its extensionless imports.

## Risks

- **A partial chain.** The native loader resolves imports as Node does, so one
  missed extension still fails the load. The guard test is the measure, not
  the warning count: it loads the real chain.
- **Type stripping refuses non-erasable syntax.** `src/engine/randomAgent.ts:23`
  has a parameter property (`constructor(private readonly rng …)`). Others may
  surface once the chain resolves further. The guard catches them, because a
  refused file fails the load.
- **`src/data/map.ts` is generated.** Its import line comes from
  `src/map-editor/serialize.ts:18`. Editing `map.ts` alone would make the next
  editor export revert it, and review pass 9 forbids a hand-edited `map.ts`.
  Both must change together, and the editor's output must equal `map.ts`.
- **Tier.** `src/data/map.ts` is Reviewed by path (`REVIEW-POLICY.md`), so the
  owner reads the diff.
- **A test that passes whatever the code does.** The guard runs the load in a
  child Node process, because vitest's own module loader would otherwise
  resolve extensionless imports for it. It must fail on `main` today. Confirm
  that before the fix (failing first).
- **Behaviour.** `RandomAgent`'s rng field must behave identically. The fuzz
  harness's seeded traces are pinned by tests and would show any drift.
- **The lint cap** (`package.json:12`, `--max-warnings 17`) must not rise.
- **Line citations rot:** re-read before launch.

## Verified against the codebase

Re-read on `main` at `7fb669a`.

- `vite.config.ts:2` — `import { saveApiPlugin } from './server/saveApiPlugin';`, the chain's root.
- `npx vite build` (Vite 8.3.4, Node v22.18.0) prints 78 `configLoader: 'native'` warnings across 19 files:
  `src/engine/heuristicAgent.ts` 13, `movement.ts` 10, `actions.ts` 9, `navalMovement.ts` 8, `combat.ts` 7,
  `randomAgent.ts` 5, `combatOdds.ts` 4, `turnManager.ts` 3, `swapScoring.ts` 3, `saveGame.ts` 3, `state.ts` 2,
  `seatControl.ts` 2, `score.ts` 2, `hex.ts` 1; `server/saveApiPlugin.ts` 2, `server/saveApi.ts` 1,
  `server/fileSaveFs.ts` 1; `src/data/map.ts` 1; `vite.config.ts` 1.
- `node -e "import('vite').then(v => v.loadConfigFromFile({command:'build',mode:'production'}, 'vite.config.ts', process.cwd(), 'silent', undefined, 'native'))"` → `ERR_MODULE_NOT_FOUND`: the reproduction, runnable without a build.
- `node_modules/vite/dist/node/index.d.ts:3854` — `loadConfigFromFile(configEnv, configFile?, configRoot?, logLevel?, customLogger?, configLoader?: "bundle" | "runner" | "native")`.
- `process.features.typescript` → `strip` on v22.18.0: Node strips types natively.
- `tsconfig.json:5` `"moduleResolution": "Bundler"`, `:13` `"noEmit": true` (so `allowImportingTsExtensions` is allowed), `:17` `include` has `src`, `server`, `vite.config.ts`.
- `src/engine/randomAgent.ts:23` — `constructor(private readonly rng: () => number = Math.random) {}`; used at `:31` and `:91` as `this.rng()`.
- `src/map-editor/serialize.ts:18` — `lines.push("import type { TerrainType } from './terrain';");`
- `src/data/map.ts:3` — `import type { TerrainType } from './terrain';`, the same line.
- `src/map-editor/serialize.test.ts:3` imports `toMapTsSource`; no test compares its output's import line with `map.ts`.
- `vitest.config.ts:13` — `include` has `scripts/**/*.test.mjs`.
- `package.json:12` — `"lint": "eslint . --max-warnings 17"`.

## Where this goes

- **Modules touched:** the 19 files above (import specifiers only, plus the
  `RandomAgent` constructor); `tsconfig.json` (one option);
  `src/map-editor/serialize.ts` (one emitted line) and its test.
- **New modules:** `scripts/vite-native-config.test.mjs`. Its one job: load
  `vite.config.ts` through Vite's native loader in a child process and fail
  on any error or `configLoader` warning.
- **Why there:** tooling checks live in `scripts/` (principle 4: the game
  never imports tooling). The import edits change no layer or dependency
  direction (principles 1-3 unchanged). The test drives Vite as a black box,
  so it holds no rule.
- **Budget lines:** none. No file over 500 lines grows (`heuristicAgent.ts`
  and `movement.ts` change only in specifiers, so their line counts stay).

## Subtasks

1. **Failing first.** Add `scripts/vite-native-config.test.mjs`. It spawns
   `node` with a short inline module that calls Vite's `loadConfigFromFile`
   with `'native'` on the repo's `vite.config.ts`, using a custom logger that
   records every warning. It asserts exit 0, a loaded config, and no warning
   mentioning `configLoader`. Run it on the unchanged tree and see it fail
   with `ERR_MODULE_NOT_FOUND`. Commit with the test marked `it.fails`, or
   commit it together with subtask 2 if a red commit would break `verify`'s
   "each subtask green" rule. Record which one in Progress.
2. **`tsconfig.json`:** add `"allowImportingTsExtensions": true`. No other
   option changes.
3. **The chain's imports.** Add `.ts` to every relative specifier on the
   chain, file by file, starting from `vite.config.ts` and following imports
   until the guard passes. That includes `import type` lines, which Vite also
   warns about. Change no other part of these files.
4. **`RandomAgent`:** replace the parameter property with a declared
   `private readonly rng: () => number;` field, assigned in the constructor
   from the same default. Behaviour is identical.
5. **`map.ts` and its generator, together:** `serialize.ts:18` emits
   `'./terrain.ts'`, and `src/data/map.ts:3` gets the identical line.
   `serialize.test.ts` gains a case: the generated source's import line equals
   `map.ts`'s. A sharper check: the editor's output for the shipped grid
   equals `map.ts` byte for byte. Use it if the test can build that grid
   cheaply; otherwise compare the header lines, and say which in Progress.
6. **Confirm:** `npx vite build` prints no `configLoader` warning (count 0),
   and `npx vite build --configLoader native` succeeds. Note both outputs in
   Progress.
7. **Docs:** one line in `docs/runbook.md` (or the README's "For developers"
   if §92 has merged), saying that files on `vite.config.ts`'s import chain
   use `.ts` import extensions and why. Name the guard test. Nothing else.

## Tests

- **Failing first:** `scripts/vite-native-config.test.mjs` fails on `main`
  (`ERR_MODULE_NOT_FOUND`) and passes after subtasks 2-5.
- **Per behavioural line:**
  - Removing the `.ts` from any one chain import (for example
    `vite.config.ts:2`): the guard fails.
  - Restoring the parameter property in `randomAgent.ts`: the guard fails,
    because type stripping refuses it.
  - `allowImportingTsExtensions` removed: `tsc -b` in `verify` fails.
  - `serialize.ts:18` reverted to `'./terrain'`: the new `serialize.test.ts`
    case fails.
  - `RandomAgent` behaviour: `randomAgent.test.ts` and the fuzz harness's
    pinned seeded traces stay green unchanged.
- **The harness check:** the guard must actually load the config. Assert
  that the loaded config has `plugins` containing the save API plugin's name,
  so an empty or wrong file can't pass.

## Validation

- `npm run verify` green, the lint warning count unchanged at 17, and the
  test count up only by the new cases.
- `npm run check:intent` PASS. It is a fix, so it needs a test file changed,
  which subtasks 1 and 5 provide.
- `npm run e2e` is not called for by the paths (no `src/scenes`, `src/ui`,
  `src/main.ts`, `e2e/`). Run it anyway as smoke, since the dev server's
  config load changes. Report the result.
- **Live check (owed: `vite.config.ts` and `src/map-editor/**` are touched,
  rule 1).** In the worktree (dev port 5294):
  1. `npm run dev -- --port 5294 --strictPort --host 127.0.0.1`. The terminal
     shows no "configLoader: 'native'" warning. Open
     `http://127.0.0.1:5294/`: the Menu shows. Start a test-mode game, save to
     a slot, load it back.
  2. Open `http://127.0.0.1:5294/map-editor.html`: the editor draws the map.
     Export `map.ts` and compare it with `src/data/map.ts`: they are
     identical, or differ only in the timestamp if the editor writes one.
  3. Stop the dev server. Run `npm run build`, then `npm run preview`: no
     `configLoader` warning; the game loads at the printed address.
  4. Stop the preview. Run `npx vite build --configLoader native`: it
     succeeds.

## Assumptions I made

1. **The guard is a test, not an eslint rule.** The test loads the real chain
   the way the native loader does, so it covers extensions and non-erasable
   syntax at once, with no rule to keep in step with the chain's file list.
   The intent left the form to the plan.
2. **`erasableSyntaxOnly` is not used:** it would apply to the whole
   codebase, not the chain, which is option 2's scope.
3. **`import type` lines get extensions too:** Vite warns about them, and the
   intent's outcome is zero warnings.
4. **review_tier: reviewed,** because `src/data/map.ts` is Reviewed by path.
5. **No `blocked_by`.** §92 and §95 also touch `vite.config.ts` or docs
   near it; whichever merges later rebases (§95 edits the `build` block, this
   edits line 2).

## Progress

<!-- The implementer appends here, one entry per phase: date, commits, what
shipped, test counts, anything that diverged from the plan. Nothing above
this line is the implementer's to edit. -->

### 2026-12-12 — subtasks 1-7 (implementer)

Commit `4e1cb63`. Shipped: `scripts/vite-native-config.test.mjs` (child-process `loadConfigFromFile(..., 'native')`; asserts exit 0, loaded config, no `configLoader` warning, plugin `heraklios-save-api` present); `allowImportingTsExtensions` in `tsconfig.json`; `.ts` on the 78 chain imports in 19 files; `RandomAgent` declared field; `serialize.ts:18` and `map.ts:3` both `'./terrain.ts'`, with a `serialize.test.ts` case; a runbook section 6.

- Failing first: confirmed on the unchanged tree (`ERR_MODULE_NOT_FOUND` for `server/saveApiPlugin`). Committed together with the fix, since a red commit would break verify.
- Divergence: subtask 5 compares the import line of the generated source with `map.ts`'s, not the whole file byte for byte (no cheap shipped grid).
- Divergence: my import-rewriting script also touched `src/engine/agent.ts` and `army.ts`, which are off the loaded chain (type-only / not reached). I reverted both, so only the 19 listed files changed.
- `npm run verify`: green, 124 files, 1970 passed, 2 skipped (was +2 cases: guard and serialize), lint 17 warnings, no timeouts. `npx vite build`: 0 `configLoader` warnings. `npx vite build --configLoader native`: succeeds (only chunk-size warnings).
- Live check still owed (plan's Validation).

### 2026-12-12 — round 1 rework (implementer)

Fixed review findings 1 and 2. `scripts/vite-native-config.test.mjs` now also loads the config with `loadConfigFromFile(..., 'bundle')` using the same recording logger, and asserts no recorded warning contains `configLoader` (the native load stays for `ERR_MODULE_NOT_FOUND` and non-erasable syntax). `docs/runbook.md` section 6 now says type-only imports are caught too.

- Mutants (backup copy, restored by copy): M6 (`randomAgent.ts:3` `'./actions.ts'` to `'./actions'`) now killed by the guard (it survived before; the guard fails, so the full suite fails). M1 (`vite.config.ts:2` without `.ts`) killed; M2 (parameter property restored) killed; M3 (`serialize.ts:18` without `.ts`) killed by `serialize.test.ts`. Ran the mutants against the guard and serialize test files, not the full suite each time.
- `npm run verify`: green on the second run, 124 files, 1970 passed, 2 skipped, lint 17. A first run, which I cut short with my own `timeout`, killed a vitest worker (exit 143, `deliver.test.mjs`); not a failure of the code.
