<!-- generated-by: heraklios/spec@0.1.0 -->
# §114 spec — Vector counters: bow strings, reins, the elephant's tusk, ship hulls and oar rows

Accepted intent: [intent.md](intent.md)
Written against `main` at `7738eea`.

The owner reviewed §108's live check and found details that the trace lost. In their words: "for the archers and foot archers, we need to see the bow strings. We also need to see the light cavalry reins, the elephant defense is missing is lower side. Most boats are not good. We need to see the numbers of rows of oars on triremes". The spec's question round settled the two open points:

- **The elephant.** "I mean the lower part of the tusk is not correctly drawn." The defence digit is not hidden: the silhouette ends at y 81.3 and the digit row starts at y 85.1, in counter units.
- **The ships.** "All four": galleys, biremes, triremes and quinqueremes.

## Sources that apply

| Source | What it settles |
| --- | --- |
| `intents/108-vector-unit-counters/spec.md` B4, T1 to T4, AC6, AC8 | What a Vector counter shows. The art is traced from the yellow block by a repeatable script, measured against the averaged scan (AC8: overlap of at least 0.90 per type), and judged by the owner on a side-by-side sheet. |
| `tools/counter-trace/README.md` "What it does" step 4 | Why thin lines go: the average is thresholded at half ink (`PARAMS.level: 0.5`) after a blur, so a stroke one or two scan pixels wide falls under the level and is dropped. |
| `src/ui/counterArt/vectorCounters.ts` `drawVectorCounter` | The drawing order: "the printed background, the traced silhouette (clipped to the box …), the values as text … and the border line on top". |
| `src/ui/counterArt/silhouettes.ts` | Generated, "do not edit". Today it holds `SILHOUETTE_PATHS` (one even-odd fill per type), `COUNTER_COLORS`, `TRACE_SCORES` and `PRINT_METRICS`. |
| README "License and credits" (§108 finding 5a) | The traced art and its sheets derive from the print and are not MIT. |
| `docs/counter-trace/sheet.png` (at `7738eea`) | Where things stand. The scan average shows the bow strings, the reins, the tusk's lower outline and the ship hulls as thin dark lines that the Vector column lacks. The trireme's and quinquereme's hulls are fragments. The galley's and bireme's hulls are solid, but their oars are stubs. |

## Behaviour

- **B1 — The details are drawn.** The Vector counters of these 8 types show the following, recognisably like the print, in all four colours:
  - archers and fantassins-archers: the bow string;
  - cavalerie-legere: the reins;
  - elephants: the lower part of the tusk, a closed outline as printed;
  - galeres, biremes, triremes and quintiremes: a whole hull, plus their oars (B3, B4).
- **B2 — Thin lines are strokes.** A printed line too thin to survive the fill trace is drawn as a **stroke**: a polyline or curve of measured width, in the counter's ink colour, drawn over the filled silhouette.
  - Strokes are clipped to the counter's box like the fill, and drawn before the values and the border.
  - The order becomes: background, fill, strokes, values, border.
- **B3 — Every ship has a whole hull.** Each ship's hull reads as one closed shape, with no gaps along its outline, as the print draws it. The sail and the deck stay separate shapes over it.
- **B4 — Oars can be counted.** On each ship, the oars are drawn as separate strokes, so their banks can be counted as on the print. A trireme shows the three rows the owner asked for. Every other ship shows the number of oar banks and oars printed on its counter.
  - Those numbers are read from the averaged scan while building. They are recorded with the details (T6) and shown on the sheet, never assumed.
- **B5 — Nothing else changes.**
  - The other six types (fantassins, fantassins-lourds, phalanges, cavalerie-lourde, chars-legers, chars-lourds) are drawn exactly as §108 left them: same path, same pixels.
  - The values, their font and placement, the border, the colours, the counter's size and anchor, the Scanned style, the Drawn view and every screen that shows counters are unchanged.

## How the details are made

