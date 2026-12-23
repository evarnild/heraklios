// The sums, comparisons and text of `npm run coverage` (§132 B1-B3, B5-B7;
// AC1-AC4). Everything here runs on made-up summaries: no test is measured.
import { describe, expect, it } from 'vitest';
import { AREAS, areaRows, compare, DROP_TENTHS, formatReport, leastRun, parseHistory, withEntry } from './coverage-lib.mjs';

const ROOT = '/work/repo';
const WIN = 'C:\\work\\repo';
const count = (covered, total) => ({ total, covered, skipped: 0, pct: total ? (covered / total) * 100 : 100 });
const file = (covered, total, branches = [0, 0]) => ({ lines: count(covered, total), branches: count(...branches) });
/** A summary as vitest's json-summary writes it: absolute paths plus `total`. */
const summary = (files, root = ROOT) => ({
  total: file(1, 2),
  ...Object.fromEntries(Object.entries(files).map(([p, f]) => [root.includes('\\') ? `${root}\\${p.replaceAll('/', '\\')}` : `${root}/${p}`, f])),
});
const row = (rows, area) => rows.find((r) => r.area === area);
const rowsOf = (files, root = ROOT) => areaRows(summary(files, root), root);

describe('areaRows (B1, B2)', () => {
  it('lists the areas in printing order, the watched ones first and marked', () => {
    const rows = rowsOf({});
    expect(rows.map((r) => r.area)).toEqual(['src/engine', 'src/data', 'server', 'src/ui', 'src/map-editor', 'src/scenes', 'scripts', 'tools']);
    expect(rows.filter((r) => r.watched).map((r) => r.area)).toEqual(['src/engine', 'src/data', 'server']);
    expect(AREAS).toHaveLength(8);
  });

  it('takes covered lines over all lines, not the mean of the files', () => {
    const rows = rowsOf({ 'src/engine/small.ts': file(10, 10, [1, 1]), 'src/engine/big.ts': file(0, 90, [0, 9]) });
    expect(row(rows, 'src/engine')).toMatchObject({ files: 2, lines: { covered: 10, total: 100, pct: 10 }, branches: { covered: 1, total: 10, pct: 10 } });
  });

  it('rounds to one decimal', () => {
    expect(row(rowsOf({ 'server/a.ts': file(2, 3) }), 'server').lines.pct).toBe(66.7);
  });

  it('has no figure, not 0 or 100, for an area with nothing to count', () => {
    const rows = rowsOf({ 'src/ui/types.ts': file(0, 0) });
    expect(row(rows, 'src/ui')).toMatchObject({ files: 1, lines: { pct: null }, branches: { pct: null } });
    expect(row(rows, 'tools').lines.pct).toBeNull();
  });

  it('puts a file in the same area under a Windows and a POSIX root', () => {
    for (const root of [ROOT, WIN]) {
      const rows = rowsOf({ 'src/map-editor/camera.ts': file(1, 4), 'scripts/push-branch.mjs': file(3, 4) }, root);
      expect(row(rows, 'src/map-editor').files).toBe(1);
      expect(row(rows, 'scripts').files).toBe(1);
      expect(row(rows, 'other')).toBeUndefined();
    }
  });

  it('ignores the case of a Windows drive letter', () => {
    const rows = areaRows(summary({ 'server/a.ts': file(1, 1) }, WIN), 'c:\\work\\repo');
    expect(row(rows, 'server').files).toBe(1);
  });

  it('shows a source file outside the areas in `other`, only when there is one', () => {
    const rows = rowsOf({ 'src/main.ts': file(0, 5) });
    expect(rows.at(-1)).toMatchObject({ area: 'other', watched: false, files: 1, lines: { pct: 0 } });
    expect(row(rowsOf({ 'src/ui/a.ts': file(0, 5) }), 'other')).toBeUndefined();
  });

  it('does not take a folder that only starts like an area', () => {
    const rows = rowsOf({ 'src/engine-old/a.ts': file(0, 5) });
    expect(row(rows, 'src/engine').files).toBe(0);
    expect(row(rows, 'other').files).toBe(1);
  });
});

