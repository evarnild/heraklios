import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { describe, expect, it } from 'vitest';
import { UNIT_TYPES, type UnitType } from '../../data/units';
import { PLAYER_COLOR_NAMES } from '../hexRender';
import {
  COUNTER_FONT_SIZE,
  COUNTER_HEIGHT,
  COUNTER_WIDTH,
  DIGIT_OUTLINE_WIDTH,
  borderRect,
  counterTexturePixels,
  counterTexts,
  counterValues,
  topRowText,
  vectorCounterSpec,
  vectorTextureKey,
} from './counterLayout';
import { COUNTER_COLORS, PRINT_METRICS, SILHOUETTE_PATHS, STROKE_PATHS, TRACE_SCORES } from './silhouettes';

const type = (id: string): UnitType => UNIT_TYPES.find((u) => u.id === id)!;

describe('the values on a counter (B5, AC1)', () => {
  it('shows a land unit as attack (ranged) range over defence movement, from units.ts', () => {
    for (const u of UNIT_TYPES.filter((x) => x.domain === 'land')) {
      expect(counterValues(u), u.id).toEqual({
        attack: String(u.attack),
        ranged: `(${u.rangedAttack})`,
        range: String(u.range),
        defense: String(u.defense),
        movement: String(u.movement),
      });
      expect(topRowText(u), u.id).toBe(`${u.attack} (${u.rangedAttack}) ${u.range}`);
    }
  });

  it('shows the print\'s examples: archers 0 (2) 2 over 1 3, fantassins 2 (0) 0', () => {
    expect(topRowText(type('archers'))).toBe('0 (2) 2');
    expect(topRowText(type('fantassins'))).toBe('2 (0) 0');
    expect(counterValues(type('archers'))).toMatchObject({ defense: '1', movement: '3' });
  });

  it('shows a ship as attack and range only: no parenthesised ranged attack, even for a trireme', () => {
    for (const u of UNIT_TYPES.filter((x) => x.domain === 'naval')) {
      expect(counterValues(u).ranged, u.id).toBeNull();
      expect(topRowText(u), u.id).toBe(`${u.attack} ${u.range}`);
    }
    expect(topRowText(type('triremes'))).toBe('20 2');
    expect(topRowText(type('quintiremes'))).toBe('25 2');
    expect(topRowText(type('galeres'))).toBe('10 0');
    expect(counterTexts(type('triremes')).map((t) => t.text)).toEqual(['20', '2', '20', '6']);
  });

  it('puts the values where the print does, left, centre and right', () => {
    const texts = counterTexts(type('archers'));
    expect(texts.map((t) => t.text)).toEqual(['0', '(2)', '2', '1', '3']);
    expect(texts.map((t) => t.align)).toEqual(['left', 'center', 'right', 'left', 'right']);
    const [attack, , range, defense, movement] = texts;
    expect(attack!.y).toBe(range!.y);
    expect(defense!.y).toBe(movement!.y);
    expect(defense!.y).toBeGreaterThan(attack!.y);
    expect(attack!.x).toBeLessThan(COUNTER_WIDTH / 2);
    expect(range!.x).toBeGreaterThan(COUNTER_WIDTH / 2);
    expect(attack!.x).toBeCloseTo(PRINT_METRICS.marginLeft);
    expect(range!.x).toBeCloseTo(COUNTER_WIDTH - PRINT_METRICS.marginRight);
  });

  it('follows a stat change in units.ts', () => {
    const changed: UnitType = { ...type('archers'), attack: 7, rangedAttack: 5, range: 4, defense: 6, movement: 9 };
    expect(counterTexts(changed).map((t) => t.text)).toEqual(['7', '(5)', '4', '6', '9']);
    const ship: UnitType = { ...type('triremes'), attack: 31, rangedAttack: 8, range: 3, defense: 32, movement: 7 };
    expect(counterTexts(ship).map((t) => t.text)).toEqual(['31', '3', '32', '7']);
  });

  it('does not swap defence and movement, or read range for the ranged attack', () => {
    const odd: UnitType = { ...type('fantassins'), attack: 1, rangedAttack: 2, range: 3, defense: 4, movement: 5 };
    const v = counterValues(odd);
    expect([v.attack, v.ranged, v.range, v.defense, v.movement]).toEqual(['1', '(2)', '3', '4', '5']);
  });
});