The rule stays §108's: the art comes from the scan by the repeatable script `tools/counter-trace/`, and its output is committed. `trace.mjs --check` still holds.

- **T5 — A stroke pass, after the fill.** For each detail, the tool looks for thin dark lines on the averaged yellow-block image: a ridge, darker than both sides across its width, narrower than the fill trace keeps. It then follows each line's centre and fits it with a simplified polyline or quadratic curve, in counter units. Each stroke's width is measured across the ridge on the average, not set by hand.
- **T6 — The details are recorded, then applied.** A committed, hand-written table, `tools/counter-trace/details.mjs`, lists for each of the 8 types:
  - each detail by name (bow string, reins, tusk, hull, oars);
  - the region of the counter where the tool looks for it;
  - for ships, the oar banks and oars expected (B4), as read from the scan.

  The tool applies the table. Nobody edits `silhouettes.ts` by hand. The table holds no coordinates of a stroke itself, only where to look and what to expect.
- **T7 — Hulls closed by construction.** For a ship, the tool takes the hull's printed outline in the hull region (fill and ridge together) and emits it as one closed shape. This is a closed stroked loop where the print draws an outline, or a filled shape where it prints solid ink.
  - Which of the two applies is decided per ship by what the average shows, and recorded in `details.mjs`.
  - The hull must not be a set of fragments.
- **T8 — The generated module.** `silhouettes.ts` gains a generated `STROKE_PATHS` record, keyed by type: a list of `{ path, width }` per type, empty for the six unchanged types. `SILHOUETTE_PATHS` keeps its name and shape, so the six unchanged types' strings stay byte-identical.
- **T9 — Measured beyond overlap.** The tool's report gains, per detail:
  - `present`: the share of the scan's ridge pixels in the detail's region that the drawn stroke covers, against a threshold set in `PARAMS`;
  - for hulls, `closed`: one closed loop;
  - for oars, `banks` (checked against `details.mjs`) and `oars` (reported only; decision 2a), counted on the rendered strokes.

  The sheet marks each detail. Overlap (AC8) is computed on fill and strokes rendered together.

## Interpretations

