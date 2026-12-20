import { describe, expect, it } from 'vitest';
import { formatInbox, inboxItems, waitingSection } from './inbox-lib.mjs';

const entry = (id, over = {}) => ({ id, title: `T${id}`, status: 'in-review', gates: 'I·S·P', auto: '', merged: null, blocked_by: [], blocked_by_open: [], ...over });
const at = (id, stop, over = {}) => entry(id, { auto: `auto · r1 · ${stop}`, ...over });

describe('inboxItems', () => {
  it('maps each stop kind to its answer words and rank', () => {
    const items = inboxItems([
      at(1, 'spec drafted, waiting for spec_accepted'),
      at(2, 'decision needed'),
      at(3, 'escalate, owner reads the diff'),
      at(4, 'live check owed'),
      at(5, 'out of rounds, open findings below'),
      at(6, 'ready for /deliver'),
      entry(7),
      entry(8, { blocked_by_open: [6] }),
      at(9, 'red verify'),
    ]);
    const by = Object.fromEntries(items.map((i) => [i.id, i]));
    expect(by[1]).toMatchObject({ answer: 'spec accepted 1', rank: 3, kind: 'spec-gate' });
    expect(by[2]).toMatchObject({ answer: 'answer in review.md, then `/drain`', rank: 2 });
    expect(by[3]).toMatchObject({ answer: 'read the diff, then /auto 3', rank: 2 });
    expect(by[4]).toMatchObject({ answer: 'live check approved 4, then /deliver 4', rank: 4 });
    expect(by[5]).toMatchObject({ answer: 'say how to continue §5 by hand', rank: 5 });
    expect(by[6]).toMatchObject({ answer: '/deliver 6', rank: 6 });
    expect(by[7]).toMatchObject({ answer: 'say /drain or /auto 7', rank: 7, stop: 'no run yet' });
    expect(by[8]).toMatchObject({ answer: '/auto 8 after §6 merges', rank: 7 });
    expect(by[9]).toMatchObject({ answer: 'say the cause is cleared, then `/drain`', rank: 2 });
  });

  it('orders by B8: unblock, spec, live check, by hand, delivery, uncovered, rebase', () => {
    const entries = [entry(7), at(6, 'ready for /deliver'), at(5, 'out of rounds'), at(4, 'live check owed'), at(3, 'spec drafted'), at(2, 'critical finding')];
    expect(inboxItems(entries, { behind: [{ id: 3, behind: 2 }] }).map((i) => `${i.id}:${i.kind}`)).toEqual([
      '2:needs-answer',
      '3:spec-gate',
      '4:live-check',
      '5:by-hand',
      '6:ready',
      '7:uncovered',
      '3:behind',
    ]);
  });

  it('lists a blocker of another open intent first, and blockers before the intents they block', () => {
    const entries = [
      at(105, 'decision needed'),
      at(121, 'ready for /deliver', { blocked_by: [{ id: 120, reason: '' }], blocked_by_open: [120] }),
      at(120, 'ready for /deliver'),
      at(119, 'ready for /deliver'),
    ];
    expect(inboxItems(entries).map((i) => i.id)).toEqual([120, 105, 119, 121]);
    expect(inboxItems(entries)[0].rank).toBe(1);
  });

  it('orders a chain by open ancestors when ids disagree', () => {
    const entries = [
      at(130, 'ready for /deliver', { blocked_by_open: [125], blocked_by: [{ id: 125, reason: '' }] }),
      at(125, 'ready for /deliver', { blocked_by: [{ id: 140, reason: '' }], blocked_by_open: [140] }),
      at(140, 'ready for /deliver'),
    ];
    expect(inboxItems(entries).map((i) => i.id)).toEqual([140, 125, 130]);
  });

  it('skips what the drain moves, what waits for a merge, and what is not open', () => {
    const entries = [
      entry(1, { auto: 'auto · r1' }),
      entry(2, { auto: 'auto · blocked by 9', blocked_by_open: [9] }),
      entry(3, { status: 'done', merged: 'abc1234', auto: 'auto · ready for /deliver' }),
      entry(4, { status: 'draft', gates: '-·-·-' }),
    ];
    expect(inboxItems(entries)).toEqual([]);
  });

  it('adds a rebase item only for an open intent that is behind', () => {
    const entries = [entry(1, { auto: 'auto · r1' }), entry(2, { status: 'done', merged: 'x' })];
    const got = inboxItems(entries, { behind: [{ id: 1, behind: 3 }, { id: 2, behind: 1 }, { id: 99, behind: 1 }, { id: 1, behind: 0 }] });
    expect(got.map((i) => [i.id, i.answer])).toEqual([[1, 'rebase 1']]);
  });

  it('carries a live-check page link only for a live-check stop', () => {
    const entries = [at(4, 'live check owed'), at(6, 'ready for /deliver')];
    const got = inboxItems(entries, { reviewLinks: { 4: 'https://example.test/p', 6: 'https://example.test/q' } });
    expect(got.find((i) => i.id === 4).link).toBe('https://example.test/p');
    expect(got.find((i) => i.id === 6).link).toBeUndefined();
  });
});

describe('formatInbox', () => {
  it('says nothing waits for an empty list', () => {
    expect(formatInbox([])).toBe('Nothing waits on you.');
  });
  it('prints the same items the JSON holds', () => {
    const items = inboxItems([at(4, 'live check owed')], { reviewLinks: { 4: 'https://example.test/p' } });
    const text = formatInbox(items);
    for (const part of [`§${items[0].id}`, items[0].title, items[0].stop, items[0].answer, items[0].link]) expect(text).toContain(part);
  });
});

describe('waitingSection (npm run sessions)', () => {
  it('is empty when nothing waits, so the section is omitted', () => {
    expect(waitingSection([])).toBe('');
  });
  it('has a heading, then the same list as the inbox', () => {
    const items = inboxItems([at(4, 'live check owed')]);
    expect(waitingSection(items)).toBe(`Waiting on you\n${formatInbox(items)}`);
  });
});
