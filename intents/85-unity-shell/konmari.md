<!-- generated-by: heraklios/konmari@0.1.0 -->
# §85 KonMari record

outcome: kept
base: c0c44d6

## Tidied
- eeb074b — src/engine/hostJson.ts — removed the local `pair()` key parser; `flattenBoard` uses `hex.ts`'s `parseHexKey`, which parses a hex key the same way (principle 6). Same output.
- 0533ccd — scripts/unity-demo-lib.mjs — removed `const unit = leader;` in `bestCavalryStep`, a one-use alias; reads `leader.position` directly. Same demo.

## Looked at and left
- `STAMP_GLOBAL` is declared in both `src/engine/hostJson.ts` and `scripts/unity-bundle.mjs`. The `.mjs` script cannot import the `.ts` module without a loader, so it stays duplicated. The bundle tests run the stamped bundle through `hostJson.stamp()`, so the two values cannot drift apart without a test failing.
- `unity-parity.mjs`'s `ENGINE_DIR` repeats `unity-bundle.mjs`'s `OUT_DIR`, and `unity-reference.vitest.mjs` repeats the same path. Importing `unity-bundle.mjs` for a constant would load Vite into the parity CLI and the reference run, so they are left as they are.
- `ROOT` and the `env` for dotnet are set up the same way in `unity-setup.mjs`, `unity-parity.mjs` and `unity-bundle.mjs`. These are small CLI preambles, each with its own reason to change.
- The `newGame` failure check is repeated in `playSeed` and `replayDemo` in `unity-demo-lib.mjs`. It is two lines and reads clearly at each site.
- `checkWritten` in `unity-bundle.mjs` stores the result in a variable before returning it. That is cosmetic, and the round-2 mutants (B4, B6) sit on those lines, so I left it.
- The C# tree under `unity/` has no test in verify, so I left it alone on purpose. Open review findings 16-18 (`EngineWorker.cs`) are for the owner's diff read, not a tidy-up.

## Proposed refactor intents
- none
