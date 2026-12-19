<!-- generated-by: heraklios/review@0.3.0 -->
# §106 review: Placement list: hyphenated unit names cover their count, the French hint overflows

verdict: attest
tier: attested
reviewed-commit: c5f9b98e0b6c5009daeb919a56bfd51f3eb3fa72
round: 2
sampled: no
run: auto
live-check: owed
diff-read: not-needed

- **Tier: Attested, by the path table** (`src/ui/**`); `review_tier:` empty; no HIGH or CRITICAL finding.
- **Verdict: `attest`.** Round 1's rework findings (1, 2, 4) are resolved; every round-1 survivor re-run is killed by the full suite; no new finding needs rework.
- `sampled: no`: `npm run sdlc:scan -- --sample-due auto --exclude 106`: "nth approved auto change = 40, every 3, sampled: no".

## The change

- `src/ui/placementPickerLayout.ts`: a pure text-fit layer: `COURIER_ADVANCE = 0.6`, `textWidth`; `PICKER_NAME_X = 38`; `COUNT_INSET = 6`, exported; `PICKER_NAME_W` = 80.6 px (row less the name's x, the count inset, "×99" at 13 px, a 4 px gap); `wrapToWidth` (after a space, after a hyphen kept on the first line, inside a word only when it alone is too wide); `pickerNameLines`, `pickerHintLines`; `PICKER_HEADER_H` 44 → 56. Intent outcomes 1 and 2; plan subtask 2.
- `src/ui/placementPicker.ts`: draws the computed name and hint lines (no Phaser `wordWrap`); the count at `r.width - COUNT_INSET`. Subtask 3.
- `src/ui/placementPickerLayout.test.ts`: fit tests over every name and the hint in `en` and `fr`; the header test; the Courier pin at 10 and 11 px; `wrapToWidth` and `pickerHintLines` edge cases; an independent count-edge check of every name line plus a `PICKER_NAME_W` pin at 80.6; the 1100 rectangle (height 540). Outcome 3; subtask 1.
- `plan.md` (Progress only, with the correction of the plan's mutant claims), `metadata.yml`.

## Resolutions (round 1)

1. **Name clear of its count (M05, M06): resolved.** `COUNT_INSET` exported and used at `placementPicker.ts:91`; the independent count-edge test kills M05 even without the pin ("Heavy infantry: expected 134.4 to be less than or equal to 122.6"); M06 is killed by the pin only, which is acceptable: at 11 px a line's width is a multiple of 6.6 px, so none can fall between 80.6 and 84.6 — M06 is equivalent for every string, and the pin is the only possible guard.
2. **`textWidth`'s `fontPx` (M03): resolved**: the pin at 11 px; M03 fails 2 tests.
3. **The 0.6 pin is a change detector: accepted**; the real font is the live check's.
4. **M11, M15, M16: resolved**: each killed.
5. **`PICKER_NAME_X` 38 → 30 (M04b): resolved as a side effect**: the `PICKER_NAME_W` pin kills it.
6. **The plan's mutant claims: resolved** in Progress, below the marker.

## Passes

| # | Pass | Result |
| --- | --- | --- |
| 1 | Intent and plan match | pass: the rework touches only what round 1 asked for |
| 2 | Type check | pass (the only error is the owed live check) |
| 3 | Rulebook fidelity | not run: presentation only |
| 4 | Tests prove the behaviour | pass: all 9 mutants run this round killed; M06 by the pin only (acceptable, above) |
| 5 | Boundary and conventions | pass |
| 6 | Numbers in prose | findings (1, LOW) |
| 7 | Documentation | pass: README §Placement needs no change |
| 8 | Guardrails and hygiene | pass: lint 0 errors, 17 warnings, cap 17; no dependency |
| 9 | Footguns | pass |
| 10 | Architecture | pass: round 1's duplication removed |

## Type check

```
> heraklios@0.1.0 check:intent
> node scripts/check-intent.mjs

type-check: FAIL (intent 106, fix)
  error: A live check is owed and not recorded. Do the steps in intents/106-placement-list-text-overflow/review.md → ## Live check, then set live_checked: <date> in intents/106-placement-list-text-overflow/metadata.yml.
  note:  3 file(s), 165 line(s) changed outside intents/.
```

The only error is the owed live check, the owner's to clear.

## Findings

### LOW

1. **Worth a look: `placementPickerLayout.test.ts:159`: the comment says "No name today is between 80.6 and 84.6 px wide"; at 11 px no string can be.** Suggested: "at 11 px a line is a multiple of 6.6 px, so none can fall between 80.6 and 84.6: the gap is guarded by this pin alone". Same in Progress. Nit: `placementPickerLayout.ts:42` writes "x99" where the code uses "×99".

**Mutants this round** (reviewer, full `vitest run` each, restored by copy): M03 killed (2); M05 killed (1, pin; and 1 by the independent loop with the pin removed); M06 killed (1, pin; survives with the pin removed: equivalent); M11, M15, M16 killed (1 each); M19 `COUNT_INSET` 6 → 2 killed; M20 gap 4 → 3 killed; M04b `PICKER_NAME_X` 30 killed. No surviving mutant. M17 and M18 (the picker drawing raw text) are left to the live check.

## Not checked

- The rendered result (two-line names, the hint inside the panel, the first row below it, both languages and views): the live check.
- M17, M18 (wiring) and the `COUNT_INSET` use at `placementPicker.ts:91` (equivalent to the literal 6): untestable by unit tests; the live check.
- Fonts outside Chromium on this machine; Phaser's own `Text.width`.
- Whether a two-line 11 px name looks centred in its 32 px row.
- The branch is behind `main` (§105's intent and doc files only; no overlap).

## Live check

- owed: rule 1 (`src/ui/placementPicker.ts`, `src/ui/placementPickerLayout.ts`). The smoke suite cannot stand in: the change is visual and no scenario checks the picker's text. The rework changes nothing a player sees; the steps are round 1's.
- setup: the worktree's dev server on 5206 with an empty `HERAKLIOS_SAVES_DIR`, 1100×750. No test-mode shortcut reaches Placement: Menu → new game, 2 players → Army builder; each seat buys at least Infantry-archers, Heavy infantry, Light chariots, Heavy chariots, Light cavalry and Quinqueremes (10 or more of one type if the budget allows, for a two-digit count); `e2e/helpers.ts`'s `buildShipHeavyArmies` shows the clicks. Then Done for each seat → Placement.
- steps:
  1. `agent, owner judges` — English, Standard view, Placement, seat 1: zoom on the list. Every name readable and clear of its count and of the counter image; "Infantry-" / "archers" on two lines; "Heavy infantry" and the chariots on two lines.
  2. `agent, owner judges` — same screen: the hint "N / Shift+N: switch type" on one line inside the panel's border, the first row below it, about 12 px free under the hint.
  3. `agent, owner judges` — the Drawn view (lower-left toggle): steps 1 and 2 again, same result.
  4. `agent, owner judges` — Français (Menu switch), setup again; both views: "Fantassins-" / "Archers", "Fantassins Lourds" and "Cavalerie Légère" on two lines, clear of their counts; the hint on two lines ("N / Maj+N : changer de" / "type") inside the panel, above the first row.
  5. `agent` — a row click makes it current (`window.__heraklios.placement().current`) and places nothing; N / Shift+N move to the next / previous type; a hex click places a unit of the current type and its row's count drops by one.
  6. `agent, owner judges` — at 1100×750 the list still clears Abandon, Done placing, the info line and the left column (whole-canvas screenshot).
- result: pass pending owner
  - 1 `agent, owner judges`: recorded (every name clear; "Light cavalry" also wraps, clear of "×10")
  - 2 `agent, owner judges`: recorded (hint on one line inside the border; about 20 px above the first row in English, not 12)
  - 3 `agent, owner judges`: recorded (Drawn view identical)
  - 4 `agent, owner judges`: recorded (French wraps as expected; hint on two lines, about 11 px above the first row); coordinator re-run: same
  - 5 `agent`: pass; coordinator re-run: pass (row click → current, nothing placed; a hex click placed one, ×10 → ×9)
  - 6 `agent, owner judges`: recorded (clears Abandon, Done placing, the info line, the left column)
  - no owner-only step
- page: https://claude.ai/artifact/EcUq8BotDHTyAmCjHnLgx4 (private; evidence in `../heraklios-wt/live-checks/106-r2/`)

## Verified myself vs. taken on trust

- **Reviewer, in the worktree (HEAD c5f9b98):** `npm run verify` exit 0 (lint 0 errors, 17 warnings; 128 files, 2042 passed, 2 skipped); `check:intent` exit 1, only the owed live check (3 files, 165 lines); `npm run e2e` exit 0, 82 passed; 11 mutant runs (above); `git diff 10a09f6 HEAD`: the rework touches only the four files, `plan.md` below the marker; nothing pushed; restored by copy, `git status --short` clean.
- **Coordinator, re-run:** `npm run verify`: 128 files, 2042 passed, 2 skipped; lint 0 errors, 17 warnings. `npm run check:intent`: FAIL only on the owed live check, 3 files, 165 lines. `npm run e2e`: 82 passed. Mutants (full suite each, restored by copy): **M03** killed (2 failed), **M05** killed (1), **M06** killed (1), **M11** killed (1), **M15** killed (1), **M16** killed (1). `git status --short` clean. All match the reviewer and the implementer.
- **Taken on trust:** round 1's Chromium Courier measurements and Phaser default-font finding; that 66f00c4 failed before the fix (on the import).

## KonMari check

Tidy-up commits (base 15256dc): 18b3940 (comment wording: "×99", why the 80.6 pin guards the gap), a9e5bb4 (`PICKER_ROW_W`, one row width for the row rectangle and the name room); record cd2fd1a (`outcome: kept`).

- **Coordinator, re-run:** `npm run verify` exit 0: 128 files, 2042 passed, 2 skipped (unchanged); lint 0 errors, 17 warnings (unchanged).
- **Coordinator, re-run:** `npm run check:intent`: FAIL only on the owed live check; 3 files, 169 lines (165 before: the comment lines and the new constant).
- **Coordinator, re-run:** killed mutants re-applied to the moved lines, full suite each, restored by copy: M03 (2 failed), M05, M06, M11, M15, M16, M04b (1 each), M01 `PICKER_HEADER_H` 44 (2), and new K1 `PICKER_ROW_W = PICKER_W - 4` (2): all killed. `git status --short` clean.
- **Coordinator, re-run:** `npm run e2e`: first run 81 passed, 1 failed (the failing scenario's name was not captured by my filter); immediate re-run 82 passed. Judged a flake: the tidy-up changes two comments and replaces `PICKER_W - 8` with a constant of the same value (confirmed by the reviewer's read below), and round 2's e2e passed 82 on the code before it. Recorded here, not hidden.
- Size baseline: `placementPickerLayout.ts` is not budgeted; no ceiling changed.
- **Reviewer's read of the KonMari commits only:** pass. Within reach (the second `PICKER_W - 8` is the line the intent's expression duplicated); no test assertion or case changed (one comment); no dependency, no `eslint-disable`; principles 5 to 12 respected; no behaviour change (`PICKER_ROW_W` = 152 at both uses, declared before both); the record in its own commit, `outcome: kept` alone on its line, both commits under `## Tidied`.

# Round 1 (history)

verdict: rework
tier: attested
reviewed-commit: 10a09f6a26bb04e787268f8da0da61506779620f
round: 1
sampled: no
run: auto
live-check: owed
diff-read: not-needed

- **Tier: Attested, by the path table** (`src/ui/**`); `review_tier:` empty; no HIGH or CRITICAL finding.
- **Verdict: `rework`:** the fix is sound, but its tests do not prove the outcome it exists for (findings 1 and 2); all findings are mechanical.
- `sampled: no` for a rework round.

## The change

- `src/ui/placementPickerLayout.ts`: a pure text-fit layer: a Courier width estimate (`COURIER_ADVANCE = 0.6`, `textWidth`), `PICKER_NAME_X = 38` (a literal before), `PICKER_NAME_W` = 80.6 px (the row less the name's x, the count's inset, "×99" at 13 px and a 4 px gap), `wrapToWidth` (breaks after a space, after a hyphen kept on the first line, inside a word only when it alone is too wide), `pickerNameLines`, `pickerHintLines`; `PICKER_HEADER_H` 44 → 56 for two hint lines. Intent outcomes 1 and 2; plan subtask 2.
- `src/ui/placementPicker.ts`: draws `pickerNameLines(...).join('\n')` at `PICKER_NAME_X` (no Phaser `wordWrap`) and `pickerHintLines(...).join('\n')`. Subtask 3.
- `src/ui/placementPickerLayout.test.ts`: fit tests over every `units` name and the hint in `en` and `fr` (`messagesFor`), a header-height test, a pin of `COURIER_ADVANCE`, four `wrapToWidth` cases, the pinned 1100 rectangle (height 528 → 540). Outcome 3; subtask 1.
- `plan.md` (Progress only), `metadata.yml` (`status`, `auto_round`).

## Passes

| # | Pass | Result |
| --- | --- | --- |
| 1 | Intent and plan match | pass |
| 2 | Type check | pass |
| 3 | Rulebook fidelity | not run: presentation only |
| 4 | Tests prove the behaviour | findings (1, 2, 4): 9 of 20 mutants survived |
| 5 | Boundary and conventions | pass: pure layout tested; picker only draws; no state, save or i18n text change |
| 6 | Numbers in prose | findings (6, LOW) |
| 7 | Documentation | pass: README §Placement needs no change |
| 8 | Guardrails and hygiene | pass: lint 17 warnings, cap unchanged, no dependency |
| 9 | Footguns | pass |
| 10 | Architecture | pass, one duplication (finding 1) |

## Type check

```
> heraklios@0.1.0 check:intent
> node scripts/check-intent.mjs

type-check: PASS (intent 106, fix)
  note:  3 file(s), 141 line(s) changed outside intents/.
```

## Findings

### MEDIUM

1. **Needs rework: `placementPickerLayout.ts:43`: nothing tests that a name stays clear of its count**, the outcome this fix exists for. The fit tests compare each line with `PICKER_NAME_W`, which the code under test defines: dropping `- textWidth('×99', 13)` from it (M05) or the `- 4` gap (M06) survives the full suite. Under M05 "Heavy infantry", "Light chariots" and "Heavy chariots" (92.4 px) go back to one line ending at x 130.4, past a two-digit count starting at 122.6: the very overlap §106 fixes. The count's inset is also defined twice: `COUNT_INSET = 6` (layout :41) and a literal `r.width - 6` (`placementPicker.ts:91`). Fix: export `COUNT_INSET` and use it at `placementPicker.ts:91`; add a test that computes the count's left edge independently, `pickerRowRect(1100, 0).width - COUNT_INSET - textWidth('×99', 13)`, and asserts for every name line in both languages `PICKER_NAME_X + textWidth(line, 11) + 4 <= countLeft` (or pins `PICKER_NAME_W` with `toBeCloseTo(80.6)`). Must kill M05 and M06.
2. **Needs rework: `placementPickerLayout.ts:35`: `textWidth`'s `fontPx` is untested** (M03, `* 10` in place of `* fontPx`, survives): the pin checks only 10 px, the value the mutant hard-codes. Under it "Light cavalry" stays on one line, 85.8 px real against 80.6 px of room. Fix: add a second size to the pin, e.g. `expect(textWidth('abcde', 11)).toBeCloseTo(33)`. Must kill M03.

### LOW

3. **Worth a look: `placementPickerLayout.test.ts:128-132`: the 0.6 pin proves nothing about the real font**; it is a change detector. The reviewer checked the font itself: Phaser's default `fontFamily` is `'Courier'` (`node_modules/phaser/src/gameobjects/text/TextStyle.js:15,79`); nothing in `src/ui`, `src/scenes`, `src/main.ts` or `index.html` sets a family; in Playwright Chromium on this machine "Courier" is Courier New at 0.6001 em ("Infantry-" at 11 px 59.41 px vs 59.40 estimated; "×99" at 13 px 23.40; the English hint 144.02 against 144 px, inside the 8 px padding). Other browsers and systems not measured. An e2e reading each row's Phaser `Text.width` through the dev hook would prove it; not required by the plan.
4. **Needs rework: three `wrapToWidth` / `pickerHintLines` mutants survive** (equivalent on today's strings, wrong in general): M11 (flush pushes empty lines: a blank first line when the first word is too long), M16 (`line = rest`: the space after a carried word is lost), M15 (hint width `PICKER_W`, no padding). Fix: extend the over-long-word case (`test.ts:144-146`) with `lines[0] !== ''`; add `wrapToWidth('aa bb cc dd', 10, 30)` → `['aa bb', 'cc dd']`; add a `pickerHintLines` case on a synthetic 25-character string that must wrap. Must kill M11, M15, M16.
5. **Worth a look: `placementPickerLayout.ts:39`: `PICKER_NAME_X` 38 → 30 survives** (M04b): at 30 the name overlaps the counter image (it ends at 4 + 30 = 34). The value is unchanged from §100; the live check covers it.
6. **Worth a look: `plan.md`, Tests: two claims are wrong.** The "hyphen on the second line" mutant is not killed by the "joined back" assertion (`join('')` reads the same); only the hyphen unit case kills it (M09). "Dropping the hyphen break" fails 1 test, not 3 (M08). Above the Progress marker; record the correction in Progress.

**Mutants** (reviewer, full `vitest run` each, restored by copy): M01 `PICKER_HEADER_H` 44 killed (2); M02 advance 0.5 killed (pin only); **M03 survived**; **M04b survived**; **M05 survived**; **M06 survived**; M07 `<=`→`<` killed; M08 no hyphen break killed (1); M09 hyphen on line 2 killed (1); M10 space dropped killed; **M11 survived**; M12b no in-word split killed; M13 no `trimEnd` killed; M14 names at 10 px killed; **M15 survived**; **M16 survived**; **M17** hint drawn raw and **M18** name drawn raw survived (presentation wiring, untested: the live check). The rework is expected to kill M03, M05, M06, M11, M15, M16.

## Not checked

- The rendered result (two-line names, hint inside the panel, first row below it, both languages and views): no e2e looks at the picker's text, and `placement-choose-type.spec.ts` uses the ship-heavy army, which has no Infantry-archers. The live check.
- Fonts outside Chromium on this Windows machine; Phaser's own `Text.width` with its padding.
- Whether a two-line 11 px name looks centred in its 32 px row (two 12 px lines, 24 px).
- The failing-first commit fails on the import of functions not yet written (the plan accepted that).
- `server/fileSaveFs.test.ts` "rename fails transiently … real pause" failed once under mutation load: an unrelated flake.

## Live check

- owed: rule 1 (`src/ui/placementPicker.ts`, `src/ui/placementPickerLayout.ts`). The smoke suite cannot stand in: the change is visual and no scenario checks the picker's text.
- setup: the worktree's dev server on 5206 with an empty `HERAKLIOS_SAVES_DIR`, 1100×750. No test-mode shortcut reaches Placement: Menu → new game, 2 players → Army builder; each seat buys at least Infantry-archers, Heavy infantry, Light chariots, Heavy chariots, Light cavalry and Quinqueremes (10 or more of one type if the budget allows, for a two-digit count); `e2e/helpers.ts`'s `buildShipHeavyArmies` shows the clicks. Then Done for each seat → Placement.
- steps:
  1. `agent, owner judges` — English, Standard view, Placement, seat 1: zoom on the list. Every name readable and clear of its count and of the counter image; "Infantry-" / "archers" on two lines; "Heavy infantry" and the chariots on two lines.
  2. `agent, owner judges` — same screen: the hint "N / Shift+N: switch type" on one line inside the panel's border, the first row below it, about 12 px free under the hint.
  3. `agent, owner judges` — the Drawn view (lower-left toggle): steps 1 and 2 again, same result.
  4. `agent, owner judges` — Français (Menu switch), setup again; both views: "Fantassins-" / "Archers", "Fantassins Lourds" and "Cavalerie Légère" on two lines, clear of their counts; the hint on two lines ("N / Maj+N : changer de" / "type") inside the panel, above the first row.
  5. `agent` — a row click makes it current (`window.__heraklios.placement().current`) and places nothing; N / Shift+N move to the next / previous type; a hex click places a unit of the current type and its row's count drops by one.
  6. `agent, owner judges` — at 1100×750 the list still clears Abandon, Done placing, the info line and the left column (whole-canvas screenshot).

## Verified myself vs. taken on trust

- **Reviewer, in the worktree:** `npm run verify` exit 0 (build ok; lint 17 warnings, cap 17 unchanged; 128 files, 2039 passed, 2 skipped); `check:intent` PASS (3 files, 141 lines); `npm run e2e` exit 0, 82 passed, including `placement-choose-type.spec.ts` and `placement.spec.ts`; 20 mutant runs (above); Chromium canvas measurements of Courier; Phaser's `TextStyle.js`; `fontFamily` grep; `PICKER_NAME_W` 80.6, hint widths 144 / 162, rectangle height 540 recomputed; nothing pushed; restored by copy, `git status --short` clean.
- **Coordinator, re-run:** `npm run verify`: 128 files, 2039 passed, 2 skipped; lint 0 errors, 17 warnings. `npm run check:intent`: PASS, 3 files, 141 lines. `npm run e2e`: 82 passed. Mutants **M03** (`textWidth` `* 10`), **M05** (no count width in `PICKER_NAME_W`), **M06** (no 4 px gap): each full suite 2039 passed, **survived**, as the reviewer found. Restored by copy; `git status --short` clean. All match the reviewer and the implementer, except the implementer's "hyphen break dropped: 3 failed" (the reviewer and the plan's arithmetic say 1; finding 6).
- **Taken on trust:** that 66f00c4 failed before the fix (it fails on the import).
