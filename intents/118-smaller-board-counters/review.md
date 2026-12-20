<!-- generated-by: heraklios/review@0.3.0 -->
# §118 review: smaller counters on the board

verdict: attest
tier: attested
reviewed-commit: 3e4e29a
round: 2
sampled: no
run: auto
live-check: owed
diff-read: not-needed

- **Tier: Attested.** The path table sets it (`src/ui/**`, `e2e/**`), and there is no HIGH or CRITICAL finding.
- **Verdict: `attest`.** Both round-1 findings are closed and nothing new is broken.
- **KonMari:** not run, because §118 is an adjustment.
- **`sampled: no`:** carried from round 1's `sdlc:scan`.

## The change

As round 1 describes, plus:
- fa5d2b1: one comment line in `src/ui/unitMarkSpec.ts:4`, now "11 px from the centre of a 35.2 px counter (the old width)";
- the intent's Outcome, amended for F1 (a).

`main` moved only by §119 and §120 intent files.

## Resolutions

| Round-1 finding | Status |
| --- | --- |
| F1, MEDIUM: the Drawn view's marks move 2 px inward | **Decided (a)** by the maintainer ("/auto 118 a"). The intent's Outcome is amended. The code is unchanged, as (a) requires. |
| F2, LOW: wrong comment at `unitMarkSpec.ts:4` | **Resolved** by fa5d2b1. |
| LOW: the chevron's outline is about 0.5 px past the right edge | **Carried** to live-check step 2. §119 moves the chevron anyway. |
| LOW: `counterLayout.test.ts:137` computes with 35.2 | **Carried.** The arithmetic is correct; it is not a defect. |
| §117 merge note | **Carried** unchanged (round 1, Findings). |

## Passes

| # | Pass | Result |
| --- | --- | --- |
| 1 | Intent and plan match | pass: matches the amended intent |
| 2 | Type check | the owed live check only |
| 3 | Rulebook fidelity | not run: presentation only |
| 4 | Tests prove the rule | pass: M1 re-run and killed; M2 to M4's lines are unchanged since round 1 |
| 5 | Boundary and conventions | pass |
| 6 | Numbers in prose | pass |
| 7 | Documentation | pass |
| 8 | Guardrails | pass: lint 17, cap untouched |
| 9 | Footguns | pass |
| 10 | Architecture | pass |

## Type check

```
type-check: FAIL (intent 118, adjustment)
  error: A live check is owed and not recorded. Do the steps in intents/118-smaller-board-counters/review.md → ## Live check, then set live_checked: <date> in intents/118-smaller-board-counters/metadata.yml.
  note:  4 file(s), 31 line(s) changed outside intents/.
```

Its only error is the owed live check, which is the maintainer's gate.

## Findings

None new. The carried LOWs are listed under Resolutions.

## Not checked

- How the counters look at zoom 0.4, 1 and 2.5 in both styles: the live check.
- Vector sharpness at `MAX_ZOOM` with the 141 px texture: arithmetic only.
- The Drawn view's marks, seen live: live-check step 6.
- Whether the Scanned PNG crops are centred.

## Live check

**Owed** by rule 1 (`src/ui/**`) and rule 3 (visual).

**Setup:** worktree `C:/Users/eric/src/heraklios-wt/118-smaller-board-counters`, `npm run dev -- --port 5218 --strictPort --host 127.0.0.1`. The counter style is picked on the Menu (Vector | Scanned). Start the Board from the Menu's test-mode shortcut.

**Steps:**
1. **[agent]** Vector style, zoom 1. Every Board counter is 28.16 px wide (±0.001), read through `window.__heraklios`, about 29.2 px tall, centred in its hex, with terrain showing around it.
2. **[agent, owner judges]** Zoom 0.4, 1 and 2.5, in the movement phase, with a charged cavalry if possible.
   - The counters are clearly smaller than the hex.
   - The marks sit on the counter, and the chevron's outline is at most about 0.5 px past the right edge.
   - At 2.5 the digits are sharp.
   - The owner judges the size and whether the marks crowd the digits.
3. **[agent, owner judges]** Steps 1 and 2 in the Scanned style.
4. **[agent]** Placement, in both styles. A placed unit is 28.16 px wide, and the Placement list's chips are unchanged (within 22×30 px).
5. **[agent]** Army builder, in both styles. The counters are the same size as on `main` (60 px tall).
6. **[agent, owner judges]** Drawn view at zoom 1 and 2.5, compared with `main`. The figures and bases are the same size, and the marks are 2 px closer to the centre on each axis (F1, decided (a)).

**Result (2026-12-21, commit 15c13ab):** `result: pass pending owner`. No step failed. Steps 2, 3 and 6 are for the maintainer to judge.