describe('the larger digits (§136)', () => {
  it('are 1.2 times the print\'s height, on the print\'s row centres', () => {
    expect(COUNTER_FONT_SIZE).toBeCloseTo((1.2 * PRINT_METRICS.digitHeight) / 0.716);
    expect(counterTexts(type('archers'))[0]!.y).toBeCloseTo(PRINT_METRICS.topCentreY + 0.6 * PRINT_METRICS.digitHeight);
    expect(counterTexts(type('archers'))[3]!.y).toBeCloseTo(PRINT_METRICS.bottomCentreY + 0.6 * PRINT_METRICS.digitHeight);
  });
  it('keep every value of the 14 types, outline included, inside the border and off its neighbours', () => {
    // Arial Black's glyph table, in units of 2048: advances, top, and the reach of round digits and parentheses below the baseline.
    const em = (units: number): number => (units / 2048) * COUNTER_FONT_SIZE;
    const [half, inner] = [DIGIT_OUTLINE_WIDTH / 2, PRINT_METRICS.borderWidth];
    for (const u of UNIT_TYPES) {
      let last = { right: 0, y: 0 };
      for (const t of counterTexts(u)) {
        const width = [...t.text].reduce((w, c) => w + em('()'.includes(c) ? 797 : 1366), 0);
        const left = t.x - { left: 0, center: width / 2, right: width }[t.align] - half;
        const right = left + width + 2 * half;
        expect(left, u.id).toBeGreaterThanOrEqual(inner);
        expect(right, u.id).toBeLessThanOrEqual(COUNTER_WIDTH - inner);
        expect(t.y - em(1491) - half, u.id).toBeGreaterThanOrEqual(inner);
        expect(t.y + em(t.text.startsWith('(') ? 431 : 25) + half, u.id).toBeLessThanOrEqual(COUNTER_HEIGHT - inner);
        if (last.y === t.y) expect(left - last.right, u.id).toBeGreaterThanOrEqual(11);
        last = { right, y: t.y };
      }
    }
  });
});

