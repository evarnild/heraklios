import { buildFuzzGameState, playRandomGame } from './fuzzHarness';
import type { GameState } from './state';

/**
 * The string both sides of the parity gate hash (§85, B11): `JSON.stringify` of
 * `{ stats, trace, state }` from one seeded `playRandomGame`, where `state` is
 * the object `buildInitialState` returned. The harness mutates that object in
 * place, so it is the FINAL state, not the starting one.
 *
 * The Node reference runs this unbundled under vitest; the Unity shell runs the
 * very same function through the bundle (`hostJson.parity`). One producer on
 * both sides is what makes a MATCH mean something.
 *
 * Key order is part of the contract: `stats`, `trace`, `state`.
 */
export async function parityPayload(
  seed: number,
  turnCap: number,
  buildInitialState: () => GameState = buildFuzzGameState,
): Promise<string> {
  let state: GameState | null = null;
  const trace: string[] = [];
  const stats = await playRandomGame(seed, {
    turnCap,
    trace,
    buildInitialState: () => {
      state = buildInitialState();
      return state;
    },
  });
  return JSON.stringify({ stats, trace, state });
}
