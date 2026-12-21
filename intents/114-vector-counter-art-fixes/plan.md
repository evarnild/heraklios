<!-- generated-by: heraklios/build-plan@0.2.0 -->
# §114 plan — Vector counters: bow strings, reins, the elephant's tusk, ship hulls and oar rows

Intent: [intent.md](intent.md) · Spec: [spec.md](spec.md)

Approved before any code exists. If the plan turns out wrong mid-execution,
stop, fix the plan, and re-approve — don't push through.

## Goal

Give 8 Vector counters back the thin printed lines that §108's fill trace lost:
- the bow strings on archers and fantassins-archers;
- the reins on cavalerie-legere;
- the lower outline of the elephant's tusk;
- a whole hull and countable oars on galeres, biremes, triremes and quintiremes.

This happens through a second, region-restricted stroke pass in `tools/counter-trace/`. The pass writes a generated `STROKE_PATHS` record that the game draws over the fill. Each detail is checked by the tool and by unit tests on the committed report. The six other types stay byte-identical (spec B1 to B5, T5 to T9).

## Risks

- **Tests that pass whatever the code does.** A "present" check computed on the same mask the stroke was fitted to proves nothing. `present` is measured against the scan's ridge pixels (from the plain average), and the stroke is rasterised separately by Chromium, the way the fill's score is today. Each new check gets a mutant in Tests.
- **Ridge detection picking up edges.** The fill's outline is itself dark-to-light. A ridge must be darker than **both** sides across its width, and the search is limited to `details.mjs` regions. Regions keep clear of the digit zones (`PARAMS.zones`).
- **The six unchanged types drifting.** Any change to a shared step (deconvolution, blur, `PARAMS.level`) would move their paths. The stroke pass reads the same average but writes only `STROKE_PATHS`. `SILHOUETTE_PATHS` is pinned for the six (AC5).
- **Determinism.** `--check` compares bytes. There is no randomness, iteration order is fixed (`TYPE_IDS`, then the `details.mjs` order), and numbers are rounded as `smoothPath` rounds them.
- **Stale line citations.** The lines below were re-read at `43170af`. The implementer re-checks them before editing.
- **The lint cap (17).** The new modules keep functions at 80 lines or fewer and complexity at 20 or less. `trace.mjs` (200 lines) only gains calls. Never raise the cap.
- **Memory.** The trace runs Chromium on a 5006 × 3331 scan. Run it alone, never alongside e2e or a mutant pass.
- **The scan is gitignored.** `trace.mjs` looks in `docs/`, then in the main checkout's `docs/` (`tools/counter-trace/README.md`). From the worktree, pass `--scan C:/Users/eric/src/heraklios/docs/<Encart jpg>` if it is not found.

## Verified against the codebase

Re-read on `main` at `43170af`.

- `tools/counter-trace/pipeline.mjs:8-28`: `PARAMS` (scale 4, inset 3, pad 8, deconSigma 1.5, level 0.5, blurSigma 0.4, simplify 0.3, corner 70, minArea 12, and `zones`, the digit areas in crop pixels on a 268 × 280 crop).
- `tools/counter-trace/pipeline.mjs:59-62`: `silhouetteOf(mean, w, h)` deconvolves, then `keepSilhouette`. It returns `{ sharp, field, digits, digitBoxes, … }`.
- `tools/counter-trace/pipeline.mjs:65-71`: `toCounterUnits(p, nominal, pad)`, crop pixel to counter units.
- `tools/counter-trace/pipeline.mjs:74-83`: `tracePath`, which uses outlines → `simplifyLoop` → `smoothPath`.
- `tools/counter-trace/pipeline.mjs:92-108`: `iou(a, b, skip)` and `halfMask(field, level)`.
- `tools/counter-trace/contour.mjs`:
  - `:106`: `blur`;
  - `:205`: `outlines`;
  - `:249`: `simplifyLoop`;
  - `:268`: `smoothPath(poly, map, corner)` (closed loops only);
  - `:299`: `deconvolve`.
- `tools/counter-trace/trace.mjs`:
  - `:43-51`: `analyseType`, which returns `{ type, w, h, copies, aligned, sil, d }`;
  - `:81-112`: `main` (`browser.rasterise(results.map((r) => ({ d: r.d, ...tr })), w, h)` at `:105`);
  - `:114-180`: `finish`, which computes the scores, builds the report's `types` entries at `:137-149`, and holds the `files` list and the `--check` comparison at `:155-174`;
  - `:182-194`: `buildSheet`, three tiles per type, labelled.
