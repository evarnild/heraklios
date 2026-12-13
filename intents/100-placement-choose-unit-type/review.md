<!-- generated-by: heraklios/review@0.2.0 -->
# §100 review — On the Placement screen, the player chooses which unit type to place next

verdict: rework
tier: attested
reviewed-commit: 1edae3ef52dc37152af01eadf4373b6a35f1113e
round: 1
sampled: no
run: auto
live-check: owed

Tier: Attested, set by input 1 (paths: `src/scenes`, `src/ui`,
`src/engine/placementOrder.ts`, `e2e`, README). `review_tier` is empty; no
rulebook rule is added, and no finding is CRITICAL or HIGH.

Verdict: rework. One MEDIUM and one LOW finding need rework; both are
mechanical (a test each).

Merge with main: `git merge-tree --write-tree main HEAD` is clean. §94's
`.ts`-specifier rule doesn't bite: `placementOrder.ts` is imported only by
`PlacementScene.ts` and `placementPicker.ts`, neither on `vite.config.ts`'s
import chain.

## Passes
| # | Pass | Result |
| --- | --- | --- |
| 1 | Intent and plan match | pass. Subtasks 1-8 and G1 = (a), with nothing added to `confirmDialog.ts`. The four Progress divergences are accurate. One small unrecorded divergence (finding 3) |
| 2 | Type check | pass (below) |
| 3 | Rulebook fidelity | pass. `02-rules-transcription.md:43-46`, `:53-55` quoted accurately; `deployment.ts`, `aiSetup.ts` and `terrain.ts` are not in the diff |
| 4 | Tests prove the rule | findings (2): S5 and L4 survive |
| 5 | Boundary and conventions | pass. Remaining list, current type, cycling and per-type hexes are pure engine functions; the scene only wires them. A pick pushes no history; `PlacementSnapshot` holds `chosenType`; counts derive from `state`. No `GameState` or `SAVE_VERSION` change. en and fr carry `pickerHeading`, `pickerHint`, `pickerLeft`; `pickerLeft` in `SAME_IN_BOTH` is legitimate. `autoDeploy` untouched |
| 6 | Numbers in prose | pass. Sizes (`PlacementScene.ts` 526, `devHook.ts` 498, `MapView.ts` 494), the east hex (42,-21) at (900, 200), and the picker's left edge at width − 178 at 1100/1600/2400 reproduced. Divergence 1 is honest: no band holds marsh (N: plain 83, steep-flank 14, plateau 32; E: plateau 15, steep-flank 7, plain 38; S: plateau 33, steep-flank 12, plain 33; W: plain 71, steep-flank 4, plateau 15), and E14/E15 prove the filter is tested |
| 7 | Documentation | pass. README's Placement step and "Deployment zone position" rewritten in the existing style |
| 8 | Guardrails and hygiene | pass. Lint 17, cap 17; size baseline unchanged and correct |
| 9 | Repository footguns | pass: nothing applies |
| 10 | Architecture | findings (1, worth a look): finding 4 |

## Type check
```
type-check: PASS (intent 100, feature)
  note:  17 file(s), 976 line(s) changed outside intents/.
```

