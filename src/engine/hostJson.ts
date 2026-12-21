import { defaultArmySelection } from './army';
import { MAP_TERRAIN, RIVER_HEXSIDES } from '../data/map';
import type { SessionAction } from './gameSession';
import { HostDeployError, load, newGame, type Host, type HostConfig, type HostStep } from './host';
import { hexDistance, parseHexKey } from './hex';
import { parityPayload } from './parity';
import { checkAttackGroup, eligibleDefenders } from './combatGroup';
import { setupConfig } from './hostSetup';
import { describeSavedGame } from './saveSummary';
import { livingUnitById, type GameState, type Unit } from './state';

/**
 * A string facade over `host.ts` for a front end that talks to the engine in
 * JSON text only (§85, B10): the Unity shell, through a bundle in V8. It holds
 * no rule. Every argument is a string or a number and every result is a JSON
 * string (`parity` resolves to one), so a host in another language never
 * builds script source from data.
 *
 * Actions are handed out by LISTING and handed back by INDEX (B9). `legal()`
 * returns the actions, a one-line `descriptions[i]` for each (the action's JSON
 * text, which the front end compares opaquely and never re-serialises) and a
 * `listingId`. `applyLegal(listingId, index)` applies the cached action itself,
 * so the front end never writes an `Action` back (§70 finding 8: re-serialising
 * wrote `facing: 0` into every `navalMove`). A listing is current until the
 * next successful apply, `newGame` or `load`; any other `listingId` is a stale
 * click and is refused without touching the game.
 *
 * Errors, `HostDeployError` included, come back as `{ ok: false, error:
 * { message, kind? } }`, never as an exception across the boundary. One facade
 * holds one game; `newGame`/`load` replace it, and a refused one leaves the
 * previous game as it was.
 */

/** The global the bundle step defines; `stamp()` reads it (B6). */
export const STAMP_GLOBAL = '__HERAKLIOS_STAMP__';

export interface HostError {
  message: string;
  kind?: string;
  /** The unit a refused land-attack group names (§93), as data so a front end never parses `message`. */
  unitId?: string;
}

export interface LegalListing {
  listingId: number;
  actions: SessionAction[];
  descriptions: string[];
}

export interface BoardHex {
  q: number;
  r: number;
  terrain: string;
}

export interface BoardRiver {
  aq: number;
  ar: number;
  bq: number;
  br: number;
}

export interface BoardJson {
  hexes: BoardHex[];
  rivers: BoardRiver[];
}

/** What the bundle step stamps (§85, B6); `scripts/unity-stamp-lib.mjs` builds it. */
export interface StampJson {
  engineCommit: string;
  dirty: boolean;
  sourceHash: string;
  protocolHash: string;
}

/** What `newGame`, `load` and `applyLegal` return: `ok`, with the step for an apply, or the error.
 * (A flat shape, not a union, so the generated C# DTO is one plain class.) */
export interface ReplyJson {
  ok: boolean;
  step?: HostStep;
  error?: HostError;
}

/** What `attackTargets` returns (§93, B6): the enemies a group may take on, or the error. */
export interface AttackTargetsJson {
  ok: boolean;
  defenderIds?: string[];
  error?: HostError;
}

/** What `describeSave` returns (§93, B14): the fields a slot list shows, or the validation error.
 * `phase` is 'movement' or 'combat'; `kind` of the error is the `SaveError` kind. */
export interface SaveSummaryJson {
  ok: boolean;
  turnNumber?: number;
  phase?: string;
  activePlayerId?: number;
  activePlayerName?: string;
  playerCount?: number;
  savedAt?: string;
  error?: HostError;
}

