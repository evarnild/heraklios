<!-- generated-by: heraklios/intent@0.1.5 -->
# §117 — The activity dot sits at the middle of the counter's bottom edge

**Type:** adjustment
**Originator:** the owner (2026-12-20): "le point vert qui indique quelle unité n'a pas encore bougé devrait être au milieu du bord inférieur du pion plutôt qu'en haut à gauche."
**Source:** none (seen while playing). The marks come from §82.

## Problem

On the Board, the dot that says what a unit has done this phase sits in the counter's top-left corner. The solid green dot means "not moved yet". The owner wants it at the middle of the counter's bottom edge.

`src/ui/unitMarkSpec.ts:17-24`: "Dot radius … and where the marks sit on a counter: opposite top corners", with `activity: { x: -11, y: -11 }` and `charge: { x: 11, y: -11 }`. Every phase uses this one position: green, amber, grey, and the combat dots with a sword, tick or cross.

## Outcome

> **Amended again 2026-12-21 after the round-2 live check** (owner: "117: the icon is too much to the right, the number on the lower right corner should be readable. make sure it is as right as possible but do not overlap the number."). The dot stays inside the counter against its bottom edge (`y` unchanged), but its `x` is the largest value at which the dot, its outline included, does not overlap the movement digit at the bottom right, for every unit's movement value (all are one digit today), derived from the counter layout's digit position and font metrics, not a literal. It must still not touch the defence digit at the bottom left. This replaces "three quarters of the counter's width from the left" below; the README wording follows.

> **Amended 2026-12-21 after the live check** (owner: "117 lt's move the mark to inside the marker, at the bottom side, at 3 quarters starting from left"). The activity dot sits **inside** the counter, against its bottom edge, its centre three quarters of the counter's width from the left edge: `x = +W/4`, `y = H/2 − r` minus the border, with `W` = `BOARD_COUNTER_WIDTH`, `H` = `W × COUNTER_ASPECT` and `r` the dot radius, so the whole dot is inside and it follows the counter size. The README says "inside the bottom edge, three quarters of the way from the left". This replaces the first and fourth bullets below; the others stand. The constraint on the bottom values is now the owner's to judge in the live check: the movement value sits at the bottom right.


- The activity dot is drawn centred horizontally on the counter, on its bottom edge, for every activity. That is one position, the same in the movement and combat phases and in the Standard and Drawn views, since `unitMarkGraphics.ts` draws both from `MARK.activity`.
- The charge chevron stays in the top-right corner.
- The dot's look, colours, shapes, glyphs and size are unchanged.
- The README's description of the marks says "at the middle of the bottom edge" instead of "In the top-left corner".

## Constraints

- No rule code. Which dot a unit shows still comes from `engine/unitStatus.ts`.
- The dot must not cover the counter's values: defence at bottom-left, movement at bottom-right. The middle of the bottom edge lies between them. On the Vector counter the bottom digits start at y 85 of 103.6, with the bottom edge at 103.6.
- A live check is owed (`src/ui/**`). The owner judges the position on the Board, in both counter styles and in the Drawn view.

## Type-specific questions

### Adjustment
- **Exactly what changes:**
  - `MARK.activity` in `src/ui/unitMarkSpec.ts` goes from `{ x: -11, y: -11 }` to `{ x: 0, y: <the bottom edge> }`. That is about `+18` at zoom 1, with the counter `BOARD_COUNTER_WIDTH` = 35.2 px wide and 36.5 px tall. Centred on the edge, the dot straddles the border.
  - Its comment changes to match.
  - The test "the charge chevron is independent of the activity and in the opposite corner" (`unitMarkSpec.test.ts:25-29`) becomes "the activity dot is at the middle of the bottom edge, and the charge stays top-right".
  - README line 203 changes too.
- **Blast radius:** 3 files (`unitMarkSpec.ts`, `unitMarkSpec.test.ts`, `README.md`), about 10 lines, no rule code.

## Assumptions I made

- **"Le point vert" means the activity dot in every phase,** not only the green one. All the activity dots share one position (`MARK.activity`), and splitting them would make the mark jump between corners as a unit moves. The charge chevron, a separate mark, stays where it is.
- **"Au milieu du bord inférieur" means centred on the bottom border line,** half inside and half outside the counter, so it covers neither the art nor the digits. If the owner prefers it just inside the edge, only the `y` value changes.
- **In the Drawn view** the same offset applies to the figure, as today.
- An adjustment, not a fix: nothing is broken; it is a placement preference.