- **I1 — "Recognisably like the print".** It is the print's drawing, not a cleaner redesign. A stroke follows the printed line's path and measured width. The owner judges the likeness (AC7).
- **I2 — "The elephant defense is missing is lower side".** This is the lower part of the tusk (owner, in the spec's question round), not the defence value. The value is already drawn clear of the silhouette. The tusk is a pale curve under the trunk, outlined in dark ink. Its lower outline is a thin line, lost like the strings.
- **I3 — "Most boats are not good".** All four ships (owner: "All four"). The galley and the bireme keep a solid hull today, but their oars are stubs and are redone like the others.
- **I4 — "The numbers of rows of oars on triremes".** The trireme's three printed oar banks can be counted. The print hatches each bank as a group of slanted lines. Each line is a stroke, and the banks are the groups. Counts for the other ships come from the scan (B4).
- **I5 — Thin strokes at small zoom.** A stroke keeps its printed width. At the Board's smallest zoom (0.4) a string may fade as it does on the printed counter at arm's length. No minimum width is forced. The live check shows 0.4 and `MAX_ZOOM` (AC7).

## Acceptance criteria

- **AC1 (B1, T9)** — the tool's report: each detail of the 8 types is `present`, at or above the threshold. A unit test in `src/ui/counterArt/counterLayout.test.ts` fails if the committed report lacks one or has one below it. The reviewer re-runs the tool and gets the same report.
- **AC2 (B3, T7)** — the report: each ship's hull is `closed`. The unit test fails if a ship's hull is not one closed loop, checked on the committed stroke and fill data.
- **AC3 (B4)** — the report: each ship's counted `banks` equal `details.mjs`, and the trireme's `banks` is 3. The test pins the trireme's 3 and checks every ship's banks against the table. Oars per bank are reported but not pinned: the owner judges them at the live check (amended 2026-12-20, owner: "/auto 114 1a 2a", decision 2a).
- **AC4 (B2, T8)** — unit tests:
  - `STROKE_PATHS` has an entry for each of the 14 types: non-empty for the 8, empty for the 6.
  - Every width is positive and within the thin-line bound.
  - `drawVectorCounter` strokes after the fill and before the values (a recording fake 2D context in `vectorCounters.test.ts`).
- **AC5 (B5)** — for the six unchanged types, `SILHOUETTE_PATHS` equals its value at `7738eea`, string for string, pinned in a test. `npm run e2e` passes unchanged, including the §108 scenarios for counter size and display on the Board, the army builder and Placement.
- **AC6 (§108 AC8)** — the overlap score stays on the **fill only**, against the plain averaged scan at half ink, as §108 measured it: at least 0.90 for each of the 14 types, and unchanged from `7738eea` for every type whose fill did not change. The strokes are judged by `present` (AC1) and the owner's live check (AC7), not by the overlap, because a thin line is fainter than half ink on the average and would count against it by construction (amended 2026-12-20, owner: "/auto 114 1a 2a", decision 1a).
- **AC7 (B1 to B4, I1, I5)** — live check, `agent, owner judges`: a side-by-side sheet of the scan crop and the Vector counter, at 1× and at `MAX_ZOOM`, for each of the 8 types in each colour. It also shows the Board at zoom 0.4 and 2.5 with one of each changed type. The owner judges the strings, the reins, the tusk, the hulls and the oar count.
- **AC8 (T5, T6)** — `node tools/counter-trace/trace.mjs --check` matches the committed `silhouettes.ts`, report and sheet, after the run that writes them.

## Non-functional

- **Engine/presentation split:** presentation only: `src/ui/counterArt/` and `tools/counter-trace/`. No engine, data or rule change. The values still come from `src/data/units.ts`.
- **Save format:** unchanged.
- **Undo boundaries:** none.
- **AI / harness:** not involved.
- **Size budget:** the stroke data lives in the generated `silhouettes.ts`. The tool's new code goes in a new module (for example `strokes.mjs`), with unit tests, keeping each file at 500 lines or fewer.
- **Licence:** `STROKE_PATHS`, `details.mjs`'s readings and the updated sheet are derived from the print. The README's "License and credits" already covers `silhouettes.ts` and the sheets. If a new derived file is added, it is named there.

## Out of scope

- Any type not listed in B1. The six others are unchanged (B5).
- The Scanned style, the Drawn view and the counters' size, placement, values or font.
- New art not traced from the scan, and any redesign.
- Removing or changing the PNG counters.

## Assumptions I made

- **The stroke pass, not a lower threshold (intent question 1).** Lowering the threshold or raising the resolution for these types would thicken every edge and add noise, and it would change the six unchanged types if applied globally. A separate pass restricted to named regions keeps the fill as it is and makes each detail checkable.
- **Regions, not coordinates, in the hand-written table (T6).** The intent allows "a recorded and committed addition the tool applies". The table says where to look and what to expect. The scan still decides every point of every stroke, so `--check` stays meaningful.
- **Per-detail checks (intent question 4).** These are the report's `present`, `closed`, `banks` and `oars` (T9), with unit tests on the committed report. A regression is then caught without a live check.
- **The outline-or-solid choice for hulls (T7)** is made per ship by what the average shows. I did not pre-decide it from the sheet's small tiles.
- **Oar counts other than the trireme's (B4)** are read from the scan while building, not given here. I could not count them reliably at the sheet's size. The owner sees them on the live-check sheet.
- **The thin-line bound** (AC4) and the `present` threshold (T9) are tool parameters in `PARAMS`, chosen while building and recorded there with a comment. The spec fixes their purpose, not their values.
- **The score tolerance of 0.01 (AC6)** was dropped by the amendment: the fill score is unchanged by construction (decision 1a). The oars' `present` threshold is 0.7 (decision 2a); the other details keep the threshold chosen while building.
