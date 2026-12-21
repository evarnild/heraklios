<!-- generated-by: heraklios/konmari@0.1.0 -->
# §119 KonMari record

outcome: kept
base: 489befa

## Tidied
- ab6dbe5 — README.md — rewrapped the charge paragraph's 103-character last line into two lines matching its neighbours (review finding 1, LOW); text unchanged

## Looked at and left
- `clearCharges` vs the charge clear in `resetMovementForActivePlayer`: not the same computation. The reset loop skips destroyed units and refills `movementLeft` in the same pass; routing it through `clearCharges` would also clear destroyed units' flags and split one loop into two. The old-save guard stays as it is.
- `CORNER` in `src/ui/unitMarkSpec.ts`: still used by `MARK.activity`, so not dead; its doc comment still describes it correctly.
- The one-line `MARK` doc comment is long but is a single JSDoc line like the file's other comments; left.
- `unitStatus.test.ts`: the first §119 case builds its own state instead of `setup()` because it starts in the movement phase; not a duplicate. Test files are not edited beyond forced renames.
- No review mutant target line (`turnManager.ts:75`, `:84`, `unitMarkSpec.ts:28`) was moved.

## Proposed refactor intents
- none