describe('the counter as a whole (B4, B6, AC2, AC3)', () => {
  const players = PLAYER_COLOR_NAMES.map((_, i) => i);

  it('has a spec for each of the 14 types and 4 players, with the same size, centred, border inside', () => {
    let count = 0;
    for (const u of UNIT_TYPES) {
      for (const p of players) {
        const s = vectorCounterSpec(p, u.id);
        expect(s, `${u.id}/${p}`).not.toBeNull();
        count++;
        expect(s!.width).toBe(COUNTER_WIDTH);
        expect(s!.height).toBe(COUNTER_HEIGHT);
        expect(s!.centre).toEqual({ x: COUNTER_WIDTH / 2, y: COUNTER_HEIGHT / 2 });
        const b = s!.border;
        expect(b.x - s!.borderWidth / 2).toBeGreaterThanOrEqual(0);
        expect(b.y - s!.borderWidth / 2).toBeGreaterThanOrEqual(0);
        expect(b.x + b.width + s!.borderWidth / 2).toBeLessThanOrEqual(COUNTER_WIDTH + 1e-9);
        expect(b.y + b.height + s!.borderWidth / 2).toBeLessThanOrEqual(COUNTER_HEIGHT + 1e-9);
        for (const t of s!.texts) {
          expect(t.x).toBeGreaterThan(0);
          expect(t.x).toBeLessThan(COUNTER_WIDTH);
          expect(t.y).toBeGreaterThan(0);
          expect(t.y).toBeLessThan(COUNTER_HEIGHT);
        }
      }
    }
    expect(count).toBe(56);
  });

  it('keeps its proportions from the print (taller than wide, a little)', () => {
    expect(COUNTER_HEIGHT / COUNTER_WIDTH).toBeGreaterThan(1);
    expect(COUNTER_HEIGHT / COUNTER_WIDTH).toBeLessThan(1.1);
    expect(borderRect().width).toBeLessThan(COUNTER_WIDTH);
  });

  it('has a traced silhouette for every type and printed colours for every player', () => {
    for (const u of UNIT_TYPES) expect(SILHOUETTE_PATHS[u.id]?.startsWith('M'), u.id).toBe(true);
    expect(Object.keys(SILHOUETTE_PATHS)).toHaveLength(UNIT_TYPES.length);
    expect(COUNTER_COLORS).toHaveLength(4);
    for (const c of COUNTER_COLORS) {
      for (const v of [c.background, c.ink, c.text, c.border]) expect(v).toMatch(/^#[0-9a-f]{6}$/);
    }
    expect(new Set(COUNTER_COLORS.map((c) => c.background)).size).toBe(4);
  });

  it('is null for an unknown type or player, so the caller falls back', () => {
    expect(vectorCounterSpec(0, 'no-such-unit')).toBeNull();
    expect(vectorCounterSpec(9, 'archers')).toBeNull();
    expect(vectorCounterSpec(-1, 'archers')).toBeNull();
  });

  it('keys a texture by player colour and type', () => {
    expect(vectorTextureKey(0, 'archers')).toBe('counter-vector-yellow-archers');
    expect(vectorTextureKey(2, 'galeres')).toBe('counter-vector-blue-galeres');
    expect(vectorCounterSpec(3, 'phalanges')!.key).toBe('counter-vector-green-phalanges');
  });

  it('makes the texture big enough that the camera only downsamples it (B7)', () => {
    const size = counterTexturePixels(35.2, 2.5, 2);
    expect(size.width).toBe(176);
    expect(size.height).toBe(Math.round(176 * (COUNTER_HEIGHT / COUNTER_WIDTH)));
  });
});

describe('the tracing report (AC8, T4)', () => {
  it('has a score for each of the 14 types, each at least 0.90 against the plain averaged scan (owner decision "108 b")', () => {
    expect(Object.keys(TRACE_SCORES).sort()).toEqual(UNIT_TYPES.map((u) => u.id).sort());
    for (const u of UNIT_TYPES) {
      expect(TRACE_SCORES[u.id], u.id).toBeGreaterThanOrEqual(0.9);
      expect(TRACE_SCORES[u.id], u.id).toBeLessThanOrEqual(1);
    }
  });

  it('is the same report the tool committed (docs/counter-trace/report.json)', () => {
    const report = JSON.parse(readFileSync('docs/counter-trace/report.json', 'utf8')) as {
      types: Record<string, { score: number }>;
      crops: { total: number; whole: number };
    };
    for (const u of UNIT_TYPES) expect(report.types[u.id]?.score, u.id).toBe(TRACE_SCORES[u.id]);
    expect(report.crops.whole).toBe(report.crops.total);
  });
});

/** sha256 of each unchanged type's path at `7738eea` (§114 AC5, B5): the stroke pass must not move them. */
const UNCHANGED_HASHES: Record<string, string> = {
  fantassins: '08fecbdc2d104114d20d2bdc86e3199edae8404bde3614d0b4f97c9fb1e92340',
  'fantassins-lourds': '9c2bc6621b2a86cb24001b97cba6ca946e3696f3e44b56d863a8c8371bf79309',
  phalanges: '2360be9a447094704e4ccc9383f4becb45a9ebab3dcfa7a4bf94ac340c0cde9e',
  'cavalerie-lourde': '83ec9a3b960550d6f71feb31fbc55f2a631ba085aafb949db6835d7e5bcbc73f',
  'chars-legers': '444326ee813d7930271a370bdb57a7038f603dfce08666151ab14e146b054aae',
  'chars-lourds': '59850f89311e9ca8c43f29df89bba7829e3f5911d684f7573113a780eae72e55',
};

describe('the stroke record (§114 B2, B5, T8)', () => {
  it('has an entry for each of the 14 types', () => {
    expect(Object.keys(STROKE_PATHS).sort()).toEqual(UNIT_TYPES.map((u) => u.id).sort());
  });

  it('leaves the six unchanged types byte-identical and stroke-free', () => {
    for (const [id, hash] of Object.entries(UNCHANGED_HASHES)) {
      expect(createHash('sha256').update(SILHOUETTE_PATHS[id] ?? '').digest('hex'), id).toBe(hash);
      expect(STROKE_PATHS[id], id).toEqual([]);
    }
  });
});

/** The fill scores at `7738eea` (§114 AC6, decision 1a): no fill changed, so none moves. */
const BASELINE_SCORES: Record<string, number> = {
  archers: 0.9501, fantassins: 0.9715, 'fantassins-archers': 0.9644, 'fantassins-lourds': 0.962, phalanges: 0.9268,
  'cavalerie-legere': 0.9587, 'cavalerie-lourde': 0.9335, elephants: 0.9784, 'chars-legers': 0.9655, 'chars-lourds': 0.9684,
  galeres: 0.9546, biremes: 0.9457, triremes: 0.9425, quintiremes: 0.9277,
};
const EIGHT = ['archers', 'fantassins-archers', 'cavalerie-legere', 'elephants', 'galeres', 'biremes', 'triremes', 'quintiremes'];
const SHIPS = ['galeres', 'biremes', 'triremes', 'quintiremes'];

interface ReportDetail { name: string; kind: string; present: number; closed?: boolean; banks?: number; oars?: number }
interface DetailRow { name: string; kind: string; banks?: number }

describe('the details of the eight types (§114 AC1 to AC4, AC6)', () => {
  const report = JSON.parse(readFileSync('docs/counter-trace/report.json', 'utf8')) as {
    params: { presentMin: number; presentMinOars: number; maxStroke: number };
    types: Record<string, { details?: ReportDetail[] }>;
  };
  const table = async (): Promise<Record<string, DetailRow[]>> => {
    const mod = (await import(pathToFileURL(resolve('tools/counter-trace/details.mjs')).href)) as { DETAILS: Record<string, DetailRow[]> };
    return mod.DETAILS;
  };

  it('draws strokes for the eight types and for no other', () => {
    for (const id of EIGHT) expect(STROKE_PATHS[id]?.length, id).toBeGreaterThan(0);
  });

  it('hands each counter spec its type\'s strokes (B2), none for the other six', () => {
    for (const u of UNIT_TYPES) {
      const spec = vectorCounterSpec(0, u.id);
      expect(spec?.strokes, u.id).toEqual(STROKE_PATHS[u.id] ?? []);
      if (!EIGHT.includes(u.id)) expect(spec?.strokes, u.id).toEqual([]);
    }
  });

  it('is the strokes the tool reported (a sha256 of each type\'s STROKE_PATHS in report.json)', () => {
    const rep = JSON.parse(readFileSync('docs/counter-trace/report.json', 'utf8')) as { types: Record<string, { strokesSha256?: string }> };
    for (const u of UNIT_TYPES) {
      const hash = createHash('sha256').update(JSON.stringify(STROKE_PATHS[u.id] ?? [])).digest('hex');
      expect(rep.types[u.id]?.strokesSha256, u.id).toBe(hash);
    }
  });

  it('keeps every width at 0 (a filled shape) or within the thin-line bound', () => {
    for (const id of EIGHT) {
      for (const s of STROKE_PATHS[id] ?? []) {
        expect(s.width, id).toBeGreaterThanOrEqual(0);
        expect(s.width, id).toBeLessThanOrEqual(report.params.maxStroke);
      }
    }
  });

  it('has every detail of the table in the report, present at or above its threshold', async () => {
    const rows = await table();
    for (const id of EIGHT) {
      const reported = report.types[id]?.details ?? [];
      expect(reported.map((d) => d.name), id).toEqual((rows[id] ?? []).map((d) => d.name));
      for (const d of reported) {
        const floor = d.kind === 'oars' ? report.params.presentMinOars : report.params.presentMin;
        expect(d.present, `${id} ${d.name}`).toBeGreaterThanOrEqual(floor);
      }
    }
  });

  it('closes the elephant tusk and each hull as one closed path', () => {
    for (const id of ['elephants', ...SHIPS]) {
      const closed = (report.types[id]?.details ?? []).filter((d) => d.kind === 'hull' || d.kind === 'outline');
      expect(closed.length, id).toBe(1);
      expect(closed[0]?.closed, id).toBe(true);
      const outline = STROKE_PATHS[id]?.[0];
      expect(outline?.path.match(/M/g)?.length, id).toBe(1);
      expect(outline?.path.endsWith('Z'), id).toBe(true);
    }
  });

  it('counts each ship\'s oar banks as the table says, the trireme three; oars are reported, not pinned', async () => {
    const rows = await table();
    for (const id of SHIPS) {
      const oars = (report.types[id]?.details ?? []).find((d) => d.kind === 'oars');
      expect(oars?.banks, id).toBe(rows[id]?.find((d) => d.kind === 'oars')?.banks);
      expect(STROKE_PATHS[id]?.length, id).toBe(1 + (oars?.oars ?? -1));
    }
    expect((report.types['triremes']?.details ?? []).find((d) => d.kind === 'oars')?.banks).toBe(3);
  });

  it('leaves the 14 fill scores where they were', () => {
    for (const [id, score] of Object.entries(BASELINE_SCORES)) expect(TRACE_SCORES[id], id).toBe(score);
  });
});
