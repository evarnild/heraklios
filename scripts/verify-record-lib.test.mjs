// The verify record's pure half (§128 B1, B3; AC1).
import { describe, expect, it } from 'vitest';
import * as out from './test-support/tool-output.mjs';
import { coveredLine, coveredVerdict, parseCounts, STEPS } from './verify-record-lib.mjs';

const counts = (testOutput, lintOutput = out.LINT_CLEAN) => parseCounts({ testOutput, lintOutput });

describe('parseCounts', () => {
  it('reads the parenthesised totals of a green run, and 0 warnings from a lint with no summary', () => {
    expect(counts(out.VITEST_GREEN)).toEqual({ files: 1, tests: 2, warnings: 0 });
  });
  it('counts skipped and todo tests in the totals', () => {
    expect(counts(out.VITEST_SKIPPED)).toEqual({ files: 3, tests: 6, warnings: 0 });
  });
  it('reads a red run and the warning count of a lint summary', () => {
    expect(counts(out.VITEST_RED, out.LINT_WARNINGS)).toEqual({ files: 1, tests: 3, warnings: 18 });
  });
  it('strips colour', () => {
    expect(counts(out.VITEST_COLOURED, out.LINT_COLOURED)).toEqual({ files: 1, tests: 2, warnings: 1 });
  });
  it('takes the last summary, not one a test printed', () => {
    expect(counts(`${out.VITEST_RED}${out.VITEST_GREEN}`).tests).toBe(2);
  });
  it('says unreadable for no tests, garbled output and no output', () => {
    expect(counts(out.VITEST_LOAD_ERROR)).toEqual({ files: 1, tests: 'unreadable', warnings: 0 });
    expect(counts('Test Files: 3', 'nothing')).toEqual({ files: 'unreadable', tests: 'unreadable', warnings: 'unreadable' });
    expect(parseCounts({ testOutput: '', lintOutput: '' })).toEqual({ files: 'unreadable', tests: 'unreadable', warnings: 'unreadable' });
  });
});

const HEAD = 'a'.repeat(40);
const OTHER = 'b'.repeat(40);
const record = (over = {}) => ({
  head: HEAD,
  tree: 'c'.repeat(40),
  clean: true,
  steps: STEPS.map((command) => ({ command, exit: 0 })),
  files: 3,
  tests: 6,
  warnings: 17,
  node: 'v24.0.0',
  modules: 'm1',
  end: '2026-12-22T15:00:00Z',
  ...over,
});
const facts = (over = {}) => ({ records: [record()], head: HEAD, commit: HEAD, commitText: 'aaaaaaa', dirtyNow: [], mutant: null, modulesNow: 'm1', nodeNow: 'v24.0.0', ...over });
const red = (over = {}) => record({ steps: [{ command: STEPS[0], exit: 0 }, { command: STEPS[1], exit: 2 }], ...over });
const reasons = (over) => {
  const v = coveredVerdict(facts(over));
  expect(v.covered).toBe(false);
  expect(v.line.startsWith('not covered: ')).toBe(true);
  return v.line.slice('not covered: '.length).split('; ');
};

describe('coveredVerdict', () => {
  it('is covered for the one good case, with the line B3 spells', () => {
    const line = 'covered: aaaaaaa tree ccccccc, green, 3 files, 6 tests, 17 warnings, 2026-12-22T15:00:00Z';
    expect(coveredVerdict(facts())).toEqual({ covered: true, line });
    expect(coveredLine(record())).toBe(line);
  });
  it('takes the latest record on HEAD: an older red one does not count against it', () => {
    expect(coveredVerdict(facts({ records: [red(), record()] })).covered).toBe(true);
  });
  it('ignores a later record on another HEAD', () => {
    expect(coveredVerdict(facts({ records: [record(), red({ head: OTHER })] })).covered).toBe(true);
  });

  const moved = { head: OTHER, commit: OTHER, commitText: 'bbbbbbb' };
  const cases = [
    ['a new commit, an empty commit or a merge (HEAD moved)', moved, /no verify run on HEAD bbbbbbb.*aaaaaaa/],
    ['no record', { records: [] }, /^no verify record$/],
    ['a dirty tracked file', { dirtyNow: [' M a.txt'] }, /not clean now: a\.txt/],
    ['an untracked file', { dirtyNow: ['?? new.txt'] }, /not clean now: new\.txt/],
    ['a lock change', { dirtyNow: [' M package-lock.json'] }, /not clean now: package-lock\.json/],
    ['a tree dirty at that run', { records: [record({ clean: false })] }, /not clean at that run/],
    ['a red latest run', { records: [red()] }, /latest run on HEAD is red \(npm run lint exit 2\)/],
    ['a red run later on the same HEAD', { records: [record(), red()] }, /latest run on HEAD is red/],
    ['a run of other steps', { records: [record({ steps: [{ command: 'true', exit: 0 }] })] }, /did not run build, lint and test/],
    ['unreadable files', { records: [record({ files: 'unreadable' })] }, /^unreadable files count$/],
    ['unreadable tests', { records: [record({ tests: 'unreadable' })] }, /^unreadable tests count$/],
    ['unreadable warnings', { records: [record({ warnings: 'unreadable' })] }, /^unreadable warnings count$/],
    ['a modules change', { modulesNow: 'm2' }, /node_modules changed/],
    ['no modules marker now', { modulesNow: null }, /no node_modules marker/],
    ['no modules marker at the run', { records: [record({ modules: null })], modulesNow: null }, /no node_modules marker/],
    ['a node change', { nodeNow: 'v25.0.0' }, /node changed \(v24\.0\.0 at the run, v25\.0\.0 now\)/],
    ['a mutant record', { mutant: { file: 'src/x.ts' } }, /a mutant record exists \(src\/x\.ts\)/],
    ['--commit other than HEAD', { commit: OTHER, commitText: 'bbbbbbb' }, /--commit bbbbbbb is not HEAD aaaaaaa/],
    ['an unknown --commit', { commit: null, commitText: 'nope' }, /--commit nope is not HEAD/],
  ];
  for (const [name, over, pattern] of cases) {
    it(`names ${name}, alone`, () => {
      const got = reasons(over);
      expect(got).toHaveLength(1);
      expect(got[0]).toMatch(pattern);
    });
  }
  it('names every failing reason at once', () => {
    expect(reasons({ dirtyNow: ['?? x'], nodeNow: 'v1', mutant: { file: 'f' } }).length).toBe(3);
  });
});
