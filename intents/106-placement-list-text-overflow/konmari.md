<!-- generated-by: heraklios/konmari@0.1.0 -->
# §106 KonMari record

outcome: kept
base: 15256dc

## Tidied
- 18b3940 — src/ui/placementPickerLayout.ts, src/ui/placementPickerLayout.test.ts — comment wording only: "x99" became "×99" to match the string the code measures, and the 80.6 pin's comment now says why it is the only guard (at 11 px a line is a multiple of 6.6 px, so none can fall between 80.6 and 84.6). Round 2's review suggested both. No assertion changed.
- a9e5bb4 — src/ui/placementPickerLayout.ts — `PICKER_W - 8` was written twice, in `PICKER_NAME_W` and in `pickerRowRect`'s width. Both compute the row's width from the same input, so they are now one module-private `PICKER_ROW_W`. The value is unchanged, the 80.6 pin still holds, and mutants M05/M06 are still killed by that pin and by the independent count-clearance test.

## Looked at and left
- `wrapToWidth` works out `chunk` and then `spaced` from the same `raw.endsWith(' ')`. Reordering would only be cosmetic and would touch lines the round-2 mutants (M11, M16) cover, so it stays.
- `panel.left + 4` in `pickerRowRect` is the same 4 px inset that `PICKER_ROW_W` subtracts twice. It is §100 code, not added or changed by this intent, and it does not compute a width, so it stays.
- `PICKER_PAD` and `PICKER_PAD_X` are both 8 but have different reasons to change (the panel's bottom padding and the text inset), so they stay separate.
- The test computes the count's left edge with its own `textWidth('×99', 13)`. That repeats `PICKER_NAME_W`'s terms on purpose: it is the independent check that round 1 asked for.
- Other Phaser texts (`BoardScene`, `rulesPanel`, `logPanel`…) use Phaser's `wordWrap`. That is a different mechanism with its own widths and does not duplicate `wrapToWidth`.

## Proposed refactor intents
- none
