// §129 AC2-AC4, AC6: the facts behind `npm run review:checks`, on short texts
// copied from the cases the passes are for. Pure: no git, no file read.
import { describe, expect, it } from 'vitest';
import {
  addedLineNumbers,
  badCitations,
  doNotApplyLine,
  formatReport,
  hashWords,
  isKitText,
  leftovers,
  lineCount,
  lostLines,
  lostNames,
  parseDiff,
  pathCitations,
  passesThatApply,
  phrasePlaces,
  resolvePath,
  testNames,
  waits,
} from './review-checks-lib.mjs';

const leftOut = (paths, merges = ['m']) => passesThatApply(paths, merges).leftOut.map((l) => l.n);

describe('§129 T11: which passes apply', () => {
  it.each([
    [['scripts/deliver.mjs', 'scripts/deliver.test.mjs'], [3]],
    [['tools/orchestrator/actions.mjs', '.claude/skills/auto/SKILL.md', '.codex/agents/x.toml'], [3]],
    [['intents/9-x/plan.md'], [3, 9]],
    [['docs/runbook.md', 'README.md', 'maintainers.yml', 'package.json', 'package-lock.json', 'eslint.config.js', 'vitest.config.ts', 'playwright.config.ts'], [3, 9]],
  ])('%j leaves out %j', (paths, expected) => {
    expect(leftOut(paths)).toEqual(expected);
  });

  it.each([
    ['src/engine/a.ts'],
    ['server/saveApi.ts'],
    ['unity/Heraklios/a.cs'],
    ['docs/research/02-rules-transcription.md'],
    ['scripts/unity-x.mjs'],
    ['vite.config.ts'],
    ['unknown.cfg'],
    ['src/notes.md'],
  ])('%s runs the game pass', (path) => {
    expect(leftOut(['scripts/a.mjs', path])).toEqual([]);
  });

  it('leaves out the merge pass without a merge of main, and says it in one line', () => {
    expect(doNotApplyLine(passesThatApply(['scripts/a.mjs'], []))).toBe('Do not apply: 3 (no game path), 11 (no merge of main).');
    expect(passesThatApply(['scripts/a.mjs'], []).applies).toEqual([1, 4, 6, 7, 8, 9, 10]);
    expect(doNotApplyLine(passesThatApply(['src/a.ts', '.claude/x'], ['m']))).toBe('Do not apply: none.');
  });
});

/** A one-hunk `git diff -U1` of `path`. */
const diff = (path, lines, start = 1) => [`diff --git a/${path} b/${path}`, `--- a/${path}`, `+++ b/${path}`, `@@ -${start} +${start} @@`, ...lines].join('\n');
const phrasesOf = (diffText, corpus) => leftovers(parseDiff(diffText), corpus).flatMap((g) => g.phrases);