export interface HostJson {
  newGame(configJson: string, seed: number): string;
  load(savedJson: string, seed: number): string;
  legal(): string;
  applyLegal(listingId: number, index: number): string;
  question(): string;
  state(): string;
  save(): string;
  board(): string;
  defaultConfig(): string;
  /** A 2-4 seat `HostConfig` (default armies, seeded edges, empty names) for the Unity shell's setup panel (§93, B2). */
  setupConfig(playerCount: number, seed: number): string;
  /** The ids of the enemies a group of attackers may take on in this game's combat mode (§93, B6). Never changes the listing. */
  attackTargets(attackerIdsJson: string): string;
  /** A land attack by a whole group, checked by the engine first; a refused group changes nothing and rolls nothing (§93, B6). */
  applyLandAttack(attackerIdsJson: string, defenderIdsJson: string): string;
  /** Validates a save's text and returns its turn, phase and active player (§93, B14). Touches no game. */
  describeSave(savedJson: string): string;
  /** `hexDistance` as a JSON number, so a front end's scripted choices (the demo) use the engine's geometry, not a copy. */
  distance(aq: number, ar: number, bq: number, br: number): string;
  stamp(): string;
  parity(seed: number, turnCap: number): Promise<string>;
}

/** Without a stamp global the engine is running unbundled (tests): say so, never invent a commit. */
const NOT_BUNDLED: StampJson = {
  engineCommit: 'not bundled',
  dirty: false,
  sourceHash: '',
  protocolHash: '',
};

function failure(e: unknown): string {
  const error: HostError = { message: e instanceof Error ? e.message : String(e) };
  if (e instanceof HostDeployError) error.kind = e.deployError.kind;
  return JSON.stringify({ ok: false, error });
}

function refuse(message: string): string {
  return JSON.stringify({ ok: false, error: { message } });
}

/** `MAP_TERRAIN` and `RIVER_HEXSIDES` are a Map and a Set, so not JSON: flatten them. */
function flattenBoard(): BoardJson {
  const hexes: BoardHex[] = [];
  for (const [key, terrain] of MAP_TERRAIN) {
    const { q, r } = parseHexKey(key);
    hexes.push({ q, r, terrain });
  }
  const rivers: BoardRiver[] = [];
  for (const edge of RIVER_HEXSIDES) {
    const [a, b] = edge.split('|') as [string, string];
    const { q: aq, r: ar } = parseHexKey(a);
    const { q: bq, r: br } = parseHexKey(b);
    rivers.push({ aq, ar, bq, br });
  }
  return { hexes, rivers };
}

/** The web game's two-player setup (`ui/session.ts`: edges W and E), each with the ready-made army. */
function defaultHostConfig(): HostConfig {
  return {
    players: [
      { name: 'Red', edge: 'W', army: defaultArmySelection() },
      { name: 'White', edge: 'E', army: defaultArmySelection() },
    ],
  };
}

/** A JSON array of unit ids; anything else is an error (as data, through `guarded`). */
function parseIds(json: string, what: string): string[] {
  const value: unknown = JSON.parse(json);
  if (!Array.isArray(value) || !value.every((v) => typeof v === 'string')) {
    throw new Error(`${what}: expected a JSON array of unit ids`);
  }
  return value as string[];
}

/** The living units with these ids; an id with none is an error (as data, through `guarded`). */
function requireLivingUnits(state: GameState, ids: string[], what: string): Unit[] {
  return ids.map((id) => {
    const unit = livingUnitById(state, id);
    if (!unit) throw new Error(`${what}: no living unit ${id}`);
    return unit;
  });
}

function attackTargetsText(h: Host, attackerIdsJson: string): string {
  const state = h.state();
  const group = requireLivingUnits(state, parseIds(attackerIdsJson, 'attackTargets'), 'attackTargets');
  const defenderIds = eligibleDefenders(state, group, state.combatMode).map((u) => u.id);
  return JSON.stringify({ ok: true, defenderIds });
}

/** Checks the whole group BEFORE `apply`, which rolls the die as soon as the ids are living (B6). */
function landAttackText(h: Host, attackerIdsJson: string, defenderIdsJson: string): { text: string; applied: boolean } {
  const attackerIds = parseIds(attackerIdsJson, 'applyLandAttack attackers');
  const defenderIds = parseIds(defenderIdsJson, 'applyLandAttack defenders');
  const refusal = checkAttackGroup(h.state(), h.context().attackedThisPhase, attackerIds, defenderIds);
  if (refusal) {
    const detail = refusal.unitId === undefined ? '' : ` ${refusal.unitId}`;
    const error: HostError = { message: `landAttack refused: ${refusal.kind}${detail}`, kind: refusal.kind };
    if (refusal.unitId !== undefined) error.unitId = refusal.unitId;
    return { text: JSON.stringify({ ok: false, error }), applied: false };
  }
  const step = h.apply({ kind: 'landAttack', attackerIds, defenderIds });
  return { text: JSON.stringify({ ok: true, step }), applied: true };
}

