<!-- generated-by: heraklios/build-plan@0.2.0 -->
# §106 plan — Placement list: hyphenated unit names cover their count, the French hint overflows

Intent: [intent.md](intent.md)

Approved before any code exists. If the plan turns out wrong mid-execution,
stop, fix the plan, and re-approve — don't push through.

## Goal

Every unit name in the Placement list, in English and French, fits between its
counter and its count (on two lines if need be), and the key hint fits inside the
panel, in both views. The fit is computed by pure layout code and pinned by a
test over every name and hint in both language tables, so a later rename that
overflows fails `verify`.

## Risks

- **A test that passes whatever the code does.** The fit test must check the
  lines the picker actually draws: the picker calls the same pure function the
  test calls, and the test reads the strings from `en.ts` / `fr.ts`, not a copy.
- **Width estimate wrong for the real font.** The texts set no `fontFamily`, so
  Phaser draws them in its default, Courier, a monospace font whose advance is
  0.6 em. The estimate is `chars × 0.6 × fontSize`. If any style in the list sets
  another family later, the estimate stops holding: the constant's comment says so.
- **Header height.** A two-line hint needs a taller header; that moves the rows
  down 12 px and changes the pinned 1100 rectangle (height 528 → 540). The other
  layout tests (clear of the HUD, inside the canvas, right of the pan slack, the
  east-seat hex) must stay green unchanged.
- **The live check (§104)**: it is owed by path; stale line citations below are
  re-read by the implementer before editing.
- The lint warning cap stays as it is.

## Verified against the codebase

Re-read on `main` at `499d689`.

