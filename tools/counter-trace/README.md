# Counter tracing (§108)

One-off tool that derives the Vector counters' art from the scanned counter
sheet. Its output is committed; the game never runs it and never imports it.

```
node tools/counter-trace/trace.mjs [--scan <Encart jpg>] [--check]
```

The scan (`docs/Jeux & stratégie 06 - Heraklios - Encart.jpg`, 5006 x 3331) is
copyrighted and gitignored: it is looked for in `docs/`, then in the main
checkout's `docs/`; `--scan` or `HERAKLIOS_SCAN` points elsewhere. Chromium
(through Playwright, a dev dependency) decodes the JPEG, rasterises the traced
paths and encodes the PNG; all the arithmetic is plain Node, in modules with
unit tests (`*.test.mjs`, run by `npm test`). No tracing library is used.

## What it does

1. **Grid** (`grid.mjs`). Finds the printed cell lines of the four colour blocks
   (10 x 10 counters each) by ridge profiles (a thin dark line scores high). The
   page is bent, so the lines are followed as curves (horizontal ones as
   quadratics, vertical ones row by row, smoothed by a running median); a cell is
   the bilinear patch between its four line crossings. Each crop is resampled
   to 4x the scan's resolution on one frame, so every counter has the same size
   and origin.
2. **Whole crops** (`measure.mjs`, `checkCell`). For all 400 cells, each side's
   printed line must be where the grid says it is (a line darker than paper, or
   the darkest place within a pixel and a half of it). If any is not, the tool
   writes nothing and exits 1. The crops start 3 px inside the lines, so a
   neighbour's strip cannot be in one.
3. **Average** (`average.mjs`). For each of the 14 types, the copies in the
   yellow block (`cells.mjs`: 10 for the common types, 1 for the quinquereme)
   are aligned by cross-correlation (within 2.5 scan pixels) and averaged. A
   copy that does not correlate 0.9 with its average, or two types that do, stop
   the run: the cell table would be wrong.
4. **Trace** (`contour.mjs`, `pipeline.mjs`). The average is deconvolved
   (Richardson-Lucy, sigma 1.5 crop pixels, 12 rounds, undoing part of the scan's
   blur); the printed digits (components wholly
   inside the digit zones) and specks are erased; the half-ink outline is found
   by marching squares on the lightly blurred field, simplified
   (Douglas-Peucker) and written as quadratic curves, with sharp corners kept.
   The path is in counter units (100 wide) and runs a little past the counter's
   edge where the print's ink reaches its border (the game clips it).
5. **Measure.** Each path is rasterised by Chromium and compared with the
   **plain** averaged scan thresholded at half ink: intersection over union of
   the inked areas, digits excluded (owner decision "108 b"). That is `score` in
   the report and the figure the repo tests, at least 0.90 per type. The trace
   itself follows a lightly deblurred copy of the average (Richardson-Lucy, sigma
   1.5) so its thin lines are found; `scoreAgainstTracedField` is the overlap
   with that copy, for information.
6. **Colours** (`measure.mjs`, `sampleBlockColors`). Per block: the background,
   the silhouette ink, the digit colour (the red counters have black silhouettes
   and white digits) and the border line.

## Outputs

- `src/ui/counterArt/silhouettes.ts` (generated, imported by the game)
- `docs/counter-trace/report.json` (grid, crops, colours, print metrics, per-type scores)
- `docs/counter-trace/sheet.png` (per type: scan average | Vector | overlap, where
  black is both, red scan only, blue Vector only, pale blue the digits left out)

- `docs/counter-trace/crops.jpg` (the four colour blocks at half scale, each cell's four
  lines drawn from the grid: green when whole, red when not)

All of these are derivatives of the copyrighted counter artwork in the scan, not
MIT code: see "License and credits" in the main README.

The run is deterministic (fixed parameters in `pipeline.mjs`, no randomness);
`--check` re-runs and says whether the files on disk are byte-identical to what
it would write. The JPEG decode is Chromium's, so a different Chromium build
could move a score in the last digits.

## Reading the scan

The type of each cell of the yellow block (`cells.mjs`) was read from the scan:
archers, fantassins, cavalerie legere, elephants (one row each, 10 across);
fantassins-archers x8 then chars legers x2; chars lourds x4 then chars legers
x6; chars lourds x4 then cavalerie lourde x6; fantassins lourds x8 then
cavalerie lourde x2; phalanges x5 then biremes x5; galeres x6, triremes x3,
quintiremes x1. The unit test `cells.test.mjs` checks the counts against
`maxCount` in `units.ts`.
