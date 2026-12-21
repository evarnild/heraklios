import type { HexCoord } from '../data/map.ts';
import { getUnitType, type UnitType } from '../data/units.ts';

export type PlayerId = 0 | 1 | 2 | 3;
export type Phase = 'movement' | 'combat';

/**
 * Which land-combat variant is in effect for this game:
 * - 'single-defender': the literal rulebook rule — several attackers may
 *   combine, but always against exactly one enemy unit.
 * - 'multi-defender': a house-rule variant (the rulebook doesn't cover
 *   this case) where both sides can be groups — several attackers and
 *   several defenders combined into one battle.
 */
export type CombatMode = 'single-defender' | 'multi-defender';

export interface Unit {
  id: string;
  owner: PlayerId;
  typeId: string;
  position: HexCoord;
  /** Movement points remaining in the current Movement phase. */
  movementLeft: number;
  /** Naval facing as a direction index 0-5 (see engine/hex.ts DIRECTIONS). Land units ignore this. */
  facing: number;
  /** Naval-only: equipment points remaining (each lost point = -5 atk/-5 def). Undefined for land units. */
  equipmentPoints?: number;
  /** True once this unit has been the target of a combat resolution this phase — "a unit may only be attacked once per combat phase," regardless of the result. Reset at the start of each combat phase. */
  defendedThisPhase: boolean;
  /**
   * Cavalry only: true when this unit's most recent move satisfied the
   * charge condition (see `engine/movement.ts`'s `evaluateCharge` for the
   * exact eligibility check) — spent its ENTIRE movement allowance moving
   * in one straight line and ended adjacent to an enemy unit. Doubles
   * `currentAttack` for the rest of the owning player's turn (through their
   * following Combat phase), then is cleared when that Combat phase ends
   * (`advancePhase`, §119). Always false for non-cavalry.
   */
  charged: boolean;
  destroyed: boolean;
}

export function unitType(unit: Unit): UnitType {
  return getUnitType(unit.typeId);
}

/**
 * The `canEnterTerrain` category a unit type falls into. Lives here (rather
 * than in `engine/movement.ts`, its original home) so both `movement.ts` and
 * `combat.ts` can use it without creating a `combat.ts` <-> `movement.ts`
 * import cycle (`movement.ts` already imports several helpers from
 * `combat.ts`) — `state.ts` sits below both. `movement.ts` re-exports it
 * unchanged for existing callers (`PlacementScene`, its own tests).
 */
export function unitCategory(typeId: string): 'chariot' | 'cavalry' | 'elephant' | 'land' | 'naval' {
  const t = getUnitType(typeId);
  if (t.domain === 'naval') return 'naval';
  if (t.id.startsWith('chars-')) return 'chariot';
  if (t.id.startsWith('cavalerie-')) return 'cavalry';
  if (t.id === 'elephants') return 'elephant';
  return 'land';
}

/**
 * Naval-only: a ship TYPE's equipment points when fully equipped — one
 * point per 5 points of printed defense, rounding up. Every unit-creation
 * site (`PlacementScene`, `testMode.ts`, `fuzzHarness.ts`, and the
 * save/history test fixtures) seeds a fresh ship's `equipmentPoints` with
 * this exact formula, applied to the `UnitType` it's building from (before
 * a `Unit` even exists yet) — this overload, and `maxEquipmentPoints`
 * below for an already-built `Unit`, are both routed through it so there's
 * one literal place the `/ 5` formula is written. Returns 0 for non-naval
 * types, matching `maxEquipmentPoints`'s land-unit behavior below.
 */
export function maxEquipmentPointsForType(t: UnitType): number {
  if (t.domain !== 'naval') return 0;
  return Math.ceil(t.defense / 5);
}

/**
 * Naval-only: the ship's equipment points when fully equipped (see
 * `maxEquipmentPointsForType` above) — exposed for combat-log formatting
 * (see `BoardScene`'s boarding prompt) to show "N/max equipment" from a
 * live `Unit` without re-deriving the formula. Returns 0 for land units,
 * whose `equipmentPoints` is always `undefined` ("not applicable" rather
 * than "zero").
 */
