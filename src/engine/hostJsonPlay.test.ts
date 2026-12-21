import { describe, expect, it } from 'vitest';
import { defaultArmySelection } from './army';
import { load, type HostConfig, type HostStep } from './host';
import {
  createHostJson,
  type AttackTargetsJson,
  type HostJson,
  type LegalListing,
  type ReplyJson,
  type SaveSummaryJson,
} from './hostJson';
import { buildSavedGame, SAVE_VERSION } from './saveGame';
import type { CombatMode, GameState, Unit } from './state';
import { createInitialState } from './turnManager';
import { buildPushScenarioGameState } from './fuzzHarness';

function unit(o: Partial<Unit> & { id: string; typeId: string; position: { q: number; r: number } }): Unit {
  return { owner: 0, movementLeft: 0, facing: 0, defendedThisPhase: false, charged: false, destroyed: false, ...o };
}

function savedFrom(state: GameState, attackedThisPhase: string[] = []): string {
  return JSON.stringify(
    buildSavedGame({
      savedAt: '2026-01-01T00:00:00.000Z',
      playerCount: 2,
      playerNames: ['A', 'B'],
      edges: ['W', 'E'],
      armySelections: [defaultArmySelection(), defaultArmySelection()],
      combatMode: state.combatMode,
      seatControls: ['human', 'human'],
      testMode: false,
      gameState: state,
      attackedThisPhase,
      rammedThisTurn: [],
    }),
  );
}

/** The combat.test.ts:518 fixture, in its combat phase, plus a phalanx/cavalry pair far away. */
function fixtureState(mode: CombatMode): GameState {
  const state = createInitialState(
    [
      { id: 0, name: 'A', edge: 'W', purchasePoints: 0, eliminated: false },
      { id: 1, name: 'B', edge: 'E', purchasePoints: 0, eliminated: false },
    ],
    mode,
  );
  state.units = [
    unit({ id: 'archer', typeId: 'archers', position: { q: 0, r: 0 } }),
    unit({ id: 'melee', typeId: 'fantassins', position: { q: 1, r: 0 } }),
    unit({ id: 'shared', typeId: 'fantassins', position: { q: 2, r: 0 }, owner: 1 }),
    unit({ id: 'archerOnly', typeId: 'fantassins', position: { q: -2, r: 0 }, owner: 1 }),
    unit({ id: 'phalanx', typeId: 'phalanges', position: { q: 10, r: 5 }, owner: 1 }),
    unit({ id: 'cav', typeId: 'cavalerie-legere', position: { q: 11, r: 5 } }),
    unit({ id: 'inf', typeId: 'fantassins', position: { q: 9, r: 5 } }),
  ];
  state.phase = 'combat';
  return state;
}

function loaded(state: GameState, seed = 3, attacked: string[] = []): HostJson {
  const h = createHostJson();
  expect(JSON.parse(h.load(savedFrom(state, attacked), seed))).toEqual({ ok: true });
  return h;
}

const legal = (h: HostJson): LegalListing => JSON.parse(h.legal()) as LegalListing;
const targets = (h: HostJson, ids: string[]): AttackTargetsJson =>
  JSON.parse(h.attackTargets(JSON.stringify(ids))) as AttackTargetsJson;
const attack = (h: HostJson, a: string[], d: string[]): ReplyJson =>
  JSON.parse(h.applyLandAttack(JSON.stringify(a), JSON.stringify(d))) as ReplyJson;

describe('hostJson.setupConfig', () => {
  it('returns the engine config, or an error for a bad count or seed', () => {
    const h = createHostJson();
    const config = JSON.parse(h.setupConfig(3, 9)) as HostConfig;
    expect(config.players).toHaveLength(3);
    for (const bad of [h.setupConfig(1, 1), h.setupConfig(5, 1), h.setupConfig(2.5, 1), h.setupConfig(NaN, 1), h.setupConfig(2, 1.5)]) {
      expect((JSON.parse(bad) as { ok: boolean }).ok).toBe(false);
    }
    const g = createHostJson();
    expect(JSON.parse(g.newGame(h.setupConfig(4, 2), 2))).toEqual({ ok: true });
  });

  it('leaves defaultConfig exactly as it was', () => {
    expect(createHostJson().defaultConfig()).toBe(
      JSON.stringify({
        players: [
          { name: 'Red', edge: 'W', army: defaultArmySelection() },
          { name: 'White', edge: 'E', army: defaultArmySelection() },
        ],
      }),
    );
  });
});

