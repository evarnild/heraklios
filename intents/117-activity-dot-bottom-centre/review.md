<!-- generated-by: heraklios/review@0.3.0 -->
# §117 review, round 3: the activity dot as far right as it goes without covering the movement value

verdict: attest
tier: attested
reviewed-commit: e2723fa
round: 3
sampled: yes
run: auto
live-check: owed
diff-read: not-needed

- **Tier: Attested.** Outside `intents/`, only `src/ui/unitMarkSpec.ts`, its test, `src/ui/counterArt/counterLayout.ts` (one constant and two helpers added) and the README's wording changed. There is no Reviewed path, and no HIGH or CRITICAL finding.
- **Verdict: `attest`.** The rework (ac73756) matches the newest amendment (c059524, owner: "the icon is too much to the right, the number on the lower right corner should be readable. make sure it is as right as possible but do not overlap the number.").
  - `y` is unchanged.
  - `x` comes from the counter layout: the right-aligned movement value's advance box, Arial Black's 0.667 em digit advance, the dot's half outline, and 0.25 px of slack for antialiasing.
  - The dot is clear of the widest defence value (two digits) and wholly inside the counter.
  - The charge and the look are unchanged, and the README is updated.
  - 4 files and 56 lines outside `intents/`, no rule code, no import cycle.
- **One MEDIUM finding, not rework (finding 1):** the test checks the dot against the same layout helpers the code uses, so four mutants inside those helpers survive. The reviewer checked the helpers by hand against the renderer and the font file. This is the run's last round, and a stronger test is a cheap follow-up.
- **KonMari:** not run, because §117 is an adjustment.
- **`sampled: yes`:** `npm run sdlc:scan -- --sample-due auto --exclude 117` printed "nth approved auto change = 45, every 3, sampled: yes".

## The change

- **`src/ui/counterArt/counterLayout.ts`:**
  - `DIGIT_ADVANCE_PER_EM = 0.667`, exported.
  - `movementLeftEdge(digits)` = `COUNTER_WIDTH − marginRight − digits × 0.667 × COUNTER_FONT_SIZE`, the left edge of the right-aligned movement value's box.
  - `defenseRightEdge(digits)` = `marginLeft + digits × 0.667 × COUNTER_FONT_SIZE`.
- **`src/ui/unitMarkSpec.ts`:**
  - `MARK.activity.x` = (`movementLeftEdge(widest movement)` − 50) × W/100 − r − outline/2 − 0.25.
  - `y` is unchanged, and `MARK.outlineWidth: 1` is new.
  - At W = 28.16 the centre is (3.834, 9.652). The outline's right edge is at 8.334 px, and the movement box starts at 8.584 px.
- **`src/ui/unitMarkSpec.test.ts`:**
  - The gap to the widest movement value is between 0 and 0.5 px.
  - `outlineWidth` is pinned at 1, and the advance at `'0.667'`.
  - The dot clears the widest defence value.
  - The y, radius, inside-the-counter and charge checks are kept.
- **`README.md:203`:** "Inside the counter's bottom edge, just left of the movement value".

## Passes

| # | Pass | Result |
| --- | --- | --- |
| 1 | Intent and plan match | pass: the newest amendment point by point; 4 files and 56 lines (≤5 / ≤60); no rule code |
| 2 | Type check | FAIL on the owed live check alone (below) |
| 3 | Rulebook fidelity | not run: presentation only |
| 4 | Tests prove the behaviour | 7 of 11 mutants killed. The 4 survivors are all inside the layout helpers (finding 1) |
| 5 | Boundary and conventions | pass: ui → ui/data imports only |
| 6 | Numbers in prose | pass: 0.667 em = 1366/2048, confirmed from the font file |
| 7 | Documentation | pass, with LOW nits (findings 3, 4) |
| 8 | Guardrails and hygiene | pass: lint 0 errors and 17 warnings (cap 17) |
| 9 | Repository footguns | pass: all 7 changed files are strict UTF-8; no import cycle |
| 10 | Architecture | pass |

## Type check

```
type-check: FAIL (intent 117, adjustment)
  error: A live check is owed and not recorded. Do the steps in intents/117-activity-dot-bottom-centre/review.md → ## Live check, then set live_checked: <date> in intents/117-activity-dot-bottom-centre/metadata.yml.
  note:  4 file(s), 56 line(s) changed outside intents/.
```

The only error is the owed live check, the owner's gate.

## Findings

