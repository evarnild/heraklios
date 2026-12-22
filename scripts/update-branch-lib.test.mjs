import { describe, expect, it } from 'vitest';
import {
  conflictReport, countUpdateMerges, exitCode, gitVersionOk, mergeVerdict, parseMergeTree, parseUpdateArgs,
  resultLine, updateDecision, updateMessage, updateSubjectRe,
} from './update-branch-lib.mjs';

/** Facts under which an update would go ahead; each case breaks one check and every LATER one too. */
const good = () => ({
  id: '5', branch: 'feat/5-x', whoamiOk: true, holderState: 'mine', holder: 'eric@new-lenovo',
  hasWorktree: true, worktreeBranch: 'feat/5-x', dirty: false, operation: null, leftoverUpdate: false,
  sessionHeld: false, originNote: null, behind: 2, ahead: 3, priorMerge: false, merge: { conflict: false, paths: [] },
});
// Each step: a break, plus the facts every later check also fails on.
const ORDER = [
  ['whoami', { whoamiOk: false }],
  ['holder', { holderState: 'other', holder: 'bob@x' }],
  ['no-worktree', { hasWorktree: false }],
  ['wrong-branch', { worktreeBranch: 'feat/9-y' }],
  ['dirty', { dirty: true }],
  ['in-progress', { operation: 'rebase' }],
  ['session', { sessionHeld: true }],
  ['origin-ahead', { originNote: 'behind origin 1' }],
  ['diverged', { originNote: 'diverged' }],
  ['no-own-commits', { ahead: 0 }],
  ['prior-merge', { priorMerge: true }],
];

describe('updateDecision (B2)', () => {
  it('would update when every check holds', () => {
    expect(updateDecision(good())).toEqual({ result: 'would update' });
  });
  ORDER.forEach(([key, brk], i) => {
    it(`${key} is the reason with every later check also failing`, () => {
      const later = Object.assign({}, ...ORDER.slice(i).map(([, b]) => b));
      const facts = { ...good(), ...later, hasWorktree: key === 'no-worktree' ? false : later.hasWorktree ?? true };
      // origin-ahead and diverged share one fact: the later one wins, so set them by hand.
      if (key === 'origin-ahead') facts.originNote = 'behind origin 1';
      const d = updateDecision(facts);
      expect(d.result).toBe('skipped');
      expect(d.key).toBe(key);
      expect(brk).toBeTruthy();
    });
  });
  it('not behind is up to date, even with no own commits', () => {
    expect(updateDecision({ ...good(), behind: 0, ahead: 0 })).toEqual({ result: 'up to date' });
  });
  it('a conflict gives its paths', () => {
    expect(updateDecision({ ...good(), merge: { conflict: true, paths: ['a.txt'] } })).toEqual({ result: 'conflict', paths: ['a.txt'] });
  });
  it('an unchecked merge reads as would update', () => {
    expect(updateDecision({ ...good(), merge: null })).toEqual({ result: 'would update', unchecked: true });
  });
  it('a left-over update merge is not a dirty or in-progress skip, and says restart', () => {
    const d = updateDecision({ ...good(), leftoverUpdate: true, dirty: true, operation: 'merge' });
    expect(d).toEqual({ result: 'would update', restart: true });
  });
  it('a left-over update does not hide a later reason', () => {
    expect(updateDecision({ ...good(), leftoverUpdate: true, dirty: true, operation: 'merge', sessionHeld: true }).key).toBe('session');
  });
  it('another merge in progress is a skip', () => {
    expect(updateDecision({ ...good(), dirty: true, operation: 'merge' }).key).toBe('dirty');
    expect(updateDecision({ ...good(), operation: 'merge' }).reason).toBe('in progress: merge');
  });
  it('unpushed commits do not block', () => {
    expect(updateDecision({ ...good(), originNote: 'unpushed 2' }).result).toBe('would update');
  });
});

describe('exitCode (B7)', () => {
  it.each([
    ['updated', 0], ['up to date', 0], ['skipped', 0], ['would update', 0],
    ['conflict', 4], ['not clean', 4], ['would conflict', 4], ['red', 5], ['refused', 1],
  ])('%s is %i', (r, code) => {
    expect(exitCode(r)).toBe(code);
    expect(exitCode({ result: r })).toBe(code);
  });
});

describe('updateMessage (B5)', () => {
  it('has the subject alone without run or trailers', () => {
    expect(updateMessage({ id: '5', mainShort: 'abc1234' })).toBe('\u00a75: update from main (abc1234)\n');
  });
  it('has the Run line only with --run, then trailers after a blank line', () => {
    const m = updateMessage({ id: '5', mainShort: 'abc1234', run: 'eric@new-lenovo /auto 5', trailers: ['Co-Authored-By: X'] });
    expect(m).toBe('\u00a75: update from main (abc1234)\n\nRun: eric@new-lenovo "/auto 5"\n\nCo-Authored-By: X\n');
    expect(updateMessage({ id: '5', mainShort: 'a', trailers: ['T: 1'] })).toBe('\u00a75: update from main (a)\n\nT: 1\n');
  });
  it('keeps a quote in the words from breaking the Run line', () => {
    expect(updateMessage({ id: '5', mainShort: 'a', run: 'e@c say "go"' })).toContain('Run: e@c "say \'go\'"');
  });
  it('matches its own subject pattern', () => {
    expect(updateSubjectRe().test(updateMessage({ id: '12', mainShort: 'ab' }).split('\n')[0])).toBe(true);
  });
});

