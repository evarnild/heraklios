import { describe, expect, it, vi } from 'vitest';
import { applyAction, legalActions, type Action } from './actions.ts';
import { hexesUnderZoc, legalRetreatHexes, pushCandidates } from './combat.ts';
import { HeuristicAgent, enemyOwners } from './heuristicAgent.ts';
import type { GameState, Unit } from './state.ts';
import { createInitialState, resetMovementForActivePlayer } from './turnManager.ts';

// §102: the cautious / expected-value AI is slow on a crowded board. These
// tests count WORK (never wall-clock time): the reply probe scores only the
// attacks on the unit it probes, and `pushCandidates` builds the enemy ZOC set
// once. The literals in `PUSH_BEFORE` and `CHOICES_BEFORE` were recorded on the
// code BEFORE the fix, so those checks compare before with after rather than
// after with itself.

/** Every `evaluateAttack` call's defender ids. */
const recorded = vi.hoisted(() => ({ calls: [] as string[][] }));
vi.mock('./combatOdds.ts', async (importOriginal) => {
  const real = await importOriginal<typeof import('./combatOdds.ts')>();
  return {
    ...real,
    evaluateAttack: (...args: Parameters<typeof real.evaluateAttack>) => {
      recorded.calls.push(args[2].map((d) => d.id));
      return real.evaluateAttack(...args);
    },
  };
});

const TYPES = ['fantassins', 'fantassins-lourds', 'cavalerie-legere'];

/**
 * A dense position on the all-plain patch q 10..19, r 3..8: seat 0 in columns
 * 12..14 and seat 1 in 15..17 (rows 3..7) interlock along the front, so front
 * units are attackable by two enemies and several have no direct retreat; seat
 * 0 reserves sit at (10,4..6) and (11..13,8), seat 1 stragglers around. It is
 * the movement phase with full movement points.
 */
function densePosition(): GameState {
  const state = createInitialState(
    [
      { id: 0, name: 'P0', edge: 'W', purchasePoints: 0, eliminated: false },
      { id: 1, name: 'P1', edge: 'E', purchasePoints: 0, eliminated: false },
    ],
    'multi-defender',
  );
  const cells: [number, number, 0 | 1][] = [];
  for (let r = 3; r <= 7; r++) for (let q = 12; q <= 17; q++) cells.push([q, r, q <= 14 ? 0 : 1]);
  for (const [q, r] of [[10, 4], [10, 5], [10, 6], [11, 8], [12, 8], [13, 8]] as const) cells.push([q, r, 0]);
  for (const [q, r] of [[19, 4], [19, 6], [16, 8], [17, 8]] as const) cells.push([q, r, 1]);
  state.units = cells.map(
    ([q, r, owner]): Unit => ({
      id: `p${owner}u${q}_${r}`,
      owner,
      typeId: TYPES[(q + r) % 3]!,
      position: { q, r },
      movementLeft: 0,
      facing: 0,
      defendedThisPhase: false,
      charged: false,
      destroyed: false,
    }),
  );
  resetMovementForActivePlayer(state);
  return state;
}

interface Scored {
  action: Action;
  score: number;
  order: number;
}

/** The private surface of `HeuristicAgent` these tests reach, through one cast. */
interface Probe {
  weights: { minAttackValue: number };
  enemyThreatAgainstUnit(board: GameState, unitId: string): number;
  normalizedThreatProbeClone(state: GameState): GameState;
  combatCandidates(state: GameState, legal: Action[], mode: 'ev'): Scored[];
  pickBestDeterministic(candidates: Scored[]): Scored | undefined;
}
const probeOf = (agent: HeuristicAgent): Probe => agent as unknown as Probe;

const PROBED = 'p0u14_5'; // a front unit: two enemies touch it, and it has no direct retreat

/** How many singleton attacks seat 1 could make on each seat-0 defender. */
function attackableDefenders(board: GameState): Map<string, number> {
  const clone = structuredClone(board) as GameState;
  clone.activePlayerIndex = 1;
  clone.phase = 'combat';
  const counts = new Map<string, number>();
  for (const a of legalActions(clone, {})) {
    if (a.kind !== 'landAttack') continue;
    const id = a.defenderIds[0]!;
    counts.set(id, (counts.get(id) ?? 0) + 1);
  }
  return counts;
}

