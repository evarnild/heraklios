import type { CombatMode, GameState, Player, PlayerId } from './state.ts';
import { playerScores } from './score.ts';
import { livingUnits, unitType } from './state.ts';

export function createInitialState(
  players: Player[],
  combatMode: CombatMode = 'multi-defender',
  randomizedTurnOrder = false,
  /** Mode A (plan.md §9.2.1): `null` (the default) means no clock limit. */
  clockLimitMs: number | null = null,
  /** Mode B: `null` (the default) means no round limit. */
  roundLimit: number | null = null,
  /** §54: adjacent friendly land units may swap places. On by default. */
  allowSwaps = true,
): GameState {
  return {
    players,
    units: [],
    turnNumber: 1,
    activePlayerIndex: 0,
    seatOrder: players.map((p) => p.id),
    phase: 'movement',
    combatMode,
    randomizedTurnOrder,
    allowSwaps,
    gameOver: false,
    winnerIds: [],
    clockLimitMs,
    elapsedMs: 0,
    roundLimit,
    paused: false,
    pendingGameEnd: false,
  };
}

/**
 * Fisher-Yates shuffle of a seat order. Pure and RNG-injectable (rather than
 * reaching for `Math.random()` internally) so callers can unit-test the
 * shuffle deterministically; production code relies on the default.
 *
 * Deliberately reorders the FULL array, eliminated players included, rather
 * than filtering them out first: `seatOrder` always holds every player id for
 * the life of the game (see `GameState.seatOrder`'s doc comment and how
 * `advancePhase` already skips eliminated seats when walking it), so a
 * reshuffle just needs to preserve that invariant, not re-derive it.
 */
export function shuffleSeatOrder(seatOrder: readonly PlayerId[], rng: () => number = Math.random): PlayerId[] {
  const shuffled = [...seatOrder];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j]!, shuffled[i]!];
  }
  return shuffled;
}

/** Ends one player's cavalry charges (`Unit.charged`). */
function clearCharges(state: GameState, owner: number): void {
  for (const u of state.units) {
    if (u.owner === owner) u.charged = false;
  }
}

/**
 * Advances to the next phase/player, checking end conditions after each combat
 * phase. Ending a combat phase also clears the ending player's cavalry charge
 * (`Unit.charged`); it keeps no movement-reset side effect.
 */
export function advancePhase(state: GameState, rng: () => number = Math.random): void {
  if (state.gameOver) return;

  if (state.phase === 'movement') {
    state.phase = 'combat';
    // Fresh slate for "a unit may only be attacked once per combat phase" —
    // this is the active player's OWN combat phase, so units that were
    // attacked during another player's combat phase are fair game again.
    for (const u of state.units) u.defendedThisPhase = false;
    return;
  }

  // Finished a combat phase. A cavalry charge only counts through its owner's
  // own combat phase (§119), so it ends now, for the player whose phase this
  // is: before `activePlayerIndex` moves on, and before the game-over return
  // so a final save carries no stale flag.
  clearCharges(state, state.seatOrder[state.activePlayerIndex]!);

  // Check end conditions before moving on.
  const remainingPlayers = state.players.filter((p) => !p.eliminated && livingUnits(state, p.id).length > 0);
  for (const p of state.players) {
    if (!p.eliminated && livingUnits(state, p.id).length === 0) p.eliminated = true;
  }
  if (remainingPlayers.length <= 1) {
    state.gameOver = true;
    state.winnerIds = remainingPlayers.length === 1 ? [remainingPlayers[0]!.id] : [];
    return;
  }

  // Mode B (round limit): once the round currently in progress has reached
  // the configured cap, mark the pending flag rather than ending here — the
  // wrap check below is where every trigger actually ends the game, so this
  // round still finishes for every seat exactly like the clock and the
  // button do (see `GameState.pendingGameEnd`'s doc comment). Idempotent:
  // this re-fires every combat phase for the rest of the round, which is
  // harmless since it only ever sets the flag, never clears it early.
  if (state.roundLimit !== null && state.turnNumber >= state.roundLimit) {
    state.pendingGameEnd = true;
  }

  // Advance to the next living player's movement phase.
  let nextIndex = state.activePlayerIndex;
  for (let i = 0; i < state.seatOrder.length; i++) {
    nextIndex = (nextIndex + 1) % state.seatOrder.length;
    const candidate = state.players.find((p) => p.id === state.seatOrder[nextIndex]);
    if (candidate && !candidate.eliminated) break;
  }
  const wrapped = nextIndex <= state.activePlayerIndex;

  // Every player has now acted this round (that's what `wrapped` means), so
  // this is the one fair moment for ANY of the three triggers (clock, round
  // limit, or the button) to actually end the game — see
  // `GameState.pendingGameEnd`'s doc comment.
  if (wrapped && state.pendingGameEnd) {
    endGameByTimeLimit(state);
    return;
  }

  if (wrapped) {
    state.turnNumber += 1;
    // Re-shuffle only here, at the seam between full turns, never mid-round.
    // Reordering mid-round (i.e. changing seatOrder while some players in the
    // current pass haven't acted yet) could let a player who's about to
    // become the new "next" seat move twice in the same round, or skip a
    // player who was about to go — this house rule is meant to vary who
    // starts each turn, not to break "everyone acts once per round."
    if (state.randomizedTurnOrder) {
      state.seatOrder = shuffleSeatOrder(state.seatOrder, rng);
      // Recompute the seat to activate: the loop above found an index into
      // the OLD seatOrder, which is meaningless after reshuffling. Walk the
      // new order from its start for the first surviving (non-eliminated)
      // player — mirrors the skip-eliminated logic above, just starting from
      // seat 0 instead of resuming after the previous active seat.
      nextIndex = state.seatOrder.findIndex((id) => {
        const candidate = state.players.find((p) => p.id === id);
        return candidate && !candidate.eliminated;
      });
    }
  }

  state.activePlayerIndex = nextIndex;
  state.phase = 'movement';
}

