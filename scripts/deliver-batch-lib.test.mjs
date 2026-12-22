import { describe, expect, it } from 'vitest';
import { batchOf, clearPushedStops, pushPlan, undoPlan, unfinishedOf, wasUndone } from './deliver-batch-lib.mjs';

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
