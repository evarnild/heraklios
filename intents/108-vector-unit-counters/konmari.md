<!-- generated-by: heraklios/konmari@0.1.0 -->
# §108 KonMari record

outcome: kept
base: e241fb1

## Tidied
- 80f26a9 — `tools/counter-trace/pipeline.mjs`, `tools/counter-trace/trace.mjs` — removed dead code: `pipeline.mjs` re-exported `alignAndAverage`, `bilinear`, `cellPoint` and `CELL_TYPES`, which nobody imports from it, and imported them only for that re-export. `buildSheet` wrapped each tile in an arrow that only called the tile.
- 6d3fa23 — `tools/counter-trace/pipeline.mjs`, `tools/counter-trace/trace.mjs` — unified the two copies of the crop-pixel to counter-unit formula (`tracePath`'s `map`, and `finish`'s `toUnits`, which was the same formula with no padding) into `toCounterUnits` in `pipeline.mjs`. `trace.mjs --check` still prints "files on disk match a fresh run".
- a102367 — `src/scenes/MenuScene.ts` — unified the button row: `addCounterStyleSwitch` was a copy of `addLanguageSwitch`'s row (position, colours, hover, click then restart). Both now call `addSwitch`. The "Counters:" label stays in `addCounterStyleSwitch`.
- 5227525 — `src/ui/armyBuilderLayout.ts` — `counterTextureKey` built the Vector spec only to test it for null, then built the same key again. It now reads `spec.key`.
- 3247038 — `tools/counter-trace/outputs.mjs` — `composeSheet`'s tile loop computed each offset with the same formula as the `origin` function it returns. The loop now calls `origin`. `--check` still matches.

## Looked at and left
- `vectorTextureKey` (`counterLayout.ts`) and `markerTextureKey` (`hexRender.ts`) both look up `PLAYER_COLOR_NAMES[playerIndex] ?? 'yellow'`. It is one expression, and a shared helper would add an export to `hexRender.ts` for very little gain.
- `measure.mjs`'s per-pixel `lum` and `grid.mjs`'s `luminance` use the same weights. One works on a pixel triple and the other fills a whole plane. Making `luminance` call `lum` would allocate an array per pixel in the hot loop.
- `eslint.config.js`: the new `no-console` block for `trace.mjs` is a separate block, as the orchestrator's CLI block next to it is. That matches its neighbours.
- `topRowText` is used only by tests. It is the tested statement of the B5 layout, so it stays.
- `devHookCounters.ts` classifies a texture by the `counter-vector-` and `marker-` prefixes that `vectorTextureKey` and `markerTextureKey` produce. It reads keys back, not computes them, and M26 sits on that line, so it was left as is.
- `standardUnits.ts`, `hexRender.ts`, `devHook.ts`, `vectorCounters.ts`, `counterStylePreference.ts` and the i18n entries have no duplication or dead code, and their names match their neighbours'. `devHook.ts` was not shrunk, and no file in `scripts/size-baseline.json` changed.
- The surviving and killed mutants (M17 `standardUnits.ts:32`, M18 `vectorCounters.ts:29`, M26 `devHookCounters.ts:28`, MC1-MC3 `measure.mjs`, MBW `hexRender.ts:6`, MF1 `trace.mjs` `buildSheet`'s `halfMask(r.aligned.mean)`) are on lines these commits did not change. The `buildSheet` tile call that MF1 sits beside lost only its identity wrapper.

## Proposed refactor intents
- none
