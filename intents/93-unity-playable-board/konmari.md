<!-- generated-by: heraklios/konmari@0.1.0 -->
# §93 KonMari record

outcome: kept
base: 01b44b7

## Tidied
- 6dc00b8 — `src/engine/rng.ts`, `src/engine/hostSetup.ts`, `src/engine/turnManager.ts`, `src/engine/randomAgent.ts` — `hostSetup.ts`'s `drawConfig` held a third copy of the Fisher-Yates loop already in `turnManager.ts`'s `shuffleSeatOrder` and `RandomAgent.chooseExchangeSacrifice` (same array, same rng draws in the same order). All three now call one `shuffled(items, rng)` in `rng.ts`; `shuffleSeatOrder` keeps its signature and `Math.random` default. Mutant M14 ("shuffle only the first two") now sits in `rng.ts`'s `shuffled`.
- bcb9f21 — `src/engine/state.ts`, `src/engine/combatGroup.ts`, `src/engine/hostJson.ts`, `src/engine/actionCue.ts` — `checkAttackGroup`'s local `find` and `hostJson.ts`'s helper both repeated `actionCue.ts`'s private `unitById` (the living unit with an id). They are now one `livingUnitById` in `state.ts`, beside `livingUnits`. `hostJson.ts`'s helper is renamed from `livingUnits` to `requireLivingUnits`, because the old name clashed with `state.ts`'s `livingUnits`, which does something else. Mutant M18 ("lookup without `!destroyed`") now sits in `state.ts`'s `livingUnitById`. I re-applied it there and "unknownUnit (absent and destroyed)" still kills it.
- 71a475f — `src/engine/hostJson.ts` — the "game changed" pair `revision += 1; listing = null;` was written out three times in `createHostJson` (`replace`, `applyLegal`, `applyLandAttack`). It is now one `changed()` closure. Mutants M10 and M11 now target the `if (result.applied) changed();` line.

## Looked at and left
- `hostSetup.ts`'s `MAX_ATTEMPTS` is declared below `setupConfig`, which uses it. This is legal and only a matter of order, so I did not move it.
- `saveSummary.ts` and `ui/i18n/format.ts`'s `describeSlot` overlap. The plan (assumption 11) records this, and B19 allows no `src/ui` change.
- `hostJson.ts`'s `describeSaveText` and `landAttackText` each build their own `HostError`. Each has its own message and fields, and the shared code would be two lines.
- `BoardScene.ts`'s one-line change is already the reuse of `eligibleDefenders`.
- The Host C# (`ConfigEdit.cs`, `SaveSlots.cs`, `JsonHelper.StringArray`, `EngineWorker.cs`'s new cases) has no duplicates and nothing dead. I left the `Shell/` C# alone because nothing on this machine compiles it.
- `scripts/unity-dtos-lib.mjs` only adds roots and int properties, in the same pattern as its neighbours.

## Proposed refactor intents
- none
