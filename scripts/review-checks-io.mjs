// §129 B7, B8, B10-B12: the git half of `npm run review:checks`. It reads the
// committed tip of one branch, its merges and the kit's text. It writes no ref,
// index or file (`git merge-tree` may leave unreferenced objects), fetches
// nothing, and a section it cannot compute carries its reason instead of an
// empty list.
import { spawnSync } from 'node:child_process';
import { parseBranch, parseMetadata } from './intent-check-lib.mjs';
import { textsOnRef } from './main-sync.mjs';
import {
  addedLineNumbers,
  badCitations,
  gamePaths,
  hashWords,
  isKitText,
  kitPaths,
  leftovers,
  lineCount,
  lostLines,
  lostNames,
  parseDiff,
  passesThatApply,
  phrasePlaces,
  waits,
} from './review-checks-lib.mjs';
import { mergeTreeOf, p2BringsNothing } from './update-branch-io.mjs';

/** The exit status and output of one git run. */
function run(root, args) {
  const r = spawnSync('git', ['-c', 'core.quotepath=false', ...args], { cwd: root, encoding: 'utf8', maxBuffer: 256 * 1024 * 1024 });
  return { code: r.error ? 128 : r.status, out: (r.stdout ?? '').trim(), err: (r.stderr ?? '').trim() || r.error?.message };
}

/** The output of a git run that must succeed. */
function git(root, ...args) {
  const r = run(root, args);
  if (r.code !== 0) throw new Error(`git ${args.join(' ')} failed: ${r.err || `exit ${r.code}`}`);
  return r.out;
}

const linesOf = (text) => text.split('\n').filter(Boolean);
/** The files of `ref` under `paths` (all of them without paths). */
const filesAt = (root, ref, paths = []) => linesOf(git(root, 'ls-tree', '-r', '--name-only', ref, '--', ...paths));

/**
 * path -> text of `paths` on `ref`, a file the ref does not hold left out. A
 * file the tree holds but whose object cannot be read is an error.
 */
function textsOf(root, ref, paths) {
  if (!paths.length) return {};
  const present = new Set(filesAt(root, ref, paths));
  const wanted = paths.filter((p) => present.has(p));
  if (!wanted.length) return {};
  const texts = textsOnRef(root, ref, wanted);
  return Object.fromEntries(wanted.map((p, i) => {
    if (texts[i] === null || texts[i] === undefined) throw new Error(`cannot read ${ref}:${p}`);
    return [p, texts[i]];
  }));
}

/** Every merge on the branch's own line since `base`, each `{ hash, parents, ofMain }`. */
function mergesOn(root, { base, branch }) {
  return linesOf(git(root, 'log', '--first-parent', '--merges', '--format=%H %P', `${base}..${branch}`)).map((line) => {
    const [hash, ...parents] = line.split(' ');
    const inBase = () => run(root, ['merge-base', '--is-ancestor', parents[1], base]).code === 0;
    const ofMain = parents.length === 2 && (inBase() || (base === 'main' && p2BringsNothing(root, parents[1])));
    return { hash, parents, ofMain };
  });
}

/** The files a merge holds differently from git's own merge of its parents, with what each lost. */
function settledByHand(root, { hash, parents }) {
  const [p1, p2] = parents;
  const { tree } = mergeTreeOf(root, p1, p2);
  const paths = linesOf(git(root, 'diff', '--no-renames', '--name-only', tree, hash));
  const sides = { base: git(root, 'merge-base', p1, p2), p1, p2, merged: hash };
  const texts = Object.fromEntries(Object.entries(sides).map(([side, ref]) => [side, textsOf(root, ref, paths)]));
  return paths.map((path) => {
    const of = Object.fromEntries(Object.keys(sides).map((side) => [side, texts[side][path] ?? '']));
    const names = /\.(?:test|spec)\.[a-z]+$/.test(path) ? lostNames(of) : [];
    return { path, names, lines: lostLines(of) };
  });
}

