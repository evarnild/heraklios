<!-- generated-by: heraklios/spec@0.1.0 -->
# §100 spec — On the Placement screen, the player chooses which unit type to place next

Accepted intent: [intent.md](intent.md)

Written against `main` at `ba6e3a4`.

The spec decides **what** gets built. It does not repeat the rulebook or
README. It points at them and records the decisions that have no other home.
The owner answered the question round on 2026-12-12. Those answers are
recorded under "Owner's decisions" and are not reopened here.

## Sources that apply

| Source | What it settles |
| --- | --- |
| `docs/research/02-rules-transcription.md:43-46` | "All of a player's units must be placed along their assigned edge of the map, within a strip no more than **3 hexes wide**. Units of two different armies may never start in contact, land or naval — a minimum gap of **4 hexes** must separate two different armies at the start." Where units go, not the order they go in. |
| `docs/research/02-rules-transcription.md:53-55` | "each player deploys their fleet (if any) in the corresponding named sea zone". This is where ships go, and it sets no order. |
| `README.md` "Known simplifications" | None removed. The free order is digital-only freedom inside the rules (intent, "Rulebook basis"). |
| `README.md:112-121` (Placement step) and `README.md:333-338` ("The placement screen's highlight switches from the land band to that bay (and the camera follows) once the player's queue reaches their first ship") | Both describe the fixed order. They are rewritten for the new behaviour (B13). |
| `plan-history.md` | Nothing on placement order. |

### The code this changes (on `ba6e3a4`)

- The queue is built in roster order, `src/scenes/PlacementScene.ts:279-282`:
  `this.queue = Object.entries(selection).filter(([, count]) => count > 0).map(([typeId, count]) => ({ typeId, remaining: count }));`
- The current type is always the first with units left, `:347-349`:
  `return this.queue.find((q) => q.remaining > 0);`
- `PlacementSnapshot` is `{ state: GameState; queue: QueueItem[] }`, `:34-37`.
  A pending ship is deliberately left out of it (`:29-33`). `undo`/`redo`
  cancel the pending ship first (`:322-336`).
- `item.remaining -= 1` runs after `deployUnit` succeeds, in `tryPlace`
  (`:431`) and `confirmPendingShip` (`:484`).
- The camera re-centres only on a domain change. `refreshPlacementHighlight`
  (`:388-395`) runs
  `if (domain !== this.highlightedDomain && legal[0]) this.mapView.centerOn(legal[0]);`
- The legal hexes come from `currentLegalHexes` (`:372-382`): the sea set for
  a ship, and for a land unit the land band filtered by `canEnterTerrain`.
- "Done placing" calls `finishPlayer` (`:516-525`), which cancels a pending
  ship and starts the next seat or the Board. **It does not auto-place
  anything.** Units left unplaced are simply not fielded. See Assumption A6.
- Keys: the scene binds only `bindUndoRedoKeys` (`:259`), which listens for
  `keydown-Z` and `keydown-Y` with Ctrl/Cmd (`src/ui/shortcutKeys.ts:10-25`).
  `MapView` binds no key: there are no `keydown` handlers in
  `src/ui/MapView.ts`. `BoardScene` also uses ESC, SPACE and ENTER
  (`src/scenes/BoardScene.ts:701-703`), but that scene is not active during
  Placement.
- HUD layout on the 1100 × 750 base canvas (`src/ui/canvasSize.ts:5-6`):
  - top: the title at (`width/2`, 20) (`:124-131`) and Abandon at
    (`width-20`, 20) (`:158-169`);
  - bottom-left: the view toggle at `height-136` (`:261`), Undo at
    `height-104` (`:171-181`), Redo at `height-72` (`:183-193`) and the info
    line at `height-40` (`:136-144`);
  - bottom-centre: the ship controls at `height-104`/`height-72`
    (`:202-257`);
  - bottom-right: Done placing at (`width-140`, `height-40`) (`:146-156`).
- The dev hook derives `current` itself, as the first type with units left
  (`src/ui/devHook.ts:364-371`, reading `PLACEMENT_MEMBERS = ['queue', 'currentLegalHexes']`, `:186`).
