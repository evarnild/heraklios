<!-- generated-by: heraklios/review@0.3.0 -->
# §119 review: The charge mark ends with the charger's turn, and sits at the middle of the right edge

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

## The change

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

## Read before approving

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

## Passes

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

## Type check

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

## Findings

- **HIGH, `src/engine/unitStatus.test.ts:187-192`. Nothing proves the charge survives into its own combat phase.**
  - **The mutant:** the reviewer added `clearCharges(state, state.seatOrder[state.activePlayerIndex]!)` inside `advancePhase`'s movement branch (`turnManager.ts:~76`, after the `defendedThisPhase` reset) and kept the real clear. That cancels every charge's doubling in real play. The full suite still passed (2118 passed, 2 skipped), fuzz traces included.
  - **Why the test misses it:** the plan's Tests section names "still doubled in its own combat phase" as the test that kills this mutant. It cannot, because `setup()` starts in `'combat'` and never runs the movement → combat transition.
  - **The other variant:** the pure *move* variant (clearing only at movement → combat) is killed, but by the three end-of-phase tests, not by this one.
  - **A wrong claim in Progress:** "passes both before and after, as intended (it guards the other mutant)" is therefore wrong.
  - **Needs rework:** build the state in `'movement'` with the charged cavalry, call `advancePhase(s)` once, and assert `s.phase === 'combat'`. Then assert `charged === true` and `currentAttack(k) === 2 * unitType(k).attack`. The plan settles this fix. It is expected to kill **alsoMovement**.
- **LOW, `plan.md` Progress: the claim about the "still doubled" test is wrong**, as above. Worth a look: correct it in a new Progress entry when the test is fixed.
- **LOW, `README.md:214`: the edited line is much longer than its neighbours.** Worth a look: rewrap it.

**Mutants a rework should kill:** alsoMovement (the extra `clearCharges(...)` in `advancePhase`'s movement branch, `src/engine/turnManager.ts:76`).

## Mutants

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

## Not checked

- **`npm run e2e`:** owed, because the diff touches `src/ui/**`. The reviewer did not run it, on the coordinator's instruction. The coordinator's run found port 5232 busy with another worktree's e2e (below), so it moves to round 2.
- **How the chevron looks at the right edge:** straddling the border, overlapping the counter art or a neighbour hex, and the Drawn view. That is the live check.
- **Why the fuzz traces don't depend on a charge's doubling:** the surviving mutant shows they pin no charge-dependent combat result. This is a harness gap beyond this intent, and was not investigated further.

## Live check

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

## Verified myself vs. taken on trust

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