1. **MEDIUM, `src/ui/unitMarkSpec.test.ts:33-41`: the derivation is checked against itself.**
   - The test computes the expected gap with the same `movementLeftEdge` and `defenseRightEdge` the code uses, so mutants inside those helpers survive:
     - M5c: `digits` → `digits − 1`;
     - M5d: `digits` → `digits + 1`;
     - M6: `defenseRightEdge`'s `digits` → `digits − 1`;
     - M7: `marginRight` → `marginLeft`.
   - Nothing ties the helpers to where `counterTexts` places the movement and defence text.
   - The code is correct today: the reviewer checked the helpers against the renderer (`textAlign = 'right'` at x 92.92) and the font file. Only the proof is weak.
   - Worth a look, not rework, because this is the last round. The fix is a test in `counterLayout.test.ts`. It asserts that the movement text is right-aligned and that `movementLeftEdge(n)` equals its `x − n × DIGIT_ADVANCE_PER_EM × COUNTER_FONT_SIZE`, and the same for the defence text. That would kill all four mutants.
2. **LOW, `src/ui/unitMarkGraphics.ts:28,44`: the drawn outline width is still the literal `1`, not `MARK.outlineWidth`.** The test pins `outlineWidth` at 1, so the two can't drift silently today. Worth a look.
3. **LOW nit, `README.md:203`: the line is 119 characters long** (carried from round 2).
4. **LOW nit, `intent.md`: the title and the older Outcome bullets still describe round 1's position.** The amendments say they replace them (carried).
5. **Informative, for the live check: the facing arrow.** With x moved from 7.04 to 3.83, the dot now covers about 21% of the facing-5 (straight down) arrowhead, which was 2.4% in round 2. It covers 1.6% of the facing-0 one, which was 19.6%. Owner judges (step 4).
6. **Informative: the Drawn view.** The dot reaches 14.39 px from the centre, inside the 17.16 px base. It sits on the base, lower centre (step 6).
7. **Informative: Scanned counters don't follow the layout.**
   - The derivation uses the Vector counter's typeset Arial Black digits, but a Scanned counter shows the scan's own lettering.
   - The reviewer overlaid the dot's outline on 8× blow-ups of 8 scans. The outline comes within about 0 to 1 px of the scanned movement digit's left edge, and on yellow archers' "3" it may touch by a pixel.
   - Owner judges (step 3). If it touches, the fix is a decision (a Scanned-specific x, or more slack).

## Mutants

Each was run on the full suite, with the file backed up by copy, the change confirmed applied, and the file restored by copy.

| Mutant | Target | Result |
| --- | --- | --- |
| M1: x 1 px further right | `DIGIT_GAP_PX = 0.25` → `−0.75` | killed by "the activity dot is inside the bottom edge just left of the movement value, the charge stays top right" |
| M2: x 1 px further left | `DIGIT_GAP_PX` → `1.25` | killed, same test |
| M3: `DIGIT_ADVANCE_PER_EM` +10% | `0.667` → `0.7337` | killed, same test (the `'0.667'` pin) |
| M4: half-outline term dropped | `− OUTLINE_PX / 2` removed | killed, same test |
| M5a, M5b: one digit fewer or more at the call site | `movementLeftEdge(MOVE_DIGITS ∓ 1)` | killed, same test |
| M5c, M5d: one digit fewer or more inside the helper | `movementLeftEdge` body | **survived** |
| M6: defence helper one digit fewer | `defenseRightEdge` body | **survived** |
| M7: wrong margin | `marginRight` → `marginLeft` | **survived** |
| M8: y without the border | `y: COUNTER_HALF_HEIGHT − DOT_RADIUS` | killed, same test |

## Not checked

- How it renders on screen: that is the live check.
- Chromium's actual canvas text metrics. The review relied on the font file's hmtx and on `textAlign = 'right'`.
- The scanned digits' exact pixel edges. Finding 7 comes from a visual overlay.
- The Drawn view's base radius (17.16 px), taken from round 1.

## Live check

**Owed** by rule 1 (`src/ui/unitMarkSpec.ts`, `src/ui/counterArt/counterLayout.ts`). The change is new and visual, so the smoke suite cannot stand in.

**Setup:** in `C:/Users/eric/src/heraklios-wt/117-activity-dot-bottom-centre`, run `npm run dev -- --port 5217 --strictPort --host 127.0.0.1` and open `http://127.0.0.1:5217/`. Use a temporary `HERAKLIOS_SAVES_DIR`, never the real `saves/`.

