import { MAP_TERRAIN, hexKey } from '../data/map';
import type { HexCoord } from '../data/map';
import { canEnterTerrain } from '../data/terrain';
import { getUnitType } from '../data/units';
import type { ArmySelection } from './army';
import { unitCategory } from './movement';
import type { GameState } from './state';

/**
 * Which unit type a player places next at Placement (§100), as pure functions
 * of the army selection, the state and the seat.
 *
 * Interpretations (the rulebook is silent, so each is recorded here):
 * - There is no placement order in the rules: `02-rules-transcription.md:43-46`
 *   and `:53-55` say where units and fleets deploy, not in what order. Letting
 *   the player choose the order therefore changes no rule; legality stays
 *   `deployUnit`'s.
 * - "Roster order" is the selection's own key order (`Object.entries`), as the
 *   scene's queue always was. That is `UNIT_TYPES` order for every selection the
 *   Army Builder makes. It is neither `UNIT_TYPES` order forced here nor
 *   `autoDeploy`'s most-constrained-first order: do not "fix" it to either.
 *
 * The counts derive from `state` alone (no separate queue), so they cannot
 * disagree with the board after undo or redo.
 */

export interface RemainingType {
  typeId: string;
  left: number;
}

/** The types the seat still has units to place, in roster order, with counts left. */
export function remainingToPlace(selection: ArmySelection, state: GameState, seat: number): RemainingType[] {
  const result: RemainingType[] = [];
  for (const [typeId, count] of Object.entries(selection)) {
    const placed = state.units.filter((u) => u.owner === seat && !u.destroyed && u.typeId === typeId).length;
    if (count - placed > 0) result.push({ typeId, left: count - placed });
  }
  return result;
}

/** The chosen type if it still has units left, else the first remaining type, else none. */
export function currentPlacementType(remaining: readonly RemainingType[], chosen: string | null): string | null {
  if (chosen !== null && remaining.some((r) => r.typeId === chosen)) return chosen;
  return remaining[0]?.typeId ?? null;
}

/** The neighbour of `current` in `remaining`, wrapping at both ends. */
export function cyclePlacementType(
  remaining: readonly RemainingType[],
  current: string | null,
  direction: 1 | -1,
): string | null {
  if (remaining.length === 0) return null;
  const index = remaining.findIndex((r) => r.typeId === current);
  // A current type not in the list cannot happen (the current type is always
  // remaining); start from the first type if it somehow does.
  if (index < 0) return remaining[0]!.typeId;
  return remaining[(index + direction + remaining.length) % remaining.length]!.typeId;
}

/**
 * The hexes a type may be placed on: a ship gets the bay; a land type gets the
 * land band minus the hexes its terrain category cannot enter (chariots and
 * cavalry: flanc-abrupt and marais; elephants: marais), the same filter
 * `autoDeploy` and `deployUnit` apply.
 */
export function placementHexesFor(typeId: string, landHexes: HexCoord[], seaHexes: HexCoord[]): HexCoord[] {
  if (getUnitType(typeId).domain === 'naval') return seaHexes;
  const category = unitCategory(typeId);
  return landHexes.filter((h) => {
    const terrain = MAP_TERRAIN.get(hexKey(h.q, h.r));
    return terrain !== undefined && canEnterTerrain(terrain, category);
  });
}