function describeSaveText(savedJson: string): string {
  const summary = describeSavedGame(savedJson);
  if ('error' in summary) {
    const error: HostError = { message: `save refused: ${summary.error.kind}`, kind: summary.error.kind };
    return JSON.stringify({ ok: false, error });
  }
  return JSON.stringify({ ok: true, ...summary });
}

/**
 * `readStamp` is injected so a test can supply one; the bundle's entry passes
 * a reader of the `STAMP_GLOBAL` global.
 */
export function createHostJson(readStamp: () => StampJson | undefined = readGlobalStamp): HostJson {
  let host: Host | null = null;
  // Bumped by every game change; the id of the listing that is current.
  let revision = 0;
  let listing: LegalListing | null = null;

  // The game changed: a new revision, and the listing is stale.
  const changed = (): void => {
    revision += 1;
    listing = null;
  };
  const replace = (next: Host): string => {
    host = next;
    changed();
    return JSON.stringify({ ok: true });
  };
  const current = (): Host => {
    if (!host) throw new Error('no game: call newGame or load first');
    return host;
  };
  const guarded = (fn: () => string): string => {
    try {
      return fn();
    } catch (e) {
      return failure(e);
    }
  };

  return {
    newGame: (configJson, seed) =>
      guarded(() => replace(newGame(JSON.parse(configJson) as HostConfig, seed))),
    load: (savedJson, seed) => guarded(() => replace(load(savedJson, seed))),
    legal: () =>
      guarded(() => {
        const h = current();
        if (!listing) {
          const actions = h.legalActions();
          listing = { listingId: revision, actions, descriptions: actions.map((a) => JSON.stringify(a)) };
        }
        return JSON.stringify(listing);
      }),
    applyLegal: (listingId, index) =>
      guarded(() => {
        const h = current();
        if (!listing || listingId !== listing.listingId || listingId !== revision) {
          return refuse('stale listing: the game changed since legal() was called');
        }
        if (!Number.isInteger(index) || index < 0 || index >= listing.actions.length) {
          return refuse(`no action at index ${String(index)} (listing has ${listing.actions.length})`);
        }
        const step = h.apply(listing.actions[index]!);
        changed();
        return JSON.stringify({ ok: true, step });
      }),
    attackTargets: (attackerIdsJson) => guarded(() => attackTargetsText(current(), attackerIdsJson)),
    applyLandAttack: (attackerIdsJson, defenderIdsJson) =>
      guarded(() => {
        const result = landAttackText(current(), attackerIdsJson, defenderIdsJson);
        if (result.applied) changed();
        return result.text;
      }),
    describeSave: (savedJson) => guarded(() => describeSaveText(savedJson)),
    question: () => guarded(() => JSON.stringify(current().question())),
    state: () => guarded(() => JSON.stringify(current().state())),
    save: () => guarded(() => JSON.stringify(current().save())),
    board: () => JSON.stringify(flattenBoard()),
    defaultConfig: () => JSON.stringify(defaultHostConfig()),
    setupConfig: (playerCount, seed) => guarded(() => JSON.stringify(setupConfig(playerCount, seed))),
    distance: (aq, ar, bq, br) => JSON.stringify(hexDistance({ q: aq, r: ar }, { q: bq, r: br })),
    stamp: () => JSON.stringify(readStamp() ?? NOT_BUNDLED),
    parity: (seed, turnCap) => parityPayload(seed, turnCap),
  };
}

function readGlobalStamp(): StampJson | undefined {
  return (globalThis as Record<string, unknown>)[STAMP_GLOBAL] as StampJson | undefined;
}