/**
 * Refills the active player's units to their full printed movement allowance
 * and, as a guard, clears any cavalry charge (`Unit.charged` is already
 * cleared by `advancePhase` when its owner's Combat phase ends, §119; a
 * loaded older save may still carry one). Extracted out of `BoardScene`'s
 * once-scene-only `resetMovementForActivePlayer` so a headless caller (a
 * future self-play harness) gets the same turn-start bookkeeping a human
 * player does — `BoardScene` now delegates to this and only keeps its own
 * scene-only `rammedThisTurn` bookkeeping (which lives outside `GameState`
 * entirely, see engine/actions.ts's `ActionContext` doc comment) locally.
 *
 * Deliberately NOT folded into `advancePhase` itself: `advancePhase` is
 * exercised directly by existing tests that don't expect a movement-reset
 * side effect, and the two concerns (whose turn/phase it is vs. what that
 * turn's units start with) are easier to reason about — and to skip
 * independently, e.g. for a fresh game's very first movement phase, which
 * never went through `advancePhase` at all — kept separate.
 */
export function resetMovementForActivePlayer(state: GameState): void {
  const activeOwner = state.seatOrder[state.activePlayerIndex]!;
  for (const u of state.units) {
    if (!u.destroyed && u.owner === activeOwner) {
      u.movementLeft = unitType(u).movement;
      u.charged = false;
    }
  }
}

/**
 * Ends the game by whichever of the three triggers set `pendingGameEnd`
 * (`advancePhase` calls this itself at the next round wrap — see its doc
 * comment) or, in the fuzz harness, by a bare turn cap reached between
 * rounds. Winner: highest score among players not already eliminated, the
 * surviving army value in purchase points plus the 30-point naval bonus for
 * the only player with a ship afloat (`engine/score.ts`'s `playerScores`, the
 * figure the Board panel and Game Over show too); two or more tied at that
 * score are a draw (`winnerIds` holds all of them — see its doc comment on
 * `GameState` for why this replaced a silent lower-seat tiebreak).
 */
export function endGameByTimeLimit(state: GameState): void {
  state.gameOver = true;
  state.pendingGameEnd = false;
  const alive = new Set(state.players.filter((p) => !p.eliminated).map((p) => p.id));
  const scores = playerScores(state).filter((s) => alive.has(s.playerId));
  const best = Math.max(...scores.map((s) => s.score));
  state.winnerIds = scores.filter((s) => s.score === best).map((s) => s.playerId);
}

/**
 * Mode C: the Board's "End game" button. Sets the same pending flag the
 * clock and the round limit use, so the button doesn't end the game on the
 * spot either — every player still finishes their current round (see
 * `GameState.pendingGameEnd`'s doc comment). A no-op once the game is
 * already over.
 */
export function requestGameEnd(state: GameState): void {
  if (state.gameOver) return;
  state.pendingGameEnd = true;
}

/**
 * Mode A: advances the whole-game elapsed-time counter by `deltaMs` and, once
 * it reaches `clockLimitMs`, sets `pendingGameEnd` — see that field's doc
 * comment on `GameState`, and `elapsedMs`'s for why this accumulates rather
 * than comparing against a start timestamp. A no-op once the game is over OR
 * while `paused` is true, so a caller driving this from a per-frame scene
 * `update` doesn't need its own guard for either.
 */
export function advanceGameClock(state: GameState, deltaMs: number): void {
  if (state.gameOver || state.paused) return;
  state.elapsedMs += deltaMs;
  if (state.clockLimitMs !== null && state.elapsedMs >= state.clockLimitMs) {
    state.pendingGameEnd = true;
  }
}

/** Sets or clears Mode A's pause — see `GameState.paused`'s doc comment.
 * A no-op once the game is over, matching `advanceGameClock`/`requestGameEnd`. */
export function setClockPaused(state: GameState, paused: boolean): void {
  if (state.gameOver) return;
  state.paused = paused;
}

/** Milliseconds left on the clock, or `null` if Mode A isn't in use — never
 * negative, so a caller can format this directly without clamping first. */
export function remainingClockMs(state: GameState): number | null {
  if (state.clockLimitMs === null) return null;
  return Math.max(0, state.clockLimitMs - state.elapsedMs);
}

/**
 * Mutates `restored` in place so undo/redo (a whole-`GameState` restore from
 * a snapshot, see `history.ts`) can't be used to claw back real elapsed time
 * against Mode A's whole-game limit, to un-fire a `pendingGameEnd` trigger
 * that had genuinely already gone off, or to flip `paused` back to whatever
 * the snapshot happened to have. None of `elapsedMs`/`pendingGameEnd`/`paused`
 * are board state — they track the wall clock and a live UI toggle, not
 * anything an undo-able move/attack changes — so a restore must keep the
 * LIVE values for all three rather than the snapshotted ones, except that
 * `pendingGameEnd` must never flip back to `false` once either side has set
 * it. `clockLimitMs`/`roundLimit` are pre-game settings that never change
 * mid-game, so they need no such handling — only the fields
 * `advanceGameClock`/`requestGameEnd`/`setClockPaused` actually mutate do.
 */
export function carryLiveGameClock(
  restored: GameState,
  live: { elapsedMs: number; pendingGameEnd: boolean; paused: boolean },
): void {
  restored.elapsedMs = live.elapsedMs;
  restored.pendingGameEnd = restored.pendingGameEnd || live.pendingGameEnd;
  restored.paused = live.paused;
}
