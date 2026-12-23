import { describe, expect, it } from 'vitest';
import { batchOf, clearPushedStops, pushPlan, undoPlan, unfinishedOf, wasUndone, byHandUndo, isOpen, mainRefusal, storyOf, undoneLiveCheck, undoneOnly } from './deliver-batch-lib.mjs';

// §116 review round 3, F4: the subjects are told apart by the whole of `§<id>:` and only at their start.
describe('one intent\u2019s story is not another\u2019s (\u00a7116 F4)', () => {
  const open = (subject) => storyOf([{ hash: 'b', subject }, { hash: 'a', subject: 'Merge \u00a77: x' }], '7');
  it('a revert of \u00a770 does not undo \u00a77', () => {
    expect(open('Revert \u00a770: y (auto-delivered, undone before push)')).toMatchObject({ undone: false, live: [{ hash: 'a' }] });
  });
  it('a booking subject counts only where it starts the subject', () => {
    expect(open('\u00a78: note on \u00a77: merged (abc1234)').merges[0].state).toBe('open');
    expect(open('\u00a77: merged (abc1234); status done; delivered by a@b').merges[0].state).toBe('booked');
  });
});

const booked = (delivered) => ({ status: 'done', merged: 'abc1234', delivered });
const metaById = { 5: booked('2026-12-22T09:00Z by-auto a@b'), 6: booked('2026-12-22T09:00Z a@b'), 7: { status: 'in-review' } };
const subjects = ['§5: merged (x); status done; delivered by a@b', 'Merge §7: c', 'Merge §6: b', 'Merge §5: a', 'Merge origin/main into main (§9 delivery, x)'];

describe('the push batch (§116 AC7)', () => {
  it('takes only Merge subjects whose record says by-auto', () => expect(batchOf({ subjects, metaById })).toEqual(['5']));
  it('knows an unfinished merge, unless it was undone', () => {
    expect(unfinishedOf({ subjects, metaById })).toEqual(['7']);
    expect(unfinishedOf({ subjects: ['Revert §7: c (auto-delivered, undone before push)', ...subjects], metaById })).toEqual([]);
    expect(wasUndone(['Merge §7: c', 'Revert §7: c'], 7)).toBe(false);
  });
  it('refuses a batch with an owed read, naming it, and ignores one outside the batch', () => {
    expect(pushPlan({ batch: ['5'], owedReads: ['6'] })).toEqual({ ok: true });
    const r = pushPlan({ batch: ['5', '8'], owedReads: ['8'] });
    expect(r.ok).toBe(false);
    expect(r.message).toContain('§8');
    expect(r.message).not.toContain('§5');
  });
});

describe('undoPlan and clearPushedStops (§116 AC7)', () => {
  const text = ['id: 5', 'status: done', 'review_tier:', 'autonomy: deliver 2026-12-01T10:00Z a@b', 'merged: abc1234    # x', 'delivered: 2026-12-22T09:00Z by-auto a@b    # run: a@b', 'auto_stopped: delivered, push pending', ''].join('\r\n');
  const input = { metadataText: text, id: 5, title: 'T', who: 'c@d', words: 'undo "5"', mergeOnOrigin: false };
  it('writes the revert subject and the record, keeping CRLF', () => {
    const r = undoPlan(input);
    expect(r.subject).toBe('Revert §5: T (auto-delivered, undone before push)');
    expect(r.text).toBe(['id: 5', 'status: in-review', 'review_tier:', 'autonomy: supervised    # undone: c@d: "undo \'5\'"', 'merged:', 'delivered:', 'auto_stopped: undone, rebase needed', ''].join('\r\n'));
  });
  it('refuses a merge on origin, and a delivery a person made', () => {
    expect(undoPlan({ ...input, mergeOnOrigin: true }).message).toContain('new intent');
    const owners = text.replace('by-auto ', '');
    expect(undoPlan({ ...input, metadataText: owners }).ok).toBe(false);
  });
  it('empties only a delivered stop', () => {
    expect(clearPushedStops(text)).toContain('auto_stopped:\r\n');
    expect(clearPushedStops('auto_stopped: red verify\n')).toBe('auto_stopped: red verify\n');
  });
});

describe('a finished auto merge that waits for the push (A2)', () => {
  const book = '§6: merged (abc); status done; delivered by a@b; push pending';
  it('is in the batch by its bookkeeping subject, until a newer merge or an undo', () => {
    expect(batchOf({ subjects: [book, ...subjects], metaById })).toEqual(['6', '5']);
    expect(batchOf({ subjects: ['Merge §6: again', book, ...subjects], metaById })).toEqual(['5']);
    expect(batchOf({ subjects: ['Revert §6: b', book, ...subjects], metaById })).toEqual(['5']);
  });
});

/** Commits newest first, from subjects written oldest first. */
const story = (...oldestFirst) => oldestFirst.map((subject, i) => ({ hash: `h${i}`, subject })).reverse();
const MERGE = 'Merge §7: c';
const BOOK = '§7: merged (abc1234); status done; delivered by a@b';
const REVERT = 'Revert §7: c (auto-delivered, undone before push)';

