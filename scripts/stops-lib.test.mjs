import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { BLOCKER_STOPS, BY_HAND, CONFLICT, DELIVERED, DIFF_READ, isKnownStop, LIVE_CHECK, lowersAutonomy, NEEDS_ANSWER, parseAutoColumn, READY, RED, SPEC_GATE, stopKind } from './stops-lib.mjs';

describe('stopKind', () => {
  const cases = [
    [null, 'none'],
    ['', 'none'],
    ['spec questions', 'needs-answer'],
    ['decision needed', 'needs-answer'],
    ['spec or plan amendment needed', 'needs-answer'],
    ['critical finding', 'needs-answer'],
    ['plan exists unapproved, owner decides', 'needs-answer'],
    ['plan found the spec incomplete', 'needs-answer'],
    ['spec drafted, waiting for spec_accepted', 'spec-gate'],
    ['live check owed', 'live-check'],
    ['escalate, owner reads the diff', 'diff-read'],
    ['out of rounds, open findings below', 'by-hand'],
    ['blocked by 110', 'blocker'],
    ['blocked_by record broken', 'blocker'],
    ['ready for /deliver', 'ready'],
    ['red verify', 'red'],
    ['red check:intent', 'red'],
    ['agent error', 'red'],
    ['re-check mismatch', 'red'],
    ['mutant left in worktree', 'red'],
    ['live check mismatch', 'red'],
    ['ship dry-run blocked', 'red'],
    ['worktree held by another session', 'red'],
    ['too many sessions', 'red'],
    ['update from main red', 'red'],
    ['update from main conflict', 'conflict'],
    ['update from main conflict: a.txt', 'conflict'],
    ['something nobody listed', 'red'],
  ];
  for (const [reason, kind] of cases) it(`${JSON.stringify(reason)} is ${kind}`, () => expect(stopKind(reason)).toBe(kind));

  it('every reason the auto skill writes is in a list', () => {
    const text = readFileSync(new URL('../.claude/skills/auto/SKILL.md', import.meta.url), 'utf8').replace(/\s+/g, ' ');
    const reasons = [...text.matchAll(/auto_stopped: `?([^`<]+?)(?:`| \(| and |\.|$)/g)].map((m) => m[1].trim());
    expect(reasons.length).toBeGreaterThan(8);
    for (const r of reasons) {
      if (/^(<reason>|empty)/.test(r)) continue;
      expect(isKnownStop(r), r).toBe(true);
    }
  });
  it('the two push stops are known stops (§112 B4)', () => {
    expect(isKnownStop('branch push rejected')).toBe(true);
    expect(isKnownStop('branch push refused')).toBe(true);
  });
  it('the mutant stop is a known red stop (§128 B12)', () => {
    expect(isKnownStop('mutant left in worktree')).toBe(true);
    expect(stopKind('mutant left in worktree')).toBe('red');
    expect(stopKind('mutant left in worktree, was: decision needed')).toBe('red'); // the start of the text sorts it
  });
  it('the two update stops are known stops (§123 B20)', () => {
    expect(isKnownStop('update from main red')).toBe(true);
    expect(isKnownStop('update from main conflict')).toBe(true);
    expect(CONFLICT).toEqual(['update from main conflict']);
  });
  it('the needs-answer list keeps "critical finding"', () => expect(NEEDS_ANSWER).toContain('critical finding'));
});

describe('parseAutoColumn', () => {
  it('reads the queue column', () => {
    expect(parseAutoColumn('')).toEqual({ authorized: false, round: null, stopped: null });
    expect(parseAutoColumn(undefined)).toEqual({ authorized: false, round: null, stopped: null });
    expect(parseAutoColumn('auto')).toEqual({ authorized: true, round: null, stopped: null });
    expect(parseAutoColumn('auto · r2')).toEqual({ authorized: true, round: 2, stopped: null });
    expect(parseAutoColumn('auto · r2 · live check owed')).toEqual({ authorized: true, round: 2, stopped: 'live check owed' });
    expect(parseAutoColumn('auto · r1 · a · b')).toEqual({ authorized: true, round: 1, stopped: 'a · b' });
    expect(parseAutoColumn('auto · blocked by 110')).toEqual({ authorized: true, round: null, stopped: 'blocked by 110' });
  });
});

describe('§116 delivered and lowering (AC6)', () => {
  it('stopKind reads the delivered stop, and undone is a red', () => {
    expect(stopKind('delivered, push pending')).toBe('delivered');
    expect(isKnownStop('delivered, push pending')).toBe(true);
    expect(stopKind('undone, rebase needed')).toBe('red');
    expect(isKnownStop('undone, rebase needed')).toBe(true);
  });
  const lists = { NEEDS_ANSWER, BY_HAND, BLOCKER_STOPS, SPEC_GATE, LIVE_CHECK, DIFF_READ, READY, CONFLICT, RED, DELIVERED };
  for (const [name, list] of Object.entries(lists)) {
    const stays = ['BLOCKER_STOPS', 'SPEC_GATE', 'DELIVERED'].includes(name);
    for (const reason of list) it(`${name}: ${reason} ${stays ? 'does not lower' : 'lowers'} the level`, () => expect(lowersAutonomy(reason)).toBe(!stays));
  }
  it('lowers for an unknown reason (fail safe) and not for no stop', () => {
    expect(lowersAutonomy('something new')).toBe(true);
    expect(lowersAutonomy('')).toBe(false);
    expect(lowersAutonomy(null)).toBe(false);
  });
});
