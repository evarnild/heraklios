<!-- generated-by: heraklios/review@0.3.0 -->
# §117 review: the activity dot sits at the middle of the counter's bottom edge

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

## The change

- `src/ui/unitMarkSpec.ts`: `MARK.activity` goes from `{ x: -11, y: -11 }` to `{ x: 0, y: (BOARD_COUNTER_WIDTH * COUNTER_ASPECT) / 2 }`, which is 18.24 at today's width. The dot is centred on the bottom border and straddles it. `charge`, `radius`, `outline` and the colours are unchanged, and the comment is updated.
- `src/ui/unitMarkSpec.test.ts`: the "opposite corner" test becomes "the activity dot is at the middle of the bottom edge, the charge stays top right". It checks x 0, y within 0.5 of half the counter's height, the charge top right, and that the charge leaves the dot unchanged.
- `README.md:203`: "In the top-left corner" becomes "At the middle of the counter's bottom edge".

## Passes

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

## Type check

```
> heraklios@0.1.0 check:intent
> node scripts/check-intent.mjs

type-check: PASS (intent 117, adjustment)
  note:  3 file(s), 17 line(s) changed outside intents/.
```

## Findings

- **LOW, for the live check: the dot covers the tip of a ship's facing arrow when the ship faces straight down** (facing 5, 90°; `src/ui/hexDraw.ts:33-34`). The arrowhead's tip is 20.9 px from the centre, and the dot spans y 14.2–22.2 above it (depth 10.6 against 10.5). That is about 36% of that one arrow's area, measured numerically. The other five facings are clear. The old top-left place covered about 28% of the facing-3 arrow. The owner judges it at live-check step 4. If it is not acceptable, the fix is a decision.
- **LOW, cross-branch (§118):** §118 edits the same lines of `unitMarkSpec.ts` and its test, so the second merge conflicts textually. The resolution:
  - keep §117's `activity`, which follows the counter width by itself (14.59 at 28.16 px);
  - keep §118's `charge`;
  - drop §118's `activity` line and its `toEqual({ x: -9, y: -9 })`.
  
  The Drawn view's base stays 17.16 px in radius under §118, so after both merge, its dot sits 2.6 px inside the base. That belongs to §118's review.
- **LOW nit:** `README.md:203` is about 97 characters long in an 80-column paragraph.
- **Informative:** M6 (`radius: 4` → `5`, an unchanged line) survives: no test pins the radius.

## Not checked

- How the dot looks in the Vector, Scanned and Drawn views at zoom 1 and 2.5: the live check.
- The south-facing ship arrow, judged by eye.
- The hex below: the dot reaches about 2.4 px into the top edge of the counter beneath, at its middle. The reviewer estimates a contact of about 0.5 px with a land unit's "(ranged)" digit there, not checked visually.
- The text-chip fallback (no texture): the dot would sit below the roughly 20 px chip. It is seen only when a texture is missing.
- No e2e scenario asserts the mark's position (`markAt` returns the counter's centre).

## Live check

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

## Verified myself vs. taken on trust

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
