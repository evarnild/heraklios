<!-- generated-by: heraklios/intent@0.1.5 -->
# §114 — Vector counters: the details the trace lost

**Type:** feature
**Originator:** the owner, reading §108's live check (2026-12-20): "for the archers and foot archers, we need to see the bow strings. We also need to see the light cavalry reins, the elephant defense is missing is lower side. Most boats are not good. We need to see the numbers of rows of oars on triremes. I would say, let's deliver them as is for now and improve them in a next intent"
**Source:** `intents/108-vector-unit-counters/review.md` → `## Live check` (round 2, steps 1, 2, 4 and 5, which the owner judged). Evidence page: https://claude.ai/artifact/QYeMc7x2BD787uasVf9EvR

## Problem

§108 replaced the scanned counters with vector counters. The silhouettes were traced from the averaged scan by `tools/counter-trace/` and committed as `src/ui/counterArt/silhouettes.ts`. Each one scores at least 0.90 overlap with the scan. The owner compared them with the print and found details that the overlap score does not measure:

- **Archers and foot archers** (`archers`, `fantassins-archers`): the bow string is missing. Only the bow's limbs and the arrow are drawn; the scan shows a thin string.
- **Light cavalry** (`cavalerie-legere`): the reins are missing. Only a short stub under the chin is left.
- **Elephants**: "the elephant defense is missing is lower side". Either the defence value in the bottom-left corner is not visible (`units.ts` has `defense: 5`, so the data is there), or the lower part of the drawing (the elephant's protection or legs) is missing. The spec must settle which.
- **Ships**: "most boats are not good". On triremes and quinqueremes the hull is no longer a closed shape: it shows only as fragments under the sail and deck block. Galleys and biremes keep a solid hull. Whether those two are good enough is for the owner to say.
- **Triremes**: you need to be able to count the rows of oars (three on a trireme), as on the print.

Thin strokes (a string, a rein, an oar line) are one or two scan pixels wide. The averaging and thresholding of the trace erase them, and an overlap score barely notices they are gone.

## Outcome

- The archers' and foot archers' counters show a bow string, and the light cavalry's counter shows reins, recognisably like the print, in all four colours.
- The elephant's counter shows what the owner found missing on its lower side.
- Every ship counter has a whole, closed hull. The trireme counter shows its rows of oars so they can be counted, and the other ships show theirs as printed.
- The owner approves the result in a live check, on a side-by-side sheet of the scan and the new counter, per type and colour. The other types and every screen that shows counters stay as §108 left them.

## Constraints

- Presentation only: no rule, engine, data or save change. The values still come from `src/data/units.ts`.
- The scan stays the reference (`docs/Jeux & stratégie 06 - Heraklios - Encart.jpg`, `docs/markers_cells/`). No outside art.
- `silhouettes.ts` is generated: a change goes through `tools/counter-trace/`, or through a recorded and committed addition the tool applies. `trace.mjs --check` must keep matching the committed files. A hand edit to the generated file would be overwritten by the next run.
- Licence: the traced silhouettes, the sheet and the crops are derived from the print art and are listed as non-MIT in the README (§108, finding 5a). Anything added for these details is too.
- AC8's overlap floor (at least 0.90 per type) still holds, or the spec says why a detail justifies a different measure.
- The Scanned style, the Drawn view and the counters' size and placement do not change.
- A live check is owed (`src/ui/**`), and the owner judges the likeness.

## Type-specific questions

### Feature
- **Users:** hotseat players, on the Board, the army builder and Placement.
- **Rulebook basis:** digital-only. The print counters are the visual reference.
- **Known simplification it removes:** none.
- **Open design questions:**
  1. **How thin strokes survive:** trace them separately (for example a line or skeleton pass on the averaged scan for strokes under a set width), add them as stroked paths drawn over the filled silhouette, or change the trace's threshold or resolution for those types?
  2. **The elephant:** which is missing, the defence value (hidden by the silhouette, or drawn outside the counter) or the lower part of the drawing? A side-by-side crop of the scan and the counter should settle it before the spec.
  3. **The ships:** a closed hull for every ship by construction (for example the outer contour filled), with the sail and the deck as separate shapes; and the oar rows as strokes so they can be counted. Which ships does "most boats" cover: all four, or only triremes and quinqueremes?
  4. **How likeness is measured beyond overlap:** a per-detail check the tool reports (string present, reins present, closed hull, number of oar rows), so a regression is caught without a live check?

## Assumptions I made

- A feature, not a fix: §108's acceptance criteria are met (overlap at least 0.90), and the owner delivered it as is, so this improves the art rather than repairing a broken behaviour. `follows_up` is left empty for that reason.
- "Most boats" means at least triremes and quinqueremes, where the live check saw a broken hull. The spec asks about galleys and biremes.
- The owner's reading is of the Vector style only. The Scanned style is untouched.
- Not blocked by any intent: §108 is merged (c068a11).
