import { describe, expect, it } from 'vitest';
import {
  commonValidTargets,
  defenderCanJoin,
  unionValidTargets,
} from './combat';
import { checkAttackGroup, eligibleDefenders, type AttackGroupRefusalKind } from './combatGroup';
import { buildElephantScenarioGameState, buildFuzzGameState, buildPushScenarioGameState } from './fuzzHarness';
import { createSeededRng } from './rng';
import type { CombatMode, GameState, Unit } from './state';
import { createInitialState } from './turnManager';

function makeUnit(o: Partial<Unit> & { typeId: string; position: { q: number; r: number } }): Unit {
  return {
    id: o.id ?? `u${Math.random()}`,
    owner: 0,
    movementLeft: 0,
    facing: 0,
    defendedThisPhase: false,
    charged: false,
    destroyed: false,
    ...o,
  };
}

function makeState(units: Unit[], mode: CombatMode = 'multi-defender'): GameState {
  const state = createInitialState([], mode);
  state.units = units;
  state.phase = 'combat';
  state.seatOrder = [0, 1];
  state.activePlayerIndex = 0;
  return state;
}

// The combat.test.ts fixture where union and common differ.
function archerFixture(mode: CombatMode = 'multi-defender') {
  const archer = makeUnit({ id: 'archer', typeId: 'archers', position: { q: 0, r: 0 } });
  const melee = makeUnit({ id: 'melee', typeId: 'fantassins', position: { q: 1, r: 0 } });
  const shared = makeUnit({ id: 'shared', typeId: 'fantassins', position: { q: 2, r: 0 }, owner: 1 });
  const archerOnly = makeUnit({ id: 'archerOnly', typeId: 'fantassins', position: { q: -2, r: 0 }, owner: 1 });
  const farAway = makeUnit({ id: 'farAway', typeId: 'fantassins', position: { q: 9, r: 9 } });
  return { archer, melee, shared, archerOnly, farAway, state: makeState([archer, melee, shared, archerOnly, farAway], mode) };
}

function phalanxFixture(mode: CombatMode = 'multi-defender') {
  const phalanx = makeUnit({ id: 'phalanx', typeId: 'phalanges', position: { q: 0, r: 0 }, owner: 1 });
  const infantry = makeUnit({ id: 'infantry', typeId: 'fantassins', position: { q: -1, r: 0 } });
  const cavalry = makeUnit({ id: 'cavalry', typeId: 'cavalerie-legere', position: { q: 1, r: 0 } });
  return { phalanx, infantry, cavalry, state: makeState([phalanx, infantry, cavalry], mode) };
}

const ids = (us: Unit[]) => us.map((u) => u.id).sort();

