import { describe, expect, it } from 'vitest';
import { defaultArmySelection } from './army';
import { MAP_TERRAIN, RIVER_HEXSIDES } from '../data/map';
import { load, newGame, type HostConfig, type HostStep } from './host';
import { createHostJson, type BoardJson, type HostJson, type LegalListing, type StampJson } from './hostJson';
import { hexDistance } from './hex';
import { parityPayload } from './parity';
import { buildPushScenarioGameState } from './fuzzHarness';
import { buildSavedGame } from './saveGame';
import type { SessionAction } from './gameSession';

const CONFIG: HostConfig = {
  players: [
    { name: 'Red', edge: 'W', army: defaultArmySelection() },
    { name: 'White', edge: 'E', army: defaultArmySelection() },
  ],
};

function started(seed = 4): HostJson {
  const h = createHostJson();
  expect(JSON.parse(h.newGame(JSON.stringify(CONFIG), seed))).toEqual({ ok: true });
  return h;
}

const legal = (h: HostJson): LegalListing => JSON.parse(h.legal()) as LegalListing;

/** Prefer a land attack, else the last action: reaches fights without a script. */
function pick(actions: readonly SessionAction[]): number {
  const attack = actions.findIndex((a) => a.kind === 'landAttack');
  return attack >= 0 ? attack : actions.length - 1;
}

/** A save in the push scenario: a land attack from its combat phase can open a question. */
function pushScenarioSave(): string {
  return JSON.stringify(
    buildSavedGame({
      savedAt: '2026-01-01T00:00:00.000Z',
      playerCount: 2,
      playerNames: ['A', 'B'],
      edges: ['W', 'E'],
      armySelections: [defaultArmySelection(), defaultArmySelection()],
      combatMode: 'multi-defender',
      seatControls: ['human', 'human'],
      testMode: false,
      gameState: buildPushScenarioGameState(),
      attackedThisPhase: [],
      rammedThisTurn: [],
    }),
  );
}

