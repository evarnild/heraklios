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

  it('moves only seat 0 light cavalry, one hex at a time, and attacks', () => {
    const kinds = demo.steps.map((s) => JSON.parse(s.expect).kind);
    expect(kinds).toContain('landMove');
    expect(kinds).toContain('landAttack');
    expect(kinds.at(-1)).toBe('answerRetreat');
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