describe('eligibleDefenders', () => {
  it('single-defender gives the common target, multi-defender the union', () => {
    const f = archerFixture('single-defender');
    expect(ids(eligibleDefenders(f.state, [f.archer, f.melee], 'single-defender'))).toEqual(['shared']);
    expect(ids(eligibleDefenders(f.state, [f.archer, f.melee], 'multi-defender'))).toEqual(['archerOnly', 'shared']);
  });

  it('never offers a phalanx to a group holding cavalry, though the union holds it', () => {
    const f = phalanxFixture();
    expect(unionValidTargets(f.state, [f.infantry, f.cavalry]).map((u) => u.id)).toContain('phalanx');
    expect(eligibleDefenders(f.state, [f.infantry, f.cavalry], 'multi-defender')).toEqual([]);
    expect(ids(eligibleDefenders(f.state, [f.infantry], 'multi-defender'))).toEqual(['phalanx']);
  });

  it('gives a one-ship group its parallel adjacent enemy ship and no land unit', () => {
    const ship = makeUnit({ id: 'ship', typeId: 'galeres', position: { q: 5, r: 5 }, facing: 0 });
    const enemyShip = makeUnit({ id: 'enemyShip', typeId: 'galeres', position: { q: 6, r: 5 }, facing: 0, owner: 1 });
    const land = makeUnit({ id: 'land', typeId: 'fantassins', position: { q: 5, r: 6 }, owner: 1 });
    const state = makeState([ship, enemyShip, land]);
    expect(ids(eligibleDefenders(state, [ship], 'multi-defender'))).toEqual(['enemyShip']);
    expect(ids(eligibleDefenders(state, [ship], 'single-defender'))).toEqual(['enemyShip']);
  });

  it('gives an empty group nothing', () => {
    const f = archerFixture();
    expect(eligibleDefenders(f.state, [], 'multi-defender')).toEqual([]);
    expect(eligibleDefenders(f.state, [], 'single-defender')).toEqual([]);
  });

  it('equals the pre-change expression (BoardScene.ts:1936-1948 at 186a570) on seeded positions', () => {
    // The expression, copied verbatim from `refreshCombatHighlights`.
    const before = (state: GameState, attackGroup: Unit[]): Unit[] =>
      attackGroup.length === 0
        ? []
        : (state.combatMode === 'single-defender'
            ? commonValidTargets(state, attackGroup)
            : unionValidTargets(state, attackGroup)
          ).filter((u) => defenderCanJoin(state, u, attackGroup, state.combatMode));

    const states: GameState[] = [buildPushScenarioGameState(), buildElephantScenarioGameState(), buildFuzzGameState()];
    // 27 more: the fuzz position with every living unit scattered over a small
    // patch by a seeded rng, so groups of every shape sit close to enemies.
    for (let seed = 1; states.length < 30; seed++) {
      const rng = createSeededRng(seed);
      const scattered = JSON.parse(JSON.stringify(buildFuzzGameState())) as GameState;
      for (const u of scattered.units) {
        u.position = { q: 8 + Math.floor(rng() * 5), r: 4 + Math.floor(rng() * 5) };
      }
      states.push(scattered);
    }
    let nonEmpty = 0;
    for (const original of states) {
      for (const mode of ['single-defender', 'multi-defender'] as CombatMode[]) {
        const state: GameState = JSON.parse(JSON.stringify(original)) as GameState;
        state.combatMode = mode;
        state.phase = 'combat';
        const mine = state.units.filter((u) => !u.destroyed && u.owner === state.seatOrder[state.activePlayerIndex]);
        const groups: Unit[][] = [[]];
        for (const a of mine) {
          groups.push([a]);
        }
        for (let i = 0; i + 1 < mine.length && i < 12; i++) groups.push([mine[i]!, mine[i + 1]!]);
        for (const g of groups) {
          const now = ids(eligibleDefenders(state, g, mode));
          expect(now).toEqual(ids(before(state, g)));
          if (now.length > 0) nonEmpty++;
        }
      }
    }
    expect(nonEmpty).toBeGreaterThan(0);
  });
});

