import { describe, expect, it } from 'vitest';
import { createHostJson } from '../src/engine/hostJson.ts';
import { findDemo, OUT_OF_DATE, replayDemo } from './unity-demo-lib.mjs';

// One finder run is shared: it plays up to 50 seeds of the real engine.
const demo = findDemo(createHostJson());

describe('the demo finder, on the unbundled facade', () => {
  it('finds a seed of 50 or less that answers a retreat within 200 actions', () => {
    expect(demo.seed).toBeGreaterThanOrEqual(1);
    expect(demo.seed).toBeLessThanOrEqual(50);
    expect(demo.steps.length).toBeLessThanOrEqual(200);
  });

  it('ends right after the retreat answer', () => {
    const H = createHostJson();
    H.newGame(JSON.stringify(demo.config), demo.seed);
    for (const step of demo.steps.slice(0, -1)) H.applyLegal(JSON.parse(H.legal()).listingId, step.index);
    const question = JSON.parse(H.question());
    expect(question.kind).toBe('retreat');
    const last = demo.steps.at(-1);
    expect(JSON.parse(H.legal()).descriptions[last.index]).toBe(last.expect);
    H.applyLegal(JSON.parse(H.legal()).listingId, last.index);
    expect(JSON.parse(H.question())?.kind).not.toBe('retreat');
  });

  it('replays by index and reproduces every recorded description', () => {
    const H = createHostJson();
    const finalState = replayDemo(H, demo);
    // a second replay on a fresh facade reaches the same state, byte for byte
    expect(replayDemo(createHostJson(), demo)).toBe(finalState);
  });

  it('records each expect as the description of the action at its index', () => {
    const H = createHostJson();
    H.newGame(JSON.stringify(demo.config), demo.seed);
    for (const step of demo.steps) {
      const listing = JSON.parse(H.legal());
      expect(step.expect).toBe(listing.descriptions[step.index]);
      expect(JSON.stringify(listing.actions[step.index])).toBe(step.expect);
      H.applyLegal(listing.listingId, step.index);
    }
  });

  it('follows the B16 policy at every step, from the first seed that qualifies', () => {
    const H = createHostJson();
    H.newGame(JSON.stringify(demo.config), demo.seed);
    const initial = JSON.parse(H.state());
    // the one unit seat 0 moves: its first light cavalry (first by id), from the initial state
    const leader = initial.units.find((u) => u.owner === 0 && u.typeId === 'cavalerie-legere');
    expect(leader).toBeDefined();
    const distanceToEnemy = (state, hex) =>
      Math.min(
        ...state.units
          .filter((u) => !u.destroyed && u.owner !== 0)
          .map((u) => JSON.parse(H.distance(hex.q, hex.r, u.position.q, u.position.r))),
      );
    const seen = { moves: 0, attacks: 0, answers: 0, multiOption: 0 };
    for (const step of demo.steps) {
      const state = JSON.parse(H.state());
      const question = JSON.parse(H.question());
      const listing = JSON.parse(H.legal());
      const chosen = listing.actions[step.index];
      const firstEnd = listing.actions.findIndex((a) => a.kind === 'endPhase');
      const seat = state.seatOrder[state.activePlayerIndex];
      if (question) {
        // every open question takes the first offered answer
        expect(step.index).toBe(0);
        seen.answers++;
        if (listing.actions.length > 1) seen.multiOption++;
      } else if (seat !== 0) {
        // seat 1 only ends phases
        expect(step.index).toBe(firstEnd);
        expect(chosen.kind).toBe('endPhase');
      } else if (state.phase === 'combat') {
        // the first offered landAttack, else end the phase
        const attack = listing.actions.findIndex((a) => a.kind === 'landAttack');
        expect(step.index).toBe(attack >= 0 ? attack : firstEnd);
        if (attack >= 0) seen.attacks++;
      } else {
        // the first listed move of the leader that most shortens its distance to the nearest enemy
        const here = state.units.find((u) => u.id === leader.id);
        let best = { index: -1, gain: 0 };
        listing.actions.forEach((a, index) => {
          if (a.kind !== 'landMove' || a.unitId !== leader.id) return;
          const gain = distanceToEnemy(state, here.position) - distanceToEnemy(state, a.to);
          if (gain > best.gain) best = { index, gain };
        });
        expect(step.index).toBe(best.index >= 0 ? best.index : firstEnd);
        if (chosen.kind === 'landMove') {
          expect(chosen.unitId).toBe(leader.id);
          seen.moves++;
        }
      }
      H.applyLegal(listing.listingId, step.index);
    }
    expect(seen.moves).toBeGreaterThan(0);
    expect(seen.attacks).toBeGreaterThan(0);
    expect(seen.multiOption).toBeGreaterThan(0);
    expect(JSON.parse(demo.steps.at(-1).expect).kind).toBe('answerRetreat');
    // seeds are tried upward from 1 and the first qualifying one wins (spec B16: seed 1, 51 steps)
    expect(demo.seed).toBe(1);
    expect(demo.steps).toHaveLength(51);
    if (demo.seed > 1) {
      expect(() => findDemo(createHostJson(), { maxSeed: demo.seed - 1 })).toThrow();
    }
  });

  it('refuses a replay against a changed listing', () => {
    const changed = { ...demo, steps: demo.steps.map((s, i) => (i === 3 ? { ...s, expect: `${s.expect} ` } : s)) };
    expect(() => replayDemo(createHostJson(), changed)).toThrow(OUT_OF_DATE);
  });

  it('refuses when an index points at a different action', () => {
    const shifted = { ...demo, steps: demo.steps.map((s, i) => (i === 0 ? { ...s, index: s.index + 1 } : s)) };
    expect(() => replayDemo(createHostJson(), shifted)).toThrow(OUT_OF_DATE);
  });
});