export function maxEquipmentPoints(unit: Unit): number {
  return maxEquipmentPointsForType(unitType(unit));
}

export function currentAttack(unit: Unit): number {
  const t = unitType(unit);
  if (t.domain === 'naval' && unit.equipmentPoints !== undefined) {
    const lost = Math.max(0, maxEquipmentPoints(unit) - unit.equipmentPoints);
    return Math.max(0, t.attack - lost * 5);
  }
  // Charging cavalry doubles its printed attack value (light 3->6, heavy
  // 6->12, matching the rulebook's worked example). `unit.charged` is only
  // ever set for cavalry (see `evaluateCharge`), but the category check here
  // is cheap insurance against that flag ever being set on the wrong type.
  if (unit.charged && unitCategory(unit.typeId) === 'cavalry') return t.attack * 2;
  return t.attack;
}

/**
 * The force this unit brings when it attacks *by projectile* — the
 * parenthesized number on the counter (`attack (rangedAttack) range /
 * defense movement`), which the rulebook names outright: "le chiffre entre
 * parenthèses correspond à la valeur d'attaque par projectiles (flèches des
 * archers, par exemple). Toutes les unités qui ont une valeur nulle en force
 * d'attaque par projectiles sont obligées de combattre au contact"
 * (`docs/research/05-rules-french-original.md:78-81`).
 *
 * Which of this and `currentAttack` a given attacker actually contributes to
 * a combat is decided per-attacker by `combat.ts`'s `attackForceAgainst`,
 * from its distance to the units it is engaging.
 *
 * No charge doubling: a charge requires ending *adjacent* to an enemy and
 * only cavalry can make one, and no cavalry type has a ranged attack — so
 * the two are mutually exclusive by construction, not by a check here.
 *
 * Ship equipment loss IS applied, mirroring `currentAttack`/`currentDefense`,
 * even though it zeroes a trirème's ranged 2 on its first lost point: naval
 * units never make a ranged attack in this implementation (`validTargets`
 * reduces every naval attack to an adjacent boarding), so the branch is
 * unreachable and consistency with its two siblings is worth more than an
 * invented softer rule.
 */
export function currentRangedAttack(unit: Unit): number {
  const t = unitType(unit);
  if (t.domain === 'naval' && unit.equipmentPoints !== undefined) {
    const lost = Math.max(0, maxEquipmentPoints(unit) - unit.equipmentPoints);
    return Math.max(0, t.rangedAttack - lost * 5);
  }
  return t.rangedAttack;
}

export function currentDefense(unit: Unit): number {
  const t = unitType(unit);
  if (t.domain === 'naval' && unit.equipmentPoints !== undefined) {
    const lost = Math.max(0, maxEquipmentPoints(unit) - unit.equipmentPoints);
    return Math.max(0, t.defense - lost * 5);
  }
  return t.defense;
}

export interface Player {
  id: PlayerId;
  name: string;
  edge: 'N' | 'S' | 'E' | 'W';
  purchasePoints: number;
  eliminated: boolean;
}

