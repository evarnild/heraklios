import { defaultArmySelection } from './army';
import type { Edge } from './deployment';
import { requireSeed, type HostConfig } from './host';
import { createSeededRng } from './rng';

/**
 * A 2-4 seat `HostConfig` from a player count and a seed (§93, B2): every seat
 * gets the ready-made army and no `placements`, so the host's `autoDeploy`
 * places it; names are empty (the front end writes its own, I3).
 *
 * Interpretation I1 (digital-only, no print rule): the web game draws each
 * player's edge with `Math.random` at the Menu (`ui/session.ts`
 * `assignEdgesRandomly`, "every player rolls at once"). Here the edges are the
 * first `playerCount` of a Fisher-Yates shuffle of W, E, N, S driven by the
 * game's seed, so a seed fixes the whole start.
 */
export function setupConfig(playerCount: number, seed: number): HostConfig {
  if (!Number.isInteger(playerCount) || playerCount < 2 || playerCount > 4) {
    throw new Error(`setupConfig: players must be an integer from 2 to 4, got ${String(playerCount)}`);
  }
  requireSeed(seed);
  const rng = createSeededRng(seed);
  const edges: Edge[] = ['W', 'E', 'N', 'S'];
  for (let i = edges.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [edges[i], edges[j]] = [edges[j]!, edges[i]!];
  }
  return {
    players: edges.slice(0, playerCount).map((edge) => ({ name: '', edge, army: defaultArmySelection() })),
  };
}
