<!-- generated-by: heraklios/intent@0.1.5 -->
# §100 — On the Placement screen, the player chooses which unit type to place next

**Type:** feature
**Originator:** the owner (2026-12-12): "give the possibility to choose which type of unit can be placed at placement type instead of forcing an order". In the question round: "Web game and §98".
**Source:** none

## Problem

On the web game's Placement screen, the player can't choose which unit to
place next. The screen places the army in a fixed order:

- `src/scenes/PlacementScene.ts:280-282` builds the queue from the army
  selection in roster order:
  `Object.entries(selection).filter(([, count]) => count > 0).map(([typeId, count]) => ({ typeId, remaining: count }))`;
- `currentItem()` (`:347-348`) always takes the first type with units left:
  `this.queue.find((q) => q.remaining > 0)`;
- the info line names that one type: `Placing: ${unit} (${left} left) — click a highlighted hex` (`src/ui/i18n/en.ts:146`).

So a player who wants their cavalry in place before deciding where the
infantry goes has to place every unit that comes earlier in the roster
first. The same holds for ships, which come after every land type. Placement
is the one moment a player arranges the whole army, and the order is
imposed for no rule reason.

The rulebook sets where units go, not in what order:
`docs/research/02-rules-transcription.md:43-46`, "All of a player's units
must be placed along their assigned edge of the map, within a strip no more
than **3 hexes wide**. Units of two different armies may never start in
contact … a minimum gap of **4 hexes** must separate two different armies".
For fleets (`:53-55`): "each player deploys their fleet (if any) in the
corresponding named sea zone".

## Outcome

- On the Placement screen, the player sees every unit type they still have
  to place, with how many are left of each, and picks which one to place
  next. They can switch to another type at any time before clicking a hex.
- The highlighted legal hexes follow the chosen type (the land band or the
  fleet's sea zone), and a ship still gets its facing chosen before it is
  confirmed.
- Undo/redo, "Done placing" (finishing early), the auto-place of the rest,
  and the dimmed armies of earlier seats behave as today.
- With no choice made, the screen still has a sensible current type, so
  someone who just clicks hexes places the whole army as before.
- §98's Unity Placement screen has the same freedom (recorded in §98's
  intent).

## Constraints

- **No rule change.** Legality stays `deployUnit` with
  `legalDeploymentHexes`/`legalNavalDeploymentHexes`
  (`src/engine/deployment.ts`). Only the order of placing changes.
- **Engine/presentation boundary:** which types remain and their counts are
  data the engine can give from the selection and the state. If the scene's
  queue logic becomes a rule-bearing function, it moves to `src/engine`
  with tests (`CLAUDE.md` → "Architecture").
- **Undo:** a placement snapshot holds the queue (`PlacementSnapshot`,
  `:33-36`). The chosen type must undo and redo consistently with it.
- **Text:** new labels go into `src/ui/i18n/en.ts` and `fr.ts`
  (`noLiterals.test.ts`).
- **Size:** `PlacementScene.ts` is 526 lines, over the 500-line guardrail,
  with a ceiling in `scripts/size-baseline.json:6`. The plan carries a
  `budget:` line or moves code out.
- `src/scenes/**` is touched, so `npm run e2e` runs and a live check is owed.
- **Computer seats** deploy through `autoDeploy`, untouched.

## Type-specific questions

### Feature
- **Users:** hotseat players placing their army (web game now, Unity via
  §98).
- **Rulebook basis:** the deployment rules above. They impose no order, so
  this is digital-only freedom within them.
- **Known simplification it removes:** none.
- **Open design questions (for the spec):**
  1. **The picker:** a list of the remaining types (counter, name, count
     left), clickable; or keyboard cycling; or both.
  2. **The default type** when the player picks nothing: today's roster
     order, or stay on the last type chosen until it runs out?
  3. **Picking up a placed unit** to move it: today that is undo. Is moving
     a placed unit in scope? (The draft assumes not.)
  4. **Ships mid-facing:** switching type while a ship's facing is pending
     cancels the pending ship, or is refused until it is confirmed or
     cancelled?
  5. **The camera:** today it re-centres when the queue crosses from land
     to sea (`highlightedDomain`, `:52-56`). Does it re-centre on each
     domain switch the player makes?

## Assumptions I made

1. **Feature, not adjustment:** a new UI flow (a picker) with design
   questions, in a scene over the size guardrail.
2. **Moving an already-placed unit is out** (undo covers it), unless the
   spec decides otherwise.
3. **§98 gets a line, not a dependency:** §98's intent records this as a
   requirement for its Placement screen. §100 itself is web-only and
   unblocked.
4. **review_tier left empty:** the path table decides (`src/scenes/**`,
   possibly `src/engine/**`: Attested).
