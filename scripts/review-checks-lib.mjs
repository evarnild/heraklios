// §129 B3, B4, B7, B8, B10-B12: the facts `npm run review:checks` prints for the
// review passes 3, 6, 7, 9 and 11, worked out from texts. Pure: the git half is
// review-checks-io.mjs. No script judges whether two wordings mean the same;
// these lists only say where to look.

// ---- B3, B4: which passes apply ----------------------------------------------

/** Changed paths that are no game code (B3). Anything not listed here, unknown paths included, runs pass 3. */
const KIT_ONLY = [
  /^intents\//,
  /^scripts\/(?!unity-)/,
  /^tools\/orchestrator\//,
  /^\.(?:claude|codex)\//,
  /^docs\/(?!research\/)/,
  /^[^/]+\.md$/,
  /^(?:maintainers\.yml|package\.json|package-lock\.json|eslint\.config\.js|vitest\.config\.ts|playwright\.config\.ts)$/,
];
/** Changed paths that run the kit footguns pass (B1, pass 9). */
const KIT_CODE = /^(?:scripts|tools\/orchestrator|\.claude|\.codex)\//;

export const gamePaths = (paths) => paths.filter((p) => !KIT_ONLY.some((re) => re.test(p)));
export const kitPaths = (paths) => paths.filter((p) => KIT_CODE.test(p));

/** `{ applies, leftOut }`: pass numbers that run, and `{ n, why }` of each that does not. */
export function passesThatApply(paths, mergesOfMain) {
  const conditions = [
    { n: 3, runs: gamePaths(paths).length > 0, why: 'no game path' },
    { n: 9, runs: kitPaths(paths).length > 0, why: 'no kit path' },
    { n: 11, runs: mergesOfMain.length > 0, why: 'no merge of main' },
  ];
  const leftOut = conditions.filter((c) => !c.runs).map(({ n, why }) => ({ n, why }));
  const applies = [1, 3, 4, 6, 7, 8, 9, 10, 11].filter((n) => !leftOut.some((l) => l.n === n));
  return { applies, leftOut };
}

export function doNotApplyLine({ leftOut }) {
  const list = leftOut.map((l) => `${l.n} (${l.why})`).join(', ');
  return `Do not apply: ${list || 'none'}.`;
}

// ---- the kit's text -----------------------------------------------------------

const KIT_FILES = new Set(['CLAUDE.md', 'AGENTS.md', 'README.md', 'REVIEW-POLICY.md', 'sdlc.md', 'intents/README.md', 'docs/architecture.md', 'docs/runbook.md']);
const KIT_DIRS = /^(?:intents\/_templates|\.claude\/skills|\.claude\/agents|\.codex\/agents)\//;
const SCRIPT = /^scripts\/(?!test-support\/).*(?<!\.test)\.(?:mjs|ts|sh)$/;

export const isScript = (path) => SCRIPT.test(path);
/** B7's list: the instructions, and the non-test scripts because they print advice too. */
export const isKitText = (path) => KIT_FILES.has(path) || KIT_DIRS.test(path) || isScript(path);

// ---- B8: phrase places ----------------------------------------------------------