**Expected at zoom 1** (board px from the counter's centre, W = 28.16, H = 29.19):
- the dot's centre is at (3.83, 9.65), with radius 4 and a 1 px outline;
- the outline's right edge is at 8.33 px, and a one-digit movement value's box starts at 8.58 px, with its ink at about 8.7 to 8.8 px;
- the dot's left outline is at −0.67 px, and a two-digit defence value ends at −5.29 px.

**Steps:**
1. **[agent, owner judges]** Menu → "Test mode (2 players, armies ready)" → Board, movement phase, zoom 1, counters **Vector**.
   - On each of the active player's counters, a solid green dot sits wholly inside the counter, its bottom on the inner edge of the bottom border (y unchanged from round 2).
   - It sits directly left of the movement value. Its outline doesn't touch the movement digit, with only a hairline of background between them (under 1 screen px at zoom 1).
   - It is well clear of the defence value, including a two-digit one (10, 15, 20 or 25).
   - **Crops:** for at least three counters with different movement digits (for example fantassins "3", one "4" and one "6" or "8"), save a crop of the bottom-right quarter at zoom 1 and at zoom 2.5 **with** the dot. Save the same crops **without** the dot, from the inactive player's counter of the same type, which has no dot. Blow both up 8×, side by side. The owner judges that the whole digit is readable and that the dot is as far right as it can go.
   - The charge chevron, if any, is still at the top right.
   - Move a unit part of its allowance: a half-filled amber dot appears in the same place. Move one fully: an empty grey ring appears in the same place.
2. **[agent, owner judges]** Step 1 at zoom 2.5: crisp, in the same relative place, with a thin gap to the movement digit, inside the border.
3. **[agent, owner judges]** Counters **Scanned**: steps 1 and 2 again, **with the same with/without-dot crops** of the movement digit. Scanned counters use the scan's own lettering (finding 7). The outline may come within a pixel of the digit, and could touch it on some, yellow archers' "3" in particular. The owner judges whether that is acceptable.
4. **[agent, owner judges]** Ships at zoom 1 and 2.5, one facing straight down (facing 5; Combat test mode's ships start facing south) and one facing down-right (facing 0). The dot now covers about a fifth of the facing-5 arrowhead and almost none of the facing-0 one (finding 5). The owner judges whether the facing is still readable.
5. **[agent, owner judges]** Menu → "Combat test mode" → combat phase, Vector and Scanned. Green dots with a sword appear at the new place. Attack once: the attacker shows a grey tick and the defender a red cross. The glyphs are readable, and the movement digit is still readable beside them.
6. **[agent, owner judges]** "Drawn view", movement and combat, at zoom 1 and 2.5. The dot sits on the figure's round base, lower centre and slightly right (finding 6), and stays upright while a ship's figure turns.
7. **[agent]** Slide a unit, then watch a combat lunge, and a fade if a unit is destroyed. The dot moves with its counter, with a largest gap of 0.


### Result (round 3)

- result: pass pending owner — 6 steps done for the owner to judge, step 7 pass, nothing failed.
- Evidence page (private): https://claude.ai/artifact/AHtpBC6wwuFPCBnQ8hCadC
- Run by a fresh `heraklios-live-checker` at ddef2c5. Evidence: `C:/Users/eric/src/heraklios-wt/live-checks/117-r3/` (`result.md`, 279 files).
- **Step 1, Vector at zoom 1:** dot centre (3.82, 9.67) on every counter. Gap from the outline to the movement digit's ink is 0.64–0.68 screen px; clearance to a two-digit defence value is 4.8–4.9 px. Amber and grey marks sit in the same place. The charge chevron sub-check was not done: no charge is reachable from the test starts.
- **Step 2, Vector at zoom 2.5:** gap 0.89–1.24 screen px.
- **Step 3, Scanned: the outline touches the movement digit** on yellow archers "3" (at zoom 1 and 2.5), on fantassins "3" and light cavalry "6" (at 2.5), and on heavy cavalry's "4" (which the scan already cuts). This is finding 7, for the owner to judge.
- **Step 4:** at facing 5 the dot covers the right part of the arrowhead's base; at facing 0 it touches the arrowhead's corner only.
- **Steps 5 and 6:** the glyphs and the Drawn view are in place. Step 7: largest drift 0.
- **Coordinator, re-run:** steps 1 and 7 run with the checker's script into `live-checks/117-r3-coord/`. Step 1 is identical: (3.82, 9.67) and a gap of 0.64–0.68 px. Step 7 is identical: largest drift 0. Port 5217 was free afterwards.
## Verified myself vs. taken on trust

**The reviewer (round 3) verified:**
- HEAD e2723fa, with `git diff main...HEAD` read in full: 56 lines outside `intents/`.
- `npm run verify`: 136 files, 2113 passed and 2 skipped, lint 17.
- `check:intent`: the owed live check only.
- The digit advance, read from `C:/Windows/Fonts/ariblk.ttf`: unitsPerEm 2048, every digit 1366.
- The renderer's placement: `textAlign = 'right'` at x 92.92.
- The hand computation, the unit values, the facing-arrow and Scanned overlays, the UTF-8 encoding and the absence of an import cycle.
- 11 mutants, each restored by copy.

**Coordinator, re-run:**
- `npm run verify`: 136 files, 2113 passed and 2 skipped (2115), lint 0 errors and 17 warnings. This matches.
- `npm run check:intent`: the same single error, with 4 files and 56 lines. This matches.
- M5c, M5d, M6 and M7: all four **survived** (2113 passed each). This matches. Each was restored by copy, and `git status --short` was clean.
- `npm run e2e`: 87 passed (2.4 min).

**Taken on trust:** that Chromium's canvas uses the installed Arial Black (the live check's crops show it), and the Drawn view's base radius.

---


# Round 2 (history) — §117 review, round 2: the activity dot inside the bottom edge, three quarters from the left

verdict: attest
tier: attested
reviewed-commit: 438ba50
round: 2
sampled: yes
run: auto
live-check: owed
diff-read: not-needed

- **Tier: Attested.** The path table sets it. Outside `intents/`, only `src/ui/unitMarkSpec.ts`, its test and the README wording changed. There is no Reviewed path, and no HIGH or CRITICAL finding.
- **Verdict: `attest`.** The rework matches the Outcome as amended after round 1's live check (owner: "move the mark to inside the marker, at the bottom side, at 3 quarters starting from left"). The rebase onto §118 is resolved correctly. No finding needs rework.
- **What to look at:** the dot now covers most of the movement digit on the Vector counter (finding 1). The amended Outcome leaves that call to the owner, in live-check step 1.
- **KonMari:** not run, because §117 is an adjustment (`/auto` step 5a).
- **`sampled: yes`:** `npm run sdlc:scan -- --sample-due auto --exclude 117` printed "nth approved auto change = 45, every 3, sampled: yes". A full read after the merge is due.

### The change

- **`src/ui/unitMarkSpec.ts`:**
  - `MARK.activity` is now `{ x: BOARD_COUNTER_WIDTH / 4, y: COUNTER_HALF_HEIGHT - DOT_RADIUS - BORDER_PX }`.
  - The new constants are `COUNTER_HALF_HEIGHT = W × COUNTER_ASPECT / 2`, `BORDER_PX = PRINT_METRICS.borderWidth × W / COUNTER_WIDTH`, and `DOT_RADIUS = 4`, which `MARK.radius` now uses.
  - At today's W = 28.16 px, the centre is at (7.04, 9.652), and the dot's bottom (13.652) sits exactly on the inner edge of the border.
  - `charge` stays §118's `{ x: CORNER, y: -CORNER }` = (9, −9). The look is unchanged.
- **`src/ui/unitMarkSpec.test.ts`:**
  - x ≈ W/4 and y ≈ H/2 − r − border, built from the source constants.
  - The radius is pinned at 4.
  - All four edges of the dot lie inside the counter, above the border.
  - The charge is top right, and the charge flag leaves the dot unchanged.
- **`README.md:203`:** "Inside the counter's bottom edge, three quarters of the way from the left".
- **The rebase onto §118:**
  - The coordinator kept §117's `activity` and §118's `charge` and `CORNER`.
  - It dropped §118's assertion of the old `activity` value. §118's test still pins the charge.
  - It also fixed one Latin-1 `§` in a test comment, which the rework had written and which stopped the file from loading.

### Passes

| # | Pass | Result |
| --- | --- | --- |
| 1 | Intent and plan match | pass: the amended Outcome's x and y exactly; no literal but the unchanged radius; 3 files and 35 lines outside `intents/` (≤5 / ≤60); no rule code |
| 2 | Type check | FAIL on the owed live check alone (below) |
| 3 | Rulebook fidelity | not run: presentation only |
| 4 | Tests prove the behaviour | pass: 8 of 8 mutants killed, including round 1's surviving radius mutant |
| 5 | Boundary and conventions | pass: ui → ui imports only; no engine, state or save change |
| 6 | Numbers in prose | pass: W 28.16, H 29.185, border 0.9405 px, centre (7.04, 9.652), worked out separately |
| 7 | Documentation | pass, with 2 LOW nits (findings 4 and 5) |
| 8 | Guardrails and hygiene | pass: lint 0 errors, 17 warnings (cap 17) |
| 9 | Repository footguns | pass: every changed file is strict UTF-8 |
| 10 | Architecture | pass |

### Type check

```
type-check: FAIL (intent 117, adjustment)
  error: A live check is owed and not recorded. Do the steps in intents/117-activity-dot-bottom-centre/review.md → ## Live check, then set live_checked: <date> in intents/117-activity-dot-bottom-centre/metadata.yml.
  note:  3 file(s), 35 line(s) changed outside intents/.
```

The only error is the owed live check, the owner's gate.

### Findings

1. **LOW, for the live check (owner judges): the dot covers most of the movement digit on the Vector counter.**
   - In counter units (100 × 103.64), the dot spans x 60.8–89.2 and y 71.9–100.3.
   - The movement digit is right-aligned at x 92.92, over y 85.06–98.41. A one-digit value spans about x 80.5–92.9.
   - So the dot overlaps about the left 70% of the digit, over its full height.
   - The intent's original constraint said the dot must not cover it. The amended Outcome hands that call to the owner, so this is not a rework finding.
   - If the owner rejects it, the fix is a decision: another x, or a smaller dot.
2. **LOW, for the live check: the facing arrow.** The dot overlaps about 19.6% of the facing-0 arrowhead (down-right) and 2.4% of the facing-5 one (straight down). The other facings are clear. Round 1's 36% on facing 5 is gone.
3. **LOW, for the live check: the Drawn view.** The dot reaches 15.95 px from the centre, inside the figure's 17.16 px base. It now sits **on** the round base, lower right, instead of below it (step 6).
4. **LOW nit: `README.md:203` is about 120 characters** in an 80-column paragraph. Rewrapping it is optional.
5. **LOW nit: `intent.md`'s title and Outcome bullets 1 and 4 still describe round 1's position.** The amendment says it replaces them, so this reads correctly but is stale.
6. **Informative: Scanned counters.** The border term is measured on the Vector print. On Scanned counters, where the dot sits relative to the printed border depends on the scan (step 3).

### Not checked

- How it renders on screen: that is the live check.
- The Arial Black digit width (about 0.667 em) behind finding 1's estimate.
- The Drawn view's base radius (17.16 px), taken from round 1.

### Live check

**Owed** by rule 1 (`src/ui/unitMarkSpec.ts`). The change is new and visual, so the smoke suite cannot stand in.

**Setup:** in `C:/Users/eric/src/heraklios-wt/117-activity-dot-bottom-centre`, run `npm run dev -- --port 5217 --strictPort --host 127.0.0.1` and open `http://127.0.0.1:5217/`. Use a temporary `HERAKLIOS_SAVES_DIR`, never the real `saves/`.

**Steps:**
1. **[agent, owner judges]** Menu → "Test mode (2 players, armies ready)" → Board, movement phase, zoom 1, counters **Vector**.
   - On each of the active player's counters, a solid green dot sits wholly inside the counter. Its bottom rests on the inner edge of the bottom border, and its centre is three quarters of the width from the left. Nothing pokes outside the counter.
   - The owner judges how much it covers the movement digit at bottom right (about 70% of a one-digit value, finding 1). It must not touch the defence digit at bottom left.
   - The charge chevron, if any, is still top right.
   - Move a unit part of its allowance: a half-filled amber dot appears in the same place.
   - Move one fully: an empty grey ring appears in the same place.
2. **[agent, owner judges]** Step 1 at zoom 2.5: crisp, in the same relative place, still inside the border.
3. **[agent, owner judges]** Counters **Scanned**: steps 1 and 2 again. The dot sits against the scan's own bottom border, neither crossing it nor floating clearly above it (finding 6).
4. **[agent, owner judges]** Ships at zoom 1 and 2.5, one facing down-right (facing 0) and one straight down (facing 5). Combat test mode's ships start facing south. The dot covers part of the facing-0 arrowhead's back corner (about 20%) and barely touches the facing-5 one. The owner judges whether the facing is still readable (finding 2).
5. **[agent, owner judges]** Menu → "Combat test mode" → combat phase, Vector and Scanned.
   - Green dots with a sword appear at the new place.
   - Attack once: the attacker shows a grey tick and the defender a red cross, both at the new place, and the glyphs are readable.
   - The dot no longer reaches a neighbouring counter, because it stays inside its own.
6. **[agent, owner judges]** "Drawn view", movement and combat, at zoom 1 and 2.5. The dot sits **on** the figure's round base, at its lower right (finding 3), and stays upright while a ship's figure turns. The owner judges whether that reads well.
7. **[agent]** Slide a unit, then watch a combat lunge, and a fade if a unit is destroyed. The dot moves with its counter, with a largest gap of 0.

**Result (2026-12-21, commit caf6915):** `result: pass pending owner`. No step failed. Steps 1 to 6 are for the owner to judge from the evidence.

- 1 [agent, owner judges]: the measurable parts pass. The dot's centre is (7.0, 10.0) on all three counters (expected 7.04, 9.65), wholly inside, its outline on the bottom border. Green, amber and grey are in the same place. The dot hides most of the movement digit: on the fantassins' "3" only a thin sliver shows. It is clear of the defence digit. No chevron appeared, because no unit charged.
- 2 [agent, owner judges]: the measurable parts pass. At zoom 2.5 the centre is (7.0, 9.8), still inside the border.
- 3 [agent, owner judges]: the measurable parts pass. On Scanned counters the position is the same. The outline rests on the scan's own dark bottom line, neither crossing it nor floating above it.
- 4 [agent, owner judges]: recorded. At facing 0 the dot covers about a fifth of the arrowhead's inner back corner. At facing 5 its outline just touches the arrow's right flank.
- 5 [agent, owner judges]: the measurable parts pass. Sword, tick and cross appear at the new place, and the dot does not reach the neighbouring counter.
- 6 [agent, owner judges]: recorded. In the Drawn view the dot sits on the round base, lower right, over its dark rim, and stays upright while a ship turns.
- 7 [agent]: pass. The largest gap between mark and counter is 0 over slides and 6 lunges or retreats, in both views. During a fade, screenshot bursts show the dot fading with its counter; the hook gives no gap reading for a destroyed unit.

**Coordinator, re-run:**
- Steps 1 and 7, with the agent's script copied to `live-checks/117-r2-coord/` so the agent's evidence was not overwritten, and `HERAKLIOS_SAVES_DIR` under the evidence folder.
- Step 1's readings are identical to the agent's.
- Step 7: the largest gap is 0 again, for the slides and all three attacks. Only the frame counts and lunge lengths differ.
- The dev server the coordinator started was stopped, and port 5217 is free.

**Page (private):** https://claude.ai/artifact/94xEFsYxVsMeUaVhjNuXYN

### Verified myself vs. taken on trust

**The reviewer (round 2), verified:**
- `git diff main...HEAD`, read in full.
- `npm run verify`: 136 files, 2113 passed, 2 skipped, lint 17.
- `npm run check:intent`: the owed live check only.
- Mutants M1–M8 on the full suite, all killed.
- The geometry, from the source constants.
- The UTF-8 encoding.
- The §118 conflict resolution.

**Coordinator, re-run:**
- `npm run verify`: 136 files, 2113 passed, 2 skipped (2115), lint 0 errors and 17 warnings. This matches.
- `npm run check:intent`: the same single error, with 3 files and 35 lines. This matches.
- M1 (`DOT_RADIUS = 5`): killed by "the activity dot is inside the bottom edge at three quarters from the left, the charge stays top right" (1 failed, 2112 passed). This matches.
- M3 (`- BORDER_PX` dropped): killed by the same test. This matches.
- Both were restored by copy, and `git status --short` was clean.
- `npm run e2e`: 87 passed (2.8 min).

**Taken on trust:** the rendering (the live check), and the digit-width and Drawn-base estimates above.

---

# Round 1 (history) — §117 review: the activity dot sits at the middle of the counter's bottom edge

verdict: attest
tier: attested
reviewed-commit: b525c86
round: 1
sampled: no
run: auto
live-check: owed
diff-read: not-needed

- **Tier: Attested.** The path table sets it: only `src/ui/**`, a test and README wording. No Reviewed path, and no HIGH or CRITICAL finding.
- **Verdict: `attest`.** The change is what the intent says. No finding needs rework.
- **KonMari:** not run, because §117 is an adjustment (`/auto` step 5a).
- **`sampled: no`:** `npm run sdlc:scan -- --sample-due auto` printed "every 3, sampled: no".

### The change

- `src/ui/unitMarkSpec.ts`: `MARK.activity` goes from `{ x: -11, y: -11 }` to `{ x: 0, y: (BOARD_COUNTER_WIDTH * COUNTER_ASPECT) / 2 }`, which is 18.24 at today's width. The dot is centred on the bottom border and straddles it. `charge`, `radius`, `outline` and the colours are unchanged, and the comment is updated.
- `src/ui/unitMarkSpec.test.ts`: the "opposite corner" test becomes "the activity dot is at the middle of the bottom edge, the charge stays top right". It checks x 0, y within 0.5 of half the counter's height, the charge top right, and that the charge leaves the dot unchanged.
- `README.md:203`: "In the top-left corner" becomes "At the middle of the counter's bottom edge".

### Passes

| # | Pass | Result |
| --- | --- | --- |
| 1 | Intent and plan match | pass: 3 files and 17 lines outside `intents/`, no rule code; the Drawn view is covered by the intent's Outcome and Assumption 3 |
| 2 | Type check | pass |
| 3 | Rulebook fidelity | not run: presentation only |
| 4 | Tests prove the behaviour | pass: 5 of 5 mutants on the changed lines killed; M6 (radius, an unchanged line) survives, for information |
| 5 | Boundary and conventions | pass: ui → ui imports only |
| 6 | Numbers in prose | pass: 35.2 × 1.0364 / 2 = 18.24; the Vector bottom digits run 85.06–98.4 of 103.64 |
| 7 | Documentation | 1 LOW nit (README line length) |
| 8 | Guardrails and hygiene | pass: lint 17, cap unchanged |
| 9 | Repository footguns | not applicable |
| 10 | Architecture | pass |

### Type check

```
> heraklios@0.1.0 check:intent
> node scripts/check-intent.mjs

type-check: PASS (intent 117, adjustment)
  note:  3 file(s), 17 line(s) changed outside intents/.
```

### Findings

- **LOW, for the live check: the dot covers the tip of a ship's facing arrow when the ship faces straight down** (facing 5, 90°; `src/ui/hexDraw.ts:33-34`). The arrowhead's tip is 20.9 px from the centre, and the dot spans y 14.2–22.2 above it (depth 10.6 against 10.5). That is about 36% of that one arrow's area, measured numerically. The other five facings are clear. The old top-left place covered about 28% of the facing-3 arrow. The owner judges it at live-check step 4. If it is not acceptable, the fix is a decision.
- **LOW, cross-branch (§118):** §118 edits the same lines of `unitMarkSpec.ts` and its test, so the second merge conflicts textually. The resolution:
  - keep §117's `activity`, which follows the counter width by itself (14.59 at 28.16 px);
  - keep §118's `charge`;
  - drop §118's `activity` line and its `toEqual({ x: -9, y: -9 })`.
  
  The Drawn view's base stays 17.16 px in radius under §118, so after both merge, its dot sits 2.6 px inside the base. That belongs to §118's review.
- **LOW nit:** `README.md:203` is about 97 characters long in an 80-column paragraph.
- **Informative:** M6 (`radius: 4` → `5`, an unchanged line) survives: no test pins the radius.

### Not checked

- How the dot looks in the Vector, Scanned and Drawn views at zoom 1 and 2.5: the live check.
- The south-facing ship arrow, judged by eye.
- The hex below: the dot reaches about 2.4 px into the top edge of the counter beneath, at its middle. The reviewer estimates a contact of about 0.5 px with a land unit's "(ranged)" digit there, not checked visually.
- The text-chip fallback (no texture): the dot would sit below the roughly 20 px chip. It is seen only when a texture is missing.
- No e2e scenario asserts the mark's position (`markAt` returns the counter's centre).

