import { describe, expect, it } from 'vitest';
import { defaultArmySelection } from './army';
import { buildSavedGame, SAVE_VERSION } from './saveGame';
import { describeSavedGame } from './saveSummary';
import { createInitialState } from './turnManager';

function text(mutate: (s: ReturnType<typeof createInitialState>) => void = () => {}): string {
  const state = createInitialState([
    { id: 0, name: 'Alpha', edge: 'W', purchasePoints: 0, eliminated: false },
    { id: 1, name: 'Beta', edge: 'E', purchasePoints: 0, eliminated: false },
  ]);
  mutate(state);
  return JSON.stringify(
    buildSavedGame({
      savedAt: '2026-02-03T04:05:06.000Z',
      playerCount: 2,
      playerNames: ['Alpha', 'Beta'],
      edges: ['W', 'E'],
      armySelections: [defaultArmySelection(), defaultArmySelection()],
      combatMode: 'multi-defender',
      seatControls: ['human', 'human'],
      testMode: false,
      gameState: state,
      attackedThisPhase: [],
      rammedThisTurn: [],
    }),
  );
}

describe('describeSavedGame', () => {
  it('names the active player by the seat order, not the index', () => {
    const r = describeSavedGame(text((s) => { s.seatOrder = [1, 0]; s.activePlayerIndex = 0; }));
    expect(r).toMatchObject({ activePlayerId: 1, activePlayerName: 'Beta' });
  });

  it('returns turn, phase and time as saved', () => {
    const r = describeSavedGame(text((s) => { s.turnNumber = 7; s.phase = 'combat'; }));
    expect(r).toEqual({
      turnNumber: 7, phase: 'combat', activePlayerId: 0, activePlayerName: 'Alpha', playerCount: 2,
      savedAt: '2026-02-03T04:05:06.000Z',
    });
  });

  it('returns the validation error as data', () => {
    expect(describeSavedGame('{')).toEqual({ error: { kind: 'invalidJson' } });
    expect(describeSavedGame('{}')).toEqual({ error: { kind: 'notASave' } });
    expect(describeSavedGame(JSON.stringify({ version: 99 }))).toMatchObject({ error: { kind: 'unsupportedVersion' } });
  });

  it('describes a migrated older save', () => {
    const old = JSON.parse(text()) as Record<string, unknown>;
    old.version = 1;
    delete old.seatControls;
    expect(SAVE_VERSION).toBeGreaterThan(1);
    expect(describeSavedGame(JSON.stringify(old))).toMatchObject({ turnNumber: 1, phase: 'movement' });
  });
});
