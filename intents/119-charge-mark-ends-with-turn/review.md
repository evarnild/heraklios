<!-- generated-by: heraklios/review@0.3.0 -->
# §119 review, round 3: the rebase onto §117 (charge mark at the middle of the right edge)

verdict: attest
tier: reviewed
reviewed-commit: e333b97
round: 3
sampled: no
run: auto
live-check: owed
diff-read: not-needed

- **Why this round.**
  - Round 2 attested at 83d95ef. KonMari kept a README rewrap, the live check passed, and the owner approved it ("119 live checked and approved").
  - Then §115 and §117 merged, and the owner asked to rebase ("rebase 119").
  - The rebase conflicted with §117 in the mark table and its test. The pre-rebase branch is `backup/119-pre-rebase`.
- **Verdict: `attest`.**
  - The resolution keeps §119's behaviour and §117's exactly. The engine diff is byte-identical to the one round 2 attested.
  - The second reading agrees with both resolved hunks.
  - `check:intent` passes, because `live_checked` is recorded.
- **Tier: Reviewed**, kept from round 1.
- **Live check: owed again, for the combined look only.**
  - The owner approved the chevron while the dot was in the top-left corner. Neither §117's live check nor §119's saw the two marks together.
  - The charge's lifetime half is unchanged and is not re-owed.
  - The recorded `live_checked` covers the pre-rebase look. The owner's approval of this check's result should replace it before `/deliver 119`.
- **`sampled:`** `npm run sdlc:scan -- --sample-due auto --exclude 119` printed "nth approved auto change = 47, every 3, sampled: no".
- **KonMari:** not re-run. No code changed beyond the rebase resolution, and the record (`konmari.md`) still describes the one README rewrap, now aea229d after the rebase.

## The conflict resolution

The reviewer compared `git diff main...HEAD` with `git diff 837712c...backup/119-pre-rebase`.

- **`src/engine/state.ts`, `turnManager.ts`, `unitStatus.test.ts`:** identical lines in both diffs.
- **`src/ui/unitMarkSpec.ts`:**
  - §117's `activity`, `outlineWidth`, `DOT_*` and `BORDER_PX` are kept byte for byte, and §119's `charge` is applied.
  - `CORNER` is removed. Nothing uses it, and plan step 2 allows dropping it once §117 has merged.
  - The doc comment combines both.
- **`src/ui/unitMarkSpec.test.ts`:**
  - §117's dot test keeps all 13 dot assertions. It loses only the "charge top right" check (`Math.sign` [1, -1]) and that suffix of its name, which §119 supersedes by design.
  - The two `markSpec(…, true)` assertions move, unchanged, into "the charge chevron is independent of the activity".
  - §118's test loses the same two charge lines the pre-rebase branch removed.
  - §119's "centred on the middle of the right edge" test is kept.
- **`README.md`:** §117's dot sentence (line 203) is intact. §119's chevron hunk (lines 213–217) is identical to the pre-rebase one.

## Read before approving

The resolved hunks, with the second reading's answers (a fresh `heraklios-reviewer` given only the intent, the plan and these hunks):

- **H1. `src/ui/unitMarkSpec.ts`:**
  ```
  -/** §118: a mark sits 11 px from the centre of a 35.2 px counter (the old width); scaled with the counter width. */
  -const CORNER = Math.round((11 * BOARD_COUNTER_WIDTH) / 35.2 * 2) / 2;
  -/** ... just left of the movement value, the charge chevron at the top right. */
  +/** ... just left of the movement value, the charge chevron centred on the right edge (§119). */
  -  charge: { x: CORNER, y: -CORNER },
  +  charge: { x: BOARD_COUNTER_WIDTH / 2, y: 0 },
  ```
  *Second reading: agrees.* It is plan step 2 and the intent's "au milieu du bord droit". `CORNER` has no user left in `src/`, and §117's `activity` is unchanged.
- **H2. `src/ui/unitMarkSpec.test.ts`:** §117's test without its charge assertion and name suffix; the independence test; §118's test reduced to the width check; §119's position test.

  *Second reading: agrees.*
  - Only the superseded check is gone, and every dot assertion is kept.
  - §119's test pins the exact value and fails for the old corner.
  - Cosmetic: §118's test name now overstates it (finding 1).

## Passes

| # | Pass | Result |
| --- | --- | --- |
| 1 | Intent and plan match | pass |
| 2 | Type check | pass (`check:intent` PASS) |
| 3 | Rulebook fidelity | pass (the engine is unchanged since round 2) |
| 4 | Tests prove the rule | pass: 4 mutants re-run, all killed |
| 5 | Boundary and conventions | pass |
| 6 | Numbers in prose | pass |
| 7 | Documentation | pass |
| 8 | Guardrails | pass: lint 0 errors and 17 warnings |
| 9 | Footguns | pass |
| 10 | Architecture | pass |