describe('storyOf (§116)', () => {
  it('tells which merges are open, booked or undone, over any number of them', () => {
    expect(storyOf(story(MERGE), 7)).toMatchObject({ live: [{ hash: 'h0', state: 'open' }], undone: false });
    const two = storyOf(story(MERGE, 'Merge §8: d', MERGE, BOOK), 7);
    expect(two.live.map((m) => [m.hash, m.state, m.books])).toEqual([['h0', 'booked', []], ['h2', 'booked', ['h3']]]);
    const undone = storyOf(story(MERGE, MERGE, BOOK, REVERT), 7);
    expect(undone).toMatchObject({ live: [], undone: true, revert: 'h3' });
    expect(undone.group.map((m) => m.hash)).toEqual(['h0', 'h1']);
    const again = storyOf(story(MERGE, BOOK, REVERT, MERGE), 7);
    expect([again.undone, again.live.map((m) => m.hash), again.group.map((m) => m.hash)]).toEqual([false, ['h3'], ['h0']]);
    expect(storyOf(story('Merge §70: other'), 7).merges).toEqual([]);
  });
  it('is pending only when the newest booking carries the mark and nothing came after', () => {
    const marked = `${BOOK}; push pending`;
    expect(storyOf(story(MERGE, marked), 7).pending).toBe(true);
    expect(storyOf(story(MERGE, marked, REVERT), 7).pending).toBe(false);
    expect(storyOf(story(MERGE, marked, MERGE), 7).pending).toBe(false);
  });
  it('isOpen: a second unbooked merge counts although the record says done, a merge booked by hand does not', () => {
    const done = { status: 'done', merged: 'abc1234' };
    expect(isOpen(storyOf(story(MERGE, BOOK, MERGE), 7), done)).toBe(true);
    expect(isOpen(storyOf(story(MERGE), 7), done)).toBe(false);
    expect(isOpen(storyOf(story(MERGE), 7), {})).toBe(true);
  });
  it('undoneOnly: the ids with nothing left standing', () => {
    expect(undoneOnly(story(MERGE, REVERT, 'Merge §8: d'))).toEqual(['7']);
    expect(undoneOnly(story(MERGE, REVERT, MERGE))).toEqual([]);
  });
});

describe('what an undo by hand, an old approval and main\'s record say (§116)', () => {
  it('byHandUndo prints the reverts, every record line and the subject', () => {
    const text = byHandUndo({ reverts: [['b1'], ['-m', '1', 'm1']], dir: 'intents/7-x', who: 'a@b', words: 'undo "§7"', subject: 'Revert §7: the `x` (auto-delivered, undone before push)' });
    for (const line of ['git revert --no-commit b1', 'git revert --no-commit -m 1 m1', 'status: in-review', 'merged:', 'delivered:', 'live_checked:', "autonomy: supervised    # undone: a@b: \"undo '§7'\"", 'auto_stopped: undone, rebase needed', 'git commit -m "Revert §7: the \\`x\\` (auto-delivered, undone before push)"']) {
      expect(text).toContain(line);
    }
  });
  it('undoneLiveCheck: the reverted record, or an earlier stamp; a later approval counts', () => {
    const at = Date.parse('2026-12-22T10:00:30Z') / 1000;
    const reverts = [{ at, line: 'live_checked: 2026-12-22T10:00Z by-agent a@b' }];
    expect(undoneLiveCheck('live_checked: 2026-12-22T10:00Z by-agent a@b', reverts)).toBe(true);
    expect(undoneLiveCheck('live_checked: 2026-12-22T09:59Z a@b', reverts)).toBe(true);
    expect(undoneLiveCheck('live_checked: 2026-12-21 by-agent', reverts)).toBe(true);
    expect(undoneLiveCheck('live_checked: 2026-12-22T10:00Z a@b    # again', reverts)).toBe(false);
    expect(undoneLiveCheck('live_checked: 2026-12-22 by-agent', reverts)).toBe(false);
    expect(undoneLiveCheck('live_checked:', reverts)).toBe(false);
    expect(undoneLiveCheck('live_checked: 2020-01-01', [])).toBe(false);
  });
  it('mainRefusal: open, or lowered since the newest level', () => {
    const since = Date.parse('2026-12-22T10:00:30Z') / 1000;
    expect(mainRefusal({ id: 7, open: true, since: 0, stamps: [] })).toMatch(/without its bookkeeping/);
    expect(mainRefusal({ id: 7, open: false, since: 0, stamps: [] })).toBeNull();
    expect(mainRefusal({ id: 7, open: false, since, stamps: ['2026-12-22T10:00Z'] })).toMatch(/lowered or undone/);
    expect(mainRefusal({ id: 7, open: false, since, stamps: ['2026-12-01T10:00Z', '2026-12-22T10:01Z'] })).toBeNull();
  });
});