describe('the dense position proves something (guards)', () => {
  it('has an attackable, boxed-in probed unit with a pool, and other attackable friendlies', () => {
    const state = densePosition();
    const attackable = attackableDefenders(state);
    expect(attackable.get(PROBED)).toBeGreaterThanOrEqual(2);
    expect([...attackable.keys()].filter((id) => id !== PROBED).length).toBeGreaterThanOrEqual(3);
    const probed = state.units.find((u) => u.id === PROBED)!;
    expect(legalRetreatHexes(state, probed)).toHaveLength(0);
    expect(state.units.filter((u) => u.owner === 0 && u.id !== PROBED).length).toBeGreaterThanOrEqual(5);
    expect(pushCandidates(state, probed).length).toBeGreaterThan(0);
  });
});

describe('the reply probe scores only attacks on its target', () => {
  it('scores no other defender (fails before §102: every defender was scored)', () => {
    const agent = new HeuristicAgent({ difficulty: 'lookahead' });
    const board = probeOf(agent).normalizedThreatProbeClone(densePosition());
    recorded.calls.length = 0;
    probeOf(agent).enemyThreatAgainstUnit(board, PROBED);
    expect(recorded.calls.length).toBeGreaterThan(0); // calibration: the counter works
    for (const defenders of recorded.calls) expect(defenders).toEqual([PROBED]);
  });

  it('returns what the score-everything-then-filter path returned, for every seat-0 unit', () => {
    const agent = new HeuristicAgent({ difficulty: 'lookahead' });
    const p = probeOf(agent);
    const base = p.normalizedThreatProbeClone(densePosition());
    let positive = 0;
    for (const unit of base.units.filter((u) => u.owner === 0)) {
      // The old path, written out: the whole combat phase scored, filtered afterwards.
      let reference = 0;
      const clone = structuredClone(base) as GameState;
      for (const owner of enemyOwners(clone, 0)) {
        clone.activePlayerIndex = clone.seatOrder.indexOf(owner);
        clone.phase = 'combat';
        const against = p
          .combatCandidates(clone, legalActions(clone, {}), 'ev')
          .filter((c) => c.action.kind === 'landAttack' && c.action.defenderIds.includes(unit.id));
        const reply = p.pickBestDeterministic(against);
        if (reply && reply.score > p.weights.minAttackValue) reference = Math.max(reference, reply.score);
      }
      const value = p.enemyThreatAgainstUnit(structuredClone(base) as GameState, unit.id);
      expect(value).toBe(reference);
      if (value > 0) positive++;
    }
    expect(positive).toBeGreaterThanOrEqual(3); // calibration: real threats are compared, not zeros
  });

  it('pickBestDeterministic picks the same candidate when orders are renumbered monotonically', () => {
    const p = probeOf(new HeuristicAgent());
    const act = (n: number): Action => ({ kind: 'landAttack', attackerIds: [`a${n}`], defenderIds: ['d'] });
    const tied = (orders: number[]): Scored[] =>
      orders.map((order, i) => ({ action: act(i), score: 1 + (i % 2) * 1e-10, order }));
    const before = p.pickBestDeterministic(tied([17, 5, 42]))!;
    const after = p.pickBestDeterministic(tied([2, 0, 3]))!;
    expect(before.action).toEqual(act(1));
    expect(after.action).toEqual(before.action);
  });
});

describe('pushCandidates builds the enemy ZOC set once', () => {
  /** `state` with a `units` array that counts how often it is iterated (for..of). */
  function counting(state: GameState): { state: GameState; iterations: () => number } {
    let n = 0;
    const units = new Proxy(state.units, {
      get(target, prop, receiver) {
        if (prop === Symbol.iterator) n++;
        return Reflect.get(target, prop, receiver) as unknown;
      },
    });
    return { state: { ...state, units }, iterations: () => n };
  }

  it('iterates the units once (fails before §102: once more per pool unit)', () => {
    const base = densePosition();
    const calibration = counting(base);
    hexesUnderZoc(calibration.state, 0);
    expect(calibration.iterations()).toBe(1); // calibration: one ZOC build is one iteration
    const probed = base.units.find((u) => u.id === PROBED)!;
    const counted = counting(base);
    pushCandidates(counted.state, probed);
    expect(counted.iterations()).toBe(1);
  });
});

