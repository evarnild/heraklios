<!-- generated-by: heraklios/intent@0.1.8 -->
# §136 — Larger, bolder numbers on the counters

**Type:** adjustment
**Originator:** the owner (2026-12-22): "make the numbers more readable on the markers, use a bold font and slightly bigger"
**Source:** none (seen while playing).

## Problem

The attack, range, defence and movement values on a Vector counter are hard to read on the Board.

- They are very small. A digit is 13.35 counter units high (`PRINT_METRICS.digitHeight`, measured on the print) and a counter is 28.2 px wide since §118, so a digit is about **3.8 px high at zoom 1** and 9.4 px at the closest zoom (2.5).
- They already use a heavy font: Arial Black at weight 900 (`src/ui/counterArt/counterLayout.ts:19-20`). At this size it does not look bold, and there is no heavier weight to switch to.

## Outcome

- On every Vector counter (14 types, 4 colours), the digits are **20% higher** than today: about 4.5 px at zoom 1 and 11.3 px at zoom 2.5.
- Their strokes are visibly thicker than today's for the same digit, and 4, 6, 8 and 0 keep their openings at zoom 1, 1.5 and 2.5.
- Each row keeps its place: same left and right margins, same row centres. No digit touches the border, another value or the activity dot.

## Constraints

- No rule code. The values still come from `src/data/units.ts`, as text.
- `PRINT_METRICS` in `silhouettes.ts` is generated and records the print: it is not edited. The larger size is a factor of its own in `counterLayout.ts`, with a comment saying the digits differ from the print on purpose.
- The activity dot sits just left of the movement value and is placed from `movementLeftEdge` (§117), so it moves left by about 0.7 px on its own. `unitMarkSpec.test.ts` must stay green unchanged.
- Room measured on 2026-12-22, all 14 types, at +20%:
  - the bottom row spans 83.7 to 99.7 units, inside the border (100.3) and just below the lowest drawing beside it (83.68; the two cavalry types' legs already reach between the two values today);
  - the top row spans 4.1 to 20.2, inside the border (3.34). Heavy chariots and quinqueremes have drawing from 19.7 and 18.8, so those two are looked at closely;
  - at least 12 units stay free on each side of `(2)`, and the dot has 11.8 px for the 9.25 px it needs.
- A live check is owed (`src/ui/**`, and the change is visual). The owner judges the look.
- Out of scope: the Scanned counters (their digits are part of the picture), the Drawn view, the digits' colours, and the size of the counters.

## Type-specific questions

### Adjustment
- **Exactly what changes:**
  - in `src/ui/counterArt/counterLayout.ts`, a scale of 1.2 applied to the font size and to the digit height that places the baselines;
  - in `src/ui/counterArt/vectorCounters.ts`, each value is also outlined in its own colour, which thickens the strokes. Start at 0.8 units wide (0.4 on each side) and lower it if an opening closes;
  - tests in `counterLayout.test.ts` for the new size and for every value staying inside the border, and in `vectorCounters.test.ts` for the outline.
- **Blast radius:** 4 files (5 with a README line), under 60 lines, no rule code. The same pictures serve the Board, Placement and the army builder, so all three change.

## Assumptions I made

- **"Markers" means the unit counters, in the Vector style,** which is the default.
- **"Slightly bigger" is 20%.** It is the largest step at which the bottom row still clears the drawings; the border would allow about 25%.
- **"Bold" means thicker than now,** because the font is already the heaviest one.
- **Colours stay as printed.** Contrast differs a lot between them: about 9:1 on blue, 7.5:1 on yellow, 3.9:1 on red and 2.8:1 on green (black on dark green). If green is still hard to read after this change, its digit colour is a separate decision for the owner.
- **An adjustment:** two drawing values, with no behaviour change.
