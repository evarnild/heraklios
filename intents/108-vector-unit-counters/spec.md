<!-- generated-by: heraklios/spec@0.1.0 -->
# §108 spec — The original unit counters, redrawn as vector graphics

Accepted intent: [intent.md](intent.md)

Written against `main` at `4413b8e`.

The owner's answers to the spec's question round (2026-12-19): **drawn in code**;
values as **text from `units.ts`**; the PNG counters **kept as a choice**;
silhouettes **traced closely** from the scan. Second round (same day): ships keep
the print's layout (**"a"**), and the tracing approach (ideas 1 to 4) is part of
the spec. Third round: the traces use the yellow block only (owner: "for T2,
you can use yellow only for the traces, the rest is ok").

## Sources that apply

| Source | What it settles |
| --- | --- |
| `docs/Jeux & stratégie 06 - Heraklios - Encart.jpg` (5006×3331) | the counter sheet: each type's background, border, silhouette and value layout. The visual reference. |
| `docs/markers_cells/{blue,green,red,yellow}/row<r>_col<c>.png` | the cells cropped from it in `616d10a` (about 74×76, some shifted) |
| `src/data/units.ts:18-19` | "Stats transcribed directly from the Heraklios counters … Format on each physical counter: attack (rangedAttack) range / defense movement." |
| `README.md` "The Standard view and the Drawn view" | the Standard view draws the counters; the Drawn view draws figures (unchanged here) |
| `src/ui/standardUnits.ts:27-60` | how a counter is drawn today: an image `HEX_SIZE * 1.6` wide, upright; a ship's facing mark drawn separately on top |
| `src/ui/boardViewPreference.ts` | how a display choice is remembered (`rememberedChoice`, `localStorage`, not in a save) |

## Behaviour

- **B1 — Two counter styles.** The game can show unit counters in two styles:
  **Vector** (new, drawn in code) and **Scanned** (today's PNGs from
  `public/markers/`, unchanged). The default is Vector.
- **B2 — Where the choice is made.** The Menu has a "Counters: Vector | Scanned"
  switch beside the language switch, working like it: the current one marked,
  a click on the other applies it. The choice is remembered in the browser
  (`heraklios.counterStyle`, through `rememberedChoice`) and is not part of a
  save. With storage unavailable it holds for the session.
- **B3 — Where it applies.** Every place that shows a counter today uses the
  chosen style, and nothing else on those screens changes: the Standard view's
  units on the Board and in Placement (including the staged ship), the army
  builder's rows (§79), and Placement's unit list (§100). The Drawn view's
  figures (§64) are unchanged in both styles.
- **B4 — What a Vector counter shows.** For each of the 14 unit types and each of
  the 4 player colours, a square-on counter that reproduces the printed one:
  the player's background colour as printed, the border, the unit's silhouette
  traced from the scan (one silhouette per type, shared by the four colours),
  and the values in the positions the print uses for that type.
- **B5 — The values are text from the rules.** Each value on a Vector counter is
  drawn as text from the type's entry in `src/data/units.ts`, in a font close
  to the print's lettering, laid out as the print lays it out:
  - **land units:** top-left `attack`, top-right `(rangedAttack) range`, e.g.
    `0 (2) 2`; bottom-left `defense`, bottom-right `movement`;
  - **ships:** top-left `attack`, top-right `range` only, with no parenthesised
    ranged attack, e.g. `20  2`; bottom-left `defense`, bottom-right `movement`.
    So a trireme's and a quinquereme's ranged attack (2 in `units.ts`) is not
    shown on the counter, as on the print (owner: "a").
  The values were checked against the scan on 2026-12-19 for all 14 types: they
  match `units.ts` in every colour, and each type's printed count matches its
  `maxCount`; the only difference is the ships' layout above.
- **B6 — Aligned and uniform.** Every Vector counter has the same size and
  proportions, is centred on its anchor, and shows its whole border and nothing
  of a neighbouring counter. Its proportions are the printed counter's,
  measured on the scan.
- **B7 — Crisp at every zoom.** On the Board, from `MIN_ZOOM` (0.4) to
  `MAX_ZOOM` (2.5) on a device-pixel-ratio-2 screen, a Vector counter's edges
  and text are sharp: no visible pixel steps or blur from upscaling.
- **B8 — Size and placement unchanged.** A Vector counter takes the space the
  PNG takes today wherever it is shown (on the Board `HEX_SIZE * 1.6` wide,
  upright; in the builder and the list, the same display size as now), so no
  layout moves. A ship's facing mark, the status markers (§82), rings,
  highlights and the hover tooltip draw over it as they do over the PNG.
- **B9 — Switching.** Changing the style on the Menu takes effect the next time a
  screen with counters is shown. No game in progress is affected beyond its
  look.

## Interpretations

- **I1 — "As similar as possible" with values as text.** The silhouette, border
  and background are traced from the scan; the digits are typeset (B5), so
  they match the rules exactly and differ from the print only in lettering.
  The code says so where the values are drawn.
- **I2 — "Correctly adjusted".** Means aligned, uniform and whole (B6), at the
  print's proportions, not a redesign.
- **I3 — `units.ts` is the source of truth for the values.** The scan decides the
  look and the layout, never a value. The one known difference (ships print no
  ranged attack) is settled by B5. Any other difference found while building is
  recorded and raised as a decision; no value is guessed.
- **I4 — Colours.** The background is the printed colour as sampled from the
  scan (averaged over the counter's flat area), not `PLAYER_COLORS_HEX`, which
  serves the rest of the UI.

## How the art is made

The silhouettes, the border and the background colours come from the scan by a
repeatable script, not by eye (owner, ideas 1 to 4). It is a one-off tool under
`tools/` (like `tools/map-extract/`), run by hand; its output is committed as
data and the game never runs it.

- **T1 — Many copies, averaged.** The script finds the counter grid on the
  scan (the printed cell lines, by projection profiles), so each counter's exact
  edges come from the sheet itself (this is also what fixes "slightly off"). For
  the silhouettes it crops every copy of a type in the **yellow** block (10 for
  the common types, down to 1 for the quinquereme), aligns the copies to each
  other and averages them into one cleaner, upsampled image per type. The grid
  is found on all four blocks, for the background colours and AC9.
- **T2 — Yellow only for the traces.** The silhouettes are traced from the
  yellow block alone (black ink on yellow, the best contrast). Each player's
  background colour, and the ink colour (black or white), is still sampled from
  that player's own block (I4).
- **T3 — Auto-trace, then tidy.** The averaged image is thresholded, outlined
  and fitted with smooth curves (potrace's method; a JS-only tracing package is
  allowed as a dev-only tool dependency, or the method written in the script).
  Holes (wheel spokes, dotted shields, the heavy cavalry's scales) come out as
  holes. Pixels are read through Chromium's canvas (Playwright, already a dev
  dependency): no image library is installed. A simple shape (the sword, the
  bow) may be tidied by hand afterwards, within T4's target.
- **T4 — The likeness is measured.** The script draws each Vector silhouette at
  the averaged image's scale and computes its overlap with it (intersection over
  union of the inked areas), per type. The target is **at least 0.90 per type**.
  The script also writes the side-by-side sheet (scan average, Vector counter,
  overlay) that the live check shows the owner.

## Acceptance criteria

- **AC1 (B5)** — a unit test: for every type, the value strings a Vector counter
  draws equal the `units.ts` fields in the print format; changing a stat in
  `units.ts` changes the drawn text. (test: a new `src/ui/*counter*.test.ts`)
- **AC2 (B6)** — a unit test: every type and colour yields the same counter
  size, centred on its anchor, with the border inside the bounds.
- **AC3 (B4)** — a unit test: there is a silhouette for each of the 14 types and
  a background colour for each of the 4 players; an unknown type falls back the
  way `standardUnits.ts` does today (a coloured text chip).
- **AC4 (B1, B2)** — unit tests for the preference: default Vector; `'scanned'`
  only for exactly `'scanned'`; remembered; not in a save (`saveGame` unchanged).
- **AC5 (B3, B8)** — e2e: with each style, the Board, the army builder and
  Placement show a counter for each unit (through the dev hook), with the same
  display size as before.
- **AC6 (B4, B6, B7, I1)** — live check, `agent, owner judges`: a side-by-side
  sheet, per type and colour, of the scan crop and the Vector counter, at 1× and
  at `MAX_ZOOM`; the Board at 0.4 and 2.5 zoom in both styles; the builder and
  the list. The owner judges the likeness.
- **AC8 (T4)** — the tracing script's report: overlap with the averaged scan
  at least 0.90 for each of the 14 silhouettes; the report and its numbers are
  committed with the data, and a unit test fails if the committed scores fall
  below 0.90 or a type is missing. The reviewer re-runs the script and gets the
  same scores.
- **AC9 (T1)** — the script's grid: every crop is whole (border on all four
  sides, no neighbour strip), checked by the script and shown on the sheet.
