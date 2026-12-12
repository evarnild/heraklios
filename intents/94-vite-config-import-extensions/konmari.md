<!-- generated-by: heraklios/konmari@0.1.0 -->
# §94 KonMari record

outcome: nothing to tidy
base: fa42906

## Tidied
- none

## Looked at and left
- `scripts/vite-native-config.test.mjs`: the native and bundle loads already share one `load(loader)` helper in the child script, so there is no duplication between them. The two `run.stdout.split('RESULT:')` calls sit inside the assertions; folding them would touch assertion lines and gain nothing.
- The `spawnSync(process.execPath, ...)` pattern also appears in `scripts/check-intent.test.mjs`, `deliver.test.mjs`, `queue.test.mjs` and `spawn-intent.test.mjs`. Each one runs a different script with its own arguments and environment, so they change for different reasons and are not duplicates.
- `src/engine/randomAgent.ts`: the declared field plus a one-line constructor is the smallest form that is legal under Node's type stripping, and its comment cites §94. Nothing to cut.
- `src/map-editor/serialize.test.ts`'s new header case and the `serialize.ts:18` / `src/data/map.ts:3` pair: the case pins the generator to the shipped file, and those two lines are the only change. Nothing to fold.
- The 73 `.ts` import specifiers, `tsconfig.json` `allowImportingTsExtensions` and `docs/runbook.md` §6 are mechanical or documentation, with nothing dead left behind.

## Proposed refactor intents
- none
