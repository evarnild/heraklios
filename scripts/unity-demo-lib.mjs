// The scripted demo for the Unity shell (§85, B16): found against any facade
// object `H` (the unbundled hostJson in a test, the bundle in a Node vm in the
// bundle step), recorded as seed, config and `{ index, expect }` steps, and
// replayed by index. Nothing here is a rule: the policy only chooses among the
// actions the engine lists, and the geometry comes from `H.distance`.
//
// The policy (B16):
//   - seat 0 moves one light cavalry unit (its first, by id), one move at a
//     time, along the listed move that most shortens the distance to the
//     nearest enemy; it stops moving when none does (movement spent or blocked);
//   - seat 0 attacks with the first offered landAttack in its combat phase;
//   - every other turn is endPhase;
//   - every open question takes the first offered answer;
//   - the run stops right after a retreat question has been answered.

export const OUT_OF_DATE = 'demo is out of date: run `npm run unity:bundle`';

const LIGHT_CAVALRY = 'cavalerie-legere';

const parse = (text) => JSON.parse(text);

function nearestEnemy(H, state, seat, hex) {
  let best = Infinity;
  for (const u of state.units) {
    if (u.destroyed || u.owner === seat) continue;
    best = Math.min(best, parse(H.distance(hex.q, hex.r, u.position.q, u.position.r)));
  }
  return best;
}

/** Seat 0's first living light cavalry: the one unit the demo walks to the enemy. */
function leaderOf(state, seat) {
  return state.units.find((u) => !u.destroyed && u.owner === seat && u.typeId === LIGHT_CAVALRY);
}

/** The index of the leader's step that most shortens the distance, or -1. */
function bestCavalryStep(H, state, seat, actions) {
  let best = { index: -1, gain: 0 };
  const leader = leaderOf(state, seat);
  actions.forEach((a, index) => {
    if (a.kind !== 'landMove' || !leader || a.unitId !== leader.id) return;
    const unit = leader;
    const gain = nearestEnemy(H, state, seat, unit.position) - nearestEnemy(H, state, seat, a.to);
    if (gain > best.gain) best = { index, gain };
  });
  return best.index;
}

function chooseIndex(H, state, question, actions) {
  if (question) return 0;
  const endPhase = actions.findIndex((a) => a.kind === 'endPhase');
  const seat = state.seatOrder[state.activePlayerIndex];
  if (seat !== 0) return endPhase;
  if (state.phase === 'combat') {
    const attack = actions.findIndex((a) => a.kind === 'landAttack');
    return attack >= 0 ? attack : endPhase;
  }
  const step = bestCavalryStep(H, state, seat, actions);
  return step >= 0 ? step : endPhase;
}

function playSeed(H, config, seed, maxActions) {
  const started = parse(H.newGame(JSON.stringify(config), seed));
  if (!started.ok) throw new Error(`demo: newGame failed: ${started.error.message}`);
  const steps = [];
  for (let n = 0; n < maxActions; n++) {
    const state = parse(H.state());
    const question = parse(H.question());
    const listing = parse(H.legal());
    const index = chooseIndex(H, state, question, listing.actions);
    steps.push({ index, expect: listing.descriptions[index] });
    const reply = parse(H.applyLegal(listing.listingId, index));
    if (!reply.ok) throw new Error(`demo: applyLegal refused: ${reply.error.message}`);
    if (question?.kind === 'retreat') return steps;
  }
  return null;
}

/** Tries seeds from 1 upward; the first that answers a retreat within `maxActions` wins. */
export function findDemo(H, { maxSeed = 50, maxActions = 200 } = {}) {
  const config = parse(H.defaultConfig());
  for (let seed = 1; seed <= maxSeed; seed++) {
    const steps = playSeed(H, config, seed, maxActions);
    if (steps) return { seed, config, steps };
  }
  throw new Error(`demo: no seed up to ${maxSeed} answers a retreat within ${maxActions} actions`);
}

/**
 * Replays a demo by index, checking each listed description first. Returns the
 * final `state()` text. A listing that no longer matches stops with OUT_OF_DATE.
 */
export function replayDemo(H, demo) {
  const started = parse(H.newGame(JSON.stringify(demo.config), demo.seed));
  if (!started.ok) throw new Error(`demo: newGame failed: ${started.error.message}`);
  for (const step of demo.steps) {
    const listing = parse(H.legal());
    if (listing.descriptions[step.index] !== step.expect) throw new Error(OUT_OF_DATE);
    const reply = parse(H.applyLegal(listing.listingId, step.index));
    if (!reply.ok) throw new Error(`demo: applyLegal refused: ${reply.error.message}`);
  }
  return H.state();
}
