<!-- generated-by: heraklios/intent@0.1.5 -->
# §99 — The Unity shell can show the board in 3D, as a view of the same game

**Type:** feature
**Originator:** the owner (2026-12-12): "next step of the unity version"; in the question round: "Both" (setup screens and the 3D board).
**Source:** `intents/70-unity-front-end-probe/result.md` → "Proposed next intent", step 3: "… then a 3D board as a view-only change", and its verdict "3D unblocked".

## Problem

The reason to build a Unity front end at all, besides native Windows, was a
3D board: §70's verdict lists "room left (native Windows now, 3D unblocked)".
After §93 the Unity shell plays a whole game, but only on a flat board drawn
like the probe's. Nothing shows the terrain, rivers, units and ships in 3D,
and nothing yet shows that a second view can sit on the same game without
touching the rules.

## Outcome

- **A 3D view of the board:** the hex map with its terrain types, rivers on
  their hexsides, units and ships with their facing, and the same highlights
  as the flat board (selection, legal destinations, attack groups, question
  options, deployment bands if §98 is in).
- **Played in 3D:** every click the flat board takes works in 3D too,
  through picking on the 3D hexes and pieces. A whole game can be played in
  either view.
- **A switch** between the flat and 3D views, at any time, without
  restarting the game.
- **View only:** no engine change, no new facade call, and no change to what
  the shell asks the engine. The flat and 3D views draw from the same game
  data and send the same listed actions. The parity gate and `npm run
  verify` are unaffected.
- **Responsive:** a camera the player can orbit, pan and zoom, at a frame
  rate that stays smooth on this machine with a full 4-player board. The
  spec sets the number.

## Constraints

- **No rule in the view,** and no change to `src/`. If the 3D view seems to
  need engine data the flat view doesn't, that is a separate seam with tests
  first.
- **The view boundary:** both views implement one interface in the shell
  (the web game's `BoardView` idea: `src/ui/boardView.ts`, "a second view
  implements `BoardView` and gets the camera and input for free"), so game
  flow and input handling aren't duplicated.
- **Assets:** no 3D model assets exist in the repo. Whether this starts with
  primitives (hex prisms, simple figures) or acquires models, and under what
  licence, is a spec question. Any third-party asset is recorded in
  `unity/THIRD-PARTY.md` with its licence.
- **Terrain data** comes from the engine's board (`hostJson.board()`, §85),
  not from the scanned image.
- **Machine load:** Unity runs one at a time (§85). A Unity live check is
  owed.

## Type-specific questions

### Feature
- **Users:** players of the Unity version.
- **Rulebook basis:** digital-only. A view of the existing board.
- **Known simplification it removes:** none.
- **Open design questions (for the spec):**
  1. **Look:** heights per terrain (hills raised, marsh and river lower)
     or a flat 3D table with props? What do units look like: tokens with the
     counter art, simple figures, or models?
  2. **Assets:** primitives only to start, or a model pack (which, and its
     licence)?
  3. **Camera:** orbit and zoom limits, a top-down preset matching the flat
     view, and keys versus mouse.
  4. **Performance target:** frame rate and draw-call budget on this
     machine, and whether the Windows player build is the measure.
  5. **Animation:** do moves, retreats and drift animate in 3D (the web game
     has animations, `README.md` "Animations"), or snap as in the flat view?
  6. **Order with §98:** deployment bands drawn in 3D only if §98 is merged
     first.

## Assumptions I made

1. **blocked_by §93:** it is a second view of §93's playable board.
2. **Not blocked by §96, §97 or §98:** it is view only, and whatever they add
   to the flat board's highlights it can add later.
3. **review_tier: reviewed,** as for §85 and §93: C# outside the tests.