describe('§129 T12: leftovers (B7)', () => {
  it('finds §110 R3-1: "owner" still approves in another skill', () => {
    const change = diff('.claude/skills/auto/SKILL.md', ['-the owner approves the live-check result', '+a maintainer approves the live-check result']);
    const corpus = { '.claude/skills/live-check/SKILL.md': 'Step 5.\nThe **owner approves** it.\n', '.claude/skills/auto/SKILL.md': 'a maintainer approves the live-check result\n' };
    const [group] = leftovers(parseDiff(change), corpus);
    expect(group.phrases).toContain('owner approves');
    expect(group.places).toEqual([{ path: '.claude/skills/live-check/SKILL.md', line: 2, inDiff: false }]);
  });

  it("finds §126's /sessions text", () => {
    const change = diff('.claude/skills/sessions/SKILL.md', ['-when main moved, send a rebase notice', '+when a branch conflicts, say so']);
    const corpus = { 'scripts/session-lib.mjs': "console.log('Behind, main moved: rebase');\n" };
    expect(phrasesOf(change, corpus)).toEqual(['main moved']);
  });

  it('lists nothing when the phrase was changed everywhere, or only moved', () => {
    const change = diff('CLAUDE.md', ['-the owner approves it', '+a maintainer approves it']);
    expect(leftovers(parseDiff(change), { 'CLAUDE.md': 'a maintainer approves it\n' })).toEqual([]);
    const reflow = diff('CLAUDE.md', [' the owner', '-approves the result', '+', '+approves the result']);
    expect(phrasesOf(reflow, { 'sdlc.md': 'approves the result' })).toEqual([]);
    const split = diff('CLAUDE.md', ['-the owner approves it', '+the owner', ' approves it']);
    expect(phrasesOf(split, { 'sdlc.md': 'the owner approves it' })).toEqual([]);
  });

  it('keeps a phrase standing in 8 places and drops one in 9', () => {
    const change = diff('CLAUDE.md', ['-run the full suite', '+run one file']);
    const corpus = (n) => ({ 'sdlc.md': Array(n).fill('the full suite').join('\n') });
    expect(phrasesOf(change, corpus(8))).toEqual(['full suite']);
    expect(phrasesOf(change, corpus(9))).toEqual([]);
  });

  it('reads a removed phrase over two lines, and in a script only quoted text with a space', () => {
    const wrapped = diff('CLAUDE.md', ['-the sampled', '-read stays', '+nothing']);
    expect(phrasesOf(wrapped, { 'sdlc.md': 'a sampled read' })).toEqual(['sampled read']);
    const code = diff('scripts/a.mjs', ["-const delivered = readReview(root); // old helper name", "-say('rebase onto origin');", "+say('merge main');"]);
    const corpus = { 'docs/runbook.md': 'const delivered, old helper, rebase onto origin' };
    expect(phrasesOf(code, corpus)).toEqual(['onto origin', 'rebase onto']);
  });

  it('does not count a place the branch itself added', () => {
    const change = diff('CLAUDE.md', ['-an old rule here', '+x']);
    const both = `${change}\n${diff('sdlc.md', ['+an old rule, quoted'], 1)}`;
    // "old rule" is added again, so it is no leftover at all
    expect(phrasesOf(both, { 'sdlc.md': 'an old rule, quoted' })).toEqual([]);
    expect([...addedLineNumbers(parseDiff(diff('sdlc.md', [' a', '-b', '+c', ' d', '+e'], 4))).get('sdlc.md')]).toEqual([5, 7]);
  });

  it('covers the kit: instructions, both agent folders and the non-test scripts', () => {
    for (const p of ['CLAUDE.md', 'AGENTS.md', 'intents/_templates/review.md', '.codex/agents/a.toml', '.claude/agents/a.md', 'docs/runbook.md', 'scripts/a.mjs', 'scripts/unity-entry.ts']) {
      expect(isKitText(p), p).toBe(true);
    }
    for (const p of ['scripts/a.test.mjs', 'scripts/test-support/a.mjs', 'src/a.ts', 'intents/9-x/plan.md', 'docs/research/a.md', 'plan-history.md']) {
      expect(isKitText(p), p).toBe(false);
    }
  });
});

describe('§129 T12: a phrase looked up (B8)', () => {
  const find = (text, phrase, path = 'CLAUDE.md') => phrasePlaces({ [path]: text }, phrase).map((p) => p.line);

  it.each([
    // §109 F1: two steps of one skill
    ['§109', '## Step 5\n\nCommit only `review.md` on the branch.\n', 'commit only review.md', [3]],
    // §112 F10: an exception naming one limit of three
    ['§112 F10', 'push the branch (never forced).\n', 'never forced', [1]],
    // §123 F2: a stop list that lost "not clean"
    ['§123 F2', 'its `conflict` or `red` stops\nthe run\n', 'conflict or red stops the run', [1]],
    // §124 F1
    ['§124 F1', 'x\nskips **`metadata.yml`** in\nthe table\n', 'skips metadata.yml in the table', [2]],
  ])('%s', (_case, text, phrase, lines) => {
    expect(find(text, phrase)).toEqual(lines);
  });

  it('ignores line breaks, case, bold, backticks and a comment leader', () => {
    expect(find('a\nNever `git checkout --`,\n', 'never git checkout --', 'x.toml')).toEqual([2]);
    expect(find('// the branch is\n// merged as reviewed\n', 'Branch is merged', 'scripts/a.mjs')).toEqual([1]);
    expect(find('say(`the \\u00a7113 rule`);\n', 'the §113 rule', 'scripts/a.mjs')).toEqual([1]);
  });

  it('does not match the middle of a word, and marks a place inside the diff', () => {
    expect(find('cannot run', 'not run')).toEqual([]);
    expect(find('not running', 'not run')).toEqual([]);
    expect(phrasePlaces({ a: 'not run\nnot run' }, 'not run', new Map([['a', new Set([2])]])).map((p) => p.inDiff)).toEqual([false, true]);
  });
});