describe('leastRun (B3)', () => {
  it('orders the watched files by lines not run, ties in path order, at most five', () => {
    const list = leastRun(
      summary({
        'src/engine/c.ts': file(0, 7),
        'src/data/b.ts': file(3, 10),
        'server/a.ts': file(3, 10),
        'src/engine/d.ts': file(0, 9),
        'src/engine/e.ts': file(0, 2),
        'src/engine/f.ts': file(0, 1),
      }),
      ROOT,
    );
    expect(list.map((f) => [f.path, f.missed])).toEqual([
      ['src/engine/d.ts', 9],
      ['server/a.ts', 7],
      ['src/data/b.ts', 7],
      ['src/engine/c.ts', 7],
      ['src/engine/e.ts', 2],
    ]);
    expect(list[1]).toMatchObject({ lines: { pct: 30 }, branches: { pct: null } });
  });

  it('leaves out files with nothing left to run, and unwatched files', () => {
    const list = leastRun(summary({ 'src/engine/full.ts': file(9, 9), 'src/scenes/BoardScene.ts': file(0, 3000), 'src/data/x.ts': file(1, 2) }), ROOT);
    expect(list.map((f) => f.path)).toEqual(['src/data/x.ts']);
  });
});

/** Rows with one watched and one unwatched area at the given line and branch figures. */
const rowsAt = (lines, branches = 90, area = 'src/engine') => [{ area, watched: area === 'src/engine', files: 1, lines: { pct: lines }, branches: { pct: branches } }];
const entryAt = (lines, branches = 90, area = 'src/engine') => ({ date: '2026-12-01', commit: 'abc1234', areas: { [area]: { lines, branches } } });
const one = (now, before) => compare(now, before)[0];

describe('compare (B6, B7)', () => {
  it('gives the change in tenths of a point', () => {
    expect(one(rowsAt(98.3, 92), entryAt(97.3, 92.5))).toMatchObject({ change: { lines: 10, branches: -5 }, down: false, isNew: false });
  });

  it('does not mark a drop of 0.9, and marks exactly 1.0 where floating point says 0.999', () => {
    expect(64.6 - 63.6).toBeLessThan(1);
    expect(DROP_TENTHS).toBe(10);
    expect(one(rowsAt(63.7), entryAt(64.6)).down).toBe(false);
    expect(one(rowsAt(63.6), entryAt(64.6)).down).toBe(true);
  });

  it('marks a drop in branches alone', () => {
    expect(one(rowsAt(98, 89), entryAt(98, 90)).down).toBe(true);
  });

  it('shows but does not mark the same drop in an unwatched area', () => {
    expect(one(rowsAt(40, 50, 'src/ui'), entryAt(45, 55, 'src/ui'))).toMatchObject({ change: { lines: -50, branches: -50 }, down: false });
  });

  it('has no change with no entry, and calls an area the entry lacks new', () => {
    expect(one(rowsAt(98), undefined)).toMatchObject({ change: { lines: null, branches: null }, down: false, isNew: false });
    expect(one(rowsAt(98), entryAt(98, 90, 'server'))).toMatchObject({ change: { lines: null, branches: null }, down: false, isNew: true });
  });

  it('has no change where either side has no figure', () => {
    expect(one(rowsAt(null, 90), entryAt(98))).toMatchObject({ change: { lines: null, branches: 0 }, down: false });
    expect(one(rowsAt(98), entryAt(null)).change.lines).toBeNull();
  });
});