## Type check

```
type-check: PASS (intent 119, fix)
  note:  6 file(s), 104 line(s) changed outside intents/.
```

It passes because round 2's `live_checked` is recorded. This round still owes the combined-look check, for the owner's approval (above).

## Findings

1. **LOW, `src/ui/unitMarkSpec.test.ts:56`.** The test named "§118: … and the marks stay on them" now checks only the counter width. Worth a look: rename it "§118: counters are 80% of their old width".
2. **LOW, no collision test.** Nothing pins the dot–chevron clearance.
   - The reviewer computed a 3.07 px ink gap at zoom 1. The closest approach is from the dot's centre (3.834, 9.652) to the chevron's left end (10.08, 2.4): 9.57 px, minus 4.5 and 2.
   - The bounding boxes are 0.75 px apart vertically.
   - The live check covers it.

## Mutants

| Mutant | Change | Killing test |
| --- | --- | --- |
| charge → corner | `unitMarkSpec.ts:40` → `{ x: 9, y: -9 }` | "§119: the charge chevron is centred on the middle of the right edge" |
| drop the finished-combat clear | the `clearCharges(…)` call removed | 3 tests in `unitStatus.test.ts` ("is gone in the next player's movement phase", "clears the ending player's units only", "is cleared on game over too") |
| alsoMovement | `clearCharges(…)` added in the movement branch | "is still set and doubles the attack in its own combat phase" |
| §117 dot 1 px right | `DIGIT_GAP_PX` → `-0.75` | "the activity dot is inside the bottom edge just left of the movement value" |

## Not checked

- How the dot and chevron look together on screen: the live check below.

## Live check

**Owed** for the combined look of §117's dot and §119's chevron (rule 1, `src/ui/**`). The change is visual, so the smoke suite cannot stand in.

**Setup:** in `C:/Users/eric/src/heraklios-wt/119-charge-mark-ends-with-turn`, run `npm run dev -- --port 5219 --strictPort --host 127.0.0.1`, with a temporary `HERAKLIOS_SAVES_DIR`.

