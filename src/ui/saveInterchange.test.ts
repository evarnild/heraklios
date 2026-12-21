import { describe, expect, it } from 'vitest';
import { load, newGame, type HostConfig } from '../engine/host';
import { createHostJson } from '../engine/hostJson';
import { setupConfig } from '../engine/hostSetup';
import { parseSavedGame } from '../engine/saveGame';
import { unitType, type GameState } from '../engine/state';
import { session, resetSession } from './session';
import { applySavedGame, captureCurrentGame } from './saveStorage';

/** B16, AC6: a save made by the web game's capture path loads in the shell's facade, and the reverse. */
describe('save interchange between the web game and the host facade', () => {
  const config: HostConfig = setupConfig(2, 3);
  config.players.forEach((p, i) => (p.name = `P${i}`));

  it('web -> shell: a capture with an attacker in attackedThisPhase loads and offers no attack from it', () => {
    const host = newGame(config, 3);
    const state = host.state();
    state.phase = 'combat';
    const active = state.seatOrder[state.activePlayerIndex]!;
    // Put one of the active player's units next to an enemy so an attack is listable.
    const mine = state.units.find((u) => u.owner === active && !u.destroyed && unitType(u).domain === 'land')!;
    const enemy = state.units.find((u) => u.owner !== active && !u.destroyed && unitType(u).domain === 'land')!;
    enemy.position = { q: mine.position.q + 1, r: mine.position.r };

    resetSession(2);
    session.gameState = state;
    session.combatMode = state.combatMode;
    const capture = captureCurrentGame({ attackedThisPhase: [mine.id], rammedThisTurn: [] });
    const text = JSON.stringify(capture);

    const attacksFrom = (saved: string): string[][] => {
      const facade = createHostJson();
      expect(JSON.parse(facade.load(saved, 3))).toEqual({ ok: true });
      expect(JSON.parse(facade.state()) as GameState).toEqual(capture.gameState);
      const listing = JSON.parse(facade.legal()) as { actions: { kind: string; attackerIds?: string[] }[] };
      return listing.actions.filter((a) => a.kind === 'landAttack').map((a) => a.attackerIds!);
    };
    // Without the bookkeeping the unit may attack; with it, it may not.
    const fresh = JSON.stringify(captureCurrentGame({ attackedThisPhase: [], rammedThisTurn: [] }));
    expect(attacksFrom(fresh).some((ids) => ids.includes(mine.id))).toBe(true);
    expect(attacksFrom(text).some((ids) => ids.includes(mine.id))).toBe(false);
  });

  it('shell -> web: facade.save() is a SavedGame and applySavedGame restores it', () => {
    const facade = createHostJson();
    facade.newGame(JSON.stringify(config), 4);
    const text = facade.save();
    const parsed = parseSavedGame(text);
    expect('save' in parsed).toBe(true);
    if (!('save' in parsed)) return;
    resetSession(2);
    const bookkeeping = applySavedGame(parsed.save);
    expect(session.gameState).toEqual(parsed.save.gameState);
    expect([...bookkeeping.attackedThisPhase]).toEqual(parsed.save.attackedThisPhase);
    expect(load(text, 1).state()).toEqual(parsed.save.gameState);
  });
});
