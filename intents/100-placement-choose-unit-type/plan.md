<!-- generated-by: heraklios/build-plan@0.2.0 -->
# §100 plan — On the Placement screen, the player chooses which unit type to place next

Intent: [intent.md](intent.md) · Spec: [spec.md](spec.md) (accepted 2026-12-12 as written)

Approved before any code exists. If the plan turns out wrong mid-execution,
stop, fix the plan, and re-approve — don't push through.

## Spec gaps (settled)

**G1 settled 2026-12-12 by the owner: (a), not refused** ("100 a"; spec D6). Subtask 5 takes the (a) branch: nothing is added to `confirmDialog.ts`, and the e2e scenario has no (b) assertion.

The plan needs one design point that the accepted spec leaves open. It is
not decided here (`/build-plan` step 3). Everything else below is written
out in full. Subtask 5 and the AC6 test have a marked branch that waits on
this answer.

- **G1 (the spec's Q3): is `N` / `Shift+N` refused while the Abandon dialog
  is open?** Existing behaviour does **not** settle it. Row clicks are
  refused without extra code: the dialog's backdrop is an interactive
  full-canvas rectangle at depth 50 (`src/ui/confirmDialog.ts:86-94`), and
  Phaser's top-only input picks it over the list (depth 30/31). Keys are a
  different case. `confirmDialog.ts:54-58` says the backdrop "only
  intercepts *object* clicks … the Ctrl+Z/Y undo shortcuts are scene-level
  input, not routed through any game object, so they still work while this
  is open". A `keydown-N` handler is scene-level in the same way, so with no
  extra code `N` would work under the dialog. The options:
  - **(a) Not refused**, the same as Ctrl+Z today. This needs no code. While
    the modal is open, `N` changes the type and the highlight behind it.
    Nothing gets placed, and the change is visible once the dialog closes.
    The spec as written ("does not require `N` to be refused") reads this
    way, but it lists the point as an open question.
  - **(b) Refused.** `confirmDialog.ts` would export
    `isConfirmDialogOpen(): boolean` reading the module-level `dialogOpen`
    (`:39`), and the picker's key handler would return early when it is
    true. That is about 3 lines in `confirmDialog.ts` (Attested, `src/ui/`)
    plus one e2e assertion. Ctrl+Z/Y under the dialog would stay as it is,
    so the two shortcuts would then behave differently.

  The owner picks (a) or (b). The answer is recorded in `spec.md` (an
  amendment line under "Owner's decisions") and in this plan's subtask 5,
  and then the plan is approved.

## Goal

On the web game's Placement screen the player picks which unit type to
place next. A list docked on the right shows each remaining type (counter,
name, count left) with the current one highlighted. Clicking a row or
pressing `N` / `Shift+N` switches the type. The green highlight, the hexes
that accept a click and the camera follow the chosen type. Undo and redo put
back the board and the chosen type together. A player who never picks
places the army in exactly today's order, so every existing scenario passes
unchanged. No rule moves: legality stays `deployUnit`'s. The arithmetic
(remaining types, current type, cycling, the per-type hex set) moves out of
the scene into a pure, tested engine module that §98's Unity screen can
reuse.

## Risks

- **Tests that pass whatever the code does.** `currentPlacementType` is
  easy to test only on the default path, and that path also passes if the
  chosen type is ignored. Every engine test below names the mutant it kills,
  and the e2e scenario checks `current` after each pick, not only the unit
  counts.
- **Queue and board out of step after undo.** Today the counts live in a
  separate `queue` that undo restores by snapshot (`PlacementScene.ts:292-306`).
  The plan removes the queue and derives counts from `state` (spec A1, I1),
  so the list cannot disagree with the board. A leftover `remaining -= 1`
  (`:431`, `:484`) would be a compile error once `QueueItem` is gone. That
  is intended.
- **The camera clamp hides hexes under a right-docked list.** This was
  measured. The spec's AC11 assumes the centred hex sits at the screen
  centre, but `MapView` clamps the camera to the board plus 200 px of slack
  (`MapView.ts:135-136`, `panBounds.ts:15-22`). Centring on the east seat's
  first land hex `(42,-21)` therefore leaves it at canvas (900, 200) at 1100
  wide, and the whole east land band sits at canvas x 834..900 when the
  camera is at its right-most scroll. At zoom 1 no pan brings it further
  left. A list wider than about 166 px would cover east-band hexes the
  player cannot pan clear (probe below, "Verified"). The layout therefore
  keeps the list inside the pan slack: `left ≥ canvasWidth − (PAN_PADDING −
  HEX_SIZE)`, which is 922 at 1100 wide. It is tested at 1100, 1600 and
  2400. The cost is a narrow list (about 160 px), so names use a 12 px font,
  and the live check looks at French names (`Cavalerie légère`,
  `Fantassins-archers`) for clipping.
- **Stale line citations.** Every line below was re-read on `c3a6774`. The
  spec cites `ba6e3a4`, and `git diff --stat ba6e3a4 c3a6774` touches only
  `intents/`, so its code citations still hold.
- **The size ceiling.** `PlacementScene.ts` is at its ceiling of 526
  (`scripts/size-baseline.json:6`). The estimate below lands at about 520.
  If the file ends under 526, the ceiling must be lowered in the same change
  (`npm run size:baseline -- --write`, rule 5 in `size-budget-lib.mjs:100-107`),
  or `check:intent` fails.
- **`devHook.ts` is at 496 lines.** Over 500 it would need a baseline entry
  and a `budget:` line (rule 2). The hook change must stay within +4
  physical lines. The picker's snapshot type is imported, not declared
  there.
- **The lint cap** (`package.json:12`, `--max-warnings 17`). `create()` is
  already over 80 lines and grows by about 4. That adds no new warning,
  because the count is per function. If any warning disappears (for example
  a file-length warning on `PlacementScene.ts`), lower the cap in the same
  commit. Never raise it.
- **A click through the list's gaps.** Only an interactive object stops a
  click from reaching `MapView`'s hit zone (`MapView.ts:112-127`). The
  list's background rectangle must itself be interactive, as the dialog's
  backdrop is, or a click on the heading or between rows would place a unit
  on the hex underneath (B5).
- **Drift-machine fall-through** does not apply: no drift, combat or session
  code is touched.

## Verified against the codebase

Re-read on `main` at `c3a6774`.

- `src/scenes/PlacementScene.ts` (526 lines):
  - `:24-27`: `interface QueueItem { typeId: string; remaining: number; }`.
  - `:29-37`: `PlacementSnapshot { state: GameState; queue: QueueItem[] }`. The doc comment says a pending ship is "deliberately NOT part of this".
  - `:52-57`: `highlightedDomain` (its doc speaks of "the player's queue") and `private queue: QueueItem[] = [];`.
  - `:113-114`: `this.pendingShip = null; this.history.clear();` at the start of each seat's `create`.
  - `:133-135`: `new MapView(this, width, height)` (no left inset), plus `onHexClick` and `unitTooltipAt`.
  - `:146-156`: Done placing at (`width - 140`, `height - 40`). `:158-169`: Abandon at (`width - 20`, 20), origin (1, 0.5). `:171-193`: Undo at `height - 104` and Redo at `height - 72`, both x 20.
  - `:202-257`: ship controls centred at `width/2 ± 90` (Turn) and `width/2` (Confirm, Cancel), y `height - 104` / `height - 72`. The glyphs at `width/2 ± 120` (`:465-466`).
  - `:259`: `bindUndoRedoKeys(this.input.keyboard, { undo: () => this.undo(), redo: () => this.redo() });`.
  - `:261`: `createViewToggle(this, 20, height - 136, this.mapView)`. `:263-277`: `pinUIObjects([...])`.
  - `:279-282`: the queue built from `Object.entries(selection).filter(([, count]) => count > 0)`.
  - `:292-306`: `captureSnapshot` / `restoreSnapshot` (restore redraws, then `refreshPlacementHighlight`, `updateInfo`, `refreshUndoRedoButtons`).
  - `:322-336`: `undo` / `redo` call `cancelPendingShip()` first.
  - `:343-344`: disabled Undo/Redo shown at `setAlpha(0.4)`.
  - `:347-349`: `currentItem()` returns `this.queue.find((q) => q.remaining > 0)`.
  - `:351-362`: `updateInfo` with `placingShip`, `allPlaced` and `placing(unit, left)`.
  - `:372-382`: `currentLegalHexes()`: the sea set for a ship, the land set filtered by `canEnterTerrain(terrain, unitCategory(typeId))`, and the land set with nothing left.
  - `:388-395`: `refreshPlacementHighlight` with `if (domain !== this.highlightedDomain && legal[0]) this.mapView.centerOn(legal[0]);`.
  - `:403-436`: `tryPlace`. A ship stages `pendingShip` (`:413-423`). Land calls `deployUnit`, then `history.push`, then `item.remaining -= 1` (`:431`).
  - `:476-492`: `confirmPendingShip` with `item.remaining -= 1` (`:484`). `:494-500`: `cancelPendingShip`.
  - `:502-514`: `confirmAbandon` calls `showConfirmDialog(... excludeFromMainCamera ...)`. `:516-525`: `finishPlayer`, which places nothing.
- `src/ui/confirmDialog.ts`: `:39` `let dialogOpen = false;` (module-level, not exported). `:54-58`: keys still work while the dialog is open. `:86-94`: the backdrop, depth 50, `.setInteractive()`, swallows `pointerdown`. `:141`: `excludeFromMainCamera?.(objects)`.
- `src/ui/shortcutKeys.ts:10-25`: `bindUndoRedoKeys` (`keydown-Z` / `keydown-Y`, each wrapped in `onceEach`, reading `event.ctrlKey` / `metaKey` / `shiftKey`). `:28-30`: `onKeyOnce` drops the event, so it cannot read modifiers.
- `src/ui/onceEach.ts:11-18`: `onceEach` uses a `WeakSet` of seen events.
- `src/ui/devHook.ts` (496 lines):
  - `:84-88`: the `placement(): { current: string | null; legalHexes: Hex[] }` doc and signature.
  - `:185-191`: `PLACEMENT_MEMBERS = ['queue', 'currentLegalHexes'] as const` and `PlacementInternals`.
  - `:225-229`: `mapScene` is any active scene with `mapView`, so `cameraScroll()` works in Placement.
  - `:364-371`: `placementSnapshot` derives `current` as `p.queue.find((q) => q.remaining > 0)?.typeId ?? null`.
  - `:456-464`: button candidates are interactive `Text` objects only, matched by exact label.
- `e2e/dev-hook-members.spec.ts:7-44`: `MEMBERS` pins the hook's member names, `placement` among them.
- `e2e/placement.spec.ts:43-66`: the ship-heavy build (`»` on quintiremes, triremes, biremes, galeres, phalanges, elephants, archers, which totals 400). `:13-15`: it imports `UNIT_TYPES` / `getUnitType` from `src/` and `clickButton` / `clickHex` / `key` / `state` from `./helpers`.
- `e2e/helpers.ts:165-168`: `clickButton`. `:203-213`: `clickHex` calls `centerOn(h)` first, then clicks the hex's canvas point.
- `e2e/undo-shortcuts.spec.ts:26-`: `burst()` dispatches a keydown/keyup pair on `window`. `:88-127`: the Placement undo test, which relies on the default order.
- `src/ui/MapView.ts` (495 lines):
  - `:53`: `pointerBlocked`. `:84`: the constructor.
  - `:112-127`: one hit `Zone` at depth 0, whose `pointerdown` maps to `onHexClick`.
  - `:133-136`: `const boundsPadding = 200;` passed to `panBounds(...)`.
  - `:227-228` and `:254`: drag and wheel skip a `pointerBlocked` point.
  - `:276-284`: `pinUIObjects` adds the zoom-1 HUD camera. `:289-291`: `excludeFromMainCamera`. `:450-453`: `centerOn` uses `cameras.main.centerOn`, which the bounds clamp.
- `src/ui/panBounds.ts:15-22`: the bounds are the board box ± `padding`, widened to the room only when the room is wider than board + 2·padding.
- `src/ui/hexRender.ts:4`: `HEX_SIZE = 22`. `:7-11`: `hexToPixel`.
- `src/ui/canvasSize.ts:5-6,9-11`: `BASE_WIDTH = 1100`, `BASE_HEIGHT = 750`. The width grows with the page and the height stays 750.
- `src/scenes/BoardScene.ts:735`: `this.mapView.pointerBlocked = (x, y) => this.logPanel.contains(x, y) || … || scorePanel.contains(x, y);`. This is the pattern the list follows.
- `src/ui/scorePanel.ts:9-17,140` and `src/ui/scorePanelLayout.ts:7-28`: a pure layout module plus a drawing class with `contains(x, y)` and a `snapshot()` for the hook. The list copies this split.
- `src/ui/rulesPanelLayout.ts:17-22,34-36`: `Rect` and `rectsIntersect` (touching edges do not count), reused by the new layout.
- `src/ui/armyBuilderLayout.ts:71-73,77-79`: `counterDisplaySize`, `counterTextureKey(playerIndex, typeId)`. `src/scenes/ArmyBuilderScene.ts:146-148` draws a counter that way. The textures are already loaded by Menu's preload (comment at `:145`).
- `src/engine/deployment.ts`: `:187` `legalDeploymentHexes`, `:193` `legalNavalDeploymentHexes`, `:298-337` `deployUnit` (id `p${seat}u${n}`), `:367-409` `autoDeploy`, whose candidate filter (`:393-398`) is the same terrain filter as the scene's `currentLegalHexes`.
- `src/engine/army.ts:5-7`: `ArmySelection` (string keys to counts). `:54-58`: `emptySelection` (`UNIT_TYPES` key order). `:67-80`: `defaultArmySelection` (includes 1 galley and 1 bireme).
- `src/engine/history.ts:40-44`: `push` clears the redo stack. `:51-65`: `undo(current)` / `redo(current)` move `current` to the other stack.
- `src/data/terrain.ts:66-83`: `steep-flank` is forbidden for chariot and cavalry, `marsh` for chariot, cavalry and elephant. `:115-127`: `canEnterTerrain`.
- `src/data/units.ts:20-`: `UNIT_TYPES`, 14 types (10 land, then galeres, biremes, triremes, quintiremes).
- `src/ui/i18n/en.ts:137-147` and `fr.ts:123-133`: `placement.*`. `en.ts:12-27`: unit names (the longest English one is `Infantry-archers`).
- `src/ui/i18n/noLiterals.test.ts:14-16,147`: it flags a literal with 2 or more letters passed to `.text(` / `setText(`.
- `src/ui/testMode.ts:33-38`: the test shortcuts "skip army-building and placement entirely". No shortcut reaches Placement.
- `README.md:112-121` (Placement step) and `:333-338` ("…once the player's queue reaches their first ship").
- `scripts/size-baseline.json:6`: `"src/scenes/PlacementScene.ts": 526`. `scripts/size-budget-lib.mjs:54-71` reads `budget:` lines from "Where this goes" only. `:100-107`: rule 5 (under the ceiling means lower it).
- **Probe (scratch script, not committed).** It used `panBounds` + `hexToPixel` + `MapView`'s origin formula on the real deployment sets, with the camera centred on `legal[0]` and clamped. At 1100 × 750: E land `legal[0]` = (42,-21) lands at canvas (900, 200), and the band's x range is 834..900. E sea lands at x 702..867. N land spans x 200..1586 (pannable). W, S and every bay lie at x ≤ 735. At 1600: E land is at x 1334..1400. The rightmost hex any pan can bring on screen sits at `canvasWidth − 200` (its edge at `canvasWidth − 178`).

## Where this goes

- **Modules touched:**
  - `src/scenes/PlacementScene.ts`: holds the chosen type, wires the list and redraws. The queue goes.
  - `src/ui/devHook.ts`: `placement()` reads the scene's current type and the list's snapshot.
  - `src/ui/shortcutKeys.ts`: gains `bindCycleKeys`.
  - `src/ui/panBounds.ts`: exports `PAN_PADDING = 200`.
  - `src/ui/MapView.ts`: uses `PAN_PADDING` instead of the local `boundsPadding` (net 0 lines; `MapView.ts` stays at 495).
  - `src/ui/i18n/en.ts`, `fr.ts`: the new labels.
  - `README.md`: B13.
  - `e2e/helpers.ts`: a `buildShipHeavyArmies(page)` step for the new scenario. `placement.spec.ts` is not edited (AC4).
  - Only if G1 = (b): `src/ui/confirmDialog.ts` exports `isConfirmDialogOpen()`.
- **New modules:**
  - `src/engine/placementOrder.ts`: from an army selection, the state and a seat, it gives the types still to place with their counts, the current type, the next or previous type, and the hexes a type may be placed on. It holds the "no order in the rules" and "roster order is key order" readings.
  - `src/ui/placementPickerLayout.ts`: the list's rectangles (panel, rows) and the HUD rectangles it must avoid, as pure geometry.
  - `src/ui/placementPicker.ts`: draws the list on the HUD camera from rows it is given (counter, name, count, highlight, dimmed), turns a row click or `N` / `Shift+N` into a callback, and offers `contains` and `snapshot` for the scene and the hook.
- **Why there:** the remaining/current/cycle arithmetic and the per-type hex set are rule-adjacent logic. Principles 5 and 15 put them in `src/engine/` with tests, and principle 6 says the counts have one source (`state`), so no queue copy. The engine module imports only `data` and `engine` (principle 1). `placementHexesFor` reuses `canEnterTerrain` and `unitCategory` unchanged (I4). `autoDeploy`'s own copy of that filter (`deployment.ts:393-398`) is left as it is, because B12 and AC12 keep computer seats untouched. Folding the two together is a later tidy-up. Drawing goes in a new `src/ui/` module beside its pure layout (principle 12, the `scorePanel` / `scorePanelLayout` split) rather than into the 526-line scene (principle 13). Placement is not an `Action` (principle 10). The order a human picks is presentation with no rule behind it, and both kinds of seat deploy through `deployUnit` (spec "Non-functional").
- **Budget lines:** none. The estimate for `PlacementScene.ts`:
  - removed, about 23 lines: `QueueItem` plus a blank line (5), the `queue` field (1), the queue build (4), two `remaining -= 1` (2), the `currentLegalHexes` body (about 8, now one call), and the imports of `unitCategory`, `canEnterTerrain` and `MAP_TERRAIN` / `hexKey` (3);
  - added, about 19 lines: two imports, the `chosenType` field with its doc, the `picker` field, its construction, pinning, `pointerBlocked`, a 7-line `chooseType`, a 3-line `remaining()`, and one picker refresh in `updateInfo`.

  That gives about 522, at or under the ceiling. The key handling lives in the picker, not the scene, for that reason. If the implementer cannot reach 526 or less, they stop and amend this plan (adding a `budget:` line of at most +50 with its reason, per AC10) rather than push through. New files stay under 500 lines and functions under 80.

## Subtasks

Each is committable with `npm run verify` green.

1. **Engine seam, tests first.** Write `src/engine/placementOrder.test.ts`
   (cases under "Tests") and watch it fail. Then write
   `src/engine/placementOrder.ts`:
   - `export interface RemainingType { typeId: string; left: number }`;
   - `remainingToPlace(selection: ArmySelection, state: GameState, seat: number): RemainingType[]`.
     It walks `Object.entries(selection)` in key order. `left` is the count
     minus the seat's non-destroyed units of that type in `state.units`.
     Only `left > 0` is kept. The doc comment records both interpretations:
     no order in the rules (`02-rules-transcription.md:43-46`, `:53-55`),
     and roster order meaning the selection's key order, not `UNIT_TYPES`
     and not `autoDeploy`'s order;
   - `currentPlacementType(remaining, chosen: string | null): string | null`.
     It returns `chosen` if that type is in `remaining`, otherwise the first
     remaining type, otherwise `null`;
   - `cyclePlacementType(remaining, current: string | null, direction: 1 | -1): string | null`.
     It returns the neighbour in `remaining`, wrapping at both ends. With
     `remaining` empty it returns `null`. A `current` not in the list
     (unreachable by I2) yields `remaining[0]`;
   - `placementHexesFor(typeId, landHexes, seaHexes): HexCoord[]`. A naval
     type gets `seaHexes`. A land type gets `landHexes` filtered by
     `canEnterTerrain(MAP_TERRAIN.get(...), unitCategory(typeId))`, moved
     verbatim from `PlacementScene.ts:375-381`.

   This subtask is engine only. The scene does not use the module yet.
2. **Layout, tests first.**
   - `src/ui/panBounds.ts` exports `PAN_PADDING = 200`, and `MapView.ts:135-136` uses it.
   - Write `src/ui/placementPickerLayout.test.ts`, then `src/ui/placementPickerLayout.ts`. It provides:
     - `PICKER_W` (about 160), `PICKER_ROW_H` (about 34), `PICKER_TOP`, `PICKER_MARGIN`;
     - `pickerRect(canvasWidth, rowCount): Rect`, docked right. Its top is below Abandon (y ≥ 40), and its height comes from the heading, the key hint and `rowCount` rows;
     - `pickerRowRect(canvasWidth, index): Rect`;
     - `placementHudRects(canvasWidth, canvasHeight)`: generous fixed reserves for Abandon, Done placing, the info-line strip, the left Undo/Redo/view column and the ship controls, each tied to the scene's coordinates in a comment;
     - the invariant `left ≥ canvasWidth − (PAN_PADDING − HEX_SIZE)`.
   - Reuse `Rect` and `rectsIntersect` from `rulesPanelLayout.ts`.
3. **The key binding, tests first.** Write `src/ui/shortcutKeys.test.ts`
   against a fake keyboard (an object whose `on(name, fn)` records
   handlers). Then add `bindCycleKeys(keyboard, { next, previous })` to
   `shortcutKeys.ts`. It handles `keydown-N` wrapped in `onceEach`, ignores
   Ctrl, Meta and Alt, and calls `previous` with Shift held and `next`
   without.
4. **The picker module and the text.**
   - Add to `en.ts` and `fr.ts` under `placement`: `pickerHeading` (`'Place next'` / `'À placer'`), `pickerHint` (`'N / Shift+N: switch type'` / `'N / Maj+N : changer de type'`) and `pickerLeft: (left: number) => string` (`×${left}`).
   - Write `src/ui/placementPicker.ts` with class `PlacementPicker`:
     - `constructor(scene, playerIndex, onPick: (typeId: string) => void)` builds one background (interactive, swallowing clicks) plus 14 row slots (highlight rectangle, interactive; counter image via `counterTextureKey` + `counterDisplaySize`-style sizing; name `Text` 12 px; count `Text`), all `setScrollFactor(0)` at depth 30/31;
     - `objects()` for `pinUIObjects`;
     - `refresh(rows: RemainingType[], current: string | null, disabled: boolean)` shows `rows.length` slots (hidden slots get `setVisible(false)` and `disableInteractive()`), highlights `current`, sets every row to alpha 0.4 when `disabled`, and hides the whole list when `rows` is empty;
     - `bindKeys(keyboard)` calls `bindCycleKeys` with handlers that return when `disabled` (and, if G1 = (b), when `isConfirmDialogOpen()`), else `onPick(cyclePlacementType(rows, current, ±1))`;
     - a row's `pointerdown` returns when `disabled`, else calls `onPick(typeId)`;
     - `contains(x, y)`;
     - `snapshot(): PlacementPickerSnapshot`, which is `{ visible, rows: { typeId, left, current, dimmed, x, y }[] }` with canvas centres. The HUD camera sits at (0, 0) and zoom 1, so HUD coordinates are canvas coordinates.
   - No scene uses it yet.
5. **Wire the scene and the hook.** In `PlacementScene.ts`:
   - Delete `QueueItem` and `queue`. Add `private chosenType: string | null = null` (reset to `null` in `create` beside `:113`) and `private picker!: PlacementPicker`.
   - `PlacementSnapshot` becomes `{ state: GameState; chosenType: string | null }`. Update the doc comment: the board plus the chosen type; the counts derive from `state`. Capture and restore that field.
   - `remaining()` returns `remainingToPlace(session.armySelections[this.playerIndex]!, session.gameState!, this.playerIndex)`. `currentType()` returns `currentPlacementType(this.remaining(), this.chosenType)`. It replaces `currentItem()`, and every caller uses the type id. `updateInfo` reads `left` from the row of the current type.
   - `currentLegalHexes()` becomes `placementHexesFor(current, legalLandHexes, legalSeaHexes)`, or the land set when there is no current type, as today.
   - Remove both `remaining -= 1`.
   - `chooseType(typeId)`: return if `pendingShip` is set or `typeId === currentType()`. Otherwise set `chosenType`, call `refreshPlacementHighlight()` (which re-centres on a domain change, B9) and `updateInfo()`. It pushes no history.
   - `updateInfo()` also calls `picker.refresh(remaining, current, !!pendingShip)`. It is already called after create, staging, cancel, confirm, place and restore, so the list always follows.
   - Construct the picker before `pinUIObjects` and spread `picker.objects()` into the pin list. Call `picker.bindKeys(this.input.keyboard)` and set `this.mapView.pointerBlocked = (x, y) => this.picker.contains(x, y)`.
   - Fix the comments that mention "the queue" (`:52-56`, `:364-366`, `:384-387`).
   - `src/ui/devHook.ts`: `PLACEMENT_MEMBERS = ['currentType', 'currentLegalHexes', 'picker']`. `PlacementInternals` changes to match. `placement()` returns `{ current: p.currentType(), legalHexes, picker: p.picker.snapshot() }`, with the type imported from `placementPicker.ts`. Update the doc at `:84-88`, and stay at 500 lines or fewer.
   - **G1 branch:** with (b), add `isConfirmDialogOpen()` to `confirmDialog.ts` and the check in `bindKeys`. With (a), add nothing.
   - Run `npm run size:baseline` and, if the scene is under 526, `-- --write`, committing `scripts/size-baseline.json` in the same commit.
6. **The new e2e scenario.** Add `buildShipHeavyArmies(page)` to
   `e2e/helpers.ts` (the build step of `placement.spec.ts:43-66`, copied).
   Then write `e2e/placement-choose-type.spec.ts` (steps under "Tests").
   Run `npm run e2e` once locally for this file
   (`npx playwright test e2e/placement-choose-type.spec.ts`); the full
   suite is `/review`'s.
7. **README (B13).** In `README.md:112-121`, the player picks which type to
   place next, from the list or with `N` / `Shift+N`, and with no pick the
   roster order applies, staying on a chosen type until it runs out. In
   `:333-338`, the highlight and the camera follow the type being placed,
   jumping between the land band and the bay whenever that type's domain
   changes.
8. **Bookkeeping.** Append to `## Progress`. Set `status: in-review`.

## Tests

**`src/engine/placementOrder.test.ts`** (AC1 to AC3, I1, I2, I5, B8). Each
case names the mutant it kills.

- *remainingToPlace counts only this seat's live units.* Selection
  `{ archers: 2, phalanges: 0, elephants: 1, galeres: 1 }`. State: seat 0
  has 1 archer and 1 destroyed galley, seat 1 has 1 elephant. Expect
  `[{archers,1},{elephants,1},{galeres,1}]`.
  - Kills: dropping the `owner` filter (elephants vanish), dropping the
    `destroyed` filter (galeres vanish), `> 0` → `>= 0` (phalanges appear).
- *Roster order is key order.* Selection `{ galeres: 1, archers: 1 }` gives
  `[galeres, archers]`.
  - Kills: sorting by `UNIT_TYPES`.
- *A fully placed type is omitted.* Archers 1 with 1 on the board gives no
  archers row.
  - Kills: `left >= 0`.
- *I1 through deployUnit.* Deploy a mixed army one unit at a time with
  `deployUnit` on `placementHexesFor` hexes. After each step, for every
  type, `left` plus the seat's units of that type equals the selection.
  - Kills: an off-by-one in the count.
- *currentPlacementType.*
  - chosen and remaining gives chosen (kills "always first");
  - chosen but spent gives the first remaining (kills "return chosen unchecked");
  - `null` gives the first remaining;
  - empty gives `null` (kills `remaining[0]!` without the guard).
- *No pick gives today's order (AC2, I5).* Drive a whole default army with
  `chosen = null`, deploying the current type each step. The sequence of
  current types equals an inline oracle of the old algorithm (a queue built
  from `Object.entries(...).filter(count > 0)`, `find(remaining > 0)`,
  `remaining -= 1`).
  - Kills: any order change.
- *Sticky choice (B3).* With chosen = `elephants` and 2 left, it stays
  current after one placement and falls back to the first remaining type
  once spent.
- *cyclePlacementType.* On `[a, b, c]`:
  - `a` +1 → `b`; `c` +1 → `a` (wrap); `a` −1 → `c` (wrap); `b` −1 → `a`;
  - single `[a]` gives `a` either way, and empty gives `null`.
  - Kills: no wrap, the sign of `direction` flipped, an off-by-one index.
- *placementHexesFor (B8).*
  - A ship type returns the sea array as given.
  - For a band hex set picked from the real map that contains at least one
    `marsh` and one `steep-flank` hex (asserted first, so the test cannot
    pass on an empty case):
    - cavalry and chariots exclude both;
    - elephants exclude marsh and keep steep-flank;
    - infantry keeps both.
  - Kills: a swapped category, a dropped filter, or returning the land set
    for ships.

**`src/ui/placementPickerLayout.test.ts`** (AC11).

- At 1100 × 750 and 1600 × 750 with 14 rows, the panel intersects none of
  `placementHudRects` (Abandon, Done placing, info strip, left column, ship
  controls). Its bottom is above Done placing and the info line
  (`height − 40`), and it lies inside the canvas.
- The 14 row rectangles lie inside the panel, do not overlap, and come in
  order.
- The pan-slack invariant: `pickerRect(w).left ≥ w − (PAN_PADDING −
  HEX_SIZE)` at w = 1100, 1600 and 2400. This kills widening the list past
  the slack.
- The measured case pinned: the east seat's first land hex, centred and
  clamped, lands at canvas (900, 200) at 1100 wide. Its hex box
  (± `HEX_SIZE`) does not intersect the panel. The test computes the clamp
  from `panBounds`, `hexToPixel` and the origin formula, quoted with
  `MapView.ts:103-107`.
- The 1100 rectangle is pinned by value, as `rulesPanelLayout.test.ts`
  does.

**`src/ui/shortcutKeys.test.ts`** (B6).

- `N` calls `next` once. The same event object delivered twice calls it
  once (`onceEach`). `Shift+N` calls `previous`.
- Ctrl+N, Meta+N and Alt+N call neither.
- Kills: a dropped modifier check, Shift inverted, a missing `onceEach`.

**`e2e/placement-choose-type.spec.ts`** (AC5 to AC8, B9). The run starts
with `buildShipHeavyArmies`, which gives roster `archers 1, phalanges 5,
elephants 2, galeres 6, biremes 5, triremes 3, quintiremes 1`. It acts by
canvas clicks on `placement().picker.rows[i]` centres and by
`page.keyboard.press`.

1. Before any pick, `current` is `archers` and the list shows 7 rows with
   those counts. Read `cameraScroll()`.
2. Click the `triremes` row. Then:
   - `current === 'triremes'`;
   - `legalHexes` equals `legalNavalDeploymentHexes(edge, [])` for seat 0's edge (imported from `src/engine/deployment`);
   - `cameraScroll()` changed (B9 land→sea);
   - the unit count is unchanged (AC8).
3. Stage a triremes ship. With it pending:
   - click the `elephants` row and press `N`: `current` stays `triremes` and every row has `dimmed: true` (AC6);
   - **G1 (b) only:** with the Abandon dialog open, press `N` and expect `current` unchanged, then cancel the dialog;
   - click Cancel, then click the `elephants` row: `current === 'elephants'`.
4. Click `triremes` again, place one with Turn and Confirm facing. The new
   unit's `typeId` is `triremes` and `current` is still `triremes` with
   `left` 2 (B3).
5. Press `N`: `current === 'quintiremes'`. Press `N`: `archers` (wrap).
   Press `Shift+N`: `quintiremes`.
6. Click the `elephants` row: scroll changed (sea→land). Click the
   `phalanges` row: scroll unchanged (land→land, B9). Place two phalanges
   (typeIds checked).
7. Ctrl+Z:
   - the unit count drops by 1;
   - `current === 'phalanges'` and its `left` is one higher (AC7).
8. Click the `archers` row, then Ctrl+Y:
   - the count is back up;
   - `current === 'phalanges'` (the chosen type captured at undo time,
     B11);
   - the redo worked after a pick (the redo stack survived it).
9. The page errors list is empty.

**Unchanged and expected green** (AC4, AC12):
- e2e: `placement.spec.ts`, `placement-earlier-armies.spec.ts`,
  `board-view.spec.ts` (its Placement test), `undo-shortcuts.spec.ts` (its
  Placement test), `unit-tooltip.spec.ts` (its Placement test) and
  `dev-hook-members.spec.ts` (no member added);
- unit tests: `deployment.test.ts`, `aiSetup.test.ts`,
  `deploymentSnapshot.test.ts` and `noLiterals.test.ts`.

## Validation

- `npm run verify` green: build, lint at or under the cap, all tests.
- `npm run check:intent` PASS. The size budget holds with no `budget:` line,
  and the ceiling is lowered if the scene shrank.
- `npm run e2e` green, the new scenario included (`/review` runs it; the
  paths `src/scenes/`, `src/ui/` and `e2e/` call for it).
- `review_tier`: **Attested**. The path table gives Attested for
  `src/scenes/**`, `src/ui/**`, `src/engine/**` (not a listed Reviewed
  file), `e2e/**` (tests-only) and `scripts/size-baseline.json`. No
  Reviewed path is touched: not `history.ts`, `saveGame.ts`, `units.ts` or
  `terrain.ts`. The feature adds no rulebook rule.
- **Live check, owed by path** (rule 1: `src/scenes/`, `src/ui/`). The
  change is new and visual, so the smoke suite cannot stand in (AC14).
  - Steps: in the worktree, `npm run dev`, then open
    `http://localhost:5200/` (port 5200 + (100 mod 100)). No test-mode
    shortcut reaches Placement (`testMode.ts:33-38`).
  - Menu → **2** players → seat 0 **Use default army** (it has a galley and
    a bireme) → Confirm → seat 1 the same → seat 0's Placement.
  - Then check:
    1. The list on the right shows counters in the seat's colour, names and
       counts, with the current row highlighted. It covers neither the band
       where the camera lands nor the info line or the buttons.
    2. Clicking a row and pressing `N` / `Shift+N` switch the type, and the
       green highlight follows. Chariots and cavalry lose steep-flank and
       marsh hexes.
    3. Picking a ship moves the camera to the bay, picking a land type moves
       it back, and switching between two land types does not move it.
    4. Stage a ship: the rows dim and do nothing on click or `N`. Confirm
       or Cancel brings them back.
    5. Place two of a picked type, then Undo and Redo: the type and the
       counts come back right.
    6. With the Abandon dialog open, a row click does nothing, and `N` still
       changes the type behind it (G1 = (a)).
    7. Done placing part-way finishes the seat. Seat 1 sees seat 0's army
       dimmed and gets its own list.
    8. Repeat in the Drawn view and in French (Menu language switch),
       looking for clipped names in the narrow list.
    9. If possible, play a seat on the **east** edge, where the band sits
       right next to the list.

## Assumptions I made

1. **The hook exposes the list's snapshot** (`placement().picker`) rather
   than the scenario re-deriving counts from `state`, which AC5 lets the
   plan choose. One source, the engine function through the picker, and it
   also gives the row centres a canvas click needs. No hook member is added.
2. **The list lives inside the 200 px pan slack** (about 160 px wide). This
   is not in the spec. It follows from AC11 once the camera clamp is taken
   into account, and it is the only right dock that leaves every hex
   pannable clear at zoom 1. If the owner finds it too narrow in the live
   check, the alternative is Q2's reserved column (`leftPanelWidth`), which
   would be a spec amendment.
3. **The key binding lives in the picker, not the scene**, so the scene
   stays under its ceiling. The scene's `chooseType` still refuses while a
   ship is pending, so B7 holds even if the picker's own guard were removed.
4. **`autoDeploy`'s duplicate terrain filter is left alone** (B12, AC12).
   `placementHexesFor` is a copy of it in the engine, not a shared helper.
5. **`cyclePlacementType` with a `current` not in the list returns the
   first type.** This is unreachable by I2, so it is not a design choice the
   player can see.
6. **The snapshot stores `chosenType` as set**, not the resolved current
   type. The two give the same current type after any undo or redo, because
   B2 resolves both the same way.
7. **The new scenario does not seed the edge.** Its assertions compare
   against the seat's own edge from `state`, so any edge works.
   `cameraScroll` checks only "changed" and "unchanged" around a row click,
   with no hex click in between.

## Progress

<!-- The implementer appends here, one entry per phase: date, commits, what
shipped, test counts, anything that diverged from the plan. Nothing above
this line is the implementer's to edit. -->

### 2026-12-12 — all subtasks (1 to 8), one phase

Commits: engine seam `placementOrder` + tests; picker layout + `PAN_PADDING`; `bindCycleKeys`; `PlacementPicker` + en/fr text; scene and dev-hook wiring; e2e scenario; README (see `git log` on the branch for hashes).

Shipped: the Placement screen's unit-type list (right dock, 160 px, inside the pan slack), `N` / `Shift+N`, the chosen type in `PlacementSnapshot` (counts derived from `state`, queue removed), `placement()` returns `picker` and reads the scene's `currentType()`. G1 = (a): nothing added to `confirmDialog.ts`. `PlacementScene.ts` ends at exactly 526 (the ceiling, so no baseline change); `devHook.ts` 498; `MapView.ts` 494.

Tests: `npm run verify` green, 126 files, 1996 passed, 2 skipped; lint at 17 warnings (cap unchanged). New: `placementOrder.test.ts` (19), `placementPickerLayout.test.ts` (5), `shortcutKeys.test.ts` (4). `npm run e2e`: 82 passed, including `placement-choose-type.spec.ts`.

Divergences from the plan:
- No real deployment band holds a `marsh` hex (bands are plain, plateau and steep-flank only, probed), so the `placementHexesFor` terrain test appends one marsh hex from the map to the north band instead of "picking a band that contains one". The test asserts both terrains are present.
- `messages.test.ts`'s `SAME_IN_BOTH` list gained `placement.pickerLeft` (`×${n}` is the same in English and French).
- `e2e/helpers.ts` exports `clickCanvas` (was private) for the row clicks.
- `MapView.ts` shrank by 1 line, not net 0 (it is under 500, no baseline entry).
- Step 3 of the scenario checks the dimmed list with the staged ship (click on a row and `N`); there is no (b) assertion, as G1 = (a).

### 2026-12-13 — round 1 rework

- MEDIUM (mutant S5, `this.chosenType = null;` deleted in `create`): the new scenario now ends with "Done placing" and asserts seat 1's `placement().current === 'archers'` (seat 0 ends on phalanges). With S5 applied, `placement-choose-type.spec.ts` fails at that step while `placement.spec.ts` and `placement-earlier-armies.spec.ts` pass (1 failed, 2 passed); the scene was restored by copy.
- LOW (mutant L4, row top without `PICKER_HEADER_H`): `placementPickerLayout.test.ts` gained "puts the first row below the heading and hint". With L4 applied it fails (1 failed, 5 passed); restored by copy, 6 passed.
- Divergence recorded: the row names are drawn at 11 px (the plan said 12), with word wrap at 80 px, to fit the 160 px list. No code change.