describe('countUpdateMerges (B18)', () => {
  const subjects = ['\u00a75: update from main (a)', '\u00a75: update from main (b)', '\u00a79: update from main (c)', '\u00a75: implement update from main (x)', 'Merge \u00a75: t', '\u00a75: update from main'];
  it('counts only update subjects, by id', () => {
    expect(countUpdateMerges(subjects)).toEqual({ total: 3, byId: { 5: 2, 9: 1 } });
  });
  it('with an id counts that intent only, and 15 is not 5', () => {
    expect(countUpdateMerges(subjects, 5).total).toBe(2);
    expect(countUpdateMerges(['\u00a715: update from main (z)'], 5).total).toBe(0);
  });
});

describe('gitVersionOk', () => {
  it.each([['git version 2.37.9', false], ['git version 2.38.0', true], ['git version 2.47.0.windows.1', true], ['git version 3.0.0', true], ['git version 1.9.9', false], ['nothing', false]])('%s', (t, ok) => {
    expect(gitVersionOk(t)).toBe(ok);
  });
});

describe('parseUpdateArgs', () => {
  it('reads id, flags and repeatable trailers', () => {
    expect(parseUpdateArgs(['12', '--check', '--trailer', 'A: 1', '--trailer', 'B: 2', '--run', 'e@c /auto 12', '--no-merge-check'])).toEqual({
      id: '12', check: true, trailers: ['A: 1', 'B: 2'], run: 'e@c /auto 12', noMergeCheck: true,
    });
  });
  it('rejects anything else', () => {
    expect(() => parseUpdateArgs(['12', '--force'])).toThrow(/unexpected/);
    expect(() => parseUpdateArgs(['12', '13'])).toThrow(/unexpected/);
    expect(() => parseUpdateArgs([])).toThrow(/usage/);
    expect(() => parseUpdateArgs(['1', '--run', ' '])).toThrow(/--run/);
  });
});

describe('parseMergeTree', () => {
  it('is clean on exit 0', () => {
    expect(parseMergeTree('abc123\n', 0)).toEqual({ tree: 'abc123', conflict: false, paths: [] });
  });
  it('lists the conflicted paths once on exit 1', () => {
    expect(parseMergeTree('abc123\na.txt\nb.txt\na.txt\n\nAuto-merging', 1)).toEqual({ tree: 'abc123', conflict: true, paths: ['a.txt', 'b.txt'] });
  });
  it('throws on any other exit', () => {
    expect(() => parseMergeTree('', 128)).toThrow(/exit 128/);
  });
});

describe('mergeVerdict (B14)', () => {
  const ok = { parents: ['p1', 'p2xxxxxxx'], p2InMain: true, conflict: false, treeEqual: true };
  it('is clean when all hold', () => expect(mergeVerdict(ok)).toEqual({ clean: true, p2: 'p2xxxxxxx' }));
  it('blocks three parents', () => expect(mergeVerdict({ ...ok, parents: ['a', 'b', 'c'] })).toEqual({ clean: false, why: '3 parents' }));
  it('blocks a second parent outside main', () => expect(mergeVerdict({ ...ok, p2InMain: false }).why).toBe('second parent p2xxxxx is not in main'));
  it('accepts a second parent that adds nothing to main (G1 b)', () => expect(mergeVerdict({ ...ok, p2InMain: false, p2AddsNothing: true }).clean).toBe(true));
  it('blocks conflicting parents', () => expect(mergeVerdict({ ...ok, conflict: true }).why).toBe('its parents conflict'));
  it('blocks a tree that is not the merge', () => expect(mergeVerdict({ ...ok, treeEqual: false }).why).toBe("its tree is not git's merge of its parents"));
});

describe('conflictReport and resultLine', () => {
  it('names the main commits with their section ids', () => {
    expect(conflictReport(['a', 'b'], [{ hash: 'abcdef123', subject: '\u00a77: change a' }, { hash: '1234567890', subject: 'plain' }])).toEqual([
      'conflict: a, b', '  main abcdef1 \u00a77 \u00a77: change a', '  main 1234567 plain',
    ]);
  });
  it('prints one line per result', () => {
    expect(resultLine({ result: 'skipped', reason: 'session holds it' })).toBe('skipped: session holds it');
    expect(resultLine({ result: 'updated', old: 'a', new: 'b', mainShort: 'c', count: 3 })).toBe('updated a..b (main c, +3 commits from main)');
    expect(resultLine({ result: 'conflict', paths: ['x', 'y'] })).toBe('conflict: x, y');
    expect(resultLine({ result: 'up to date' })).toBe('up to date');
  });
});