- `tools/counter-trace/browser.mjs:40-62`: `rasterisePaths` fills with `evenodd` at a transform and returns 0/1 masks. It does not stroke.
- `tools/counter-trace/outputs.mjs`:
  - `:8-54`: `silhouetteModule({ aspect, paths, colors, scores, metrics })` writes `SILHOUETTE_PATHS`, `COUNTER_COLORS`, `TRACE_SCORES` and `PRINT_METRICS`;
  - `:78-99`: `typeTiles`, the scan average, the Vector mask, and the overlap.
- `tools/counter-trace/cells.mjs:25`: `TYPE_IDS`, the 14 ids in the generated order.
- `src/ui/counterArt/vectorCounters.ts`:
  - `:17-40`: `drawVectorCounter`, with the fill at `:27` inside a box clip (`:22-28`), the text from `:29`, and the border at `:36-38`;
  - `:47-61`: `buildVectorCounterTextures`.
- `src/ui/counterArt/counterLayout.ts:110-149`: `VectorCounterSpec` and `vectorCounterSpec(player, typeId)`, which carries `silhouette: string` (from `SILHOUETTE_PATHS`).
- `src/ui/counterArt/vectorCounters.test.ts:6-31`: the recording proxy context, and the even-odd fill test.
- `src/ui/counterArt/counterLayout.test.ts:142-160`: the AC8 tests (scores ≥ 0.90; scores equal `docs/counter-trace/report.json`).
- `src/ui/counterArt/silhouettes.ts`: generated. `elephants`' fill ends at y 81.97, and the bottom digit row starts at y 85.06 (`PRINT_METRICS.bottomCentreY` 91.73 − 13.35/2).

## Where this goes

- **Modules touched:**
  - `tools/counter-trace/trace.mjs`: call the stroke pass after `analyseType`, rasterise fill plus strokes for the score, and add the detail results to the report and the sheet;
  - `tools/counter-trace/browser.mjs`: `rasterisePaths` also strokes an optional list of `{ path, width }`;
  - `tools/counter-trace/outputs.mjs`: `silhouetteModule` writes `STROKE_PATHS` and the `StrokePath` type, and `typeTiles` shows strokes in the Vector and overlap tiles;
  - `tools/counter-trace/README.md`: a step 4b and the new report fields;
  - `src/ui/counterArt/counterLayout.ts`: `strokes` in `VectorCounterSpec`;
  - `src/ui/counterArt/vectorCounters.ts`: stroke after the fill, inside the same clip;
  - `src/ui/counterArt/silhouettes.ts`, `docs/counter-trace/report.json` and `sheet.png`: regenerated, never hand-edited.
- **New modules:**
  - `tools/counter-trace/details.mjs`: the hand-written table (T6), per type, listing each detail's name, kind (`line`, `hull` or `oars`), search region in counter units, and for ships the expected `banks` and `oars` and the hull's `form` (`outline` or `solid`);
  - `tools/counter-trace/strokes.mjs`: the pure stroke pass (T5, T7). It covers the ridge map, the centreline thinning, the polyline tracing and simplification, the width measurement, the closed hull and the oar counting;
  - `tools/counter-trace/strokes.test.mjs` and `details.test.mjs`: unit tests on synthetic fields.
- **Why there:** `docs/architecture.md`. The trace tool is a one-off under `tools/` that the game never imports. The game side stays presentation in `src/ui/counterArt/`, with pure data (`counterLayout.ts`) apart from Canvas wiring (`vectorCounters.ts`). The new logic goes in new modules, not into `trace.mjs` or `contour.mjs` (309 lines).
- **Budget lines:** none. No file over 500 lines grows.

## Subtasks

1. **Game side first, with an empty record** (B2, T8, AC4).
   - `silhouetteModule` gains `strokes` and writes `export interface StrokePath { path: string; width: number }` and `export const STROKE_PATHS: Readonly<Record<string, readonly StrokePath[]>>`, one entry per `TYPE_IDS` id.
   - Regenerate with every list empty. `SILHOUETTE_PATHS` is unchanged byte for byte, and `--check` matches.
   - `VectorCounterSpec` gains `strokes: readonly StrokePath[]`.
   - `drawVectorCounter` strokes each one (`strokeStyle = colors.ink`, `lineWidth = width`, `lineCap`/`lineJoin = 'round'`, `stroke(new Path2D(path))`) after the fill and before `restore()`, so the box clip applies.
   - Commit with verify green.