describe('hostJson', () => {
  it('returns only strings that parse as JSON', async () => {
    const h = started();
    const l = legal(h);
    const outputs = [
      h.legal(),
      h.state(),
      h.question(),
      h.save(),
      h.board(),
      h.defaultConfig(),
      h.stamp(),
      h.applyLegal(l.listingId, 0),
      h.newGame(JSON.stringify(CONFIG), 1),
      h.load('not json', 1),
      h.applyLegal(99, 0),
      await h.parity(7, 1),
    ];
    for (const out of outputs) {
      expect(typeof out).toBe('string');
      expect(() => JSON.parse(out)).not.toThrow();
    }
  });

  it('plays the same game as host.ts, step for step', () => {
    for (const mode of ['first', 'last', 'attack'] as const) {
      const facade = started(11);
      const direct = newGame(CONFIG, 11);
      for (let i = 0; i < 60; i++) {
        const l = legal(facade);
        expect(l.actions).toEqual(direct.legalActions());
        const index = mode === 'first' ? 0 : mode === 'last' ? l.actions.length - 1 : pick(l.actions);
        const fromFacade = JSON.parse(facade.applyLegal(l.listingId, index)) as { ok: true; step: HostStep };
        const fromHost = direct.apply(direct.legalActions()[index]!);
        expect(fromFacade.step).toEqual(fromHost);
      }
      expect(facade.state()).toBe(JSON.stringify(direct.state()));
    }
  });

  it('refuses a stale listing id and leaves the state byte-equal', () => {
    const h = started();
    const l = legal(h);
    expect(JSON.parse(h.applyLegal(l.listingId, 0)).ok).toBe(true);
    const before = h.state();
    expect(JSON.parse(h.applyLegal(l.listingId, 0)).ok).toBe(false);
    expect(h.state()).toBe(before);
    const fresh = legal(h);
    expect(fresh.listingId).not.toBe(l.listingId);
    expect(JSON.parse(h.applyLegal(fresh.listingId, 0)).ok).toBe(true);
  });

  it('refuses any id but the current listing, while that listing is current', () => {
    const h = started();
    const l = legal(h);
    const before = h.state();
    for (const id of [l.listingId - 1, l.listingId + 1, 999]) {
      const out = JSON.parse(h.applyLegal(id, 0)) as { ok: boolean };
      expect(out.ok).toBe(false);
      expect(h.state()).toBe(before);
    }
    expect(JSON.stringify(legal(h))).toBe(JSON.stringify(l));
    expect(JSON.parse(h.applyLegal(l.listingId, 0)).ok).toBe(true);
  });

  it('a new game invalidates the previous listing', () => {
    const h = started(4);
    const old = legal(h);
    expect(JSON.parse(h.newGame(JSON.stringify(CONFIG), 9)).ok).toBe(true);
    const before = h.state();
    expect(JSON.parse(h.applyLegal(old.listingId, 0)).ok).toBe(false);
    expect(h.state()).toBe(before);
    const fresh = legal(h);
    expect(fresh.listingId).not.toBe(old.listingId);
    expect(fresh.actions).toEqual(newGame(CONFIG, 9).legalActions());
    expect(JSON.parse(h.applyLegal(old.listingId, 0)).ok).toBe(false);
  });

  it('a load invalidates the previous listing', () => {
    const h = started(4);
    const old = legal(h);
    const saved = h.save();
    expect(JSON.parse(h.load(saved, 4)).ok).toBe(true);
    expect(JSON.parse(h.applyLegal(old.listingId, 0)).ok).toBe(false);
    const fresh = legal(h);
    expect(fresh.listingId).not.toBe(old.listingId);
    expect(fresh.actions).toEqual(load(saved, 4).legalActions());
  });

  it('refuses a call that never listed, even with the right id', () => {
    const h = started();
    expect(JSON.parse(h.applyLegal(1, 0)).ok).toBe(false);
  });

  it('refuses an index outside the listing', () => {
    const h = started();
    const l = legal(h);
    const before = h.state();
    for (const index of [-1, l.actions.length, 1.5, NaN]) {
      const out = JSON.parse(h.applyLegal(l.listingId, index)) as { ok: boolean; error: { message: string } };
      expect(out.ok).toBe(false);
      expect(out.error.message).toContain('no action at index');
    }
    expect(h.state()).toBe(before);
    expect(JSON.parse(h.applyLegal(l.listingId, l.actions.length - 1)).ok).toBe(true);
  });

  it('describes every action by its JSON text', () => {
    const l = legal(started());
    expect(l.descriptions).toEqual(l.actions.map((a) => JSON.stringify(a)));
  });

  it('lists exactly the answers while a question is open, endPhase not first', () => {
    const saved = pushScenarioSave();
    for (let seed = 1; seed <= 30; seed++) {
      const h = createHostJson();
      expect(JSON.parse(h.load(saved, seed)).ok).toBe(true);
      const toCombat = legal(h);
      h.applyLegal(toCombat.listingId, toCombat.actions.findIndex((a) => a.kind === 'endPhase'));
      const l = legal(h);
      const attack = l.actions.findIndex((a) => a.kind === 'landAttack');
      expect(attack).toBeGreaterThanOrEqual(0);
      const out = JSON.parse(h.applyLegal(l.listingId, attack)) as { step: HostStep };
      if (!out.step.question) continue;
      const open = legal(h);
      expect(JSON.parse(h.question())).toEqual(out.step.question);
      expect(open.actions.length).toBeGreaterThan(0);
      for (const a of open.actions) expect(['endPhase', 'landMove', 'landAttack']).not.toContain(a.kind);
      expect(open.actions[0]!.kind).not.toBe('endPhase');
      return;
    }
    throw new Error('no seed opened a question');
  });

  it('turns a refused placement into data and keeps the previous game', () => {
    const h = started(3);
    const before = h.state();
    const bad: HostConfig = {
      players: [
        {
          name: 'A',
          edge: 'W',
          army: defaultArmySelection(),
          placements: [{ typeId: 'archers', hex: { q: 999, r: 999 } }],
        },
        { name: 'B', edge: 'E', army: defaultArmySelection() },
      ],
    };
    const out = JSON.parse(h.newGame(JSON.stringify(bad), 3));
    expect(out.ok).toBe(false);
    expect(out.error.kind).toBe('illegalHex');
    expect(typeof out.error.message).toBe('string');
    expect(h.state()).toBe(before);
  });

  it('reports a bad config, a bad seed and a missing game as data', () => {
    const h = createHostJson();
    expect(JSON.parse(h.newGame('{', 1)).ok).toBe(false);
    expect(JSON.parse(h.newGame(JSON.stringify(CONFIG), 1.5)).ok).toBe(false);
    expect(JSON.parse(h.legal()).ok).toBe(false);
  });

  it('flattens the board without losing a hex or a river', () => {
    const board = JSON.parse(createHostJson().board()) as BoardJson;
    expect(board.hexes).toHaveLength(MAP_TERRAIN.size);
    expect(board.rivers).toHaveLength(RIVER_HEXSIDES.size);
    const seen = new Set<string>();
    for (const hex of board.hexes) {
      const key = `${hex.q},${hex.r}`;
      expect(seen.has(key)).toBe(false);
      seen.add(key);
      expect(MAP_TERRAIN.get(key)).toBe(hex.terrain);
    }
    const edges = new Set(board.rivers.map((r) => `${r.aq},${r.ar}|${r.bq},${r.br}`));
    expect(edges).toEqual(new Set(RIVER_HEXSIDES));
  });

  it('defaults to two seats on edges W and E with the default army', () => {
    const config = JSON.parse(createHostJson().defaultConfig()) as HostConfig;
    expect(config.players.map((p) => p.edge)).toEqual(['W', 'E']);
    for (const p of config.players) expect(p.army).toEqual(defaultArmySelection());
  });

  it('returns copies: changing a parsed result changes nothing', () => {
    const h = started();
    const state = JSON.parse(h.state());
    state.units.length = 0;
    expect(JSON.parse(h.state()).units.length).toBeGreaterThan(0);
    const l = legal(h);
    l.actions.length = 0;
    expect(legal(h).actions.length).toBeGreaterThan(0);
  });

  it('measures distance with the engine hexDistance', () => {
    const h = createHostJson();
    for (const [a, b] of [[{ q: 0, r: 0 }, { q: 3, r: -2 }], [{ q: 4, r: 4 }, { q: 4, r: 4 }], [{ q: -2, r: 5 }, { q: 3, r: 1 }]]) {
      expect(JSON.parse(h.distance(a!.q, a!.r, b!.q, b!.r))).toBe(hexDistance(a!, b!));
    }
  });

  it('reads the injected stamp, and says "not bundled" without one', () => {
    const given: StampJson = { engineCommit: 'abc', dirty: true, sourceHash: 'h', protocolHash: 'p' };
    expect(JSON.parse(createHostJson(() => given).stamp())).toEqual(given);
    expect(JSON.parse(createHostJson(() => undefined).stamp()).engineCommit).toBe('not bundled');
  });

  it('resumes a save with the same state', () => {
    const h = started(5);
    for (let i = 0; i < 6; i++) h.applyLegal(legal(h).listingId, 0);
    const saved = h.save();
    const direct = load(saved, 5);
    const again = createHostJson();
    expect(JSON.parse(again.load(saved, 5)).ok).toBe(true);
    expect(again.state()).toBe(JSON.stringify(direct.state()));
    expect(legal(again).actions).toEqual(direct.legalActions());
  });

  it('load uses its seed: play on through a land attack matches host.ts load with that seed', () => {
    const saved = pushScenarioSave();
    const finals = new Set<string>();
    for (const seed of [5, 6]) {
      const facade = createHostJson();
      expect(JSON.parse(facade.load(saved, seed)).ok).toBe(true);
      const direct = load(saved, seed);
      let attacked = false;
      for (let i = 0; i < 12 && !attacked; i++) {
        const l = legal(facade);
        const attack = l.actions.findIndex((a) => a.kind === 'landAttack');
        const index = attack >= 0 ? attack : l.actions.findIndex((a) => a.kind === 'endPhase');
        attacked = attack >= 0;
        const fromFacade = JSON.parse(facade.applyLegal(l.listingId, index)) as { step: HostStep };
        const fromHost = direct.apply(direct.legalActions()[index]!);
        expect(fromFacade.step).toEqual(fromHost);
      }
      expect(attacked).toBe(true);
      expect(facade.state()).toBe(JSON.stringify(direct.state()));
      finals.add(facade.state());
    }
    expect(finals.size).toBe(2);
  });

  it('parity() resolves to the parityPayload string', async () => {
    expect(await createHostJson().parity(7, 2)).toBe(await parityPayload(7, 2));
  });
});