describe('checkAttackGroup', () => {
  const kind = (r: ReturnType<typeof checkAttackGroup>) => r?.kind ?? null;

  it('accepts legal groups (and refuses none of them)', () => {
    for (const mode of ['single-defender', 'multi-defender'] as CombatMode[]) {
      const f = archerFixture(mode);
      expect(checkAttackGroup(f.state, [], ['archer', 'melee'], ['shared'])).toBeNull();
    }
    const f = archerFixture('multi-defender');
    expect(checkAttackGroup(f.state, [], ['archer', 'melee'], ['shared', 'archerOnly'])).toBeNull();
  });

  it('notCombatPhase', () => {
    const f = archerFixture();
    f.state.phase = 'movement';
    expect(kind(checkAttackGroup(f.state, [], ['archer'], ['shared']))).toBe('notCombatPhase');
  });

  it('emptyGroup', () => {
    const f = archerFixture();
    expect(kind(checkAttackGroup(f.state, [], [], ['shared']))).toBe('emptyGroup');
    expect(kind(checkAttackGroup(f.state, [], ['archer'], []))).toBe('emptyGroup');
  });

  it('duplicateUnit', () => {
    const f = archerFixture();
    expect(kind(checkAttackGroup(f.state, [], ['archer', 'archer'], ['shared']))).toBe('duplicateUnit');
    expect(kind(checkAttackGroup(f.state, [], ['archer'], ['archer']))).toBe('duplicateUnit');
  });

  it('unknownUnit (absent and destroyed)', () => {
    const f = archerFixture();
    expect(kind(checkAttackGroup(f.state, [], ['archer'], ['nobody']))).toBe('unknownUnit');
    f.shared.destroyed = true;
    expect(kind(checkAttackGroup(f.state, [], ['archer'], ['shared']))).toBe('unknownUnit');
  });

  it('notActivePlayers, using the seat order, not the index', () => {
    const f = archerFixture();
    // seat 1's unit attacking while seat 0 is active
    expect(kind(checkAttackGroup(f.state, [], ['shared'], ['melee']))).toBe('notActivePlayers');
    // twin: seatOrder [1, 0], index 0: seat 1 is active and the mirrored group is accepted
    f.state.seatOrder = [1, 0];
    expect(checkAttackGroup(f.state, [], ['shared'], ['melee'])).toBeNull();
    expect(kind(checkAttackGroup(f.state, [], ['melee'], ['shared']))).toBe('notActivePlayers');
  });

  it('navalAttacker', () => {
    const ship = makeUnit({ id: 'ship', typeId: 'galeres', position: { q: 5, r: 5 } });
    const land = makeUnit({ id: 'land', typeId: 'fantassins', position: { q: 5, r: 6 }, owner: 1 });
    expect(kind(checkAttackGroup(makeState([ship, land]), [], ['ship'], ['land']))).toBe('navalAttacker');
  });

  it('alreadyAttacked', () => {
    const f = archerFixture();
    expect(kind(checkAttackGroup(f.state, ['melee'], ['archer', 'melee'], ['shared']))).toBe('alreadyAttacked');
    expect(checkAttackGroup(f.state, ['farAway'], ['archer', 'melee'], ['shared'])).toBeNull();
  });

  it('notEnemy', () => {
    const f = archerFixture();
    expect(kind(checkAttackGroup(f.state, [], ['archer'], ['melee']))).toBe('notEnemy');
  });

  it('singleDefenderOnly, accepted in multi-defender', () => {
    const a = makeUnit({ id: 'a', typeId: 'fantassins', position: { q: 0, r: 0 } });
    const b = makeUnit({ id: 'b', typeId: 'fantassins', position: { q: 1, r: 1 } });
    const d1 = makeUnit({ id: 'd1', typeId: 'fantassins', position: { q: 1, r: 0 }, owner: 1 });
    const d2 = makeUnit({ id: 'd2', typeId: 'fantassins', position: { q: 0, r: 1 }, owner: 1 });
    const units = [a, b, d1, d2];
    expect(kind(checkAttackGroup(makeState(units, 'single-defender'), [], ['a', 'b'], ['d1', 'd2']))).toBe(
      'singleDefenderOnly',
    );
    expect(checkAttackGroup(makeState(units, 'multi-defender'), [], ['a', 'b'], ['d1', 'd2'])).toBeNull();
  });

  it('cavalryVsPhalanx is named as itself in both modes', () => {
    for (const mode of ['single-defender', 'multi-defender'] as CombatMode[]) {
      const f = phalanxFixture(mode);
      expect(kind(checkAttackGroup(f.state, [], ['infantry', 'cavalry'], ['phalanx']))).toBe('cavalryVsPhalanx');
      expect(checkAttackGroup(f.state, [], ['infantry'], ['phalanx'])).toBeNull();
    }
  });

  it('defenderUnreachable (range, defended this phase, not reached by all in single mode)', () => {
    const f = archerFixture();
    expect(kind(checkAttackGroup(f.state, [], ['melee'], ['archerOnly']))).toBe('defenderUnreachable');
    f.shared.defendedThisPhase = true;
    expect(kind(checkAttackGroup(f.state, [], ['archer'], ['shared']))).toBe('defenderUnreachable');
    const s = archerFixture('single-defender');
    expect(kind(checkAttackGroup(s.state, [], ['archer', 'melee'], ['archerOnly']))).toBe('defenderUnreachable');
  });

  it('attackerUnreachable: a stranded attacker in multi-defender', () => {
    const f = archerFixture();
    expect(kind(checkAttackGroup(f.state, [], ['archer', 'farAway'], ['shared']))).toBe('attackerUnreachable');
  });

  it('is pure: the state is unchanged by every kind of call', () => {
    const f = archerFixture();
    const before = JSON.stringify(f.state);
    const kinds: AttackGroupRefusalKind[] = [];
    for (const [att, def] of [
      [['archer', 'melee'], ['shared']],
      [['archer', 'farAway'], ['shared']],
      [['melee'], ['archerOnly']],
      [['archer'], ['melee']],
    ] as [string[], string[]][]) {
      const r = checkAttackGroup(f.state, [], att, def);
      if (r) kinds.push(r.kind);
    }
    expect(kinds).toHaveLength(3);
    expect(JSON.stringify(f.state)).toBe(before);
  });
});