- `src/ui/placementPicker.ts:86` — the name text: `fontSize: '11px'`, `wordWrap: { width: 80 }`, origin (0, 0.5) at `r.left + 38`; wraps only at spaces, so "Infantry-archers" never wraps.
- `src/ui/placementPicker.ts:91` — the count: `fontSize: '13px'`, right-aligned at `r.left + r.width - 6`.
- `src/ui/placementPicker.ts:60-61` — heading (13px) at `panel.top + 6`, hint (10px) at `panel.top + 24`, through `text()` (line 66), no width limit.
- `src/ui/placementPicker.ts:139-140` — `slot.name.setText(unitName(row.typeId))`, `slot.count.setText(...pickerLeft(row.left))`.
- `src/ui/placementPickerLayout.ts:16-25` — `PICKER_W = 160`, `PICKER_ROW_H = 34`, `PICKER_HEADER_H = 44`, `PICKER_PAD_X = 8`; `pickerRowRect` width `PICKER_W - 8` (152).
- `src/ui/placementPickerLayout.test.ts:50-52` — pins `pickerRect(1100, 14)` to `{ left: 922, top: 40, width: 160, height: 528 }`.
- `src/ui/i18n/en.ts:15` `'fantassins-archers': 'Infantry-archers'`; `en.ts:148` hint `'N / Shift+N: switch type'` (24 chars: 144 px at 10px Courier, exactly the panel's inner width); `fr.ts:134` `'N / Maj+N : changer de type'` (27 chars, 162 px).
- `src/ui/i18n/index.ts:77` — `messagesFor(lang)`, for reading both tables in a test.
- No `fontFamily` anywhere in `src/ui`, `src/scenes`, `src/main.ts` (grep): every list text is Phaser's default Courier.

## Where this goes

- **Modules touched:** `src/ui/placementPickerLayout.ts` (the fit: text metrics, name lines, hint lines, header height), `src/ui/placementPicker.ts` (draws the lines it is given), `src/ui/placementPickerLayout.test.ts`.
- **New modules:** none.
- **Why there:** the layout file is the list's pure geometry (§100), tested without Phaser; the picker stays drawing only (`docs/architecture.md`, presentation split; no rule involved).
- **Budget lines:** none (both files are well under 500 lines).

## Subtasks

1. **Failing-first test.** In `placementPickerLayout.test.ts`, for `en` and `fr`
   (`messagesFor`): every `units` name's `pickerNameLines(name)` has at most 2
   lines, each at most `PICKER_NAME_W` wide by the estimate, and joined back
   (minus the inserted breaks) equals the name; `pickerHintLines(hint)` lines each
   fit `PICKER_W - 2 * PICKER_PAD_X`, at most 2. It fails today (the functions do
   not exist). Commit.
2. **Layout.** In `placementPickerLayout.ts`: `COURIER_ADVANCE = 0.6` with its
   comment; `textWidth(text, fontPx)`; `PICKER_NAME_X = 38`; `PICKER_NAME_W` = the
   row width minus the name's x, the count's 6 px inset, the widest count text
   ("×99" at 13px) and a 4 px gap; `wrapToWidth(text, fontPx, width)`, which breaks
   after a space or after a hyphen (the hyphen stays on the first line), and only
   inside a word with neither when one word alone is too wide;
   `pickerNameLines(name)` and `pickerHintLines(hint)` on top of it; and
   `PICKER_HEADER_H` raised to fit the heading and two hint lines (56). Update the
   pinned 1100 rectangle (height 540) with a one-line reason. Commit.
3. **Picker.** `placementPicker.ts` sets the name to `pickerNameLines(...).join('\n')`
   (no Phaser `wordWrap`), places it at `PICKER_NAME_X`, and sets the hint to
   `pickerHintLines(...).join('\n')`. A two-line name stays vertically centred
   (origin y 0.5) inside its 32 px row: two 11px lines fit. Commit.
4. README: no "Known simplification" is touched; nothing to add. Set
   `status: in-review`, append `## Progress`.

## Tests

- **Failing first:** subtask 1's test (both languages, every name, the hint).
- Mutants that must be killed: `COURIER_ADVANCE` 0.6 → 0.5 (French hint and
  "Fantassins-Archers" then count as fitting on one line: the line-count or
  width assertion fails); dropping the hyphen break (a name stays one too-wide
  line); keeping the hyphen on the second line (the "joined back" assertion);
  `PICKER_HEADER_H` back to 44 (a test that the header holds the heading plus
  `pickerHintLines(fr hint).length` lines of 10px and the first row starts below it).
- `wrapToWidth` unit cases: fits on one line; breaks at the last space that fits;
  breaks after a hyphen; a single over-long word with no break point is split
  inside the word, never returned too wide.
- The existing layout tests stay green with only the pinned height changed.

## Validation

- `npm run verify` green, lint warnings at the cap or below.
- `npm run check:intent` PASS.
- `npm run e2e` (paths under `src/ui/`).
- **Live check** (owed by `src/ui/**`): on Placement at 1100×750, in English and
  in French, in the Standard and the Drawn views: every row's name is readable
  and clear of its count (Infantry-archers / Fantassins-Archers on two lines),
  the hint sits inside the panel, the first row sits below the hint, and the list
  still clears Abandon, Done placing, the info line and the left column; a row
  click and N / Shift+N still pick.

## Assumptions I made

- The fix is in the layout, not the wording: no name or hint text changes.
- The header is always tall enough for two hint lines (even in English, where the
  hint fits on one): simpler than a language-dependent height threaded through
  every `pickerRect` call, at the cost of 12 px of space under the English hint.
- The widest count is "×99": no seat has 100 or more units of one type.

## Progress

<!-- The implementer appends here, one entry per phase: date, commits, what
shipped, test counts, anything that diverged from the plan. Nothing above
this line is the implementer's to edit. -->

### 2026-12-19 — implementation (subtasks 1-4)

- Commits: failing-first test, the layout and picker fix, then a test pinning the Courier advance and this entry.
- Shipped: `placementPickerLayout.ts` gained `COURIER_ADVANCE`, `textWidth`, `PICKER_NAME_X`, `PICKER_NAME_W`, `wrapToWidth`, `pickerNameLines`, `pickerHintLines`; `PICKER_HEADER_H` 44 to 56 (pinned 1100 rectangle height 540). `placementPicker.ts` draws those lines (no Phaser `wordWrap`).
- Tests: full suite 2038 passed, 2 skipped before the last test; 16 in `placementPickerLayout.test.ts` after. Lint 17 warnings (cap unchanged). e2e and live check not run by me.
- Divergence: the plan's mutant `COURIER_ADVANCE` 0.6 to 0.5 was NOT killed by the fit tests (they use the same estimate, so they stay self-consistent); I added a test pinning the constant and `textWidth`, which kills it. The other mutants (no hyphen break, header back to 44) were killed.

### 2026-12-19 — round 1 rework

- Shipped: `COUNT_INSET` exported and used by the picker; a test computing the count's left edge independently and a pin of `PICKER_NAME_W` (80.6); `textWidth` pinned at a second size; the `wrapToWidth`/`pickerHintLines` cases for empty first line, the carried space and the padded hint width.
- Mutants killed (layout test file, plus a full-suite run for M03 and M05): M03 `* 10`, M05 no count width, M06 no 4 px gap (only by the `PICKER_NAME_W` pin: no name today is between 80.6 and 84.6 px), M11, M15, M16.
- Correction to the plan's Tests: the "hyphen on the second line" mutant is killed only by the hyphen unit case, not by the "joined back" assertion; and dropping the hyphen break fails 1 test, not 3.