### Live check

**Owed** by rule 1 (`src/ui/unitMarkSpec.ts`). The change is new and visual, so the smoke suite cannot stand in.

**Setup:** in `C:/Users/eric/src/heraklios-wt/117-activity-dot-bottom-centre`, run `npm run dev -- --port 5217 --strictPort --host 127.0.0.1` and open `http://127.0.0.1:5217/`.

**Steps:**
1. **[agent, owner judges]** Menu → "Test mode (2 players, armies ready)" → Board, movement phase, zoom 1, counters **Vector**.
   - A solid green dot sits centred on each active-player counter's bottom border, half in and half out, clear of the defence digit (bottom left) and the movement digit (bottom right). The charge chevron, if any, is still top right.
   - Move a unit part of its allowance: the dot turns into a half amber dot in the same place.
   - Move one fully: an empty grey ring, same place.
2. **[agent, owner judges]** Step 1 at zoom 2.5: crisp, same relative place, digits uncovered.
3. **[agent, owner judges]** Counters **Scanned**: steps 1 and 2 again.
4. **[agent, owner judges]** A ship turned to face straight down (south), at zoom 1 and 2.5. The dot sits over the arrowhead's tip, and the owner judges whether the facing is still readable (finding 1).
5. **[agent, owner judges]** Menu → "Combat test mode" → combat phase, Vector and Scanned.
   - Green dots with a sword appear at the bottom centre.
   - Attack once: the attacker shows a grey tick and the defender a red cross, both at the bottom centre.
   - A unit with another directly south of it: the dot does not visibly cover the lower counter's top digits.