- 1 [agent]: pass. All 10 Board counters are 28.16 × 29.159 px, centred (offset 0,0), 76.5% of the hex's height.
- 2 [agent, owner judges]: recorded.
  - A charged light cavalry was seen at zoom 0.4, 1 and 2.5.
  - The chevron sticks out 0.32 to 0.72 px past the right edge (the step said "at most about 0.5 px"), and about 0.7 px above the top edge.
  - Vector digits are sharp at 2.5.
- 3 [agent, owner judges]:
  - Step 1's part passes: every Scanned counter is 28.16 px wide, its height following its picture.
  - Step 2's part is recorded: the chevron's overshoot is the same as Vector, and Scanned digits are soft at 2.5, as on `main`.
- 4 [agent]: pass. A placed unit is 28.16 px wide in both styles, and the list chips are 22 px tall. Vector chips are 0.028 px narrower than on `main`.
- 5 [agent]: pass. The army builder's counters are 60 px tall, as on `main`. Vector widths are 0.077 px narrower (57.945 against 58.022).
- 6 [agent, owner judges]: measured parts pass. The figures and bases are pixel-identical to `main` outside the marks, and the marks moved 2 px towards the centre on each axis.
- For the maintainer: on the smaller counter, the dot hides the top-left digit and the chevron the top-right one. §117 and §119 move both marks.

**Coordinator, re-run:**
- Steps 1 and 4 were re-run with the agent's script, both servers on temporary saves folders.
- Step 1's readings are identical.
- Step 4 differs only in which hex the unit was placed on; its widths and heights are identical.

**Page (private):** https://claude.ai/artifact/3mK2vje2CgTWRYzpraHqSz

## Verified myself vs. taken on trust

**Reviewer:**
- HEAD 3e4e29a, `main...HEAD` read.
- `npm run verify`: 136 files, 2113 passed, 2 skipped, lint 0 errors and 17 warnings.
- `check:intent`: exit 1, on the owed live check only.
- M1 (`HEX_SIZE * 1.28` → `1.6`) killed by "§118: counters are 80% of their old width and the marks stay on them".
- `git status` was clean.

**Coordinator, re-run:**
- `npm run verify`: 136 files, 2113 passed, 2 skipped. Lint 0 errors, 17 warnings.
- `npm run check:intent`: FAIL, on the owed live check only (pasted above). 4 files, 31 lines.
- M1 on the full suite: **killed** by the same test (1 failed, 2112 passed). Restored by copy, and `git status --short` was clean.
- `npm run e2e`: **87 passed**.

**Taken on trust:**
- round 1's M2 to M4 kills, whose lines are unchanged;
- Phaser drawing the stroke half on each side of the line;
- the Scanned PNGs being centred.

# Round 1 (history)

verdict: rework
tier: attested
reviewed-commit: b7ba272
round: 1
sampled: no
run: auto
live-check: owed
diff-read: not-needed

- **Tier: Attested.** The path table sets it (`src/ui/**`, `e2e/**`), and there is no HIGH or CRITICAL finding.
- **Verdict: `rework`.**
  - F1 needs the maintainer's decision: the Drawn view's marks move too.
  - F2 is a wrong comment.
  - The maintainer answered F1 with (a) on 2026-12-20 ("/auto 118 a"). The intent is amended and the rework follows.
- **`sampled: no`:** `npm run sdlc:scan -- --sample-due auto --exclude 118` printed "nth approved auto change = 44, every 3, sampled: no".

## The change

- `src/ui/hexRender.ts:5-9`: `BOARD_COUNTER_WIDTH` goes from `HEX_SIZE * 1.6` (35.2 px) to `HEX_SIZE * 1.28` (28.16 px). The counter is about 29.19 px tall, 76.6% of the hex's 38.11 px. `standardUnits.ts:36` (Board and Placement, both styles) and `vectorCounters.ts:50` (the texture size) follow.
- `src/ui/unitMarkSpec.ts:2-5, 27-28`: a new `CORNER` (11 scaled by the width over 35.2, to 0.5 px) is 9. The activity mark becomes (-9,-9) and the charge (9,-9).
- `src/ui/unitMarkSpec.test.ts`: pins the width at `HEX_SIZE*1.28` and the marks at ±9, with `charge.x + radius ≤ W/2`.
- `e2e/counter-style.spec.ts:9, 77, 81, 91`: the expected width is the imported `BOARD_COUNTER_WIDTH`.

## Passes

| # | Pass | Result |
| --- | --- | --- |
| 1 | Intent and plan match | findings (1): F1 |
| 2 | Type check | pass: 4 files, 31 lines |
| 3 | Rulebook fidelity | not run: presentation only |
| 4 | Tests prove the rule | pass: 4 of 4 mutants killed. The e2e now proves only the wiring (display width = the constant). The unit test pins the value. |
| 5 | Boundary and conventions | pass |
| 6 | Numbers in prose | findings (1): F2 |
| 7 | Documentation | pass |
| 8 | Guardrails | pass: lint 17, cap unchanged |
| 9 | Footguns | pass |
| 10 | Architecture | pass: `unitMarkSpec` → `hexRender`, ui → ui, both pure |