describe('withEntry (B5)', () => {
  const a = { date: '1', commit: 'aaa', areas: {} };
  const b = { date: '2', commit: 'bbb', areas: {} };

  it('adds a new commit at the end', () => {
    const c = { date: '3', commit: 'ccc', areas: {} };
    expect(withEntry([a, b], c)).toEqual([a, b, c]);
  });

  it('replaces the entry of the same commit and leaves the others in order', () => {
    const again = { date: '3', commit: 'aaa', areas: {} };
    const history = [a, b];
    expect(withEntry(history, again)).toEqual([again, b]);
    expect(history).toEqual([a, b]);
  });
});

describe('parseHistory', () => {
  it('reads a list of entries', () => {
    expect(parseHistory('[{"date":"d","commit":"c","areas":{}}]')).toEqual([{ date: 'd', commit: 'c', areas: {} }]);
  });

  it('refuses anything else', () => {
    for (const text of ['', 'nonsense', '{}', '[1]', '[{"date":"d","commit":"c"}]', '<<<<<<< HEAD\n[]']) expect(() => parseHistory(text), text).toThrow();
  });
});

describe('formatReport (B1, B3, B4, B6, B7)', () => {
  const files = { 'src/engine/a.ts': file(973, 1000, [9, 10]), 'src/ui/b.ts': file(1, 2), 'src/data/c.ts': file(4, 4) };
  const report = (entry) => formatReport({ rows: compare(rowsOf(files), entry), least: leastRun(summary(files), ROOT), entry });
  const lineOf = (text, start) => text.split('\n').find((l) => l.trimStart().startsWith(start));
  const entry = {
    date: '2026-12-01',
    commit: 'abc1234',
    areas: { 'src/engine': { lines: 98.3, branches: 89.5 }, 'src/ui': { lines: 60, branches: null }, server: { lines: null, branches: null } },
  };

  it('prints a row per area with its files and figures, and no total', () => {
    const text = report(undefined);
    expect(lineOf(text, '* src/engine')).toMatch(/1\s+97\.3%\s+90\.0%/);
    expect(lineOf(text, 'src/ui')).toMatch(/1\s+50\.0%\s+-/);
    expect(lineOf(text, 'tools')).toMatch(/0\s+-\s+-/);
    expect(text).not.toMatch(/total|all files|overall/i);
  });

  it('says there is nothing to compare with', () => {
    expect(report(undefined)).toContain('No earlier entry to compare with');
    expect(report(undefined)).not.toMatch(/DOWN|\bnew\b/);
  });

  it('names the entry, shows changes with a sign, `new`, and DOWN with both figures', () => {
    const text = report(entry);
    expect(text).toContain('Compared with the entry of 2026-12-01 (abc1234).');
    expect(lineOf(text, '* src/engine')).toMatch(/97\.3%\s+-1\.0\s+90\.0%\s+\+0\.5\s+DOWN lines 98\.3% -> 97\.3%$/);
    expect(lineOf(text, 'src/ui')).toMatch(/50\.0%\s+-10\.0/);
    expect(lineOf(text, 'src/ui')).not.toContain('DOWN');
    expect(lineOf(text, '* src/data')).toMatch(/100\.0%\s+new\s+-\s+new/);
  });

  it('gives both marks their figures when lines and branches both dropped', () => {
    const both = { ...entry, areas: { 'src/engine': { lines: 99, branches: 92 } } };
    expect(report(both)).toContain('DOWN lines 99.0% -> 97.3%, branches 92.0% -> 90.0%');
  });

  it('names the watched files least run', () => {
    expect(report(undefined)).toMatch(/src\/engine\/a\.ts\s+lines 97\.3%\s+branches 90\.0%\s+27 lines not run/);
  });

  it('says so when every watched line ran', () => {
    expect(formatReport({ rows: [], least: [], entry: undefined })).toContain('every line of the watched areas ran');
  });

  it('ends with what is not counted', () => {
    const text = report(undefined);
    for (const word of ['npm run e2e', 'live checks', 'Python', 'src/scenes', 'src/ui']) expect(text.slice(text.indexOf('Not counted'))).toContain(word);
  });
});
