// The mutant command's pure half (§128 B7-B9; AC4).
import { describe, expect, it } from 'vitest';
import { checkArgs, parseSuite, replaceOnce, restoreAction, resultLine, statusLine } from './mutant-lib.mjs';
import * as out from './test-support/tool-output.mjs';

const args = (over = {}) => ({ file: 'src/a.ts', find: 'a > b', replace: 'a >= b', ...over });

describe('checkArgs', () => {
  it('accepts a good set, also a deleting replace', () => {
    expect(checkArgs(args())).toBeNull();
    expect(checkArgs(args({ replace: '' }))).toBeNull();
  });
  const bad = [
    ['no file', { file: undefined }, /--file/],
    ['no find', { find: undefined }, /--find/],
    ['an empty find', { find: '' }, /--find/],
    ['no replace', { replace: undefined }, /--replace/],
    ['a newline in find', { find: 'a\nb' }, /line break/],
    ['a CR in find', { find: 'a\rb' }, /line break/],
    ['a newline in replace', { replace: 'a\nb' }, /line break/],
    ['a CR in replace', { replace: 'a\rb' }, /line break/],
    ['replace equal to find', { replace: 'a > b' }, /equals --find/],
  ];
  for (const [name, over, pattern] of bad) it(`refuses ${name}`, () => expect(checkArgs(args(over))).toMatch(pattern));
});

describe('replaceOnce', () => {
  it('changes only the found bytes: CRLF, BOM and non-UTF-8 bytes are kept', () => {
    const file = Buffer.concat([Buffer.from('\uFEFFif (a > b) {\r\n  é\r\n}\r\n'), Buffer.from([0xff, 0x00, 0x0a])]);
    const { buf, error } = replaceOnce(file, 'a > b', 'a >= b');
    expect(error).toBeUndefined();
    const at = file.indexOf('a > b');
    expect(buf.equals(Buffer.concat([file.subarray(0, at), Buffer.from('a >= b'), file.subarray(at + 5)]))).toBe(true);
  });
  it('refuses 0 occurrences', () => expect(replaceOnce(Buffer.from('abc'), 'x', 'y').error).toMatch(/0 times/));
  it('refuses 2 occurrences, overlapping ones included', () => {
    expect(replaceOnce(Buffer.from('x x'), 'x', 'y').error).toMatch(/2 times/);
    expect(replaceOnce(Buffer.from('aaa'), 'aa', 'b').error).toMatch(/2 times/);
  });
});

describe('restoreAction', () => {
  const state = (over = {}) => ({ backupHash: 'o', origHash: 'o', mutantHash: 'm', fileHash: 'm', phase: 'applied', pidAlive: false, ...over });
  // B9's order: backup, then pid, then (mutant or restoring) restore, then original clears, else refuse.
  const want = (backupOk, pidAlive, fileHash, phase) => {
    if (!backupOk) return /^refuse:.*backup/;
    if (pidAlive) return /^refuse:.*still running/;
    if (fileHash === 'm' || phase === 'restoring') return /^restore$/;
    return fileHash === 'o' ? /^clear$/ : /^refuse:.*edited/;
  };
  const combos = [true, false].flatMap((backupOk) =>
    [true, false].flatMap((pidAlive) => ['m', 'o', 'x'].flatMap((fileHash) => ['applied', 'restoring'].map((phase) => [backupOk, pidAlive, fileHash, phase]))),
  );
  for (const [backupOk, pidAlive, fileHash, phase] of combos) {
    const expected = want(backupOk, pidAlive, fileHash, phase);
    it(`backup ${backupOk ? 'ok' : 'bad'}, pid ${pidAlive ? 'alive' : 'dead'}, file ${fileHash}, ${phase} -> ${expected.source}`, () => {
      expect(restoreAction(state({ backupHash: backupOk ? 'o' : 'z', pidAlive, fileHash, phase }))).toMatch(expected);
    });
  }
  it('refuses a missing backup', () => expect(restoreAction(state({ backupHash: null }))).toMatch(/^refuse:.*backup/));
});

describe('parseSuite and resultLine', () => {
  const line = (output, code) => resultLine('M1', parseSuite(output, code));
  it('names the first failing test, how many more, and the failed count', () => {
    expect(line(out.VITEST_RED, 1)).toBe('M1: killed by scripts/zz/fail.test.mjs > a group > adds +1 more (2 failed)');
  });
  it('has no "more" for one failing test', () => {
    const one = ' FAIL  a.test.mjs > t\n Test Files  1 failed (1)\n      Tests  1 failed | 4 passed (5)\n';
    expect(line(one, 1)).toBe('M1: killed by a.test.mjs > t (1 failed)');
  });
  it('reports a survivor with the counts', () => {
    expect(parseSuite(out.VITEST_GREEN, 0).kind).toBe('survived');
    expect(line(out.VITEST_GREEN, 0)).toBe('M1: survived, 1 files, 2 tests');
  });
  it('names the failing file of a load or parse error', () => {
    expect(line(out.VITEST_LOAD_ERROR, 1)).toBe('M1: killed by a load error in scripts/zz/load.test.mjs');
    expect(line(out.VITEST_PARSE_ERROR, 1)).toBe('M1: killed by a load error in scripts/zz/syntax.test.mjs');
  });
  it('says so when a red run names no test', () => expect(line('boom', 1)).toBe('M1: killed, test unreadable'));
  it('reads coloured and CRLF output', () => {
    expect(line(out.VITEST_RED.replace(/\n/g, '\r\n').replace(' FAIL ', ' \x1b[41mFAIL\x1b[49m '), 1)).toMatch(/^M1: killed by scripts\/zz\/fail\.test\.mjs > a group > /);
    expect(line(out.VITEST_COLOURED, 0)).toBe('M1: survived, 1 files, 2 tests');
  });
});

describe('statusLine', () => {
  const rec = { file: 'src/a.ts', name: 'M2', startedAt: '2026-12-22T15:00:00Z', phase: 'applied', pid: 12 };
  it('shows file, name, age and whether the pid is alive', () => {
    const now = Date.parse('2026-12-22T15:03:00Z');
    expect(statusLine(rec, false, now)).toBe('mutant M2 in src/a.ts, 3m old, pid 12 not running, phase applied');
    expect(statusLine(rec, true, now)).toMatch(/pid 12 running/);
  });
});
