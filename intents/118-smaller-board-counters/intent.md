<!-- generated-by: heraklios/intent@0.1.5 -->
# §118 — Smaller counters on the board

**Type:** adjustment
**Originator:** the owner (2026-12-20): "les pions devraient être plus petits par rapport aux hexagones."
**Source:** none (seen while playing).

## Problem

On the Board, a counter almost fills its hex:

- `src/ui/hexRender.ts:4-6` sets `HEX_SIZE = 22` and `BOARD_COUNTER_WIDTH = HEX_SIZE * 1.6`.
- So a counter is 35.2 px wide and about 36.5 px tall (`COUNTER_ASPECT` 1.0364), at zoom 1.
- The flat-top hex is 38.1 px tall, flat side to flat side.

The hex's terrain barely shows around a unit, and neighbouring counters nearly touch.

## Outcome

- On the board surface, counters are **80%** of today's width: `HEX_SIZE * 1.28`, which is 28.2 px wide and about 29.2 px tall, roughly 76% of the hex's height (owner: "80%"). The board surface is the Board, and Placement, which draws its staged units with the same figure. The change applies to the Vector and Scanned styles alike.
- The marks stay on the counter at the same relative places:
  - the activity dot at the middle of the bottom edge, after §117, or the top-left corner before it;
  - the charge chevron in the top-right corner.
- Unchanged:
  - the Drawn view's figures and bases (owner: "Counters only"). Its status marks share the counters' offsets and follow them, 2 px inward (amended 2026-12-20, owner: "/auto 118 a", review F1);
  - the army builder's counters and the Placement list's chips;
  - the hex size, the map, zoom limits and hit-testing.
- The Vector textures stay sharp at `MAX_ZOOM`. They are sized from `BOARD_COUNTER_WIDTH` (`vectorCounters.ts:50`), so they follow.

## Constraints

- No rule code: presentation only.
- A live check is owed (`src/ui/**`). The owner judges the size on the Board at zoom 0.4, 1 and 2.5, in both counter styles.
- `e2e/counter-style.spec.ts` pins the size (`HEX_SIZE * 1.6` at lines 77, 81 and 91). It is updated to the new width, not loosened.

## Type-specific questions

### Adjustment
- **Exactly what changes:**
  - `BOARD_COUNTER_WIDTH = HEX_SIZE * 1.28` in `src/ui/hexRender.ts`, with its comment.
  - In `src/ui/unitMarkSpec.ts`, the marks' offsets are scaled to the smaller counter. `charge: { x: 11, y: -11 }` becomes about `{ x: 9, y: -9 }`. The activity dot follows §117's bottom edge: if §117 derives it from `BOARD_COUNTER_WIDTH`, it follows by itself, otherwise its literal moves from about 18 to about 14.6.
  - The e2e size expectations become `HEX_SIZE * 1.28`, and the mark test's numbers move with them.
- **Blast radius:** 3 to 4 files (`hexRender.ts`, `unitMarkSpec.ts`, `e2e/counter-style.spec.ts`, and possibly `unitMarkSpec.test.ts`), under 20 lines, no rule code.

## Assumptions I made

- **"Les pions" means the counters on the board surface,** Board and Placement, which share `makeStandardFigure`. The army builder's rows and the Placement list are their own sizes and are not "par rapport aux hexagones".
- **The marks scale with the counter** so they stay on it. Their radius (4 px) stays, so they remain as easy to see.
- **Related to §117** (the dot's position, building now). Both touch `unitMarkSpec.ts`, so whichever merges second takes the other's value. That is not a blocker.
- **An adjustment:** one constant and what follows from it, with no behaviour change.
