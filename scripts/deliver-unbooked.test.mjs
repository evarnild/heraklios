// §116 F1 and F8 (A2): a merge a red verify left unbooked. Throwaway repositories only.
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { existsSync } from 'node:fs';
import { createWorld, VERIFY_RED } from './test-support/auto-world.mjs';

let w;
beforeEach(() => {
  w = createWorld();
});
afterEach(() => w.destroy());

const redAuto = (id) => {
  const made = w.makeIntent(id);
  expect(w.ship([String(id), '--auto'], VERIFY_RED).status).toBe(1);
  return made;
};

describe('another intent\u2019s unbooked merge (F1)', { timeout: 120_000 }, () => {
  it('stops a plain delivery, naming it, so it is never published', () => {
    redAuto(61);
    w.stop(61, 'red verify after the auto merge');
    w.makeIntent(62, { autonomy: 'supervised' });
    const [head, origin] = [w.head(), w.originMain()];
    const r = w.ship(['62']);
    expect(r.status, r.out).toBe(1);
    expect(r.out).toMatch(/STOPPED\s+start\s+§61 is merged into main but not booked/);
    expect(w.head()).toBe(head);
    expect(w.originMain()).toBe(origin);
  });

  it('lets the same id be finished, and with no batch waiting it pushes as before', () => {
    const made = redAuto(63);
    w.stop(63, 'red verify after the auto merge');
    const r = w.ship(['63']);
    expect(r.status, r.out).toBe(0);
    expect(w.originMain()).toBe(w.head());
    expect(existsSync(made.path)).toBe(false);
  });
});

describe('finishing an unbooked auto merge while a batch waits (F8, A2)', { timeout: 120_000 }, () => {
  const batchAndRed = () => {
    w.auto(51);
    w.stop(51);
    const made = redAuto(52);
    w.stop(52, 'red verify after the auto merge');
    return made;
  };

  it('verifies and books it, without pushing, and "push main" sends and cleans it up', () => {
    const made = batchAndRed();
    const origin = w.originMain();
    const r = w.ship(['52']);
    expect(r.status, r.out).toBe(0);
    expect(w.originMain()).toBe(origin);
    expect(r.out).toMatch(/n\/a\s+push\s+push pending/);
    expect(existsSync(made.path)).toBe(true);
    expect(w.meta(52)).toMatch(/^status: done$/m);
    expect(w.meta(52)).toMatch(/^delivered: \S+Z tester@desk$/m);
    expect(w.meta(52)).toMatch(/^auto_stopped: delivered, push pending$/m);
    const push = w.ship(['--push']);
    expect(push.status, push.out).toBe(0);
    expect(push.out).toMatch(/batch\s+§51, §52|batch\s+§52, §51/);
    expect(w.originMain()).toBe(w.head());
    expect(existsSync(made.path)).toBe(false);
    expect(w.git(w.repo, 'branch', '--list', made.branch)).toBe('');
    expect(w.meta(52)).toMatch(/^auto_stopped:$/m);
  });

  it('blocks the push on the finished one\u2019s owed read, and can still be undone', () => {
    w.auto(51);
    w.makeIntent(52, { sampled: 'no' });
    expect(w.ship(['52', '--auto'], VERIFY_RED).status).toBe(1);
    w.stop(52, 'red verify after the auto merge');
    expect(w.ship(['52']).status).toBe(0);
    w.change(w.repo, 'intents/52-t52/review.md', (t) => t.replace('sampled: no', 'sampled: yes'));
    w.commit(w.repo, '§52: sampled');
    const r = w.ship(['--push']);
    expect(r.status, r.out).toBe(1);
    expect(r.out).toMatch(/sampled diff read is owed.*§52/);
    w.git(w.repo, 'revert', '--no-edit', 'HEAD'); // the hand edit above, so the undo sees the delivery as booked
    const undo = w.ship(['52', '--undo', '--words', 'undo 52']);
    expect(undo.status, undo.out).toBe(0);
    expect(w.has('docs', 't52.md')).toBe(false);
  });

  it('a dry run shows push and remove as not done now, and another id still waits', () => {
    batchAndRed();
    expect(w.ship(['52', '--dry-run']).out).toMatch(/n\/a\s+push/);
    w.makeIntent(53, { autonomy: 'supervised' });
    expect(w.ship(['53']).out).toMatch(/say `push main` first/);
  });
});

describe('what --auto refuses in a review (F2, F14)', { timeout: 120_000 }, () => {
  it.each([
    ['diff-read: needed', { diffRead: 'needed \u2014 many hunks' }, /diff-read is needed/],
    ['no sampled: line', { sampled: null }, /no sampled: line/],
  ])('stops at the preconditions on %s', (_name, review, why) => {
    w.makeIntent(65, review);
    const head = w.head();
    const r = w.ship(['65', '--auto']);
    expect(r.status, r.out).toBe(1);
    expect(r.out).toMatch(why);
    expect(r.out).toMatch(/STOPPED\s+preconditions/);
    expect(w.head()).toBe(head);
  });
});
