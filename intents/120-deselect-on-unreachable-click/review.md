<!-- generated-by: heraklios/review@0.3.0 -->
# §120 review: Clicking an empty hex the selected unit cannot reach deselects it

verdict: attest
tier: attested
reviewed-commit: 9737cac
round: 1
sampled: no
run: auto
live-check: owed
diff-read: not-needed

- **Tier: Attested.** `src/scenes/**` is on the Attested path, and the change is an adjustment within its limits: 4 files including metadata, 37 lines, no rule code. `BoardScene.ts` is 2826 lines, at its ceiling, a net change of 0.
- **Verdict: `attest`.**
  - Every outcome bullet is implemented, and every "unchanged" bullet still holds.
  - The land case is proven: reverting it fails the new e2e scenario.
  - The ship cases are right by reading, and only the live check covers them.
- **`sampled: no`:** `npm run sdlc:scan -- --sample-due auto --exclude 120` printed "nth approved auto change = 50, every 3, sampled: no".
- **KonMari:** not run. It never runs for an adjustment.

## The change

- **`src/scenes/BoardScene.ts:1391-1392`** (land movement branch): `this.deselectMovement()` moved from inside `if (reachable.has(key)) {…}` to after it. An empty hex out of reach deselects, and a reachable click still moves, then deselects once.
- **`BoardScene.ts:1647`** (ship, the forward hex): `if (!dest) return;` → `if (!dest) return this.deselectMovement(); // §120`.
- **`BoardScene.ts:1661`** (ship, an auto-path click): `if (!resolved) return;` → `if (!resolved) return this.deselectMovement(); // §120`.
- **`README.md:415-417`:** a "Dropping a selection" bullet in the board controls.
- **`e2e/land-move.spec.ts:31-57`:** "clicking an empty hex out of reach deselects the unit (§120)". The dev hook doesn't expose the selection, so the test compares screenshots of a reachable hex, and checks that the unit didn't move.

**Read in `onHexClick` (`BoardScene.ts:1335-1394`): what must not change.**
- An enemy-occupied hex returns at l.1375, before both sites, so no enemy, ram or boarding target deselects.
- The selected unit itself (l.1366-1369) and another friend (`swapOrSelect`, l.1370-1373) come earlier.
- Both sites are reachable only in the movement phase.
- A forward hex that is a ram contact still prompts the ram (l.1637-1643).
- `return this.deselectMovement();` returns void, so it behaves like `deselectMovement(); return;`. No path deselects twice.
- A part-moved unit keeps its movement left.
- Deselecting records no undo step (`deselectMovement`, l.1780-1785).

## Passes

| # | Pass | Result |
| --- | --- | --- |
| 1 | Intent match | pass |
| 2 | Tests prove behaviour | land: proven (mutant killed). Ships: no test (finding 3) |
| 3 | Numbers in prose | pass: 3 files and 37 lines (+34/−3) |
| 4 | Engine/presentation boundary | pass: no rule code |
| 5 | Docs | pass |
| 6 | `main` and push | pass |
| — | Adjustment limits | pass |
| — | Undo | pass |

## Type check

```
type-check: PASS (intent 120, adjustment)
  note:  3 file(s), 37 line(s) changed outside intents/.
```

This PASS predates this report. With `live-check: owed` written here, `check:intent` will fail until `live_checked` is recorded. That is the owner's gate.

## Findings

1. **LOW, `BoardScene.ts:1661`.** `resolveNavalAutoPathClick` also returns `null` for a ramming-contact "dim hint" hex that is not the forward hex (`navalMovement.ts:220`).
   - Clicking that hint used to do nothing; it now deselects the ship.
   - The ship can reach that hex by turning, so this is not literally "a hex the unit cannot move to". But the intent's "Exactly what changes" asks for this `return`.
   - Worth a look: live-check step 5 has the owner judge it.
2. **LOW, `e2e/land-move.spec.ts:38`.** The comment "(the highlight shot below proves it is on the board)" gives the wrong reason. An off-board click would fail the test, not pass it. Worth a look.
3. **LOW (coverage).** No test exercises either ship line: both mutants survive (below). The live check covers them.

No CRITICAL, HIGH or MEDIUM findings, and no "Needs rework:" or "Needs decision:" items.

## Mutants

| Mutant | Target | Result |
| --- | --- | --- |
| land deselect back inside the `if` (as on `main`) | `BoardScene.ts:1392` | **killed** by `land-move.spec.ts:54` "highlight gone: unit deselected" |
| ship forward hex → `return;` | `BoardScene.ts:1647` | survives (no test) |
| ship auto-path → `return;` | `BoardScene.ts:1661` | survives (no test) |

