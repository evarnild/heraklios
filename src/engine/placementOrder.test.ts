import { describe, expect, it } from 'vitest';
import { MAP_TERRAIN, hexKey } from '../data/map';
import { defaultArmySelection, type ArmySelection } from './army';
import { deployUnit, legalDeploymentHexes, legalNavalDeploymentHexes, type Edge } from './deployment';
import {
  currentPlacementType,
  cyclePlacementType,
  placementHexesFor,
  remainingToPlace,
  type RemainingType,
} from './placementOrder';
import { createInitialState } from './turnManager';
import type { GameState, Player, PlayerId, Unit } from './state';

function stateFor(...edges: Edge[]): GameState {
  const players: Player[] = edges.map((edge, i) => ({
    id: i as PlayerId,
    name: `P${i}`,
    edge,
    purchasePoints: 400,
    eliminated: false,
  }));
  return createInitialState(players, 'multi-defender');
}

function unit(owner: number, typeId: string, n: number, destroyed = false): Unit {
  return {
    id: `p${owner}u${n}`,
    owner: owner as PlayerId,
    typeId,
    position: { q: n, r: 0 },
    movementLeft: 0,
    facing: 0,
    defendedThisPhase: false,
    charged: false,
    destroyed,
  };
}

const rows = (...pairs: Array<[string, number]>): RemainingType[] => pairs.map(([typeId, left]) => ({ typeId, left }));
const ids = (list: RemainingType[]): string[] => list.map((r) => r.typeId);

describe('remainingToPlace (B1)', () => {
  it("counts only this seat's live units", () => {
    const state = stateFor('W', 'E');
    state.units.push(unit(0, 'archers', 0), unit(0, 'galeres', 1, true), unit(1, 'elephants', 0));
    const selection: ArmySelection = { archers: 2, phalanges: 0, elephants: 1, galeres: 1 };
    expect(remainingToPlace(selection, state, 0)).toEqual(rows(['archers', 1], ['elephants', 1], ['galeres', 1]));
  });

  it("is in the selection's key order, not UNIT_TYPES order", () => {
    const state = stateFor('W', 'E');
    expect(ids(remainingToPlace({ galeres: 1, archers: 1 }, state, 0))).toEqual(['galeres', 'archers']);
  });

  it('omits a fully placed type', () => {
    const state = stateFor('W', 'E');
    state.units.push(unit(0, 'archers', 0));
    expect(remainingToPlace({ archers: 1, phalanges: 1 }, state, 0)).toEqual(rows(['phalanges', 1]));
  });

  it('keeps left + placed = selection through deployUnit (I1)', () => {
    const state = stateFor('W', 'E');
    const selection = defaultArmySelection();
    const total = Object.values(selection).reduce((a, b) => a + b, 0);
    for (let step = 0; step < total; step++) {
      const remaining = remainingToPlace(selection, state, 0);
      const typeId = currentPlacementType(remaining, null)!;
      const hexes = placementHexesFor(typeId, legalDeploymentHexes('W', []), legalNavalDeploymentHexes('W', []));
      const free = hexes.find((h) => !state.units.some((u) => u.position.q === h.q && u.position.r === h.r))!;
      expect(deployUnit(state, 0, { typeId, hex: free, facing: 0 }).ok).toBe(true);
      for (const [type, count] of Object.entries(selection)) {
        const left = remainingToPlace(selection, state, 0).find((r) => r.typeId === type)?.left ?? 0;
        expect(left + state.units.filter((u) => u.typeId === type).length).toBe(count);
      }
    }
    expect(remainingToPlace(selection, state, 0)).toEqual([]);
  });
});