2. **`details.mjs` and the ridge map** (T5, T6).
   - Write the table for the 8 types. Regions are read off the averaged crops: the implementer writes a scratch PNG of the averages outside the repo to place them. The ships' `banks`, `oars` and `form` come from the same averages, with a comment saying how each was counted.
   - In `strokes.mjs`, `ridgeMap(field, w, h, { maxWidth, contrast })` marks pixels darker than both sides by at least `contrast`, along the best of 4 directions, within a half-width of `maxWidth`.
   - Unit tests: a 1 px line on paper is found, the edge of a wide block is not, and a line inside a digit zone is not.
3. **Centrelines to strokes** (T5).
   - `thin(mask)`: Zhang–Suen thinning.
   - `tracePolylines(skeleton)`: walk from the endpoints, then the loops, in fixed scan order.
   - `simplify`: open Douglas–Peucker, reusing `contour.mjs`'s logic; export `dpOpen` if needed.
   - `strokeWidth(field, polyline)`: the median ink-integral width across the line (the ink above the profile's base, integrated). *Amended 2026-12-21 (owner: "114 1a 2a", MEDIUM-5 (a)); it was "the median full width at half depth".*
   - `toStrokePath`, in counter units through `toCounterUnits`.
   - Drop pieces shorter than `PARAMS.minStroke`. Add the new keys to `PARAMS` with a comment each (`maxStroke`, `ridgeContrast`, `minStroke`, `presentMin`).
   - Unit tests on synthetic lines: a straight line, an arc and a T-junction.
4. **Hulls and oars** (T7, B3, B4).
   - `closedHull(fill, ridge, region, form)`: the hull's ink in the region (fill ∪ ridge), closed with `grown` then shrunk by the same radius, outlined, with the largest loop kept. `outline` emits it as a closed stroke of the measured hull-line width. `solid` emits it as a filled stroke-path entry with width 0, meaning filled.
     - The renderer and the rasteriser treat width 0 as a fill. This is documented in the `StrokePath` comment.
   - `countOars(strokes, region)`: oars are the strokes in the oar region whose direction is within ±35° of the region's `slant`. Banks are clusters of oars along the hull by gap: a gap over 1.5× the median gap starts a new bank.
   - Unit tests: synthetic hatching with three groups gives 3 banks and the right oar count, and a gapped outline closes into one loop.
5. **Wire into the trace** (T9, AC1 to AC3, AC6, AC8).
   - `trace.mjs` runs the stroke pass for each type with details. Strokes are rasterised in `browser.mjs` with the fill, at `cropTransform`, `lineWidth = width × k`, round caps.
   - `score` becomes the IoU of the fill and the strokes against `halfMask(aligned.mean)`, so the six types' scores stay identical, because they have no strokes.
   - The report's `types[t].details` lists `{ name, kind, present, closed?, banks?, oars? }`, with `present` as the covered share of the region's ridge pixels on the plain average.
   - The run exits 1, like the 0.90 floor, if a detail is below its `present` threshold (oars: 0.7, decision 2a), a hull is not closed, or a ship's `banks` differs from `details.mjs`. `score` stays the fill-only overlap (decision 1a).
   - The sheet tiles draw the strokes. Labels get a short detail summary (for example `strings ✓`, `banks 3/3`).
   - Run the trace and commit its output.
6. **Tests on the committed data, and the docs** (AC1 to AC6).
   - Tests in `counterLayout.test.ts`; see Tests below.
   - Update `tools/counter-trace/README.md`, steps 4b and 5, and Outputs.
   - Update the README's "Unit counters: Vector and Scanned" in one sentence: strokes for thin lines.
   - Check that "License and credits" still covers the outputs, since no new derived file is added.
7. **e2e and the scratch live-check sheet.** Run `npm run e2e` alone. The live checker's side-by-side sheet is built at check time, outside the repo.

## Tests

The mutant to run follows each behavioural line, after the →.

- **`vectorCounters.test.ts`:**
  - With a spec carrying two strokes, the recorded calls are `fill` (evenodd), then 2 × `stroke`, then `fillText`, with the `lineWidth` values equal to the widths. → Moving the stroke loop after the text, or dropping `lineWidth`, fails.
  - A width-0 entry is filled, not stroked. → Treating 0 as a stroke fails.
- **`counterLayout.test.ts`:**
  - `STROKE_PATHS` keys equal the 14 type ids. The 8 types are non-empty, and the 6 (fantassins, fantassins-lourds, phalanges, cavalerie-lourde, chars-legers, chars-lourds) are empty. → Emptying any of the 8 fails.
  - Every width is 0 (filled) or in `(0, maxStroke]` in counter units. → A width of 5 fails.
    Widths are not clamped to `maxStroke`: `detailProblems` rejects a width over the bound. *Amended 2026-12-21 (owner: "114 1a 2a", LOW-2 (a)).*
  - The six types' `SILHOUETTE_PATHS` equal a sha256 pinned at `7738eea`: compute the hashes in subtask 1 and pin them in the test. → Any change to `PARAMS.level` or `blurSigma` fails.
  - The report: for each of the 8 types, each `details.mjs` detail is in `report.types[t].details`, with `present ≥ presentMin`. → Deleting the elephant's tusk stroke from the generated file, without re-running, fails, because report and data no longer agree and `present` is recomputed in the test from the committed strokes. If that recomputation needs Chromium, the test instead checks report = data by hash, and the tool's own exit enforces `present`.
  - Each ship has `closed: true`, and its hull entry is one closed path (a single `M`, ending in `Z`). → A hull path with two `M`s fails.
  - Each ship's `banks` equal `details.mjs`, and the trireme's `banks` is 3 (pinned literally); `oars` is reported, not compared (decision 2a). → Changing the trireme's expected banks in `details.mjs` to 2 fails.
  - The existing AC8 tests stand on the fill-only score, and the 14 scores equal their `7738eea` values (pinned), since no fill changes (decision 1a). → Scoring fill and strokes together fails.
- **`strokes.test.mjs` and `details.test.mjs`:** synthetic fields, as in subtasks 2 to 4.
  - Every region is inside the counter and clear of `PARAMS.zones`. → A region overlapping the top digit row fails.
- **Coordinator mutants for the review:**
  - `ridgeMap` with "darker than one side" instead of both;
  - `countOars`' gap factor at 3;
  - `closedHull` without the closing step;
  - the stroke loop moved after the text in `drawVectorCounter`.

## Validation

- `npm run verify` green, lint ≤ 17.
- `npm run check:intent` PASS, apart from the owed live check.
- `node tools/counter-trace/trace.mjs --check` prints "files on disk match a fresh run" and exits 0.
- `npm run e2e`, because `src/ui/**` is touched. The §108 counter scenarios pass unchanged.
- Live check, owed by path (`src/ui/**`) and because it is visual (spec AC7), `agent, owner judges`:
  - a side-by-side sheet of the scan crop and the Vector counter for each of the 8 types in each of the four colours, at 1× and `MAX_ZOOM`;
  - the Board at zoom 0.4 and 2.5 with one of each changed type, in Vector style;
  - one unchanged type compared with §108's rendering, which should show a pixel difference of 0.

## Assumptions I made

- **Width 0 means filled** (subtask 4), so a solid hull needs no second record. The alternative, a separate `HULL_FILLS`, adds a record for at most 4 entries.
- **The fill stays as §108 left it for all 14 types.** Details are added over it. If a ship's fill fragments make the hull look broken even under a closed outline, the implementer stops and reports rather than changing the fill. Changing it would touch `SILHOUETTE_PATHS` for the 8 types, which the spec allows, but the plan does not take that step unasked.
- **Ridge detection is a small hand-written filter, not a library**, as §108 did for the outline ("No tracing library is used").
- **`present` is enforced by the tool's exit, and mirrored in the tests by report-equals-data,** if recomputing coverage in vitest would need Chromium.
- **The live-check sheet is built by the checker at check time**, not committed, as for §108.

## Amendment (2026-12-20)

The owner settled the two points the implementer stopped on: "/auto 114 1a 2a".
- **1a:** the overlap score stays on the fill only (spec AC6); strokes are judged by `present` and the live check.
- **2a:** only the number of oar banks is checked (the trireme's 3 pinned); oars per bank are reported and judged at the live check; the oars' `present` threshold is 0.7.
Subtask 5 and Tests above are amended to match.

## Progress

<!-- The implementer appends here, one entry per phase: date, commits, what
shipped, test counts, anything that diverged from the plan. Nothing above
this line is the implementer's to edit. -->

### 2026-12-20 — subtasks 1 to 5 built, STOPPED before the output run is committed

- Commit 1 (`§114: stroke record and renderer, empty`): `STROKE_PATHS`, `StrokePath`, `drawVectorCounter` strokes after the fill, tests (recorder order, width 0 filled, sha256 pin of the six unchanged types). Verify green.
- Commit 2 (tool code, not yet wired to committed outputs): `strokes.mjs`, `details.mjs`, `detailPass.mjs`, their tests, the wiring in `trace.mjs`/`browser.mjs`. Verify green (138 files, 2135 tests, lint 17).
- The regenerated `silhouettes.ts`, `report.json` and `sheet.png` are NOT committed: the plan's AC6 cannot hold (see below), so `--check` on this commit reports them as different on purpose.
- **Plan problem.** Scored against the plain average thresholded at half ink, a thin line (peak ink under 0.5 on the average) is by construction "Vector only", so every stroke lowers the overlap. Fill+strokes vs `halfMask(mean)`: archers 0.9501 to 0.8968, fantassins-archers 0.9644 to 0.9428, cavalerie-legere 0.9587 to 0.9520, elephants 0.9784 to 0.9693, galeres 0.9546 to 0.8147, biremes 0.9457 to 0.8904, triremes 0.9425 to 0.8559, quintiremes 0.9277 to 0.8585. The 0.90 floor and the 0.01 drop bound cannot both hold. A decision is needed on the score's target for the 8 types.
- **Oar counts are at the limit of the scan.** Banks are clear (trireme 3, quinquereme 2, galley and bireme 1 by the gap rule); the number of hatch lines per bank is the tool's reading and moves by one or two with the ridge parameters.

### 2026-12-20 — finished with the amendment (decisions 1a, 2a)

- Commits: `b71f27e`, `b2539f7` (earlier), then `§114: fill-only score, banks checked, regenerated outputs, report tests, docs`.
- Shipped: `score` is the fill alone, so all 14 scores equal their `7738eea` values (pinned in a test). Strokes are judged by `present` (0.8; oars 0.7, `PARAMS.presentMinOars`, decision 2a), hulls and the tusk by `closed`, ships by `banks` against `details.mjs` (trireme 3 pinned). `oars` per bank are reported only (galeres 4, biremes 8, triremes 8, quintiremes 9). Outputs regenerated; `--check` says "files on disk match a fresh run". Tests added in `counterLayout.test.ts`, `strokes.test.mjs`, `details.test.mjs`, `vectorCounters.test.ts`.
- Counts: verify 138 files, 2141 tests passed (2 skipped), lint 17 warnings. `check:intent` PASS. e2e: 86 passed, 1 timed out (`board-view.spec.ts:95`, Drawn-view ghost) and passed on its own re-run.
- Divergences: new `outline` kind for the tusk; width is the ink a profile holds; `detailPass.mjs` added; hulls are all `outline` form.

### 2026-12-21 — round-1 rework

- Decisions applied (owner: "114 1a 2a"): MEDIUM-5 (a), the ink-integral width is kept (no code change); LOW-2 (a), `widthUnits` no longer clamps to `PARAMS.maxStroke`, and `detailProblems` takes the detail's strokes and rejects a width over the bound. `trace.mjs` (a fresh run) reports no width over the bound and no DETAIL problem; the 14 scores and `silhouettes.ts` are unchanged, so `PARAMS` is untouched.
- Findings reworked: MEDIUM-1 (spec strokes equal `STROKE_PATHS` for the eight types, empty for the six, in `counterLayout.test.ts`); MEDIUM-2 (the gapped-outline test now asserts the loop encloses the ring's centre and the point under the gap, and covers over 85% of the rectangle; its gap is 3 px wide, because the old 6 px gap was wider than the closing could bridge, so that test never had a closed hull); MEDIUM-3 (`report.json` carries `strokesSha256` per type, written by `trace.mjs`, compared in `counterLayout.test.ts`); MEDIUM-4 (`detailProblems` tests: floors, oars' lower floor, `closed: false`, banks, width); LOW-1 (recorder test: `stroke` between `clip` and the following `restore`, `strokeStyle` is `colors.ink`); LOW-3 (`details.mjs` named in the README's licence paragraph).
- Commit: `e7dba96`. Only `report.json` changed in the outputs (the hashes).
- The width test uses a width of 6 as the failing one and 5 (`maxStroke`) as passing, since the bound is `(0, maxStroke]`.
- Divergences omitted from the first entry (LOW-4): the tuning of the ridge search is per detail in `details.mjs` (the plan had it in `PARAMS` and a fixed oar slant tolerance of 35 degrees); and a hull's `present` counts the fill as coverage (`fillCounts`), since the hull's outline lies on the fill's edge.