- **AC7 (B2, B9)** — live check, `agent`: the Menu switch changes the style,
  the choice survives a reload, and the Drawn view is unchanged.

## Non-functional

- **Engine/presentation split:** presentation only (`src/ui/`, `src/scenes/`).
  The counter's geometry, value strings and silhouette data are pure and
  unit-tested; drawing them is Phaser wiring. No engine change.
- **Save format:** unchanged.
- **Undo boundaries:** none.
- **AI / harness:** not involved.
- **Size budget:** silhouette data may be large; it lives in its own data module,
  not in an existing large file.

## Out of scope

- The Drawn view's figures and the §78 combination (drawn landscape with
  counters); §78 can use either style once both exist.
- New counter art, other units, or a different value format.
- Removing the PNGs (they are the Scanned style).

## Assumptions I made

- The switch lives on the Menu, beside the language switch, because counters
  appear on three screens; the Board's view toggle stays as it is.
- The default is Vector: the point of the intent is the corrected counters.
- One silhouette per type, shared by the four colours (the print uses one
  drawing per type, recoloured).
- The tracing method is T1 to T4; which curve-fitting code, and how the game
  stays crisp (Graphics paths redrawn by the camera, text at a resolution for
  `MAX_ZOOM`), are the plan's to decide.
- The 0.90 overlap target is measured against the averaged scan at about
  4× its resolution; the plan may refine how the overlap is measured, not lower
  the target.