describe('currentPlacementType (B2, B3)', () => {
  const remaining = rows(['a', 2], ['b', 1], ['c', 3]);
  it('is the chosen type when it has units left', () => {
    expect(currentPlacementType(remaining, 'b')).toBe('b');
  });
  it('falls back to the first remaining when the chosen type is spent', () => {
    expect(currentPlacementType(remaining, 'z')).toBe('a');
  });
  it('is the first remaining when nothing is chosen', () => {
    expect(currentPlacementType(remaining, null)).toBe('a');
  });
  it('is null when nothing remains', () => {
    expect(currentPlacementType([], null)).toBeNull();
    expect(currentPlacementType([], 'a')).toBeNull();
  });

  it("gives today's order with no pick (AC2, I5)", () => {
    const selection = defaultArmySelection();
    // The old algorithm, inline: a queue in key order, the first item with units left.
    const queue = Object.entries(selection)
      .filter(([, count]) => count > 0)
      .map(([typeId, count]) => ({ typeId, remaining: count }));
    const state = stateFor('W', 'E');
    let n = 0;
    for (;;) {
      const oracle = queue.find((q) => q.remaining > 0);
      const current = currentPlacementType(remainingToPlace(selection, state, 0), null);
      expect(current).toBe(oracle?.typeId ?? null);
      if (!oracle) break;
      state.units.push(unit(0, oracle.typeId, n++));
      oracle.remaining -= 1;
    }
    expect(n).toBeGreaterThan(0);
  });

  it('keeps a chosen type current until it runs out (B3)', () => {
    const selection: ArmySelection = { archers: 1, elephants: 2 };
    const state = stateFor('W', 'E');
    const current = () => currentPlacementType(remainingToPlace(selection, state, 0), 'elephants');
    expect(current()).toBe('elephants');
    state.units.push(unit(0, 'elephants', 0));
    expect(current()).toBe('elephants');
    state.units.push(unit(0, 'elephants', 1));
    expect(current()).toBe('archers');
  });
});

describe('cyclePlacementType (B6)', () => {
  const list = rows(['a', 1], ['b', 1], ['c', 1]);
  it('moves forward and wraps', () => {
    expect(cyclePlacementType(list, 'a', 1)).toBe('b');
    expect(cyclePlacementType(list, 'c', 1)).toBe('a');
  });
  it('moves back and wraps', () => {
    expect(cyclePlacementType(list, 'a', -1)).toBe('c');
    expect(cyclePlacementType(list, 'b', -1)).toBe('a');
  });
  it('returns the only type either way, and null for none', () => {
    expect(cyclePlacementType(rows(['a', 1]), 'a', 1)).toBe('a');
    expect(cyclePlacementType(rows(['a', 1]), 'a', -1)).toBe('a');
    expect(cyclePlacementType([], null, 1)).toBeNull();
  });
  it('starts from the first type when current is not listed', () => {
    expect(cyclePlacementType(list, 'z', 1)).toBe('a');
    expect(cyclePlacementType(list, null, -1)).toBe('a');
  });
});

describe('placementHexesFor (B8)', () => {
  const terrainOf = (h: { q: number; r: number }) => MAP_TERRAIN.get(hexKey(h.q, h.r));
  // No real deployment band holds marsh (checked: only plain, plateau and
  // steep-flank), so a marsh hex from the map is appended to the north band to
  // exercise the filter the function is given any hex set for.
  const marsh = [...MAP_TERRAIN.entries()].find(([, t]) => t === 'marsh')![0];
  const [mq, mr] = marsh.split(',').map(Number) as [number, number];
  const band = [...legalDeploymentHexes('N', []), { q: mq, r: mr }];
  const sea = legalNavalDeploymentHexes('W', []);

  it('has a band with marsh and steep-flank to test on', () => {
    expect(band.some((h) => terrainOf(h) === 'marsh')).toBe(true);
    expect(band.some((h) => terrainOf(h) === 'steep-flank')).toBe(true);
  });
  it('gives a ship the sea hexes as given', () => {
    expect(placementHexesFor('triremes', band, sea)).toBe(sea);
  });
  it('keeps cavalry and chariots off marsh and steep-flank', () => {
    for (const typeId of ['cavalerie-legere', 'cavalerie-lourde', 'chars-legers', 'chars-lourds']) {
      const hexes = placementHexesFor(typeId, band, sea);
      expect(hexes.some((h) => terrainOf(h) === 'marsh' || terrainOf(h) === 'steep-flank')).toBe(false);
      expect(hexes.length).toBeGreaterThan(0);
    }
  });
  it('keeps elephants off marsh only', () => {
    const hexes = placementHexesFor('elephants', band, sea);
    expect(hexes.some((h) => terrainOf(h) === 'marsh')).toBe(false);
    expect(hexes.some((h) => terrainOf(h) === 'steep-flank')).toBe(true);
  });
  it('keeps infantry on every band hex', () => {
    expect(placementHexesFor('phalanges', band, sea)).toEqual(band);
  });
});