- Counters: `counterTextureKey(playerIndex, typeId)`
  (`src/ui/armyBuilderLayout.ts:77-79`) is the print counter in the seat's
  colour, which the Army Builder rows already draw.
- Size: `PlacementScene.ts` is 526 lines, at its ceiling
  (`scripts/size-baseline.json:6`, `"src/scenes/PlacementScene.ts": 526`).
- Text: `placement.*` in `src/ui/i18n/en.ts:137-147` and `fr.ts:123-133`.

## Owner's decisions (2026-12-12)

| # | Intent question | Decision |
| --- | --- | --- |
| D1 | The picker | A clickable list of the remaining types (counter, name, count left, the current one highlighted), **and** a keyboard key that cycles through the remaining types. The key is chosen in B6. |
| D2 | The default type | Stay on the last type chosen until it runs out, then fall back to the first remaining type in roster order. Someone who never picks places the army exactly as today. |
| D3 | Ships mid-facing | The picker (click and key) is refused, shown disabled, while a ship's facing is pending. The player confirms or cancels the ship first. |
| D4 | The camera | Re-centre on each domain switch the player makes: picking a ship centres on the fleet's sea zone, picking a land type centres on the land band, as the automatic land-to-sea crossing does today. |
| D5 | Moving a placed unit | Out of scope. Undo covers it (the intent's Assumption 2, unchallenged). |
| D6 | `N` under the Abandon dialog (Q3; amended 2026-12-12, the owner answering the plan's gap G1: "100 a") | Not refused, the same as Ctrl+Z today: no extra code. Row clicks stay refused by the dialog's backdrop. |

## Behaviour

**The remaining types and the current type**

- **B1. Remaining types.** For the placing seat, a type is *remaining* when
  its count in the seat's army selection is greater than the number of that
  seat's units of that type already on the board (`state.units` with
  `owner === seat`, not destroyed). Its *count left* is the difference. The
  list is in roster order, which is the selection's key order. That is
  today's order (`:280`), and for every selection the Army Builder makes it
  is `UNIT_TYPES` order (`emptySelection`, `src/engine/army.ts:54-58`).
  Types with nothing left are not listed.
- **B2. Current type.** The current type is the *chosen* type when one is
  set and it still has units left. Otherwise it is the first remaining type
  in roster order. With nothing remaining there is no current type. The
  chosen type starts unset each time a seat's Placement opens.
- **B3. A choice sticks until the type runs out (D2).** After a unit of the
  current type is placed, the current type stays the same while it has
  units left. When it runs out, the current type falls back by B2 to the
  first remaining type in roster order. A player who never picks therefore
  places types in exactly today's order, one type at a time
  (`currentItem`, `:347-349`).

**The picker**

- **B4. The list (D1).** While the seat has at least one remaining type, the
  screen shows a list with one row per remaining type: the type's counter in
  the seat's colour (`counterTextureKey`), its name (`unitName`), and its
  count left. The current type's row is highlighted. When nothing remains
  the list is hidden, and the info line shows `allPlaced` as today.
- **B5. Choosing by click.** Clicking a row makes that type the chosen type.
  The highlighted hexes, the info line and the list highlight update at
  once, and B9 handles the camera. Clicking the current type's row changes
  nothing. A click on the list never places a unit and never reaches the
  hex under it.
- **B6. Choosing by key (D1).** `N` ("next") makes the next remaining type
  after the current one, in roster order, the chosen type, wrapping from the
  last to the first. `Shift+N` goes to the previous one, also wrapping. With
  Ctrl, Cmd or Alt held, the key does nothing. It does nothing with fewer
  than two remaining types. Each key event acts at most once (`onKeyOnce` /
  `onceEach`, `src/ui/shortcutKeys.ts:28-30`). `N` is free: Placement binds
  only Ctrl/Cmd+Z and Ctrl/Cmd+Y, and `MapView` binds no key. A letter was
  picked over Tab so the browser's focus handling is not involved
  (Assumption A3).
- **B7. Refused while a ship is pending (D3).** While a ship's facing is
  pending (`pendingShip` set), every row of the list is shown dimmed (alpha
  0.4, as the disabled Undo/Redo are, `:343-344`). A row click does nothing,
  and `N`/`Shift+N` do nothing. Once the ship is confirmed or cancelled, the
  list is live again. The list keeps showing the pending ship's type as
  current: it is still the current type, and its count left does not drop
  until Confirm.

**What follows the current type**

- **B8. Highlight and clicks follow the current type.** The green highlight
  and the set of hexes a click is accepted on are `currentLegalHexes` for
  the current type, exactly as today: for a ship, the seat's bay; for a land
  type, the land band filtered by `canEnterTerrain` for that type's
  category. Switching between two land types therefore changes the
  highlighted set wherever terrain treats them differently (a cavalry or
  chariot type loses flanc-abrupt and marais hexes, an elephant type loses
  marais). A click on a hex outside the current type's set does nothing,
  even when another type could stand there. Legality stays `deployUnit`'s
  (`src/engine/deployment.ts:298-337`), unchanged.
- **B9. Camera (D4).** The camera re-centres on the first hex of the new
  legal set whenever the current type's domain differs from the domain
  highlighted last. The current type can change by the player's pick
  (B5/B6), by running out (B3), or by undo/redo (B11). Picking a ship
  after land units centres on the bay, and picking a land type after a ship
  centres on the land band. A switch inside one domain (land to land, ship
  to ship) does not move the camera. This keeps today's rule from
  `refreshPlacementHighlight` (`:388-395`) and applies it to whatever the
  current type is.
- **B10. Info line.** The info line keeps today's sentences:
  `placing(unit, left)` for the current type (`en.ts:146`), `placingShip`
  while a ship is pending (`en.ts:144`), and `allPlaced` when nothing
  remains (`en.ts:145`). They are now computed from the current type of B2.

**Undo, redo and the rest of the screen**

- **B11. Undo and redo.** Undo and redo restore the board **and the chosen
  type** as they were when the snapshot was taken. Undoing a placement
  therefore brings back the type that was current just before it: undoing
  "Place cavalry" makes cavalry current again, with its count left one
  higher. Redo restores the chosen type that was current when Undo was
  pressed. Choosing a type is **not** an undoable action: it pushes no
  history entry, and the redo stack survives it (the stack is cleared only
  by `History.push`, `src/engine/history.ts:40-44`). Undo and redo still
  cancel a pending ship first (`:322-336`). Undo and redo are not refused
  while a ship is pending; that stays as today. The counts left are never
  restored separately from the board: B1 derives them from
  `state`, so the list cannot disagree with the units on the board after
  undo or redo.
- **B12. Unchanged.** "Done placing" (finishing the seat with whatever is
  placed, `finishPlayer`), Abandon, the view toggle, the ship facing flow
  (stage, Turn, Confirm facing, Cancel), the hover tooltip, the dimmed
  armies of earlier seats (`placementUnitDrawings`) and unit ids
  (`p${seat}u${n}`, from `deployUnit`) behave as on `ba6e3a4`. Computer
  seats deploy through `skipAiPlacementSeats` → `autoPlaceSeat` →
  `autoDeploy` (`src/ui/aiSetup.ts:60-70`, `src/engine/deployment.ts:367-409`),
  untouched. Their order is `unitsInPlacementOrder`'s, not the picker's.
- **B13. Documentation.** README's Placement step (`README.md:112-121`) says
  the player picks which type to place next (list or `N`/`Shift+N`), with
  the default of B2/B3. The "Deployment zone position" sentence about the
  highlight switching "once the player's queue reaches their first ship"
  (`README.md:333-338`) says instead that the highlight and the camera
  follow the type being placed.

## Invariants

- **I1.** At every moment, for every type, count left + the seat's units of
  that type on the board = the selection's count for that type (B1). This
  holds after any sequence of places, picks, undos and redos.
- **I2.** The current type, when there is one, is a remaining type (B2). The
  picker never offers or highlights a type with nothing left.
- **I3.** The hexes a click is accepted on are exactly the highlighted ones,
  and both are those of the current type (B8).
- **I4.** No rule moves: `deployUnit`, `legalDeploymentHexes`,
  `legalNavalDeploymentHexes`, `autoDeploy` and `canEnterTerrain` are
  unchanged.
- **I5.** With no pick ever made, the sequence of types placed is today's
  (B3), so every existing Placement scenario passes unchanged.

## Interpretations

- **No order in the rules.** `02-rules-transcription.md:43-46` and `:53-55`
  say where units and fleets deploy and set no order, so letting the player
  choose the order changes no rule. This reading goes in the doc comment of
  the new engine function.
- **"Roster order"** is the army selection's key order, as on `ba6e3a4`
  (`:280`). That is `UNIT_TYPES` order for every selection the game makes.
  The reading is recorded at the function so that a later reader does not
  "fix" it to `UNIT_TYPES` order or to `autoDeploy`'s
  most-constrained-first order.

## Acceptance criteria

- **AC1. Remaining list (B1, I1).** A pure engine function returns, for a
  selection, a state and a seat, the remaining types in roster order with
  their counts left. Zero-count types and fully placed types are omitted.
  Other seats' units and destroyed units are not counted. *Test:*
  `src/engine/placementOrder.test.ts` (name is the plan's).
- **AC2. Current type (B2, B3, I2).** A pure engine function returns the
  current type from the remaining list and the chosen type:
  - chosen and still remaining → chosen;
  - chosen but run out, or unset → first remaining;
  - nothing remaining → none.

  A test drives a whole army with no pick and checks that the sequence of
  current types equals today's order (`find(remaining > 0)`). *Test:* same
  file.
- **AC3. Cycling (B6).** A pure engine function gives the next and previous
  remaining type from the current one, in roster order, wrapping at both
  ends. With one remaining type it returns that type, and with none it
  returns none. *Test:* same file.
- **AC4. Existing Placement scenarios stay green (I5, B12).**
  `e2e/placement.spec.ts`, `e2e/placement-earlier-armies.spec.ts`,
  `e2e/board-view.spec.ts` (Placement test), `e2e/undo-shortcuts.spec.ts`
  (Placement test) and `e2e/unit-tooltip.spec.ts` (Placement test) pass
  unchanged. They all rely on the default order. The dev hook's
  `placement().current` reports the scene's current type (B2), no longer
  its own `find(remaining > 0)` (`devHook.ts:370`). `PLACEMENT_MEMBERS` is
  updated to whatever the scene now holds. *Proof:* `npm run e2e` run by
  `/review`.
- **AC5. A new scenario picks a type (B5, B6, B8, B9).** A new e2e scenario
  (e.g. `e2e/placement-choose-type.spec.ts`) uses the ship-heavy army
  `placement.spec.ts` buys. At the first Placement it:
  1. clicks a ship type's row by canvas, then checks that `current` is that
     ship and that `legalHexes` are the bay;
  2. places it with Turn and Confirm facing;
  3. checks the new unit's `typeId` and that the ship stays current (B3);
  4. presses `N` and checks that `current` moves to the next remaining type
     in roster order;
  5. clicks a land row and places one unit of it, checking its `typeId`.

  The hook gains the remaining list (with counts left), or the scenario
  reads it from `state`; the plan says which. A camera re-centre is shown by
  the hook's camera centre if one exists, otherwise by the live check.
  *Proof:* `npm run e2e`.
- **AC6. Refused while a ship is pending (B7).** In the same scenario, with
  a ship staged and not confirmed, a click on another row and a press of
  `N` leave `current` unchanged. After Cancel, a row click works again.
  *Proof:* the new scenario. That the rows are drawn dimmed is shown by the
  live check.
- **AC7. Undo/redo with a chosen type (B11, I1).** In the new scenario, the
  player picks a later land type, places two of it, then undoes once:
  `current` is that type, its count left is one higher, and the unit count
  drops by one. Redo restores both. Picking another type after the undo and
  then pressing redo still redoes. *Proof:* the new scenario. If the plan
  pulls the snapshot logic into a pure helper, add a unit test there too.
- **AC8. A list click never places (B5).** In the new scenario, a row click
  leaves the unit count unchanged. *Proof:* the new scenario.
- **AC9. Text (en + fr).** Every new label has an English and a French entry
  in `en.ts`/`fr.ts`: the list's heading, the row text if it is a sentence
  function, and a key hint naming `N`. `noLiterals.test.ts` stays green, and
  a missing entry is a build error. *Proof:* `npm run verify`.
- **AC10. Size (principle 13).** `PlacementScene.ts` does not grow past its
  ceiling of 526: the picker's drawing and wiring move to a new `src/ui/`
  module, and the queue arithmetic leaves the scene for the engine. No
  `budget:` line is needed. If the plan finds the scene cannot stay at or
  under 526, it carries a `budget:` line of at most +50 instead, with its
  reason. New files are under 500 lines and functions under 80 lines, and
  the lint cap is not raised. *Proof:* `npm run check:intent` and
  `npm run verify`.
- **AC11. Layout (B4).** The list is drawn on the HUD camera (pinned with
  `pinUIObjects`), docked on the right edge between Abandon (y 20) and Done
  placing (`height-40`). On the 750-tall canvas it overlaps neither of them,
  nor the info line, the Undo/Redo/view-toggle column on the left, or the
  bottom-centre ship controls. All 14 types fit in one column without
  overlap (the row height comes from that budget). The hex the camera
  centres on (B9) lies outside the list's rectangle at the base width of
  1100. *Proof:* a unit test of a pure layout function (rectangles against
  each other and the screen centre, as `rulesPanelLayout.ts` is tested), plus
  the live check for the look.
- **AC12. Computer seats unchanged (B12, I4).** `deployment.test.ts`,
  `aiSetup.test.ts` and `deploymentSnapshot.test.ts` pass unchanged.
  *Proof:* `npm run verify`.
- **AC13. README (B13).** The two README passages are updated. *Proof:*
  review.
- **AC14. Live check.** The owner plays a 2-seat game (one seat with
  ships) and checks that:
  - the list shows counters, names and counts and highlights the current
    row;
  - clicks and `N`/`Shift+N` switch the type, and the highlight follows;
  - the camera moves on each land/sea switch and not on a land/land switch;
  - the rows are dimmed and inert while a ship is pending;
  - undo and redo bring back the right type and counts;
  - Done placing part-way still finishes the seat;
  - the second seat sees the first seat dimmed;
  - the list covers neither the band where the camera lands nor the info
    line, in both views and in French.

  Owed by the path rule (`src/scenes/`, `src/ui/`). The change is new and
  visual, so the smoke suite cannot stand in for it. *Proof:*
  `live_checked:` recorded by the owner.

## Non-functional

- **Engine/presentation split:** the remaining-types list (B1), the current
  type (B2/B3) and the next/previous cycle (B6) are pure functions in a new
  `src/engine/` module (e.g. `src/engine/placementOrder.ts`). Each is a
  function of the army selection, the `GameState`, the seat and the chosen
  type, unit-tested, with no Phaser import. `src/scenes/PlacementScene.ts`
  holds only the chosen type and wires clicks, the key and redraws. The
  list's drawing goes in a new `src/ui/` module, beside its pure layout
  function. The scene's `queue` with its `remaining -= 1` (`:431`, `:484`)
  is replaced by the derived list. Whether `PlacementSnapshot` keeps a
  `queue` field is the plan's call, but it must hold the chosen type (B11),
  and the counts must come from `state` (I1). The engine module is
  reusable by §98's Unity Placement screen. Exposing it through
  `hostJson.ts` is §98's work, not this intent's.
- **Save format:** no change. `GameState` keeps its shape, there is no
  `SAVE_VERSION` bump, and Placement is not saved.
- **Undo boundaries:** none new. There is no die roll and no phase change.
  A pick is not a history entry (B11).
- **AI / harness:** none. Placement is not an `Action` in
  `legalActions`/`applyAction`. Computer seats and the fuzz harness deploy
  with `autoDeploy`, untouched. Architecture principle 10 holds: a human
  and a computer seat deploy under the same rule (`deployUnit`), and the
  order a human picks is a presentation choice with no rule behind it.
- **Dev hook:** `placement().current` must read the scene's current type
  (AC4). Extending `placement()`'s return value does not change
  `e2e/dev-hook-members.spec.ts`. A new hook member does.

## Out of scope

- Picking up or moving an already-placed unit (D5). Undo covers it.
- Auto-placing a seat's unplaced units on "Done placing". It does not exist
  today (Assumption A6), and this intent adds none.
- Changing `autoDeploy`'s order or any computer-seat behaviour.
- §98's Unity Placement screen: §98 carries the same freedom
  (`intents/98-unity-setup-screens/intent.md:40-45`).
- Rebinding or remapping keys, and on-screen help beyond the key hint.

## Assumptions I made

- **A1. Counts derive from `state`, not from a separate queue (B1, I1).**
  The seat's own units on the board are exactly what this Placement placed:
  `create` starts each seat with none of its own units. So deriving the
  counts removes the risk of a queue and the board disagreeing after
  undo/redo.
- **A2. Undo restores the chosen type (B11)**, rather than keeping
  whatever the player has picked since. The snapshot is "the screen as it
  was", and the intent asks the chosen type to "undo and redo consistently
  with" `PlacementSnapshot`. The consequence: a pick made after the last
  placement is lost on undo.
- **A3. The key is `N` / `Shift+N` (B6).** D1 leaves the key to the spec.
  Tab is the usual "cycle" key but would need a key capture to stop the
  browser moving focus, and nothing in the game captures keys today.
  `Shift+N` (backward) is a small addition the owner did not ask for.
- **A4. The info line's sentences stay (B10).** The key hint goes in the
  list, not in `placing(...)`. No e2e or test matches the `placing` text
  (`grep` of `e2e/` finds none).
- **A5. The list shows only remaining types (B1, B4)**, rather than every
  type with spent ones greyed. This matches D1's "a list of the remaining
  types".
- **A6. The intent's "auto-place of the rest" is read as "Done placing"
  finishing the seat as today.** On `ba6e3a4` `finishPlayer` (`:516-525`)
  places nothing: units left unplaced are not fielded. The only automatic
  placement is the computer seats' `autoDeploy`. B12 keeps both unchanged.
  If the intent meant an auto-place the code does not have, that is new
  work (see Open questions, Q1).
- **A7. Domain switches during undo/redo re-centre too (B9).** Today's rule
  re-centres on any domain change of the highlight, and `restoreSnapshot`
  already calls `refreshPlacementHighlight` (`:303`).

## Open questions (for the owner, not decided silently)

- **Q1. "Auto-place of the rest".** The intent's Outcome lists it among the
  things that "behave as today", but Placement has no such behaviour (A6).
  Is A6's reading right, or did the owner expect "Done placing" to place
  the remaining units? The latter would be a new behaviour and belongs in
  its own intent. §98's intent makes the same claim ("'finish early' and an
  auto-place for the rest, as the web game offers",
  `intents/98-unity-setup-screens/intent.md:43-44`). The only auto-place in
  `src/scenes` and `src/ui` is the computer seats' `autoPlaceSeat`
  (`src/ui/aiSetup.ts:47-48`), so §98 may need the same correction.
- **Q2. Covering the band.** The list docks over the map on the right (AC11).
  It keeps the hex the camera centres on clear, but on a long N or S band it
  can still sit over band hexes near the right edge until the player pans.
  The alternative is a reserved column: `MapView`'s `leftPanelWidth`
  viewport inset (`src/ui/MapView.ts:84`, `:139`), which `BoardScene` uses
  for its log panel (`BoardScene.ts:492`). It would shrink the map viewport
  and move the left-hand HUD column. AC11 takes the overlay. The owner may
  prefer the inset.
- **Q3. The key while the Abandon dialog is open.** `showConfirmDialog` is
  modal for clicks (`src/ui/confirmDialog.ts:42`). Today Ctrl+Z is not
  checked against it either. The spec does not require `N` to be refused
  under the dialog. Say if it should be.
  **Settled 2026-12-12 as D6: not refused.**
