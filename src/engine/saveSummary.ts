import { parseSavedGame, type SaveError } from './saveGame';
import type { Phase, PlayerId } from './state';

/** What a slot list shows of a save (§93, B14): fields, not a sentence (the engine returns data). */
export interface SaveSummary {
  turnNumber: number;
  phase: Phase;
  activePlayerId: PlayerId;
  activePlayerName: string;
  playerCount: number;
  savedAt: string;
}

/**
 * Validates a save's text with `parseSavedGame` (migrations included) and
 * summarises it, or returns the validation error. The same three fields
 * `ui/i18n/format.ts`'s `describeSlot` reads (known duplication, §93 plan
 * assumption 11: B19 allows no `src/ui` change).
 */
export function describeSavedGame(text: string): SaveSummary | { error: SaveError } {
  const parsed = parseSavedGame(text);
  if ('error' in parsed) return parsed;
  const { gameState, playerCount, savedAt } = parsed.save;
  const activePlayerId = gameState.seatOrder[gameState.activePlayerIndex]!;
  const active = gameState.players.find((p) => p.id === activePlayerId);
  return {
    turnNumber: gameState.turnNumber,
    phase: gameState.phase,
    activePlayerId,
    activePlayerName: active?.name ?? '',
    playerCount,
    savedAt,
  };
}