describe('hostJson.attackTargets', () => {
  it('gives the common targets in single-defender and the union in multi-defender', () => {
    expect(targets(loaded(fixtureState('single-defender')), ['archer', 'melee']).defenderIds).toEqual(['shared']);
    const multi = targets(loaded(fixtureState('multi-defender')), ['archer', 'melee']).defenderIds!;
    expect([...multi].sort()).toEqual(['archerOnly', 'shared']);
  });

  it('gives errors as data for malformed input, unknown and destroyed ids', () => {
    const state = fixtureState('multi-defender');
    state.units.find((u) => u.id === 'melee')!.destroyed = true;
    const h = loaded(state);
    for (const arg of ['{', '{"a":1}', '[1,2]', '"archer"', '["nobody"]', '["melee"]']) {
      const r = JSON.parse(h.attackTargets(arg)) as AttackTargetsJson;
      expect(r.ok).toBe(false);
    }
  });

  it('does not make the listing stale', () => {
    const h = loaded(fixtureState('multi-defender'));
    const l = legal(h);
    targets(h, ['archer']);
    expect((JSON.parse(h.applyLegal(l.listingId, l.actions.length - 1)) as ReplyJson).ok).toBe(true);
  });
});

describe('hostJson.applyLandAttack', () => {
  it('resolves a combined attack, equal to the host with the same seed', () => {
    for (const mode of ['single-defender', 'multi-defender'] as CombatMode[]) {
      const h = loaded(fixtureState(mode), 11);
      const reply = attack(h, ['archer', 'melee'], ['shared']);
      expect(reply.ok).toBe(true);
      const result = reply.step!.result as { kind: string; attackers?: unknown[] };
      expect(result.kind).toBe('landAttack');
      expect(result.attackers).toHaveLength(2);
      // The same group through host.ts's own action path, same seed.
      const direct = load(savedFrom(fixtureState(mode)), 11).apply({
        kind: 'landAttack',
        attackerIds: ['archer', 'melee'],
        defenderIds: ['shared'],
      });
      expect(direct).toEqual(reply.step);
    }
  });

  it('bumps the revision and records the attackers', () => {
    const h = loaded(fixtureState('multi-defender'), 11);
    const before = legal(h);
    expect(attack(h, ['archer', 'melee'], ['shared']).ok).toBe(true);
    expect((JSON.parse(h.applyLegal(before.listingId, 0)) as ReplyJson).ok).toBe(false);
    const after = legal(h);
    for (const a of after.actions) {
      if (a.kind === 'landAttack') {
        expect(a.attackerIds).not.toContain('archer');
        expect(a.attackerIds).not.toContain('melee');
      }
    }
    const again = attack(h, ['melee'], ['archerOnly']);
    expect(again.ok).toBe(false);
    expect(again.error!.kind).toBe('alreadyAttacked');
  });

  it('refuses each kind of illegal group with its kind, leaving the game and the listing alone', () => {
    const cases: { kind: string; build: () => HostJson; a: string[]; d: string[] }[] = [
      {
        kind: 'notCombatPhase',
        build: () => {
          const s = fixtureState('multi-defender');
          s.phase = 'movement';
          return loaded(s);
        },
        a: ['archer'],
        d: ['shared'],
      },
      { kind: 'notActivePlayers', build: () => loaded(fixtureState('multi-defender')), a: ['shared'], d: ['melee'] },
      {
        kind: 'alreadyAttacked',
        build: () => loaded(fixtureState('multi-defender'), 3, ['archer']),
        a: ['archer'],
        d: ['shared'],
      },
      { kind: 'defenderUnreachable', build: () => loaded(fixtureState('multi-defender')), a: ['melee'], d: ['archerOnly'] },
      {
        kind: 'singleDefenderOnly',
        build: () => loaded(fixtureState('single-defender')),
        a: ['archer', 'melee'],
        d: ['shared', 'archerOnly'],
      },
      { kind: 'cavalryVsPhalanx', build: () => loaded(fixtureState('multi-defender')), a: ['inf', 'cav'], d: ['phalanx'] },
    ];
    for (const c of cases) {
      const h = c.build();
      const l = legal(h);
      const stateBefore = h.state();
      const reply = attack(h, c.a, c.d);
      expect(reply.ok, c.kind).toBe(false);
      expect(reply.error!.kind).toBe(c.kind);
      if (c.kind === 'notActivePlayers') expect(reply.error!.unitId).toBe('shared');
      if (c.kind === 'notCombatPhase') expect(reply.error!.unitId).toBeUndefined();
      expect(h.state()).toBe(stateBefore);
      expect(h.legal()).toBe(JSON.stringify(l));
    }
  });

  it('draws nothing from the rng on a refusal', () => {
    const a = loaded(fixtureState('multi-defender'), 21);
    const b = loaded(fixtureState('multi-defender'), 21);
    attack(a, ['shared'], ['melee']);
    attack(a, ['melee'], ['archerOnly']);
    attack(a, ['inf', 'cav'], ['phalanx']);
    expect(attack(a, ['archer', 'melee'], ['shared']).step).toEqual(attack(b, ['archer', 'melee'], ['shared']).step);
    const next = (h: HostJson) => {
      const l = legal(h);
      return JSON.parse(h.applyLegal(l.listingId, l.actions.findIndex((x) => x.kind === 'endPhase'))) as ReplyJson;
    };
    expect(next(a).step).toEqual(next(b).step);
    expect(a.state()).toBe(b.state());
  });

  it('returns a question in the step, and refuses a second attack while it is open', () => {
    const text = savedFrom(buildPushScenarioGameState());
    let opened = false;
    for (let seed = 1; seed <= 40 && !opened; seed++) {
      const h = createHostJson();
      h.load(text, seed);
      for (let i = 0; i < 12 && !opened; i++) {
        const l = legal(h);
        const idx = l.actions.findIndex((a) => a.kind === 'landAttack');
        if (idx < 0) {
          h.applyLegal(l.listingId, l.actions.findIndex((a) => a.kind === 'endPhase'));
          continue;
        }
        const act = l.actions[idx] as { attackerIds: string[]; defenderIds: string[] };
        const r = attack(h, act.attackerIds, act.defenderIds);
        expect(r.ok).toBe(true);
        opened = (r.step as HostStep).question !== null;
        if (opened) {
          expect(attack(h, act.attackerIds, act.defenderIds).ok).toBe(false);
          expect(legal(h).actions.length).toBeGreaterThan(0);
        }
        break;
      }
    }
    expect(opened).toBe(true);
  });

  it('turns malformed arguments into error results', () => {
    const h = loaded(fixtureState('multi-defender'));
    for (const [a, d] of [['{', '[]'], ['[]', '{'], ['{"a":1}', '[]'], ['[1]', '["x"]'], ['"x"', '"y"']] as [string, string][]) {
      expect((JSON.parse(h.applyLandAttack(a, d)) as ReplyJson).ok).toBe(false);
    }
  });
});