6. **[agent, owner judges]** "Drawn view": movement and combat at zoom 1 and 2.5. The dot sits just below the figure's round base and stays upright while a ship's figure turns.
7. **[agent]** Slide a unit, and watch a combat lunge or fade. The dot moves with its counter.

**Result (2026-12-21, commit 46dfa1a):** `result: pass pending owner`. No step failed. Steps 1 to 6 are for the maintainer to judge from the evidence.

- 1 [agent, owner judges]: pass. Green dot, then half amber, then a grey ring, at the bottom centre, clear of the corner digits. The charge chevron was not seen: no charge happened.
- 2 [agent, owner judges]: pass. Same place at zoom 2.5, with clean edges.
- 3 [agent, owner judges]: pass. Scanned counters, the same as Vector.
- 4 [agent, owner judges]: pass. The ships in Combat test mode start facing south. The dot hides the arrowhead's tip, and its wide top shows above the dot.
- 5 [agent, owner judges]: pass. Sword, tick and cross all at the bottom centre. The dot comes very close to the lower counter's "(0)" but does not cover it.
- 6 [agent, owner judges]: pass. Drawn view: the dot sits just below the base and stays upright while a galley turns. It touches the rim of a ship's disc directly south.
- 7 [agent]: pass. Through slides, lunges and a retreat slide, the largest gap between the mark and its counter is 0. A fade was not seen: no unit was destroyed.

