<!-- generated-by: heraklios/intent@0.1.5 -->
# §106 — Placement list: hyphenated names cover their count, the French hint overflows

**Type:** fix
**Originator:** §104's trial agent live check of §100, confirmed by the coordinator on the zoomed screenshots; the owner asked for the intent
**Source:** §104 `review.md` → `## Live check` (steps 1 and 10); evidence page https://claude.ai/artifact/9Q4hL57dxdFZrpBEKy9iNt, `step-01c-list-top-zoom-en.png`, `step-10e-list-top-zoom-fr.png`

## Problem

On the Placement screen's unit-type list (§100), a name with a hyphen does not
wrap and runs over the row's count: "Infantry-archers" partly covers its "×5" in
English, and "Fantassins-Archers" covers it completely in French. The French
key hint "N / Maj+N : changer de type" also runs a few pixels past the panel's
right edge. A player cannot read how many of that type are left. §100's own
owner live check did not catch it.

## Outcome

- Every unit name, in English and French, stays inside its row and clear of the
  count (wrapped onto a second line if need be), in both the Standard and the
  Drawn views.
- The key hint stays inside the panel in both languages.
- A test fails today and passes after: no name or hint, in either language, is
  wider than the space the layout gives it.

## Constraints

- Presentation only (`src/ui/`): no engine, data or save change. Player-facing
  text stays in `src/ui/i18n/`; shortening a name there changes it everywhere it
  shows, so prefer the layout fix and say so if a name must change.
- §100's behaviour (row click, N / Shift+N, hit areas, panel height following
  its rows) is unchanged.
- Owes a live check (`src/ui/**`); the agent live check (§104) can run it.

## Type-specific questions

### Fix
- **What broke:** `src/ui/placementPicker.ts` gives the name `wordWrap: { width: 80 }`,
  which breaks only at spaces, so a single hyphenated word is never wrapped and
  overruns into the right-aligned count. The hint text has no width limit at all.
- **Since when:** §100 (merge `8187021`), where the list was added.
- **Impact:** every game, on every seat's Placement screen, for the Infantry-archers
  row (French worse). Cosmetic but hides a number the player needs; no game or
  save is corrupted.
- **Reproduction:** start a game (either language), reach Placement, look at the
  Infantry-archers row and, in French, the hint under the heading.
- **The test that will fail first:** a test beside `src/ui/placementPickerLayout.test.ts`
  that, for every unit name and the hint in `en.ts` and `fr.ts`, checks the measured
  or estimated width fits the space between the counter and the count (the hint:
  the panel's inner width). Measuring Phaser text in a unit test may be impractical;
  the plan decides between a width estimate per character and a break rule
  (allow a break after a hyphen) tested on the strings.

## Assumptions I made

- A fix with `follows_up: 100`: §100's change introduced it.
- Two things the trial saw outside §100's scope are **not** in this fix: a hex
  click counts on pointer down, so starting a map drag on a highlighted hex places
  a unit; and the info line covers about 6 band hexes at the west and east
  landings. Each can become its own intent if the owner wants.
