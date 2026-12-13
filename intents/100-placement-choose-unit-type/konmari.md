<!-- generated-by: heraklios/konmari@0.1.0 -->
# §100 KonMari record

outcome: kept
base: 919cc1a

## Tidied
- 7948cce — src/engine/deployment.ts, src/engine/placementOrder.ts, src/engine/placementOrder.test.ts, src/scenes/PlacementScene.ts — the two copies of the per-type deployment hex filter (`placementHexesFor` in `placementOrder.ts`, `autoDeploy`'s inline `candidates` filter) are now one: `placementHexesFor` moves beside `legalDeploymentHexes` in `deployment.ts`, and `autoDeploy` calls it. `autoDeploy`'s candidates are the same array in the same order, so its rng draws and placements are unchanged (B12/AC12; `deployment.test.ts` and `host.test.ts` green). `placementOrder.ts` keeps only the type-order functions and drops four imports. The scene and test changes are import lines only. Mutants E12 to E14 still target the same body, and the same tests call it.

## Looked at and left
- The `placementHexesFor (B8)` describe block stays in `placementOrder.test.ts`. Moving it to `deployment.test.ts` would move test cases, which is not a tidy-up's call.
- `PICKER_PAD` and `PICKER_PAD_X` in `placementPickerLayout.ts` are both 8 but mean different things (bottom padding, text inset), so they stay apart.
- `PlacementPicker.contains` recomputes `pickerRect` and doesn't cache it: one call per pointer event, and it reads clearly.
- `PlacementScene.ts` stays at 526 lines (the import edit changed no line count), so its size ceiling is unchanged.

## Proposed refactor intents
- e2e army setup: `e2e/helpers.ts`'s new `buildShipHeavyArmies` repeats the inline setup in `e2e/placement.spec.ts:50-66`, and `placement-earlier-armies.spec.ts` repeats part of it. Folding them would edit existing scenarios, so it is a refactor of the e2e suite, not this tidy-up.
