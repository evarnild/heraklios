import { describe, expect, it } from 'vitest';
import { defaultArmySelection } from './army';
import { newGame } from './host';
import { setupConfig } from './hostSetup';

const SEEDS = Array.from({ length: 20 }, (_, i) => i + 1);

describe('setupConfig', () => {
  it('gives n distinct edges from W/E/N/S for n = 2..4', () => {
    for (const n of [2, 3, 4]) {
      for (const seed of SEEDS) {
        const edges = setupConfig(n, seed).players.map((p) => p.edge);
        expect(edges).toHaveLength(n);
        expect(new Set(edges).size).toBe(n);
        for (const e of edges) expect(['W', 'E', 'N', 'S']).toContain(e);
      }
    }
  });

  it('can give a two-player game a north or south edge', () => {
    const some = SEEDS.some((s) => setupConfig(2, s).players.some((p) => p.edge === 'N' || p.edge === 'S'));
    expect(some).toBe(true);
  });

  it('is deterministic per seed and varies across seeds', () => {
    expect(JSON.stringify(setupConfig(3, 7))).toBe(JSON.stringify(setupConfig(3, 7)));
    const base = JSON.stringify(setupConfig(4, 1));
    expect(SEEDS.some((s) => JSON.stringify(setupConfig(4, s)) !== base)).toBe(true);
  });

  it('gives each seat the default army, an empty name and no placements', () => {
    for (const p of setupConfig(4, 3).players) {
      expect(p.army).toEqual(defaultArmySelection());
      expect(p.name).toBe('');
      expect('placements' in p).toBe(false);
    }
  });

  it('deploys every seat through newGame', () => {
    for (const n of [2, 3, 4]) {
      const host = newGame(setupConfig(n, 5), 5);
      const army = Object.values(defaultArmySelection()).reduce((a, b) => a + b, 0);
      for (let seat = 0; seat < n; seat++) {
        expect(host.state().units.filter((u) => u.owner === seat && !u.destroyed)).toHaveLength(army);
      }
    }
  });

  it('refuses a bad count or seed', () => {
    for (const n of [1, 5, 2.5, NaN]) expect(() => setupConfig(n, 1)).toThrow();
    expect(() => setupConfig(2, 1.5)).toThrow();
  });

  it('every seed from 1 to 300 starts a game for 2, 3 and 4 players (round 1 review, HIGH)', () => {
    for (const n of [2, 3, 4]) {
      for (let seed = 1; seed <= 300; seed++) {
        expect(() => newGame(setupConfig(n, seed), seed), `n=${n} seed=${seed}`).not.toThrow();
      }
    }
  });

  it('is still deterministic where the first draw had to be redone', () => {
    expect(JSON.stringify(setupConfig(2, 43))).toBe(JSON.stringify(setupConfig(2, 43)));
  });
});