**Coordinator, re-run:**
- Steps 1 and 7 were re-run with the agent's script, `HERAKLIOS_SAVES_DIR` set under the evidence folder.
- Step 1's readings are identical to the agent's.
- Step 7 differs only in frame counts and timings, and its largest gap is still 0.
- The agent's list named two 8x blow-ups for step 5 that are not in the folder. Its step-5 crops are there.

**Page (private):** https://claude.ai/artifact/YAxWonMafDY4RseaSXmaE6

### Verified myself vs. taken on trust

**Reviewer:**
- HEAD b525c86, `git diff main...HEAD` read.
- `npm run verify`: 136 files, 2112 passed, 2 skipped, lint 0 errors and 17 warnings.
- `check:intent` PASS.
- Mutants M1 to M5 killed, each by "the activity dot is at the middle of the bottom edge, the charge stays top right". M6 survives.
- Digit clearance and arrow overlap computed in a scratch script.

**Coordinator, re-run:**
- `npm run verify`: 136 files, 2112 passed, 2 skipped. Lint within the cap.
- `npm run check:intent`: PASS, 3 files and 17 lines.
- M6 (`radius: 4` → `5`) on the full suite: **survived**, 2112 passed, matching the reviewer.
- `activity.x` back to `-11` on the full suite: **killed** by "the activity dot is at the middle of the bottom edge, the charge stays top right" (1 failed, 2111 passed). Restored by copy, and `git status --short` was clean.
- `npm run e2e`: 86 passed and 1 failed, `end-move-warning.spec.ts:221`, the known load timeout. That spec re-run alone passed 7 of 7. The implementer's one failure, `board-view.spec.ts:95`, passed in this run.

**Taken on trust:**
- how it renders (the live check);
- the Arial Black digit advance used in the clearance estimate.
