import { describe, expect, it } from 'vitest';
import { buildFuzzGameState, playRandomGame } from './fuzzHarness';
import { parityPayload } from './parity';
import type { GameState } from './state';

async function byHand(seed: number, turnCap: number): Promise<string> {
  const trace: string[] = [];
  let state: GameState | null = null;
  const stats = await playRandomGame(seed, {
    turnCap,
    trace,
    buildInitialState: () => {
      state = buildFuzzGameState();
      return state;
    },
  });
  return JSON.stringify({ stats, trace, state });
}

describe('parityPayload', () => {
  it('equals the string built by hand from a direct playRandomGame call', async () => {
    expect(await parityPayload(7, 7)).toBe(await byHand(7, 7));
  });

  it('depends on the turn cap and on the seed', async () => {
    const base = await parityPayload(7, 7);
    expect(await parityPayload(7, 3)).not.toBe(base);
    expect(await parityPayload(42, 7)).not.toBe(base);
  });

  it('gives the same string on two calls', async () => {
    expect(await parityPayload(7, 3)).toBe(await parityPayload(7, 3));
  });

  it('carries the final state, not the starting one', async () => {
    const payload = JSON.parse(await parityPayload(7, 7)) as { state: GameState };
    expect(payload.state.turnNumber).toBeGreaterThan(buildFuzzGameState().turnNumber);
  });

  it('has exactly the keys stats, trace, state, in that order', async () => {
    const payload = JSON.parse(await parityPayload(7, 3)) as Record<string, unknown>;
    expect(Object.keys(payload)).toEqual(['stats', 'trace', 'state']);
  });

  it('uses the supplied starting position', async () => {
    const custom = (): GameState => {
      const s = buildFuzzGameState();
      s.units = s.units.slice(0, s.units.length - 1);
      return s;
    };
    expect(await parityPayload(7, 3, custom)).not.toBe(await parityPayload(7, 3));
  });
});