## Type check

```
> heraklios@0.1.0 check:intent
> node scripts/check-intent.mjs

type-check: PASS (intent 118, adjustment)
  note:  4 file(s), 31 line(s) changed outside intents/.
```

## Findings

- **F1, MEDIUM. The Drawn view's status marks move as well** (`src/ui/drawnUnits.ts:88` through `unitMarkGraphics.ts` → `MARK`). The Drawn base stays `HEX_SIZE*0.78` = 17.16 px, so on an unchanged figure both marks move 2 px inward: from 15.6 px off the centre to 12.7 px. The intent said the Drawn view's figures are unchanged.
  - **Needs decision:** (a) accept it and record it, or (b) give the Drawn view its own offsets.
  - **Decided (a)** (maintainer, 2026-12-20: "/auto 118 a"). The intent's Outcome now says the Drawn view's marks follow the counters' offsets.
- **F2, LOW. `src/ui/unitMarkSpec.ts:4`:** "a mark sits 11 px in from the corner of a 35.2 px counter" is wrong. 11 px is the distance from the centre. **Needs rework:** "11 px from the centre of a 35.2 px counter (the old width)".
- **LOW, for the live check:** the chevron's 4 px outline reaches about 14.59 px from the centre, about 0.5 px past the counter's right edge (14.08). The bound in the test does not count the outline. §119 moves the chevron to the middle of the right edge anyway.
- **LOW, worth a look:** `counterLayout.test.ts:137` still computes with 35.2. It is correct arithmetic, but the Board's width is no longer 35.2.
- **For the merge with §117:**
  - In `unitMarkSpec.ts`, keep §117's `activity` (it follows the width: 14.59) and its doc comment, and §118's `charge`.
  - In the test, drop §118's `activity` `toEqual(-9,-9)`, and keep §117's bottom-edge test plus §118's width, charge and bound.

## Not checked

- How the counters and marks look at zoom 0.4, 1 and 2.5 in both styles: the live check.
- Vector sharpness at `MAX_ZOOM` on a 2x screen with the 141 px texture (was 176): arithmetic only.
- The Drawn view's marks after the change, seen live.
- Whether the Scanned PNG crops are centred in their images.

## Live check

**Owed** by rule 1 (`src/ui/**`) and rule 3 (visual).

**Setup:** worktree `C:/Users/eric/src/heraklios-wt/118-smaller-board-counters`, `npm run dev -- --port 5218 --strictPort --host 127.0.0.1`. Counters are switched on the Menu (Vector | Scanned). Start the Board from the Menu's test-mode shortcut.

**Steps:**
1. **[agent]** Vector style, zoom 1: every Board counter is 28.16 px wide (±0.001), read through `window.__heraklios`, about 29.2 px tall, centred in its hex, with terrain showing around it.
2. **[agent, owner judges]** Zoom 0.4, 1 and 2.5, movement phase, a charged cavalry if possible. The counters are clearly smaller than the hex, the marks are on the counter, and at 2.5 the digits are sharp. The owner judges the size and whether the marks crowd the digits.
3. **[agent, owner judges]** Steps 1 and 2 in the Scanned style.
4. **[agent]** Placement: a placed unit is 28.16 px wide in both styles, and the Placement list's chips are unchanged (within 22×30 px).
5. **[agent]** Army builder: the counters are the same size as on `main` (60 px tall) in both styles.
6. **[agent, owner judges]** Drawn view at zoom 1 and 2.5, against `main`. The figures and bases are the same size, and the marks are 2 px closer to the centre (F1, decided (a)).

## Verified myself vs. taken on trust

**Reviewer:**
- HEAD b7ba272, `main...HEAD` read.
- `npm run verify`: 136 files, 2113 passed, 2 skipped, lint 17.
- `check:intent` PASS.
- M1 (`1.28` → `1.6`), M2 (charge `x` sign), M3 (activity `y` sign) and M4 (`/ 35.2` → `/ 30`) killed, all by "§118: counters are 80%…" (M2 also by the "opposite corner" test).
- `git status` was clean.

**Coordinator, re-run:**
- `npm run verify`: 136 files, 2113 passed, 2 skipped. Lint within the cap.
- `npm run check:intent`: PASS, 4 files and 31 lines.
- M1 (`HEX_SIZE * 1.28` → `1.6`) on the full suite: **killed** by "§118: counters are 80% of their old width and the marks stay on them" (1 failed, 2112 passed). Restored by copy, and `git status --short` was clean.
- `npm run e2e`: **87 passed**.

**Taken on trust:**
- Phaser drawing the chevron's stroke half on each side of the line;
- the Scanned PNGs being centred.