## Not checked

- The ship behaviour at runtime: the live check, steps 3 to 5.
- Board clicks while the ram prompt is open. Read, not run: a deselect under the prompt existed before too (by clicking the ship itself), and both buttons still work afterwards.

## Live check

**Owed** by rule 1 (`src/scenes/BoardScene.ts`). The smoke suite cannot stand in: this is new behaviour, and only the land case has a named scenario.

**Setup:** in `C:/Users/eric/src/heraklios-wt/120-deselect-on-unreachable-click`, run `npm run dev -- --port 5220 --strictPort --host 127.0.0.1`, with a temporary `HERAKLIOS_SAVES_DIR`, and open `http://127.0.0.1:5220/`.

**Steps:**
1. **[agent]** Menu → "Test mode (2 players, armies ready)". In the movement phase, click a land unit (its reachable hexes highlight), then click an empty hex well outside the highlight.
   - The highlights go, and the unit stays where it was.
   - No undo step is added: the "Undo" label is unchanged.
2. **[agent]** Same game, a different land unit:
   - click a highlighted reachable hex: it moves, and the highlights go, as before;
   - select another land unit and click an enemy-occupied hex: nothing changes;
   - click a ringed friend: it swaps or selects, as before;
   - move a unit one hex, select it again and click an empty hex out of reach: it deselects, and reselecting shows the same smaller reach.
3. **[agent]** Test mode: select one of your ships (its movement controls and reachable sea hexes appear). Click an empty hex with no path, such as inland or far sea.
   - The highlights and the ship's controls (Turn and the others) disappear.
   - The ship hasn't moved.
4. **[agent]** A ship with no movement left, or facing the coast: click its forward hex. It deselects, and the ship stays put. A ship part-way through its move, deselected by a click out of reach, shows the same remaining movement when reselected.
5. **[agent, owner judges]** "Combat test mode (units face to face, 2 hexes)". The ship rows are at r=7 and r=9, from q=25, bows on.
   - Select a ship: its forward hex still opens the ram prompt. Choose Hold off.
   - Turn the ship so that a contact hex shows as a dim hint that is not the forward hex, and click the hint. Expected: it deselects (finding 1). The owner judges whether that is acceptable.
   - Click an enemy ship: nothing changes.
   - End the movement phase. In combat, click an empty hex: unchanged.


### Result (round 1)

result: pass, owner judges step 5
page: https://claude.ai/artifact/8WXTDVd5LgiZUvRusjeRGR (private)
checker: fresh `heraklios-live-checker` at 51148a3, evidence `../heraklios-wt/live-checks/120-r1/`; no page errors

| Step | Tag | Result |
| --- | --- | --- |
| 1 | agent | pass: deselected, unit unmoved, state unchanged, no undo step |
| 2 | agent | pass: move, enemy click, friend swap, part-moved reselect all as before |
| 3 | agent | pass: inland and far-sea clicks deselect the ship, Turn buttons go |
| 4 | agent | pass (0 MP forward hex; part-moved galley). "Facing the coast" not run: no legal setup; the 0 MP case covers the same line |
| 5 | agent, owner judges | ram prompt and Hold off unchanged; **a click on a dim contact hint that is not the forward hex deselects the ship** (finding 1); enemy ship and combat phase unchanged |

**Coordinator, re-run:** steps 1 and 3 into `live-checks/120-r1-coord/` with the checker's script: the same results. Dev servers stopped by their own PIDs; port 5220 free.

## Verified myself vs. taken on trust

**The reviewer verified**, at 9737cac:
- `npm run verify`: 142 files, 2237 passed and 2 skipped, lint 0 errors and 17 warnings.
- `check:intent`: PASS.
- `npm run e2e`: 87 passed and 1 failed. The failure was `board-view.spec.ts:95` (Placement, a 30 s timeout under load); it passed when re-run alone.
- The land mutant.
- A reading of `BoardScene.ts` 1335-1430 and 1580-1785.

**Coordinator, re-run:**
- `npm run verify` at 9737cac: 142 files, 2237 passed and 2 skipped (2239), lint 0 errors and 17 warnings. This matches.
- `npm run check:intent`: PASS, 3 files and 37 lines. This matches.
- `npm run e2e`: **88 passed** (4.4 min), with no flake this time, the new scenario included.
- The two ship mutants (`:1647`, `:1661`), each run against `e2e/naval.spec.ts` and `e2e/land-move.spec.ts`: both **survive** (4 passed). This matches. The file was restored by copy, and `git status --short` was clean.

**Taken on trust:** the ship behaviour at runtime (the live check).

---