describe('§129: what a merge settled by hand lost (B10)', () => {
  const t = (...names) => names.map((n) => `it('${n}', () => {\n  expect(${n}()).toBe(1);\n});`).join('\n');

  it('reads the names, the it.each forms included', () => {
    const text = [
      "it('plain', () => {});",
      'test.skip("skipped", () => {});',
      "it.each([['a', f(1)], ['b)']])('table %s', () => {});",
      'it.each`\n a | b\n ${1} | ${2}\n`(`tagged $a`, () => {});',
      "describe('not a test', () => {});",
      "unit('no');",
      "x.test('no');",
    ].join('\n');
    expect([...testNames(text)]).toEqual(['plain', 'skipped', 'table %s', 'tagged $a']);
  });

  it('names a test missing from the result, marked when a side had removed it', () => {
    const base = t('old', 'kept');
    const lost = lostNames({ base, p1: t('old', 'kept', 'mine'), p2: t('kept', 'theirs'), merged: t('kept', 'theirs') });
    expect(lost).toEqual([
      { name: 'old', onPurpose: true },
      { name: 'mine', onPurpose: false },
    ]);
  });

  it('lists a line a side added that the result lacks, short ones skipped', () => {
    const lines = lostLines({ base: 'a = 1;\n', p1: 'a = 1;\n  expect(x).toBe(2);\n}\n', p2: 'a = 1;\nnew line\n', merged: 'a = 1;\nnew line\n' });
    expect(lines).toEqual(['expect(x).toBe(2);']);
  });
});

describe('§129: citations (B11)', () => {
  const files = ['scripts/a.mjs', 'docs/a.md', 'x/b.md', 'y/b.md'];
  const lengthOf = () => 10;

  it('lists a path:line past the end or of a missing file, and no valid one', () => {
    const doc = 'see `scripts/a.mjs:10`, `a.mjs:3-11`, `scripts/gone.mjs:1`, `b.md:99`, `none.md:99`, at 127.0.0.1:5299 and ../up.md:3';
    expect(badCitations({ 'plan.md': doc }, files, lengthOf)).toEqual([
      { at: 'plan.md:1', cited: 'a.mjs:3-11', why: 'scripts/a.mjs has 10 lines' },
      { at: 'plan.md:1', cited: 'scripts/gone.mjs:1', why: 'no such file' },
    ]);
    expect(pathCitations('.claude/skills/a.md:7').map((c) => c.path)).toEqual(['.claude/skills/a.md']);
    expect(resolvePath(files, 'b.md')).toBeUndefined();
    expect(lineCount('a\nb\n')).toBe(2);
  });

  it('finds "Until §N" and "once §N" over a line break, not "until §6.3" or "§N" alone', () => {
    const found = waits({ 'a.md': 'Until §113 lands.\nSay once\n§45 is merged. until §6.3 text, since §9.\n' });
    expect(found).toEqual([
      { at: 'a.md:1', words: 'until §113', id: '113' },
      { at: 'a.md:2', words: 'once §45', id: '45' },
    ]);
  });

  it('takes 7 to 40 hex characters as a hash word', () => {
    expect(hashWords('at abc1234 and 0123456789abcdef, not abc123, gabc1234 or feat-abc1234')).toEqual(['abc1234', '0123456789abcdef']);
  });
});

describe('§129: the report (B12)', () => {
  const facts = {
    apply: { value: passesThatApply(['scripts/a.mjs'], []) },
    game: { value: [] },
    kit: { value: ['scripts/a.mjs'] },
    merges: { value: [] },
    citations: { error: 'git said no' },
    leftover: { value: [] },
    phrases: [{ phrase: 'not run', value: [{ path: 'a.md', line: 2, inDiff: true }] }],
  };

  it('opens with the Do not apply line and says what it could not check, never an empty section', () => {
    const out = formatReport(facts).split('\n');
    expect(out[0]).toBe('Do not apply: 3 (no game path), 11 (no merge of main).');
    expect(out.join('\n')).toContain('Pass 6, citations\n  could not check: git said no\n');
    expect(out.join('\n')).toContain('Pass 7, leftovers (removed here, still standing elsewhere)\n  none');
    expect(out.join('\n')).toContain('Pass 7, phrase "not run"\n  a.md:2 (in the diff)');
    expect(formatReport({ ...facts, apply: { error: 'x' } }).split('\n')[0]).toBe('Do not apply: could not check: x');
  });
});
