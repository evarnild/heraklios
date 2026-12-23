// The sums, comparisons and text behind `npm run coverage` (§132). Pure: it
// takes vitest's json-summary report and the recorded history as values.
// `coverage.mjs` does the running, reading and writing.

/** The areas in printing order, the watched ones first (B1). Each is a folder. */
export const AREAS = [
  { name: 'src/engine', watched: true },
  { name: 'src/data', watched: true },
  { name: 'server', watched: true },
  { name: 'src/ui', watched: false },
  { name: 'src/map-editor', watched: false },
  { name: 'src/scenes', watched: false },
  { name: 'scripts', watched: false },
  { name: 'tools', watched: false },
];
/** The row of a measured file that is in none of the areas (B2). */
export const OTHER = 'other';
/** A watched area down by this much or more, in tenths of a point, is marked (B7). */
export const DROP_TENTHS = 10;
/** How many of the least run watched files are named (B3). */
export const LEAST_RUN_FILES = 5;
const METRICS = ['lines', 'branches'];

const slashes = (path) => path.replaceAll('\\', '/');

/** `path` from `root`, with `/`. A Windows drive letter's case may differ between the two. */
function relativePath(path, root) {
  const full = slashes(path);
  const base = `${slashes(root).replace(/\/$/, '')}/`;
  const fold = /^[a-z]:/i.test(base) ? (s) => s.toLowerCase() : (s) => s;
  return fold(full).startsWith(fold(base)) ? full.slice(base.length) : full;
}

/** The report's files with their paths from the root; its `total` is dropped (B1). */
const filesOf = (summary, root) =>
  Object.entries(summary)
    .filter(([key]) => key !== 'total')
    .map(([key, data]) => ({ path: relativePath(key, root), data }));

const areaOf = (path) => AREAS.find((a) => path.startsWith(`${a.name}/`))?.name ?? OTHER;

/** Covered and total counts, with the figure to one decimal; no figure for nothing. */
const figure = (covered, total) => ({ covered, total, pct: total ? Math.round((covered * 1000) / total) / 10 : null });

/** The figure of one metric over `files`: covered over all, never a mean of percentages. */
const sum = (files, metric) =>
  figure(
    files.reduce((n, f) => n + f.data[metric].covered, 0),
    files.reduce((n, f) => n + f.data[metric].total, 0),
  );

/** One row per area, plus `other` when a file falls in it (B1, B2). */
export function areaRows(summary, root) {
  const files = filesOf(summary, root);
  const rows = [...AREAS, { name: OTHER, watched: false }].map(({ name, watched }) => {
    const own = files.filter((f) => areaOf(f.path) === name);
    return { area: name, watched, files: own.length, lines: sum(own, 'lines'), branches: sum(own, 'branches') };
  });
  return rows.filter((r) => r.area !== OTHER || r.files > 0);
}

const byPath = (a, b) => (a < b ? -1 : a > b ? 1 : 0);

/** The watched files with the most lines not run, ties in path order (B3). */
export function leastRun(summary, root) {
  const watched = new Set(AREAS.filter((a) => a.watched).map((a) => a.name));
  return filesOf(summary, root)
    .filter((f) => watched.has(areaOf(f.path)))
    .map(({ path, data }) => ({
      path,
      lines: figure(data.lines.covered, data.lines.total),
      branches: figure(data.branches.covered, data.branches.total),
      missed: data.lines.total - data.lines.covered,
    }))
    .filter((f) => f.missed > 0)
    .sort((a, b) => b.missed - a.missed || byPath(a.path, b.path))
    .slice(0, LEAST_RUN_FILES);
}

/**
 * The change in whole tenths of a point, or null when either side has no
 * figure. Whole tenths: 98.3 - 97.3 is under 1 in floating point.
 */
const tenths = (now, before) => (typeof now === 'number' && typeof before === 'number' ? Math.round(now * 10) - Math.round(before * 10) : null);

/** Each row with its change against `entry` (B6) and whether it is marked (B7). */
export function compare(rows, entry) {
  return rows.map((row) => {
    const before = entry?.areas[row.area];
    const change = Object.fromEntries(METRICS.map((m) => [m, tenths(row[m].pct, before?.[m])]));
    const down = row.watched && METRICS.some((m) => change[m] !== null && change[m] <= -DROP_TENTHS);
    return { ...row, change, down, before, isNew: Boolean(entry) && !before };
  });
}

/** The history with `entry` in place of its commit's own, or at the end (B5). */
export function withEntry(history, entry) {
  const at = history.findIndex((e) => e.commit === entry.commit);
  return at === -1 ? [...history, entry] : history.map((e, i) => (i === at ? entry : e));
}

/** The history file's entries, oldest first; throws on anything else. */
export function parseHistory(text) {
  const history = JSON.parse(text);
  const isEntry = (e) => typeof e?.date === 'string' && typeof e.commit === 'string' && typeof e.areas === 'object' && e.areas !== null;
  if (!Array.isArray(history) || !history.every(isEntry)) throw new Error('not a list of entries with a date, a commit and areas');
  return history;
}

const percent = (pct) => (pct === null ? '-' : `${pct.toFixed(1)}%`);

function changeText(row, metric) {
  if (row.isNew) return 'new';
  const t = row.change[metric];
  if (t === null) return '-';
  return `${t > 0 ? '+' : ''}${(t / 10).toFixed(1)}`;
}

/** `DOWN` with the earlier and the present figure of each metric that dropped. */
const mark = (row) =>
  `DOWN ${METRICS.filter((m) => row.change[m] !== null && row.change[m] <= -DROP_TENTHS)
    .map((m) => `${m} ${percent(row.before[m])} -> ${percent(row[m].pct)}`)
    .join(', ')}`;

function tableLines(rows, compared) {
  const line = (name, files, cells, note = '') => `${name.padEnd(18)}${files.padStart(5)}${cells.map((c) => c.padStart(10)).join('')}${note && `  ${note}`}`;
  const heads = compared ? ['lines', 'change', 'branches', 'change'] : ['lines', 'branches'];
  return [
    line('  area', 'files', heads),
    ...rows.map((row) => {
      const cells = METRICS.flatMap((m) => (compared ? [percent(row[m].pct), changeText(row, m)] : [percent(row[m].pct)]));
      return line(`${row.watched ? '* ' : '  '}${row.area}`, String(row.files), cells, row.down ? mark(row) : '');
    }),
  ];
}

const leastLine = (f) => `  ${f.path}  lines ${percent(f.lines.pct)}  branches ${percent(f.branches.pct)}  ${f.missed} lines not run`;

/** The whole report as text. It prints no figure over all areas (B1). */
export function formatReport({ rows, least, entry }) {
  return [
    'Coverage by the unit tests: the share of lines and of branches that ran.',
    '',
    ...tableLines(rows, Boolean(entry)),
    '',
    entry ? `* watched: a drop of ${(DROP_TENTHS / 10).toFixed(1)} point or more is marked DOWN.` : '* watched area.',
    entry
      ? `Compared with the entry of ${entry.date} (${entry.commit}).`
      : 'No earlier entry to compare with: npm run coverage -- --write records one.',
    '',
    ...(least.length ? ['Watched files with the most lines not run:', ...least.map(leastLine)] : ['Watched files: every line of the watched areas ran.']),
    '',
    'Not counted: what npm run e2e, live checks and the Python tools run.',
    'The drawing code (src/scenes and src/ui) is mainly checked by npm run e2e and live checks.',
  ].join('\n');
}