/** The intent folders of the branch: the one its name carries, else those the branch touched. */
function intentDirs(root, { branch, changed, files }) {
  const id = parseBranch(branch)?.id;
  const dirs = [...new Set((id ? files : changed).map((p) => /^intents\/(\d+-[^/]+)\//.exec(p)?.[1]).filter(Boolean))];
  const mine = id ? dirs.filter((d) => d.startsWith(`${id}-`)) : dirs;
  if (!mine.length) throw new Error(`no intent folder found for ${branch}`);
  return mine.map((d) => `intents/${d}`);
}

/** Whether §`id` is merged, by its metadata.yml on `base`. */
function isMerged(root, base, id) {
  const dir = linesOf(git(root, 'ls-tree', '--name-only', `${base}:intents`)).find((d) => d.startsWith(`${id}-`));
  if (!dir) return false;
  const metadata = parseMetadata(git(root, 'show', `${base}:intents/${dir}/metadata.yml`));
  return (typeof metadata.merged === 'string' && metadata.merged !== '') || metadata.status === 'done';
}

/** The cited hashes that name a commit on neither the branch nor the base, and how many words name none. */
function hashes(root, docs, refs) {
  const orphans = [];
  let unknown = 0;
  const seen = new Set();
  for (const [at, text] of Object.entries(docs)) {
    for (const hash of hashWords(text)) {
      if (seen.has(hash)) continue;
      seen.add(hash);
      const commit = run(root, ['rev-parse', '--verify', '-q', `${hash}^{commit}`]);
      if (commit.code !== 0) unknown++;
      else if (!refs.some((ref) => run(root, ['merge-base', '--is-ancestor', commit.out, ref]).code === 0)) orphans.push({ hash, at });
    }
  }
  return { orphans, unknown };
}

function citations(root, ctx) {
  const { base, branch, files } = ctx;
  const wanted = intentDirs(root, ctx).flatMap((d) => ['intent.md', 'spec.md', 'plan.md', 'konmari.md'].map((f) => `${d}/${f}`));
  const docs = textsOf(root, branch, wanted);
  const cache = new Map();
  const lengthOf = (path) => {
    if (!cache.has(path)) cache.set(path, lineCount(textsOf(root, branch, [path])[path]));
    return cache.get(path);
  };
  const waiting = waits({ ...ctx.corpus(), ...docs }).filter((w) => isMerged(root, base, w.id));
  return { ...hashes(root, docs, [branch, base]), paths: badCitations(docs, files, lengthOf), waiting };
}

/** `{ value }` of `fn`, or `{ error }`: one failed section never hides or empties another. */
function attempt(fn) {
  try {
    return { value: fn() };
  } catch (e) {
    return { error: String(e.message ?? e).split('\n')[0] };
  }
}

const once = (fn) => {
  let result;
  return () => (result ??= { value: fn() }).value;
};

/**
 * The facts `formatReport` prints. `branch` and `base` are resolved refs or
 * names (the caller has checked both exist); `phrases` the `--phrase` texts.
 */
export function gatherFacts(root, { branch, base, phrases }) {
  const from = once(() => git(root, 'merge-base', base, branch));
  const changed = once(() => linesOf(git(root, 'diff', '--no-renames', '--name-only', from(), branch)));
  const files = once(() => filesAt(root, branch));
  const corpus = once(() => textsOf(root, branch, files().filter(isKitText)));
  const merges = once(() => mergesOn(root, { base, branch }));
  const diff = once(() => {
    const paths = changed().filter(isKitText);
    if (!paths.length) return [];
    return parseDiff(git(root, 'diff', '--no-renames', '--no-color', '--no-ext-diff', '--src-prefix=a/', '--dst-prefix=b/', '-U1', from(), branch, '--', ...paths));
  });
  return {
    apply: attempt(() => passesThatApply(changed(), merges().filter((m) => m.ofMain))),
    game: attempt(() => gamePaths(changed())),
    kit: attempt(() => kitPaths(changed())),
    merges: attempt(() => merges().map((m) => ({ ...m, files: m.ofMain ? settledByHand(root, m) : [] }))),
    citations: attempt(() => citations(root, { branch, base, changed: changed(), files: files(), corpus })),
    leftover: attempt(() => leftovers(diff(), corpus())),
    phrases: phrases.map((phrase) => ({ phrase, ...attempt(() => phrasePlaces(corpus(), phrase, addedLineNumbers(diff()))) })),
  };
}