**Steps:**
1. **[agent, owner judges]** Menu → "Combat test mode". Make a light cavalry charge: a full-allowance straight move ending next to an enemy that is not a phalanx. (Round 2's route works: turn 1, test-u10 from (15,3) to (15,-1); turn 2, straight to (10,4) next to the Persian archers.) Then check:
   - a yellow chevron is centred on the middle of the counter's right edge, straddling the border;
   - the activity dot (a grey ring after a full move) sits inside the bottom edge, just left of the movement value;
   - the two are clearly separate, about 3 px apart at zoom 1.
   - Take 8× crops at zoom 1 and at 2.5.
2. **[agent, owner judges]** End movement. In the combat phase the chevron stays, and the dot becomes the green sword dot. Take crops at zoom 1 and 2.5.
3. **[agent, owner judges]** Steps 1 and 2 in the other counter style (Scanned) and in the Drawn view.
4. The owner judges whether the two marks together read cleanly or look crowded.

### Result (round 3)

- **result:** pass pending owner. Steps 1 to 3 were recorded for the owner to judge; step 4 is the owner's alone.
- **Page:** https://claude.ai/artifact/VZfHbcu43bgdvQ4KkaNQZF (private). **Evidence:** `C:/Users/eric/src/heraklios-wt/live-checks/119-r3/`. **Checked commit:** 4052bc5. 8 runs, no page errors, and "Light cavalry charges!" on every run.
- **The marks never touch.** The closest ink, edge to edge:

  | Look | Zoom 1 | Zoom 2.5 |
  | --- | --- | --- |
  | Vector | 4.66 px | 11.53 px |
  | Scanned | 3.47 px | 11.21 px |
  | Drawn view | 3.47 px | 11.04 px |

  The movement phase (grey ring) and the combat phase (sword dot) give the same numbers.
- **Seen, for the owner:**
  - On the square counters the horse's dark head lies between the marks, so the chevron, the horse's head and the dot read as one dark chain.
  - In the Drawn view the chevron is yellow on yellow, already noted in round 2.
  - The dot is about 2 px from the movement value.
- **Coordinator, re-run:** Vector and Scanned at zoom 1, into `live-checks/119-r3-coord/`. The closest pixels and gaps were identical (4.66 and 3.47 px). The dev server I started (PID 20320) was stopped, and port 5219 is free.

## Verified myself vs. taken on trust

**The reviewer (round 3) verified:**
- HEAD e333b97, with the two-way diff comparison.
- The `CORNER` grep, the README merge and the geometry.
- The 4 mutants, each restored by copy.
- `npm run verify`: 140 files, 2200 passed and 2 skipped, lint 17.
- `check:intent`: PASS.
- No upstream branch.

**The second reading:** answers under `## Read before approving`.

**Coordinator, re-run:**
- `npm run verify` on the rebased branch (before the round-start commit, which changes only `metadata.yml`): 140 files, 2200 passed and 2 skipped (2202), lint 0 errors and 17 warnings. This matches.
- `npm run check:intent`: PASS, 6 files and 104 lines. This matches.
- `npm run e2e` at e333b97: 87 passed (3.0 min).
- No mutant survived, and none was claimed newly killed, so there was no mutant re-run.
- `npm run deliver -- 119 --dry-run` before this round stopped at "reviewed-commit 83d95ef is not an ancestor of the branch (rebased since the review: a new round is needed)". That is the reason for this round.

**Taken on trust:** rounds 1 and 2's rulebook and engine checks (the engine diff is unchanged), and round 2's live check of the charge's lifetime.

---


# Round 2 (history) — §119 review, round 2: the charge mark ends with the charger's turn, and sits at the middle of the right edge

verdict: attest
tier: reviewed
reviewed-commit: 83d95ef
round: 2
sampled: yes
run: auto
live-check: owed
diff-read: not-needed

- **Tier: Reviewed.** By the path table it would be Attested (`src/engine/turnManager.ts`, `state.ts`, `src/ui/unitMarkSpec.ts`, with no `review_tier:`). Round 1's HIGH finding raised it, and it stays Reviewed.
- **Verdict: `attest`.**
  - Round 1's HIGH finding is fixed, and the alsoMovement mutant is now killed.
  - One LOW is fixed; the other (the README line) is only half fixed and stays LOW.
  - The second reading agrees with all three hunks.
  - `check:intent` fails only on the owed live check.
- **`sampled: yes`:** `npm run sdlc:scan -- --sample-due auto --exclude 119` printed "nth approved auto change = 45, every 3, sampled: yes". A post-merge full read is due.
- **KonMari:** runs next. §119 is a fix, and its `plan_approved` (2026-12-21) is after §61's merge (2026-11-10).

### The change

- **`src/engine/turnManager.ts`:**
  - When a combat phase ends, `advancePhase` clears `charged` on every unit of the player whose phase is ending, through a private `clearCharges(state, owner)` (`:56-60`, call at `:84`).
  - The clear runs before the elimination and game-over checks, and before `activePlayerIndex` moves on.
  - `resetMovementForActivePlayer` keeps its own clear, now documented as a guard for older saves.
- **`src/engine/state.ts:31-38`:** `Unit.charged`'s doc comment now says when the flag is cleared.
- **`src/engine/unitStatus.test.ts:184-221`:** four §119 tests. The first now crosses the movement → combat transition (rework 1895264).
- **`src/ui/unitMarkSpec.ts:21-29`:** `MARK.charge` = `{ x: BOARD_COUNTER_WIDTH / 2, y: 0 }`, centred on the right border line and derived from the counter width.
- **`src/ui/unitMarkSpec.test.ts`:** the corner assertions for `charge` are dropped, and a §119 test pins the new position.
- **`README.md:213-216`:** the chevron's new place and its lifetime.
- **Size:** 6 files and 97 lines outside `intents/`.

### Round-1 findings

| Finding | Resolved? | Evidence |
| --- | --- | --- |
| HIGH: no test proved the charge survives into its own combat phase | yes | `unitStatus.test.ts:188-196` starts in `'movement'`, calls `advancePhase`, asserts `phase === 'combat'`, then checks `charged` and the doubled attack. alsoMovement is killed by it alone (the reviewer and the coordinator both re-ran it). |
| LOW: the wrong Progress claim | yes | `plan.md:97-101` corrects it: alsoMovement fails with "1 failed, 2117 passed", which reproduces. |
| LOW: the long README line | partly | The rewrap moved the long line: `README.md:216` is 103 characters (finding 1). |

### Read before approving

The hunks on this intent's Reviewed tier, with the second reading's answers (a fresh `heraklios-reviewer` given only the intent, the plan, these hunks and the rulebook passages):

- **H1. `src/engine/turnManager.ts:56-60, 80-84`, the clear:**
  ```
  +  // Finished a combat phase. A cavalry charge only counts through its owner's
  +  // own combat phase (§119), so it ends now, for the player whose phase this
  +  // is: before `activePlayerIndex` moves on, and before the game-over return
  +  // so a final save carries no stale flag.
  +  clearCharges(state, state.seatOrder[state.activePlayerIndex]!);
  ```
  *Second reading: agrees.*
  - It is reached only when a combat phase ends, since the movement branch returns first.
  - It clears the ending player's units, before the index moves on and before every return that advances from combat.
  - No path keeps a stale flag: combat is never skipped, eliminated seats are never active, and a player with no units has nothing to clear. An old save's flag is covered by the `resetMovementForActivePlayer` guard.
  - It matches the rulebook (`02-rules-transcription.md:186-190`, `05-rules-french-original.md:117-118, 267-271`).
- **H2. `src/engine/unitStatus.test.ts:184-221`, the four tests.**

  *Second reading: agrees.* Each of these mutants fails a test:
  - a clear one phase early (test 1);
  - clearing the next player's units (tests 2 and 3);
  - clearing every unit (test 3);
  - a clear after the game-over return (test 4).
- **H3. `src/ui/unitMarkSpec.ts:28`, `charge: { x: BOARD_COUNTER_WIDTH / 2, y: 0 }`.**

  *Second reading: agrees.* It is centred on the right border line, as the intent defines, follows §118's size, and leaves `activity` unchanged.

### Passes

| # | Pass | Result |
| --- | --- | --- |
| 1 | Intent and plan match | pass. The one divergence, `clearCharges` for the complexity cap, is recorded in Progress |
| 2 | Type check | pass. `verify` builds with `tsc -b`; `check:intent` fails on the owed live check only |
| 3 | Rulebook fidelity | pass. A charge doubles the attack, and each turn is a movement phase then a combat phase. Ending the flag with the charger's combat phase changes no rule. The reading is recorded at `turnManager.ts:80-83` and in `Unit.charged`'s doc comment |
| 4 | Tests prove the rule | pass. 4 mutants re-run this round, all killed |
| 5 | Boundary and conventions | pass. The save shape is unchanged, so no `SAVE_VERSION` bump; no undo site is touched |
| 6 | Numbers in prose | pass. The Progress counts reproduce |
| 7 | Documentation | finding 1 (LOW) |
| 8 | Guardrails and hygiene | pass. Lint 0 errors and 17 warnings (cap 17) |
| 9 | Repository footguns | pass |
| 10 | Architecture | pass. The rule is in the engine and tested; the UI change is a data table |

### Type check

```
type-check: FAIL (intent 119, fix)
  error: A live check is owed and not recorded. Do the steps in intents/119-charge-mark-ends-with-turn/review.md → ## Live check, then set live_checked: <date> in intents/119-charge-mark-ends-with-turn/metadata.yml.
  note:  6 file(s), 97 line(s) changed outside intents/.
```

The only error is the owed live check, the owner's gate.

### Findings

1. **LOW, `README.md:216`: the paragraph's last line is 103 characters**, against 70–78 for its neighbours. Worth a look: rewrap `change at once; … change no rule.` across two lines.

**Mutants that survived:** none.

### Mutants

Each was backed up by copy, applied with a guarded single-match patch, run on the full suite, and restored by copy. `git status --short` was empty after each.

| Mutant | Target | Result |
| --- | --- | --- |
| alsoMovement: `clearCharges(…)` added after the `defendedThisPhase = false` reset in the movement branch | `turnManager.ts:75` | killed by "is still set and doubles the attack in its own combat phase" (1 failed, 2117 passed) |
| drop: the call removed from the finished-combat branch | `turnManager.ts:84` | killed by "is gone in the next player's movement phase", "clears the ending player's units only" and "is cleared on game over too" (3 failed) |
| afterGameOver: the call moved after the game-over return | `turnManager.ts:84→95` | killed by "is cleared on game over too" |
| corner: `MARK.charge` back to `{ x: CORNER, y: -CORNER }` | `unitMarkSpec.ts:28` | killed by "§119: the charge chevron is centred on the middle of the right edge" |

Round 1's "next" and "all" mutants are killed by tests unchanged since round 1.

### Not checked

- How the chevron looks straddling the right edge (overlap with the art or a neighbouring hex, the Drawn view): the live check.
- The fuzz traces pin no result that depends on a charge's doubling: a harness gap noted in round 1, outside this intent.

### Live check

**Owed** by rule 1 (`src/ui/unitMarkSpec.ts`). The change is visual, so the smoke suite cannot stand in.

**Setup:** in `C:/Users/eric/src/heraklios-wt/119-charge-mark-ends-with-turn`, run `npm run dev -- --port 5219 --strictPort --host 127.0.0.1`, with `HERAKLIOS_SAVES_DIR` set to a temporary folder, never the real `saves/`.

**Steps:**
1. **[agent, owner judges]** The chevron's place.
   - Open `http://127.0.0.1:5219/`, then Menu → "Combat test mode".
   - Move a light cavalry its full allowance in a straight line, ending next to an enemy that is not a phalanx. The log says it charges.
   - Expected: a yellow chevron centred vertically on the counter's right border line, straddling it. The activity dot stays in the top-left corner (this branch is on `main` before §117).
   - Take a screenshot in the movement phase, and another after ending movement, in the combat phase.
   - Repeat in the other counter style and in the Drawn view.
   - The owner judges the placement and how legible it is.
2. **[agent]** The tooltip, and the clear at the end of the turn.
   - In the charger's combat phase, hover over the charged cavalry: the state line says "charged", and the attack shows "6 (3)".
   - End the combat phase.
   - In the next player's movement phase, that cavalry has no chevron, its tooltip no longer says "charged", and the attack shows 3.
3. **[agent]** The doubling. With a charged light cavalry in its own combat phase, select it to attack an adjacent enemy that is not a phalanx. The attack total before the roll, or the Tables panel's highlighted odds, counts the cavalry at 6, not 3.
4. **[agent]** A full round: let it pass, back to the charging player's next movement phase. The cavalry still has no chevron.


### Result (round 2)

- **result: pass pending owner.** Step 1 is for the owner to judge, and steps 2–4 pass.
- Evidence page (private): https://claude.ai/artifact/B6wZuqU2c9xWk76ecPpe1e
- Run by a fresh `heraklios-live-checker` at 96af28c. Evidence: `C:/Users/eric/src/heraklios-wt/live-checks/119-r2/`.
- **How the charge was reached, with legal clicks only:**
  - Turn 1: light cavalry test-u10 moves from (15,3) to (15,-1).
  - Turn 2: a straight move to (10,4) costing 6, ending next to the Persian archers. The log says "Light cavalry charges!".
- **Step 1, Vector and Scanned.** The chevron sits at the middle of the right edge, straddling the border.
  - Its left arm is very close to the horse's muzzle, but not over it.
  - It covers neither digit, and does not reach the neighbouring counter.
- **Step 1, Drawn view.** The chevron sits on the disc's right edge.
  - Its left arm touches or slightly overlaps the horse's neck.
  - Yellow on yellow: mostly its outline stands out.
- **Step 2.** In combat the tooltip reads "attack 6 (3) … charged". In the next player's phase there is no chevron, `charged: false`, and attack 3.
- **Step 3.** The log reads "Light cavalry (6) → Archers (1)", and the Tables panel highlights 6–1. It was cleared without a roll.
- **Step 4.** A full round later: no chevron, and attack 3.
- **Coordinator, re-run:** the Vector run (steps 1–4) with the checker's script into `live-checks/119-r2-coord/`. The readings are identical, with no page errors. Port 5219 was free afterwards.
### Verified myself vs. taken on trust

**The reviewer (round 2) verified:**
- HEAD 83d95ef; the merge-base is `main`'s tip 837712c; nothing was pushed.
- `git diff main...HEAD` in full, and 1895264 on its own.
- The rulebook passages.
- The 4 mutants, each restored by copy.
- `npm run verify`: 136 files, 2118 passed and 2 skipped, lint 17.
- `check:intent`: the live check only, with 6 files and 97 lines.
- README line lengths, the Progress entry and the metadata diff.

**The second reading:** answers under `## Read before approving`.

**Coordinator, re-run:**
- `npm run verify`: 136 files, 2118 passed and 2 skipped (2120), lint 0 errors and 17 warnings. This matches.
- `npm run check:intent`: the owed live check only, with 6 files and 97 lines. This matches.
- alsoMovement: killed by "§119: the charge ends with the charger's combat phase > is still set and doubles the attack in its own combat phase" (1 failed, 2117 passed). This matches. Restored by copy, and `git status --short` was clean.
- `npm run e2e`: 87 passed (2.6 min). This was owed in round 1, when the port was busy.

**Taken on trust:** the readers of `charged` (round 1's grep; the rework touched no reader), and round 1's "next" and "all" mutant results.


### KonMari check

`outcome: kept` (`konmari.md`, record 921fd70). Base 489befa. One tidy-up: ab6dbe5 rewraps the README charge paragraph's 103-character last line into two lines with the same wording. It resolves finding 1.

**Coordinator, re-run:**
- `npm run verify`: 136 files, 2118 passed and 2 skipped (2120), lint 0 errors and 17 warnings. Neither count changed.
- `npm run check:intent`: the owed live check only, now 6 files and 98 lines.
- e2e and mutants: not owed. Only `README.md` changed, and no killed mutant's target file changed.
- `scripts/size-baseline.json`: unchanged.

**The reviewer's read of the KonMari commits** (a fresh `heraklios-reviewer`, `git diff 489befa..HEAD` only):
- **Reach:** yes. It changes only the line §119 itself rewrote.
- **Wording:** unchanged. `--word-diff` shows line breaks only.
- **Tests, dependencies, `eslint-disable`:** none touched.
- **Principles 5 to 12:** respected.
- **The record:** alone in its own commit, with `outcome: kept` alone on its line and ab6dbe5 under `## Tidied`.

---


# Round 1 (history) — §119 review: The charge mark ends with the charger's turn, and sits at the middle of the right edge

verdict: rework
tier: reviewed
reviewed-commit: b28edd8
round: 1
sampled: no
run: auto
live-check: owed
diff-read: not-needed

- **Tier: Reviewed.** The path table gives Attested: `src/engine/turnManager.ts`, `src/engine/state.ts`, `src/ui/unitMarkSpec.ts` and their tests are Attested paths, and `metadata.yml` has no `review_tier:`. The HIGH finding raises it to Reviewed (policy input 3).
- **Verdict: `rework`.** One HIGH finding, which needs rework and is mechanical: the plan names the test that should kill the mutant, and that test cannot. The rest of the change matches the intent and the plan.
- **`sampled: no`:** sampling applies only to an approved change.

### The change

- **`src/engine/turnManager.ts`:**
  - When a combat phase ends, `advancePhase` clears `charged` on every unit of the player whose phase is ending, through a new private `clearCharges(state, owner)`.
  - The clear runs before the elimination and game-over checks, and before `activePlayerIndex` moves on.
  - `resetMovementForActivePlayer` keeps its clear, now described as a guard.
  - Both doc comments are updated (plan subtask 1).
- **`src/engine/state.ts`:** `Unit.charged`'s doc comment says the flag ends with its owner's combat phase (subtask 1).
- **`src/engine/unitStatus.test.ts`:** four new tests (plan "Tests"). The flag:
  - is still set, and doubles the attack, in its own combat phase;
  - is gone in the next player's movement phase;
  - is cleared only on the ending player's units;
  - is cleared on game over too.
- **`src/ui/unitMarkSpec.ts`:** `MARK.charge` goes from `{ x: CORNER, y: -CORNER }` to `{ x: BOARD_COUNTER_WIDTH / 2, y: 0 }`, centred on the counter's right border line. Doc comment updated (subtask 2).
- **`src/ui/unitMarkSpec.test.ts`:** the "opposite corner" sign assertion and §118's two `charge` assertions are removed. A §119 test asserts `MARK.charge` equals `{ x: BOARD_COUNTER_WIDTH / 2, y: 0 }` (subtask 2).
- **`README.md:213-214`:** the chevron's new place and lifetime (subtask 3).
- **Bookkeeping:** `plan.md` (Progress only) and `metadata.yml` (`status: in-review`, `auto_round: 1`).
- **Divergence:** the `clearCharges` extraction, made for the complexity cap. It is recorded in Progress and stays in the same file.

### Read before approving

- **`src/engine/turnManager.ts:80-84`, the clear:**
  ```
  +  // Finished a combat phase. A cavalry charge only counts through its owner's
  +  // own combat phase (§119), so it ends now, for the player whose phase this
  +  // is: before `activePlayerIndex` moves on, and before the game-over return
  +  // so a final save carries no stale flag.
  +  clearCharges(state, state.seatOrder[state.activePlayerIndex]!);
  ```
  - It runs only on the combat → next-player path, because the movement branch returns above it.
  - It runs before the game-over `return` and before `state.activePlayerIndex = nextIndex`, so it clears the ending player's units.
  - The mutants "drop", "next player", "all units" and "after the game-over return" are each killed by a new test (table below).
  - *Second reading: agrees.* The call runs only on the leave-combat path, targets `seatOrder[activePlayerIndex]` before it moves on, and precedes the game-over `return`. `clearCharges` filters on `u.owner === owner`, and clearing non-cavalry is harmless because their flag is always false.
- **`src/engine/unitStatus.test.ts:187-192`, the test meant to guard the HIGH finding:**
  ```
  +  it('is still set and doubles the attack in its own combat phase', () => {
  +    const s = setup();
  +    expect(unitStatuses(s, {}).get('k')?.charged).toBe(true);
  +    const k = s.units.find((u) => u.id === 'k')!;
  +    expect(currentAttack(k)).toBe(2 * unitType(k).attack);
  +  });
  ```
  - `setup()` builds the state directly in `'combat'` and never calls `advancePhase` from movement, so this test cannot see a clear at movement → combat. That is the HIGH finding.
  - Round 2 must quote the hunk that fixes it here.
  - *Second reading: objection, the same as the HIGH finding.* `setup()` builds the state in `'combat'` and never calls `advancePhase`, so the test only shows that `currentAttack` doubles a charged cavalry, which was true before §119. A clear in the movement branch survives it. Fix: start in `'movement'`, call `advancePhase(s)`, assert `s.phase === 'combat'`, then keep both expectations. It is mechanical, because the plan's Tests section settles it.

### Passes

| # | Pass | Result |
| --- | --- | --- |
| 1 | Intent and plan match | pass. The one divergence is `clearCharges`, recorded in Progress |
| 2 | Type check | pass (below) |
| 3 | Rulebook fidelity | pass |
| 4 | Tests prove the rule | findings (1) |
| 5 | Boundary and conventions | pass |
| 6 | Numbers in prose | findings (1, LOW) |
| 7 | Documentation | pass |
| 8 | Guardrails and hygiene | pass |
| 9 | Repository footguns | pass |
| 10 | Architecture | pass |

**Pass notes:**
- **Pass 3.** `docs/research/02-rules-transcription.md:188-192` says a cavalry unit that uses "its full movement allowance moving in a straight line and ends adjacent to an enemy unit" makes "a **charge**, doubling its attack value". Only the active player attacks, so ending the flag after its owner's combat phase changes no rule.
- **Readers of `charged` after the charger's combat phase** (a grep of `src/**/*.ts`):
  - `currentAttack` (`state.ts:102`) is the only rule reader.
  - `heuristicAgent.ts:588-603` sets and restores the flag around a probe, and `heuristicAgent.ts:945` and `swapScoring.ts:57` clear it on clones.
  - `unitStatus.ts:63` and `unitTooltip.ts:43` are display only.
  - The invariant at `fuzzHarness.ts:543` now holds trivially.
  - `actions.ts:192, 210-211` set and clear the flag in the active player's movement.
  - None reads the flag of a non-active player's unit, so no combat result can change.
- **The save format is unchanged:** `charged` is already a boolean, so `SAVE_VERSION` needs no bump.
- **Pass 5.** The lifetime logic is in the engine, with tests. The UI change is a pure data table. No history site is touched.
- **Pass 8.** Lint shows 17 warnings against the cap of 17. `package.json` and `eslint.config.js` are unchanged.
- **Pass 10.** The layers match the plan's "Where this goes".

### Type check

```
> heraklios@0.1.0 check:intent
> node scripts/check-intent.mjs

type-check: PASS (intent 119, fix)
  note:  6 file(s), 90 line(s) changed outside intents/.
```

**Why it says PASS although a live check is owed:**
- The live-check rule reads the branch's current `review.md`, and none existed at b28edd8.
- Once this report is committed with `live-check: owed`, `check:intent` will fail until `live_checked:` is recorded. That is by design, and the gate is the owner's.
- The 90 lines are 71 insertions and 19 deletions in the 6 files outside `intents/` (`git diff --stat main`).

### Findings

- **HIGH, `src/engine/unitStatus.test.ts:187-192`. Nothing proves the charge survives into its own combat phase.**
  - **The mutant:** the reviewer added `clearCharges(state, state.seatOrder[state.activePlayerIndex]!)` inside `advancePhase`'s movement branch (`turnManager.ts:~76`, after the `defendedThisPhase` reset) and kept the real clear. That cancels every charge's doubling in real play. The full suite still passed (2118 passed, 2 skipped), fuzz traces included.
  - **Why the test misses it:** the plan's Tests section names "still doubled in its own combat phase" as the test that kills this mutant. It cannot, because `setup()` starts in `'combat'` and never runs the movement → combat transition.
  - **The other variant:** the pure *move* variant (clearing only at movement → combat) is killed, but by the three end-of-phase tests, not by this one.
  - **A wrong claim in Progress:** "passes both before and after, as intended (it guards the other mutant)" is therefore wrong.
  - **Needs rework:** build the state in `'movement'` with the charged cavalry, call `advancePhase(s)` once, and assert `s.phase === 'combat'`. Then assert `charged === true` and `currentAttack(k) === 2 * unitType(k).attack`. The plan settles this fix. It is expected to kill **alsoMovement**.
- **LOW, `plan.md` Progress: the claim about the "still doubled" test is wrong**, as above. Worth a look: correct it in a new Progress entry when the test is fixed.
- **LOW, `README.md:214`: the edited line is much longer than its neighbours.** Worth a look: rewrap it.

**Mutants a rework should kill:** alsoMovement (the extra `clearCharges(...)` in `advancePhase`'s movement branch, `src/engine/turnManager.ts:76`).

### Mutants

Each was run on the full suite. The file was backed up by copy, the patch confirmed applied, and the file restored by copy.

| Mutant | Target | Result |
| --- | --- | --- |
| drop: the `clearCharges(...)` call deleted | `turnManager.ts:84` | killed by "is gone in the next player's movement phase", "clears the ending player's units only" and "is cleared on game over too" |
| next: clear `seatOrder[(activePlayerIndex+1) % n]` | `turnManager.ts:84` | killed by the same three tests |
| all: `clearCharges` ignores `owner` | `turnManager.ts:59` | killed by "clears the ending player's units only" |
| afterGameOver: the call moved after the game-over `return` | `turnManager.ts:84→~94` | killed by "is cleared on game over too" |
| atMovement: the call moved into the movement → combat branch | `turnManager.ts:84→~76` | killed by the three end-of-phase tests, not by "still doubled" |
| **alsoMovement**: the call duplicated into the movement → combat branch | `turnManager.ts:~76` | **survived** (HIGH) |
| chargeX: `MARK.charge.x` → `CORNER` | `unitMarkSpec.ts:28` | killed by "§119: the charge chevron is centred on the middle of the right edge" |
| chargeY: `MARK.charge.y` → `-CORNER` | `unitMarkSpec.ts:28` | killed by the same test |

**Do the tests prove the rules?** Mostly.
- **Proven:** the end-of-turn clear, which player it applies to, the game-over ordering and the chevron's position.
- **Not proven:** the Outcome's other half, that the charge still doubles through its own combat phase, across the phase change that now holds the clear.

### Not checked

- **`npm run e2e`:** owed, because the diff touches `src/ui/**`. The reviewer did not run it, on the coordinator's instruction. The coordinator's run found port 5232 busy with another worktree's e2e (below), so it moves to round 2.
- **How the chevron looks at the right edge:** straddling the border, overlapping the counter art or a neighbour hex, and the Drawn view. That is the live check.
- **Why the fuzz traces don't depend on a charge's doubling:** the surviving mutant shows they pin no charge-dependent combat result. This is a harness gap beyond this intent, and was not investigated further.

### Live check

- **owed:** rule 1 (`src/ui/unitMarkSpec.ts`). The change is visual, so the smoke suite cannot stand in.
- **Setup:** in `C:/Users/eric/src/heraklios-wt/119-charge-mark-ends-with-turn`, run `npm run dev -- --port 5219 --strictPort --host 127.0.0.1`. Use a temporary `HERAKLIOS_SAVES_DIR`, never the real `saves/`.

**Steps:**
1. **[agent, owner judges]** Open `http://127.0.0.1:5219/`, then Menu → "Combat test mode".
   - Move a light cavalry its full allowance in a straight line, so it ends next to an enemy. The log says it charges.
   - You should see a yellow chevron centred vertically on the counter's right border line, straddling it. The activity dot is still in the top-left corner on this branch.
   - Take a screenshot in the movement phase, and again after ending movement, in the combat phase.
   - Repeat in the other counter style and in the Drawn view.
   - The owner judges the placement and legibility.
2. **[agent]** In the same game, hover over the charged cavalry in its combat phase.
   - The tooltip's state line says "charged", and the attack shows "6 (3)".
   - End the combat phase. In the next player's movement phase that cavalry has no chevron, and its tooltip no longer says "charged" (the attack shows 3).
3. **[agent]** With a charged light cavalry in its own combat phase, select it to attack an adjacent enemy that is not a phalanx. The attack total before the roll, or the Tables panel's highlighted odds, counts the cavalry at 6, not 3.
4. **[agent]** Let a full round pass, back to the charging player's next movement phase. The cavalry still has no chevron.

### Verified myself vs. taken on trust

**The reviewer verified:**
- HEAD is b28edd8 on the branch, up to date with `main` (merge-base 837712c).
- `npm run verify`: 136 files, 2118 passed and 2 skipped, lint 17.
- `npm run check:intent`: PASS.
- All 8 mutants above, one at a time on the full suite, each restored by copy. `git status --short` was empty.
- The `charged` readers, the rulebook passage, that `drawnUnits.ts` draws through the same `MARK`, and the README context.

**Coordinator, re-run:**
- `npm run verify`: 136 files, 2118 passed and 2 skipped (2120), lint 0 errors and 17 warnings. This matches.
- `npm run check:intent`: PASS, with 6 files and 90 lines. This matches.
- alsoMovement (the extra `clearCharges(...)` after the `defendedThisPhase` reset in the movement branch): **survived**, with 2118 passed. This matches.
- The file was restored by copy, and `git status --short` was clean.
- `npm run e2e`: not run. Port 5232 was in use by another worktree's e2e run. It is owed in round 2's re-check.

**Taken on trust:**
- The implementer's e2e, 87 passed.
- That the fuzz traces are byte-identical: this rests on the suite being green.
