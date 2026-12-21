import {
  attackerCanJoin,
  cavalryMayAttack,
  commonValidTargets,
  defenderCanJoin,
  unionValidTargets,
} from './combat';
import { unitType, type CombatMode, type GameState, type Unit } from './state';

/**
 * The rules of a land-attack GROUP, built on `combat.ts`'s predicates and
 * restating none of them (§93, B6): which defenders a group may take on (the
 * one rule `BoardScene`'s highlight and the Unity shell's `attackTargets` both
 * use) and whether a whole group may attack. Pure: no rng, no mutation.
 */

/**
 * Enemies an attack group may take on in `mode`: the targets common to the
 * group (single-defender) or reachable by any member (multi-defender), then
 * the group-aware `defenderCanJoin`. The filter matters: `unionValidTargets`
 * alone can admit a phalanx reachable only through a non-cavalry groupmate
 * while cavalry sits elsewhere in the group (see `defenderCanJoin`). An empty
 * group takes on nothing. This is the expression `refreshCombatHighlights`
 * held inline in `BoardScene.ts` before §93.
 */
export function eligibleDefenders(state: GameState, attackGroup: Unit[], mode: CombatMode): Unit[] {
  if (attackGroup.length === 0) return [];
  const candidates =
    mode === 'single-defender' ? commonValidTargets(state, attackGroup) : unionValidTargets(state, attackGroup);
  return candidates.filter((u) => defenderCanJoin(state, u, attackGroup, mode));
}

export type AttackGroupRefusalKind =
  | 'notCombatPhase'
  | 'emptyGroup'
  | 'duplicateUnit'
  | 'unknownUnit'
  | 'notActivePlayers'
  | 'navalAttacker'
  | 'alreadyAttacked'
  | 'notEnemy'
  | 'singleDefenderOnly'
  | 'cavalryVsPhalanx'
  | 'defenderUnreachable'
  | 'attackerUnreachable';

export interface AttackGroupRefusal {
  kind: AttackGroupRefusalKind;
  unitId?: string;
}

/**
 * Whether the whole group may attack, before anything is rolled; `null` when
 * it may, else the first rule it breaks (the order is the implementer's, §93
 * plan assumption 12: cheapest and most general first, cavalry-vs-phalanx
 * before reachability so it is named as itself).
 */
export function checkAttackGroup(
  state: GameState,
  attackedThisPhase: readonly string[],
  attackerIds: readonly string[],
  defenderIds: readonly string[],
): AttackGroupRefusal | null {
  if (state.phase !== 'combat') return { kind: 'notCombatPhase' };
  if (attackerIds.length === 0 || defenderIds.length === 0) return { kind: 'emptyGroup' };
  const all = [...attackerIds, ...defenderIds];
  const dup = all.find((id, i) => all.indexOf(id) !== i);
  if (dup !== undefined) return { kind: 'duplicateUnit', unitId: dup };
  const find = (id: string): Unit | undefined => state.units.find((u) => u.id === id && !u.destroyed);
  const missing = all.find((id) => !find(id));
  if (missing !== undefined) return { kind: 'unknownUnit', unitId: missing };
  const attackers = attackerIds.map((id) => find(id)!);
  const defenders = defenderIds.map((id) => find(id)!);
  const active = state.seatOrder[state.activePlayerIndex];

  const notMine = attackers.find((a) => a.owner !== active);
  if (notMine) return { kind: 'notActivePlayers', unitId: notMine.id };
  const ship = attackers.find((a) => unitType(a).domain === 'naval');
  if (ship) return { kind: 'navalAttacker', unitId: ship.id };
  const used = attackers.find((a) => attackedThisPhase.includes(a.id));
  if (used) return { kind: 'alreadyAttacked', unitId: used.id };
  const own = defenders.find((d) => d.owner === active);
  if (own) return { kind: 'notEnemy', unitId: own.id };
  if (state.combatMode === 'single-defender' && defenders.length > 1) {
    return { kind: 'singleDefenderOnly', unitId: defenders[1]!.id };
  }
  for (const d of defenders) {
    if (attackers.some((a) => !cavalryMayAttack(a, d))) return { kind: 'cavalryVsPhalanx', unitId: d.id };
  }
  const unreachable = defenders.find((d) => !defenderCanJoin(state, d, attackers, state.combatMode));
  if (unreachable) return { kind: 'defenderUnreachable', unitId: unreachable.id };
  const stranded = attackers.find((a) => !attackerCanJoin(state, a, defenders, state.combatMode));
  if (stranded) return { kind: 'attackerUnreachable', unitId: stranded.id };
  return null;
}