export interface GameState {
  players: Player[];
  units: Unit[];
  turnNumber: number;
  activePlayerIndex: number; // index into seatOrder
  seatOrder: PlayerId[];
  phase: Phase;
  combatMode: CombatMode;
  /**
   * House rule (the rulebook is silent on this): when true, `seatOrder` is
   * reshuffled at the start of each new full turn instead of staying in the
   * fixed order drawn at the initial edge-assignment dice-off. Chosen once on
   * the Menu screen; defaults to false so existing games keep playing exactly
   * as they always have unless a player opts in. See `advancePhase` in
   * `turnManager.ts` for where and why the reshuffle happens.
   */
  randomizedTurnOrder: boolean;
  /**
   * House rule (digital-only, §54): when true, two adjacent friendly land
   * units may swap places in the Movement phase (`swapStep` in
   * `movement.ts`, the `landSwap` action). ON by default, and on for a save
   * that predates the field (`migrateSavedGame` fills it in), so the engine
   * reads it plainly. Chosen on the Menu screen.
   */
  allowSwaps: boolean;
  gameOver: boolean;
  /**
   * Everyone still standing when the game ended, at the highest score
   * (`playerScores`: army value plus naval bonus) — length 1 for an outright
   * win, 2+ for a draw between that many tied players, and 0 only for "nobody
   * left" (every player eliminated, or the game hasn't ended yet). Replaced the
   * earlier `winnerId: PlayerId | null`, which could not distinguish a genuine
   * draw from "no winner": `null` meant both "nobody left" AND, via
   * `endGameByTimeLimit`'s old tiebreak, silently picked the lower-seat player
   * out of an actual tie (plan.md §9.2.2) — that tiebreak is gone now that a
   * tie has its own representation. See `engine/saveGame.ts`'s
   * `SAVE_VERSION` 2 -> 3 note for the save-format side of this change.
   */
  winnerIds: PlayerId[];
  /**
   * Mode A of plan.md §9.2.1's three endgame triggers: the whole game's
   * wall-clock budget in milliseconds, chosen before the game starts (the
   * Menu's cycling button), or `null` for "no clock limit." Compared against
   * `elapsedMs` by `engine/turnManager.ts`'s `advanceGameClock`.
   */
  clockLimitMs: number | null;
  /**
   * Milliseconds of real time the game has been played for, accumulated by
   * `advanceGameClock` (driven by `BoardScene`'s per-frame `update`) rather
   * than derived from a start timestamp — so a game saved Monday and resumed
   * Friday resumes with exactly the clock it had, not one that reads as
   * instantly expired. Advances through AI turns and any open retreat/drift/
   * advance/exchange prompt: this is a limit on the whole game's length, not
   * a per-decision chess clock (the rulebook's separate 3-minute per-turn
   * limit, same sentence, is out of scope — see plan.md §9.2.2 point 3).
   * Stops advancing while `paused` is true — see that field.
   */
  elapsedMs: number;
  /**
   * Mode B: the number of full rounds (`turnNumber`) after which the game
   * ends, chosen before the game starts, or `null` for "no round limit."
   */
  roundLimit: number | null;
  /**
   * True while Mode A's clock is paused — either because the browser
   * tab/window is hidden (the Board's per-frame `update` simply doesn't run
   * then, so `elapsedMs` doesn't advance) or because a player pressed the
   * Board's Pause button. `advanceGameClock` is a no-op while this is true.
   * Only the clock pauses: the round limit and the "End game" button (Modes
   * B/C) don't consult this at all, and pausing never blocks moves, attacks,
   * or an AI seat's turn — it only stops Mode A's budget from ticking down.
   * Survives save/load and undo/redo like `elapsedMs`/`pendingGameEnd` (see
   * `turnManager.ts`'s `carryLiveGameClock`).
   */
  paused: boolean;
  /**
   * True once ANY of the three endgame triggers (clock, round limit, or the
   * Board's "End game" button — Modes A/B/C) has fired, but the game has not
   * actually ended yet. Sharing one flag for all three triggers is what makes
   * plan.md §9.2.2 point 1's fairness rule ("every player finishes their
   * current round") a single piece of bookkeeping instead of three: whichever
   * trigger sets this, `advancePhase` only consults it at the round boundary
   * it already detects (`wrapped`), so every seat still gets its turn in the
   * round that was in progress when the trigger fired, and `endGameByTimeLimit`
   * runs exactly once, right there, to actually end the game and settle
   * `winnerIds`.
   */
  pendingGameEnd: boolean;
}

export function livingUnits(state: GameState, owner?: PlayerId): Unit[] {
  return state.units.filter((u) => !u.destroyed && (owner === undefined || u.owner === owner));
}

/** The living unit with this id, or `undefined` when there is none or it is destroyed. */
export function livingUnitById(state: GameState, id: string): Unit | undefined {
  return state.units.find((u) => u.id === id && !u.destroyed);
}

export function armyValue(state: GameState, owner: PlayerId): number {
  return livingUnits(state, owner).reduce((sum, u) => sum + unitType(u).cost, 0);
}

export function currentPlayer(state: GameState): Player {
  const id = state.seatOrder[state.activePlayerIndex]!;
  return state.players.find((p) => p.id === id)!;
}