/** One line as the search reads it: no Markdown marks, no comment leader, lower case, single spaces. */
export function plain(line) {
  return String(line)
    .replace(/\\u00a7/gi, '§')
    .replace(/^\s*(?:\/\/|\/?\*+\/?|>|#+)(?=\s)/, ' ')
    .replace(/[*`~]+/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

/** A file as one string, and the line each character came from. */
function flatten(text) {
  let flat = '';
  const starts = [];
  String(text).split(/\r?\n/).forEach((raw, i) => {
    const line = plain(raw);
    if (!line) return;
    if (flat) flat += ' ';
    starts.push({ at: flat.length, line: i + 1 });
    flat += line;
  });
  const lineAt = (pos) => starts.findLast((s) => s.at <= pos).line;
  return { flat, lineAt };
}

const WORD = /[\p{L}\p{N}]/u;
/** Whether `needle` at `at` is not the middle of a longer word. */
function bounded(flat, needle, at) {
  const before = WORD.test(needle[0]) && WORD.test(flat[at - 1] ?? ' ');
  const after = WORD.test(needle.at(-1)) && WORD.test(flat[at + needle.length] ?? ' ');
  return !before && !after;
}

/**
 * Every place `phrase` stands in `corpus` (path -> text), ignoring line breaks,
 * case and Markdown marks: `{ path, line, inDiff }`, the line it starts on.
 * `added` is path -> Set of the branch's added line numbers.
 */
export function phrasePlaces(corpus, phrase, added = new Map()) {
  const needle = plain(phrase);
  const places = [];
  if (!needle) return places;
  for (const [path, text] of Object.entries(corpus)) {
    const { flat, lineAt } = flatten(text);
    for (let at = flat.indexOf(needle); at >= 0; at = flat.indexOf(needle, at + 1)) {
      if (!bounded(flat, needle, at)) continue;
      const line = lineAt(at);
      places.push({ path, line, inDiff: added.get(path)?.has(line) ?? false });
    }
  }
  return places;
}

// ---- B7: leftovers -------------------------------------------------------------

/** `git diff -U1` output as `{ path, hunks: [{ start, lines: [{ kind, text }] }] }`, `path` the old one for a deletion. */
export function parseDiff(diff) {
  const files = [];
  let file = null;
  let hunk = null;
  for (const line of String(diff).split(/\r?\n/)) {
    if (line.startsWith('diff --git ')) {
      file = { path: line.slice(line.lastIndexOf(' b/') + 3), hunks: [] };
      files.push(file);
      hunk = null;
      continue;
    }
    const head = /^@@ -\S+ \+(\d+)(?:,\d+)? @@/.exec(line);
    if (head) {
      hunk = { start: Number(head[1]), lines: [] };
      file?.hunks.push(hunk);
    } else if (hunk && /^[ +-]/.test(line)) hunk.lines.push({ kind: line[0], text: line.slice(1) });
  }
  return files;
}

/** path -> Set of the line numbers (in the new file) the diff added. */
export function addedLineNumbers(files) {
  const out = new Map();
  for (const { path, hunks } of files) {
    const lines = out.get(path) ?? new Set();
    for (const hunk of hunks) {
      let n = hunk.start;
      for (const { kind } of hunk.lines) {
        if (kind === '+') lines.add(n);
        if (kind !== '-') n++;
      }
    }
    out.set(path, lines);
  }
  return out;
}

const STOP_WORDS = new Set(
  ('the and for that this with its not are but you has have was from into one any all can will which when only than then there their they them ' +
    'these those each also does did own who how what why our your his her been being were had may must should would could before after about over under ' +
    'out off per via yet nor').split(' '),
);
const usable = (word) => word.length > 2 && !STOP_WORDS.has(word);

/** Words of `text` with the punctuation around them; a pair is two words with only space between them. */
function pairsOf(text) {
  const out = [];
  let previous = null;
  for (const chunk of text.split(' ')) {
    const m = /^([^\p{L}\p{N}§]*)(.*?)([^\p{L}\p{N}]*)$/u.exec(chunk);
    const [, lead, word, trail] = m;
    if (previous !== null && !lead && word && usable(previous) && usable(word)) out.push(`${previous} ${word}`);
    previous = word && !trail ? word : null;
  }
  return out;
}

const STRING = /'((?:\\.|[^'\\])*)'|"((?:\\.|[^"\\])*)"|`((?:\\.|[^`\\])*)`/g;
/** Of a script's removed lines only quoted text with a space in it is wording (B7). */
const quotedText = (line) => [...line.matchAll(STRING)].map((m) => m[1] ?? m[2] ?? m[3]).filter((s) => s.includes(' '));

/** Runs of consecutive lines of one kind in a hunk, with the unchanged line on each side. */
function runsOf(lines, kind) {
  const runs = [];
  for (let i = 0; i < lines.length; i++) {
    if (lines[i].kind !== kind) continue;
    let end = i;
    while (lines[end + 1]?.kind === kind) end++;
    runs.push({ run: lines.slice(i, end + 1).map((l) => l.text), before: context(lines, i - 1, -1), after: context(lines, end + 1, 1) });
    i = end;
  }
  return runs;
}

/** The nearest unchanged line from `i` in direction `step`, over the lines of the other kind. */
function context(lines, i, step) {
  while (lines[i] && lines[i].kind !== ' ') i += step;
  return lines[i]?.text ?? '';
}

const joined = (lines) => lines.map(plain).filter(Boolean).join(' ');

function removedPairs({ path, hunks }) {
  return hunks.flatMap((hunk) =>
    runsOf(hunk.lines, '-').flatMap(({ run }) => {
      if (!isScript(path)) return pairsOf(joined(run));
      return run.flatMap(quotedText).flatMap((s) => pairsOf(plain(s)));
    }),
  );
}

/** Every pair the branch added, one of its words possibly on the unchanged line beside the added run. */
function addedPairs({ hunks }) {
  return hunks.flatMap((hunk) =>
    runsOf(hunk.lines, '+').flatMap(({ run, before, after }) => {
      const edges = new Set([...pairsOf(plain(before)), ...pairsOf(plain(after))]);
      return pairsOf(joined([before, ...run, after])).filter((p) => !edges.has(p));
    }),
  );
}

export const MAX_PLACES = 8;

/**
 * Two-word phrases the branch removed from the kit's text and added nowhere,
 * that still stand outside the diff in at most `MAX_PLACES` places:
 * `{ phrases, places }`, phrases with the same places grouped.
 */
export function leftovers(diffFiles, corpus) {
  const added = new Set(diffFiles.flatMap(addedPairs));
  const gone = [...new Set(diffFiles.flatMap(removedPairs))].filter((p) => !added.has(p));
  const inDiff = addedLineNumbers(diffFiles);
  const groups = new Map();
  for (const phrase of gone.sort()) {
    const places = phrasePlaces(corpus, phrase, inDiff).filter((p) => !p.inDiff);
    if (!places.length || places.length > MAX_PLACES) continue;
    const key = places.map((p) => `${p.path}:${p.line}`).join(', ');
    if (!groups.has(key)) groups.set(key, { phrases: [], places });
    groups.get(key).phrases.push(phrase);
  }
  return [...groups.values()].sort((a, b) => a.places.length - b.places.length || (a.phrases[0] < b.phrases[0] ? -1 : 1));
}

// ---- B10: what a merge settled by hand lost ---------------------------------------

/** The index after the `(` … `)` or backtick group that starts at `at`, strings skipped, or -1. */
function skipGroup(text, at) {
  if (text[at] === '`') return text.indexOf('`', at + 1) + 1 || -1;
  if (text[at] !== '(') return -1;
  let depth = 0;
  let quote = null;
  for (let i = at; i < text.length; i++) {
    const c = text[i];
    if (quote) {
      if (c === '\\') i++;
      else if (c === quote) quote = null;
    } else if ('\'"`'.includes(c)) quote = c;
    else if (c === '(') depth++;
    else if (c === ')' && --depth === 0) return i + 1;
  }
  return -1;
}

const NAME = /^\s*\(\s*(?:'((?:\\.|[^'\\\n])*)'|"((?:\\.|[^"\\\n])*)"|`((?:\\.|[^`\\])*)`)/;

/** The names of the `it(…)` and `test(…)` cases of a test file, the `it.each(…)('name')` forms included. */
export function testNames(text) {
  const names = new Set();
  const source = String(text ?? '');
  for (const m of source.matchAll(/(?<![\w.$])(?:it|test)((?:\.[a-z]+)*)/g)) {
    let at = m.index + m[0].length;
    if (m[1].includes('.each')) at = skipGroup(source, at);
    const name = at < 0 ? null : NAME.exec(source.slice(at, at + 400));
    if (name) names.add(name[1] ?? name[2] ?? name[3]);
  }
  return names;
}

/**
 * Test names on either side of a merge and missing from its result:
 * `{ name, onPurpose }`, `onPurpose` when one side had removed it since the merge base.
 */
export function lostNames({ base, p1, p2, merged }) {
  const [b, one, two, result] = [base, p1, p2, merged].map(testNames);
  return [...new Set([...one, ...two])]
    .filter((name) => !result.has(name))
    .map((name) => ({ name, onPurpose: b.has(name) && !(one.has(name) && two.has(name)) }));
}

const lineSet = (text) => new Set(String(text ?? '').split(/\r?\n/).map((l) => l.trim()).filter((l) => l.length >= 4));

/** Lines a side added since the merge base that the result does not hold, trimmed. */
export function lostLines({ base, p1, p2, merged }) {
  const [b, one, two, result] = [base, p1, p2, merged].map(lineSet);
  return [...new Set([...one, ...two])].filter((l) => !b.has(l) && !result.has(l));
}

// ---- B11: citations ------------------------------------------------------------

/** Words that may be commit hashes: 7 to 40 hex characters. Git says which name a commit. */
export function hashWords(text) {
  return [...new Set([...String(text).matchAll(/(?<![\w-])[0-9a-f]{7,40}(?![\w-])/g)].map((m) => m[0]))];
}

const PATH_LINE = /(?<![\w./-])((?:[\w.-]+\/)*[\w.-]*\.[A-Za-z]{1,5}):(\d+)(?:-(\d+))?(?!\d)/g;

/** The `path:line` citations of `text`, `line` the last one cited; a leading `./` or `../` form is skipped. */
export function pathCitations(text) {
  return [...String(text).matchAll(PATH_LINE)]
    .filter((m) => !m[1].startsWith('.') || /^\.(?:claude|codex)\//.test(m[1]))
    .map((m) => ({ cited: m[0], path: m[1], line: Math.max(Number(m[2]), Number(m[3] ?? 0)) }));
}

/**
 * The file a cited path means: itself, or the one file that ends with it. Null
 * when a path with a folder matches none (missing); undefined when it cannot be
 * told (a bare name that no file or several files have, or several matches).
 */
export function resolvePath(files, path) {
  if (files.includes(path)) return path;
  const tail = files.filter((f) => f.endsWith(`/${path}`));
  if (tail.length === 1) return tail[0];
  return tail.length === 0 && path.includes('/') ? null : undefined;
}

/**
 * The `path:line` citations of `docs` (path -> text) whose file is missing or
 * shorter. `files` is the branch's file list, `lengthOf(path)` its line count.
 */
export function badCitations(docs, files, lengthOf) {
  const bad = [];
  for (const [doc, text] of Object.entries(docs)) {
    String(text).split(/\r?\n/).forEach((line, i) => {
      for (const c of pathCitations(line)) {
        const file = resolvePath(files, c.path);
        if (file === undefined) continue;
        const at = `${doc}:${i + 1}`;
        if (file === null) bad.push({ at, cited: c.cited, why: 'no such file' });
        else if (c.line > lengthOf(file)) bad.push({ at, cited: c.cited, why: `${file} has ${lengthOf(file)} lines` });
      }
    });
  }
  return bad;
}

/** The "until §N" and "once §N" of `docs`, over line breaks: `{ at, words, id }`. */
export function waits(docs) {
  const out = [];
  for (const [path, text] of Object.entries(docs)) {
    const { flat, lineAt } = flatten(text);
    for (const m of flat.matchAll(/\b(?:until|once) § ?(\d+)(?!\d|\.\d)/g)) out.push({ at: `${path}:${lineAt(m.index)}`, words: m[0], id: m[1] });
  }
  return out;
}

export const lineCount = (text) => String(text).replace(/\r?\n$/, '').split('\n').length;

// ---- the report ----------------------------------------------------------------

const list = (items, none) => (items.length ? items.map((i) => `  ${i}`) : [`  ${none}`]);
const places = (ps) => ps.map((p) => `${p.path}:${p.line}${p.inDiff ? ' (in the diff)' : ''}`);
const cut = (line) => (line.length > 120 ? `${line.slice(0, 120)}…` : line);

/** A section's lines: `could not check: <why>` when it failed, never an empty list. */
function section(title, data, render) {
  return ['', title, ...(data.error ? [`  could not check: ${data.error}`] : render(data.value))];
}

function mergeLines(merges) {
  if (!merges.length) return ['  no merge on the branch'];
  return merges.flatMap((m) => {
    const hash = m.hash.slice(0, 8);
    if (!m.ofMain) return [`  not a merge of main: ${hash}`];
    if (!m.files.length) return [`  ${hash}: clean`];
    return [
      `  ${hash}: settled by hand (git show --remerge-diff ${hash})`,
      ...m.files.flatMap((f) => [
        `    ${f.path}`,
        ...f.names.map((n) => `      lost test: ${n.name}${n.onPurpose ? ' (one side removed it)' : ''}`),
        ...f.lines.map((l) => `      lost line: ${cut(l)}`),
      ]),
    ];
  });
}

function citationLines({ orphans, unknown, paths, waiting }) {
  const lines = [
    ...orphans.map((o) => `commit on neither the branch nor the base: ${o.hash} (${o.at})`),
    ...paths.map((p) => `${p.cited} (${p.at}): ${p.why}`),
    ...waiting.map((w) => `"${w.words}" (${w.at}): §${w.id} is merged`),
  ];
  return [...list(lines, 'none'), ...(unknown ? [`  ${unknown} hex word(s) name no commit here`] : [])];
}

const leftoverLines = (groups) => list(groups.map((g) => `${g.phrases.map((p) => `"${p}"`).join(', ')}: ${places(g.places).join(', ')}`), 'none');

/**
 * The command's output. `facts.apply` and each section are `{ value }` or
 * `{ error }`; `facts.phrases` is one `{ phrase, value | error }` per `--phrase`.
 */
export function formatReport(facts) {
  const { apply, game, kit, merges, citations, leftover, phrases } = facts;
  const first = apply.error ? `Do not apply: could not check: ${apply.error}` : doNotApplyLine(apply.value);
  return [
    first,
    ...section('Pass 3, game paths changed', game, (v) => list(v, 'none')),
    ...section('Pass 6, citations', citations, citationLines),
    ...section('Pass 7, leftovers (removed here, still standing elsewhere)', leftover, leftoverLines),
    ...phrases.flatMap((p) => section(`Pass 7, phrase "${p.phrase}"`, p, (v) => list(places(v), 'nowhere'))),
    ...section('Pass 9, kit paths changed', kit, (v) => list(v, 'none')),
    ...section('Pass 11, merges from main', merges, mergeLines),
  ].join('\n');
}
