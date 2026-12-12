<!-- generated-by: heraklios/intent@0.1.5 -->
# §94 — Vite's config loads without the `configLoader: 'native'` warnings, and under the native loader

**Type:** fix
**Originator:** the owner (2026-12-12), after `npm run preview` in `heraklios-stable` printed a screenful of warnings.
**Source:** a handover note from another session (`handover-92-vite-config-extensions.md`, its suggested id 92 already taken by §92); facts re-checked here on `main` at `cf8eaf2`.

## Problem

`npm run preview`, `npm run dev` and `vite build` all load `vite.config.ts`,
and each one prints a warning once per import:

```
(!) Your Vite config uses features that are unsupported by `configLoader: 'native'`,
which is planned to become the default in a future major version of Vite:
  - import "./server/saveApiPlugin" without a file extension (vite.config.ts:2:31). Add the file extension
  ...
Set `VITE_CONFIG_NATIVE_IGNORE_WARNING=true` to suppress this warning.
```

The servers still start and work (Vite 8.3.4, Node v22.18.0). But the
warning describes a real break: under the native loader the config doesn't
load at all. Run here:

```
npx vite build --configLoader native
failed to load config from C:\Users\eric\src\heraklios\vite.config.ts
Error [ERR_MODULE_NOT_FOUND]: Cannot find module '...\server\saveApiPlugin' imported from ...\vite.config.ts
```

When Vite makes that loader the default, `dev`, `preview`, `build` and so
`verify` and `e2e` all stop working.

Why there are so many: Vite follows everything `vite.config.ts` imports.
The chain is `vite.config.ts` → `server/saveApiPlugin.ts` (the save API, §45)
→ `server/saveApi.ts` → `src/engine/saveGame.ts` → most of the engine. Every
relative import on it is extensionless (`'./saveApi'`), as everywhere in the
codebase (`tsconfig.json:5`, `"moduleResolution": "Bundler"`).

## Outcome

- `npx vite build --configLoader native` succeeds.
- `npm run dev` and `npm run preview` print no `configLoader: 'native'`
  warning.
- `npm run verify` stays green with the same test count and lint warning
  count, `tsc -b` accepts the new import form, and `npm run e2e` passes,
  including the save API on dev and preview (`server/*.test.ts` stay green).
- No behaviour change in the game.

## Constraints

- **The save API's validation stays as §45 built it** (`server/saveApi.ts`
  calls `parseSavedGame` before a write), unless the owner picks option 3
  below.
- **Type stripping.** The native loader runs the `.ts` files through Node's
  type stripping, which refuses syntax TypeScript can't just erase
  (`enum`, `namespace`, parameter properties). The handover's grep found no
  `enum` or `namespace` in non-test `src/` or `server/`. The fix must confirm
  that nothing else non-erasable is on the config's import chain, and keep it
  that way.
- **Fix on `main`** through the normal flow, then sync `heraklios-stable`
  from `main`. Never edit `heraklios-stable` directly.
- **Other branches:** a wide rename collides with every open branch, so
  that cost is part of the scope choice below.
- **Live check:** `vite.config.ts` is touched, so a live check is owed
  (`REVIEW-POLICY.md` → "Live checks", rule 1). The owner runs `npm run
  dev` and `npm run preview`, sees no warning, and saves and loads a game.

## Type-specific questions

### Fix
- **What broke:** expected: the config loads under every loader Vite
  offers, silently. Observed: 78 warnings on every `dev`/`preview`/`build`,
  and `ERR_MODULE_NOT_FOUND` under `--configLoader native`.
- **Since when:** §45 (`1d8e6fd`, "file-backed save store and Vite plugin
  for dev and preview") made `vite.config.ts` import `server/saveApiPlugin`,
  and with it the engine. The warnings themselves appeared with the Vite
  release that added them.
- **Impact:** nothing today beyond the noise. It's a certain break on a
  future Vite major: dev, preview, build, `verify` and `e2e` would all stop.
  It corrupts no game or save.
- **Reproduction:** on `main`, `npx vite build --configLoader native` fails
  as quoted above. `npm run preview` prints the 78 warnings.
- **The test that will fail first:** `npx vite build --configLoader native`
  itself. The plan decides whether it becomes a test (for example a
  `scripts/` check or a vitest case that loads the config with the native
  loader) or a guard: an eslint rule, or a test that requires extensions on
  the config's import chain. Without one, a new extensionless import on the
  chain brings the warning back silently.
- **Scope: option 1, narrow.** Decided 2026-12-12 by the owner, answering `/auto 94`'s stop: "1". The four options as they were put:
  1. **Narrow (the handover's recommendation):** `.ts` extensions only on
     the config's import chain (78 imports, about 19 files), plus
     `"allowImportingTsExtensions": true` in `tsconfig.json` (allowed because
     it already has `"noEmit": true`, `tsconfig.json:13`). Small and
     reviewable. It leaves two import styles in the codebase, so it needs
     the guard above.
  2. **Whole codebase:** about 1069 extensionless relative imports across
     `src/`, `server/`, `e2e/`, `tools/` and the config files, for one
     style. Mechanical but noisy, and it conflicts with every open branch.
  3. **Decouple:** `vite.config.ts` stops pulling in the engine (the save
     API validates without a static import of `src/engine/saveGame.ts`, for
     example through Vite's module runner or a lazy import). This changes
     §45's design, so it is a design decision.
  4. **Suppress only:** `VITE_CONFIG_NATIVE_IGNORE_WARNING=true`. It hides
     the warning but not the break, so it isn't the fix; at most a
     stop-gap.

## Assumptions I made

1. **Fix, not adjustment:** it's a defect (the config fails under a loader
   Vite will make the default), and options 1-3 go well past 5 files or 60
   lines.
2. **`follows_up: 45`:** §45's commit put the engine on the config's import
   chain. The extensionless style predates it, but this defect needs both.
3. **The counts are the handover's** (78 warnings and where they are, about
   1069 imports in total). I re-ran only the reproduction and the version
   check. The plan should recount.
4. **review_tier left empty:** the path table decides (`vite.config.ts`,
   `src/engine/**` and `server/**` are Attested). An added eslint rule
   tightens a rule and doesn't loosen one, so it doesn't raise the tier.
5. **Out of scope:** a fresh `heraklios-stable` clone has no `dist/`, so
   `npm run preview` there needs `npm run build` first. That belongs with
   §92's README work (its "Play from a build" outcome), not here.