describe('hostJson.describeSave', () => {
  it('summarises a valid save by the seat order, not the index', () => {
    const state = fixtureState('multi-defender');
    state.seatOrder = [1, 0];
    state.turnNumber = 4;
    const r = JSON.parse(createHostJson().describeSave(savedFrom(state))) as SaveSummaryJson;
    expect(r).toMatchObject({
      ok: true, turnNumber: 4, phase: 'combat', activePlayerId: 1, activePlayerName: 'B', playerCount: 2,
      savedAt: '2026-01-01T00:00:00.000Z',
    });
  });

  it('gives the validation error for a bad save', () => {
    const h = createHostJson();
    const kind = (text: string) => (JSON.parse(h.describeSave(text)) as SaveSummaryJson).error?.kind;
    expect(kind('{')).toBe('invalidJson');
    expect(kind('{}')).toBe('notASave');
    expect(kind(JSON.stringify({ version: 99 }))).toBe('unsupportedVersion');
    expect(SAVE_VERSION).toBeLessThan(99);
  });

  it('touches no game: the listing stays current', () => {
    const h = loaded(fixtureState('multi-defender'));
    const l = legal(h);
    h.describeSave('{}');
    expect((JSON.parse(h.applyLegal(l.listingId, l.actions.length - 1)) as ReplyJson).ok).toBe(true);
  });
});
