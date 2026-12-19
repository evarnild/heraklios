<!-- generated-by: heraklios/intent@0.1.5 -->
# §108 — The original unit counters, redrawn as vector graphics

**Type:** feature
**Originator:** the owner (2026-12-19): "recreate the original unit marker in a
vectorial graphic format. They should look as similar as possible and should
also be correctly adjusted (most of the existing bitmaps are slightly off)"
**Source:** none (an owner request). Related: §79 (the army builder shows the
counters), §78 (draft, uncommitted: the drawn map with the original counters).

## Problem

The print game's counters are shown as bitmaps: 56 PNGs in `public/markers/`
(4 colours × 14 unit types), cropped by commit `616d10a` from the scanned
counter sheet (`docs/Jeux & stratégie 06 - Heraklios - Encart.jpg`; the
cropped cells are kept in `docs/markers_cells/`). They are used by the Standard
board view (`src/ui/standardUnits.ts`), the army builder (§79) and Placement's
unit list (§100), all through `markerTextureKey` (`src/ui/hexRender.ts:92`),
loaded in `MenuScene` (`MenuScene.ts:25`).

- **They are slightly off.** The crops are not aligned on the counters: sizes
  differ by a pixel or two (74×76, 73×77 …), and many are shifted, so a border is
  cut on one side and a strip of the neighbouring counter shows on another (the
  yellow elephant's top edge, for example).
- **They are blurry.** A 74 px scan crop is drawn at every zoom: soft when the
  board is zoomed in, and the small values are hard to read when it is zoomed out.

## Outcome

- Every counter (14 unit types × 4 player colours) is a vector graphic that looks
  as much like the original printed counter as possible: the same background
  colour, border, silhouette and value layout (attack, ranged attack, range,
  defence, movement, as printed).
- Each counter is square-on and centred: no cut border, no neighbouring strip,
  the same size and proportions for every type and colour.
- Every place that shows a counter today (the Standard view's units, the army
  builder, Placement's list) shows the vector counter, crisp at every zoom
  level, and nothing else about those screens changes.
- The values printed on a counter match the unit's stats in `src/data/units.ts`
  (a test can say so).

## Constraints

- Presentation only: no rule, engine, data or save change. The values come from
  the print counters, which `src/data/units.ts` already records ("Format on each
  physical counter: attack (rangedAttack) range / defense movement", line 19).
- The scan is the reference: `docs/Jeux & stratégie 06 - Heraklios - Encart.jpg`
  and `docs/markers_cells/`. No outside art.
- The Drawn view's figures (§64) are not changed.
- A page may load only what Vite serves locally; no new runtime dependency
  unless the spec shows it is needed.
- Owes a live check (`src/ui/**`, `public/**`); the agent live check (§104) can
  produce side-by-side screenshots of the scan and the new counters for the
  owner to judge.

## Type-specific questions

### Feature
- **Users:** hotseat players (every seat), on the Board, the army builder and
  Placement.
- **Rulebook basis:** digital-only; the print counters are the visual reference.
- **Known simplification it removes:** none.
- **Open design questions:**
  1. **Format:** SVG files in `public/markers/` (loaded by Phaser as SVG textures
     at a chosen resolution, or re-rasterised per zoom), or counters drawn in code
     (Phaser `Graphics` plus text), or SVG generated from one template plus data?
  2. **Values:** drawn as text from `units.ts` (always consistent, a font choice
     needed), or traced as shapes from the scan (closer to print)?
  3. **Silhouettes:** traced by hand from the scan, one per unit type, shared by
     the four colours?
  4. **The old PNGs:** removed, or kept as a fallback or a choice?
  5. **How "as similar as possible" is judged:** a side-by-side sheet of the scan
     crop and the new counter, per type and colour, for the owner to approve.
  6. **Size and resolution** at the board's maximum zoom, and the facing mark on
     ships (drawn by the Standard view today) staying as it is.

## Assumptions I made

- A feature, not an adjustment or a fix: it adds 56 vector assets (or a generator)
  and changes how three screens draw a counter.
- "Correctly adjusted" means aligned and uniformly sized, as printed, not a
  redesign of the counters.
- The PNGs' other users, if any appear (e.g. §78 once written), take the vector
  counters too.
- Not blocked by any intent. §78, a draft in an uncommitted folder, would use these
  counters; it is linked, not a blocker.