## Findings
1. **MEDIUM** `src/scenes/PlacementScene.ts:112` (`this.chosenType = null;`
   in `create`): mutant S5 (delete the line) survives the new scenario,
   `placement.spec.ts` and `placement-earlier-armies.spec.ts`.
   - The reset is the only thing that makes spec B2 hold ("the chosen type
     starts unset each time a seat's Placement opens"). The scene instance
     is reused by `scene.start('Placement', …)`, so without it seat 1
     inherits seat 0's pick. In the scenario, seat 0 ends on `phalanges`, and
     seat 1's default army has phalanges, so seat 1 would open on phalanges
     instead of archers.
   - Needs rework: at the end of `e2e/placement-choose-type.spec.ts`, click
     "Done placing", wait for seat 1's Placement, and assert
     `placement().current === 'archers'` (seat 1's first roster type). This
     must kill S5.
2. **LOW** `src/ui/placementPickerLayout.ts:42` (`pickerRowRect`'s `top`):
   mutant L4 (drop `PICKER_HEADER_H`) survives. The layout test checks rows
   against the panel and each other, but never against the heading and hint
   band. Needs rework: in `placementPickerLayout.test.ts`, assert
   `pickerRowRect(w, 0).top >= pickerRect(w, n).top + PICKER_HEADER_H`. This
   must kill L4.
3. **LOW** `src/ui/placementPicker.ts:86`: names are drawn at 11 px with
   `wordWrap: { width: 80 }`; the plan says 12 px, and Progress doesn't list
   it. Harmless and visual. Worth a look: record it in Progress; the live
   check judges clipping.
4. **LOW, pass 10** `src/engine/placementOrder.ts:68-74`: `placementHexesFor`
   copies `autoDeploy`'s terrain filter (`deployment.ts:393-398`). The
   duplication predates this intent (the scene had the same copy), and the plan
   records it (Assumption 4); B12/AC12 keep `autoDeploy` untouched. Worth a
   look: a later tidy-up.

## Mutants
Engine and ui mutants: full vitest each. Scene and picker mutants: Playwright
on the named specs. Each was an exact-string replace, restored from a backup
copy.

| Mutant | Target | Result |
| --- | --- | --- |
| E1-E15 | `placementOrder.ts`: owner, destroyed and typeId filters; `> 0` → `>= 0`; `left: count`; chosen unchecked or ignored; empty → crash; cycle guards; no wrap; direction flipped; ship gets land hexes; no terrain filter; category swapped | all killed |
| E16 | drop `terrain !== undefined` (`:73`) | survived, equivalent on real data (every band hex has a terrain) |
| L1-L3, L5-L7 | `placementPickerLayout.ts`: width 180; margin past the pan slack; left − 1; height without padding; row full width; top 30 | all killed |
| L4 | row top ignores the header (`:42`) | **survived** (finding 2) |
| L8 | row without the 2 px gap | survived, cosmetic |
| K1-K5 | `shortcutKeys.ts`: Ctrl, Meta and Alt checks dropped; Shift inverted; `onceEach` dropped | all killed |
| P1 | `PAN_PADDING` 210 | killed |
| S3, S4, S6, S7, S14, S15 | `chosenType` not restored; snapshot captures null; no highlight refresh; never dimmed; chosen type ignored; key direction swapped | all killed |
| S5 | no reset in `create` (`PlacementScene.ts:112`) | **survived** (finding 1) |
| S1, S2, S13 | one of the double guards for a pending ship dropped | survived alone, by design (plan Assumption 3); S1+S2 and S1+S13 together killed |
| S8-S12 | background not interactive; hit area not resized; `contains` always false; info-line count; current-row fill | survived: clicks outside a row, drag/wheel over the list, text and look; live check steps 4 and 1 |

## Not checked
- `npm run verify` on the merged tree (main + branch): merge-tree is clean,
  and the chain was traced statically.
- The look: counter scaling, wrapping of the 11 px names, French names in the
  160 px list, the Drawn view, the dimming and the current-row fill.
- Clicks on the heading or gaps (S8), the shrunk hit area (S9), drag or
  wheel over the list (S10): no e2e covers them.
- The east seat in a real game: the layout test pins the (900, 200)
  geometry, but no e2e plays the east edge.
- The plan's "E band x 834..900" probe figure, taken on trust.
- Spec B8's marsh losses aren't visible in play: no band holds marsh, so only
  the steep-flank loss shows.

## Live check
- owed: rule 1 (`src/scenes/`, `src/ui/`); the change is new and visual, so
  the smoke suite can't stand in. Taken after the rework.
- setup: in `C:\Users\eric\src\heraklios-wt\100-placement-choose-unit-type`,
  `npm run dev -- --port 5200 --strictPort --host 127.0.0.1`, open
  `http://127.0.0.1:5200/`. Menu → **2** players → seat 0 **Use default
  army** (it includes a galley and a bireme) → Confirm army → seat 1 the same
  → seat 0's Placement.
- steps:
  1. **The list:** 10 rows on the right, each with a counter in the seat's
     colour, the name and ×count. Archers is highlighted; the info line says
     "Placing: Archers (10 left)". The list covers none of Abandon, "Done
     placing", the info line or the Undo/Redo/view column.
  2. **Picking:** click "Chars lourds": the highlight changes and steep-flank
     hexes drop out of the green band. `N`: the next row (galley) becomes
     current. `Shift+N`: back to Chars lourds. With Ctrl or Alt held, `N`
     does nothing. A row click never places a unit.
  3. **Camera:** picking Galeres or Biremes moves the camera to the seat's
     bay; picking a land type moves it back; Archers → Phalanges doesn't move
     it.
  4. **Clicks and drags on the list:** a click on the heading or between rows
     places nothing, even over a green hex. Once the list is shorter, a click
     just below its last row reaches the map. Dragging or wheeling over the
     list doesn't pan or zoom.
  5. **Ship pending:** pick Galeres and click a bay hex. All rows dim; a row
     click or `N` does nothing. Cancel, or turn and Confirm facing: the rows
     are live again. A type with none left drops out.
  6. **Undo and redo:** pick Phalanges, place two. Ctrl+Z: Phalanges current
     with ×2. Click Archers, then Ctrl+Y: Phalanges current again with ×1.
  7. **Abandon dialog:** click Abandon. A row click under it does nothing;
     `N` still changes the type behind it (D6), visible after you cancel.
  8. **Done placing part-way:** seat 1's Placement opens, seat 0's units
     dimmed. Seat 1's list is its own and starts on **Archers**.
  9. **East seat:** repeat (edges are random; a new game re-rolls) until a
     seat gets the east edge. The list (from x 922 at 1100 wide) doesn't
     cover the band where the camera lands; at the right-most scroll every
     band hex is visible left of the list.
  10. **Drawn view and French:** switch to the Drawn view: the list is
      unchanged. Switch to French in the Menu and repeat step 1: "À placer",
      "N / Maj+N : changer de type"; "Cavalerie légère" and
      "Fantassins-archers" are not clipped (they may wrap inside a row).

## Verified myself vs. taken on trust
Reviewer (`heraklios-reviewer`, worktree, HEAD 1edae3e):
- `npm run verify` → lint `17 problems (0 errors, 17 warnings)`; 1995
  passed, 1 failed, 2 skipped. The failure, `server/fileSaveFs.test.ts` "a
  write whose rename fails transiently still succeeds, after a real pause",
  is a timing assertion under load in a file the branch doesn't touch; it
  passed alone (25/25).
- `npm run check:intent` → PASS.
- `npm run e2e`, alone → 82 passed (3.8 min).
- The 51 mutant runs above; the band terrains and picker rectangles measured
  outside the repo; `KeyboardPlugin.shutdown` removes all listeners, so the
  `N` handlers don't pile up. `git status --short` empty at the end.

Coordinator, re-run (worktree, HEAD 1edae3e):
- **Coordinator, re-run:** `npm run verify` → exit 0; lint `✖ 17 problems (0 errors, 17 warnings)`; `Test Files 126 passed (126)`; `Tests 1996 passed | 2 skipped (1998)`. Matches (the reviewer's one timing failure didn't recur).
- **Coordinator, re-run:** `npm run check:intent` → `type-check: PASS (intent 100, feature)`, `17 file(s), 976 line(s) changed outside intents/`. Matches.
- **Coordinator, re-run:** L4 (`top: PICKER_TOP + index * PICKER_ROW_H`): full `npx vitest run` → `126 passed`, `1996 passed | 2 skipped`. Survived. Matches.
- **Coordinator, re-run:** S5 (`PlacementScene.ts:112` deleted): `npx playwright test` on `placement-choose-type`, `placement` and `placement-earlier-armies` → `3 passed`. Survived. Matches.
- **Coordinator, re-run:** `npm run e2e` → `81 passed, 1 failed (3.0m)`. The failure, `unit-status-markers.spec.ts:186` "a load restores the readings (seed 1)" (`test-u1` activity `done` instead of `notMoved` after load), is in a scenario the branch doesn't touch. Rerun alone: `8 passed`. Recorded as a load flake, not a mismatch with §100's behaviour.
- Files restored by copy after each mutant; `git status --short` clean.

Taken on trust: the plan's east-band probe figure; the live look of the list.
