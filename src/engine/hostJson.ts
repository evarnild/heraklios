import { defaultArmySelection } from './army';
import { MAP_TERRAIN, RIVER_HEXSIDES } from '../data/map';
import type { SessionAction } from './gameSession';
import { HostDeployError, load, newGame, type Host, type HostConfig, type HostStep } from './host';
import { hexDistance } from './hex';
import { parityPayload } from './parity';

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

function pair(key: string): [number, number] {
  const [q, r] = key.split(',').map(Number);
  return [q!, r!];
}

/** `MAP_TERRAIN` and `RIVER_HEXSIDES` are a Map and a Set, so not JSON: flatten them. */
function flattenBoard(): BoardJson {
  const hexes: BoardHex[] = [];
  for (const [key, terrain] of MAP_TERRAIN) {
    const [q, r] = pair(key);
    hexes.push({ q, r, terrain });
  }
  const rivers: BoardRiver[] = [];
  for (const edge of RIVER_HEXSIDES) {
    const [a, b] = edge.split('|') as [string, string];
    const [aq, ar] = pair(a);
    const [bq, br] = pair(b);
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

/**
 * `readStamp` is injected so a test can supply one; the bundle's entry passes
 * a reader of the `STAMP_GLOBAL` global.
 */
export function createHostJson(readStamp: () => StampJson | undefined = readGlobalStamp): HostJson {
  let host: Host | null = null;
  // Bumped by every game change; the id of the listing that is current.
  let revision = 0;
  let listing: LegalListing | null = null;

  const replace = (next: Host): string => {
    host = next;
    revision += 1;
    listing = null;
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
        revision += 1;
        listing = null;
        return JSON.stringify({ ok: true, step });
      }),
    question: () => guarded(() => JSON.stringify(current().question())),
    state: () => guarded(() => JSON.stringify(current().state())),
    save: () => guarded(() => JSON.stringify(current().save())),
    board: () => JSON.stringify(flattenBoard()),
    defaultConfig: () => JSON.stringify(defaultHostConfig()),
    distance: (aq, ar, bq, br) => JSON.stringify(hexDistance({ q: aq, r: ar }, { q: bq, r: br })),
    stamp: () => JSON.stringify(readStamp() ?? NOT_BUNDLED),
    parity: (seed, turnCap) => parityPayload(seed, turnCap),
  };
}

function readGlobalStamp(): StampJson | undefined {
  return (globalThis as Record<string, unknown>)[STAMP_GLOBAL] as StampJson | undefined;
}
