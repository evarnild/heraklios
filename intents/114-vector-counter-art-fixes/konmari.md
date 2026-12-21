<!-- generated-by: heraklios/konmari@0.1.0 -->
# §114 KonMari record

outcome: kept
base: db0d3a7

## Tidied
- 6b6b2a0 — `tools/counter-trace/detailPass.mjs` — the `widthUnits` comment's raw Latin-1 byte 0xA7 is now UTF-8 `§`, so the file is UTF-8 again (review LOW-B).
- 333fe14 — `tools/counter-trace/strokes.mjs`, `tools/counter-trace/detailPass.mjs` — the two copies of the line-direction angle difference (`detailPass.mjs`'s `angleGap`, `countOars`'s inline `diff`) and of the median (`detailPass.mjs`'s `median`, `countOars`'s inline gap median) are now one exported `angleGap` and one `median` in `strokes.mjs`. Same arithmetic, same empty case (0).
- 2498885 — `tools/counter-trace/trace.mjs` — the report's `details` entry uses the map's index `i` instead of calling `results.indexOf(r)` twice, as the code around it does.
- 19dec1f — `tools/counter-trace/README.md` — step 4b now describes the width gate (`PARAMS.maxStroke`, widths not clamped) and the report's `strokesSha256` that `counterLayout.test.ts` checks (review LOW-B). Both describe what the code already does.

## Looked at and left
- `node tools/counter-trace/trace.mjs --check` after the tidy-ups: "files on disk match a fresh run", so the tool's output (`silhouettes.ts`, `report.json`, `sheet.png`) did not change. None was edited by hand.
- Mutant M9 (`detailPass.mjs`, the oars `if` in `detailProblems`, now line 100 rather than 112) re-run after the move: still killed by `details.test.mjs` "rejects banks that differ from the table". Restored by copy. The CLAMP mutant's line (`widthUnits`) is unchanged apart from its comment. M3's line in `strokes.mjs` (`closedLoop`) is unchanged; it sits above the new helpers, so its line number did not move.
- `measure.mjs`'s `medianOf`: it returns `undefined` for an empty list, not 0, and `measure.mjs` is outside the diff. Folding it into the new `median` would change that case, so it stays apart.
- `strokeWidth`'s median of widths (`strokes.mjs`) returns 1 when empty and sorts in place. It is a different default for a different reason, so it was left.
- `tracePolylines`'s `crossing` and `thinKills`'s transition count both count 0-to-1 steps round the 8 neighbours, but on different inputs (a skeleton predicate against a mutable mask). The shared part is three lines, so they were left.
- `runDetail`'s `d.tolerance ?? 35` repeats `countOars`'s default `tolerance = 35`. Moving it into `PARAMS` would add a parameter to `report.json`'s `params` and change the tool's output, so it was left.
- `browser.mjs`'s stroke branch and `vectorCounters.ts`'s `drawStrokes` both set round caps and joins. They are in different layers (tool versus game), so they stay apart.
- `scripts/size-baseline.json`: none of the changed files is budgeted, so it was not touched.

## Proposed refactor intents
- none