// Recorded on the unmodified code, before any change of §102.
const PUSH_BEFORE: Record<string, string> = {
  p0u12_3: 'p0u13_3,p0u12_4',
  p0u13_3: 'p0u12_3,p0u12_4,p0u13_4',
  p0u14_3: 'p0u13_3,p0u13_4',
  p1u15_3: 'p1u16_3',
  p1u16_3: 'p1u17_3,p1u16_4',
  p1u17_3: 'p1u16_3,p1u16_4,p1u17_4',
  p0u12_4: 'p0u13_4,p0u13_3,p0u12_3,p0u12_5',
  p0u13_4: 'p0u13_3,p0u12_4,p0u12_5,p0u13_5',
  p0u14_4: 'p0u13_4,p0u13_5',
  p1u15_4: 'p1u16_4,p1u16_3',
  p1u16_4: 'p1u17_4,p1u17_3,p1u16_3,p1u16_5',
  p1u17_4: 'p1u17_3,p1u16_4,p1u16_5,p1u17_5',
  p0u12_5: 'p0u13_5,p0u13_4,p0u12_4,p0u12_6',
  p0u13_5: 'p0u13_4,p0u12_5,p0u12_6,p0u13_6',
  p0u14_5: 'p0u13_5,p0u13_6',
  p1u15_5: 'p1u16_5,p1u16_4',
  p1u16_5: 'p1u17_5,p1u17_4,p1u16_4,p1u16_6',
  p1u17_5: 'p1u17_4,p1u16_5,p1u16_6,p1u17_6',
  p0u12_6: 'p0u13_6,p0u13_5,p0u12_5,p0u12_7',
  p0u13_6: 'p0u13_5,p0u12_6,p0u12_7,p0u13_7',
  p0u14_6: 'p0u13_6,p0u13_7',
  p1u15_6: 'p1u16_6,p1u16_5,p1u15_7',
  p1u16_6: 'p1u17_6,p1u17_5,p1u16_5,p1u15_7,p1u16_7',
  p1u17_6: 'p1u17_5,p1u16_6,p1u16_7,p1u17_7',
  p0u12_7: 'p0u13_7,p0u13_6,p0u12_6,p0u11_8,p0u12_8',
  p0u13_7: 'p0u13_6,p0u12_7,p0u12_8,p0u13_8',
  p0u14_7: 'p0u13_7,p0u13_8',
  p1u15_7: 'p1u16_7,p1u16_6',
  p1u16_7: 'p1u17_7,p1u17_6,p1u16_6,p1u15_7,p1u16_8',
  p1u17_7: 'p1u17_6,p1u16_7,p1u16_8,p1u17_8',
  p0u10_4: 'p0u10_5',
  p0u10_5: 'p0u10_4,p0u10_6',
  p0u10_6: 'p0u10_5',
  p0u11_8: 'p0u12_8,p0u12_7',
  p0u12_8: 'p0u13_8,p0u13_7,p0u12_7,p0u11_8',
  p0u13_8: 'p0u13_7,p0u12_8',
  p1u19_4: '',
  p1u19_6: '',
  p1u16_8: 'p1u17_8,p1u17_7,p1u16_7',
  p1u17_8: 'p1u17_7,p1u16_8',
};

describe('pushCandidates answers', () => {
  it('are unchanged for every unit of the dense position', () => {
    const state = densePosition();
    const now: Record<string, string> = {};
    for (const u of state.units) now[u.id] = pushCandidates(state, u).map((x) => x.id).join(',');
    expect(now).toEqual(PUSH_BEFORE);
  });
});

// Recorded on the unmodified code, before any change of §102 (landMove and
// landSwap only, so no die is rolled).
const CHOICES_BEFORE: Record<'ev' | 'lookahead', string[]> = {
  ev: [
    '{"kind":"landSwap","unitId":"p0u13_4","otherId":"p0u14_4"}',
    '{"kind":"landMove","unitId":"p0u10_4","to":{"q":15,"r":2}}',
    '{"kind":"landMove","unitId":"p0u14_3","to":{"q":16,"r":2}}',
    '{"kind":"landMove","unitId":"p0u12_5","to":{"q":14,"r":3}}',
  ],
  lookahead: [
    '{"kind":"landMove","unitId":"p0u10_4","to":{"q":15,"r":2}}',
    '{"kind":"landMove","unitId":"p0u13_4","to":{"q":16,"r":2}}',
    '{"kind":"landSwap","unitId":"p0u13_7","otherId":"p0u14_7"}',
    '{"kind":"landMove","unitId":"p0u10_5","to":{"q":13,"r":4}}',
  ],
};

describe('the agent chooses the same movement actions on the dense position', () => {
  it.each(['ev', 'lookahead'] as const)('%s', (difficulty) => {
    const state = densePosition();
    expect(state.phase).toBe('movement');
    const agent = new HeuristicAgent({ difficulty });
    const chosen: string[] = [];
    for (let i = 0; i < CHOICES_BEFORE[difficulty].length; i++) {
      const action = agent.chooseNextAction(state, legalActions(state, {}));
      chosen.push(JSON.stringify(action));
      applyAction(state, action);
    }
    expect(chosen).toEqual(CHOICES_BEFORE[difficulty]);
  });
});
