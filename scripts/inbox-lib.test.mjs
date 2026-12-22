import { describe, expect, it } from 'vitest';
import { behindRows, formatInbox, inboxItems, readOwed, waitingSection } from './inbox-lib.mjs';
import { owedReadsOf } from './inbox-io.mjs';

const entry = (id, over = {}) => ({ id, title: `T${id}`, status: 'in-review', gates: 'I·S·P', auto: '', merged: null, blocked_by: [], blocked_by_open: [], ...over });
const at = (id, stop, over = {}) => entry(id, { auto: `auto · r1 · ${stop}`, ...over });

describe('inboxItems', () => {
  it('maps each stop kind to its answer words and rank', () => {
    const items = inboxItems([
      at(1, 'spec drafted, waiting for spec_accepted', { gates: 'I·-·-' }),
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
    expect(by[2]).toMatchObject({ answer: 'answer in review.md → Findings, then `/drain`', rank: 2 });
    expect(by[3]).toMatchObject({ answer: 'read the diff, then /auto 3', rank: 2 });
    expect(by[4]).toMatchObject({ answer: 'live check approved 4, then /deliver 4', rank: 4 });
    expect(by[5]).toMatchObject({ answer: 'say how to continue §5 by hand', rank: 5 });
    expect(by[6]).toMatchObject({ answer: '/deliver 6', rank: 6 });
    expect(by[7]).toMatchObject({ answer: 'say /drain or /auto 7', rank: 7, stop: 'no run yet' });
    expect(by[8]).toMatchObject({ answer: '/auto 8 after §6 merges', rank: 7 });
    expect(by[9]).toMatchObject({ answer: 'say the cause is cleared, then `/drain`', rank: 2 });
  });

  it('names the file to answer in by stop (§124 B23)', () => {
    const answer = (stop) => inboxItems([at(1, stop)])[0].answer;
    expect(answer('spec questions')).toBe('answer in spec.md → Decisions, then `/drain`');
    expect(answer('plan found the spec incomplete')).toBe('answer in plan.md → Decisions, then `/drain`');
    expect(answer('plan exists unapproved')).toBe('approve plan.md (`plan_approved`) or say redraft, then `/drain`');
    for (const s of ['decision needed', 'critical finding', 'spec or plan amendment needed']) {
      expect(answer(s)).toBe('answer in review.md → Findings, then `/drain`');
    }
  });

  it('orders by B8: unblock, spec, live check, by hand, delivery, uncovered, rebase', () => {
    const entries = [entry(7), at(6, 'ready for /deliver'), at(5, 'out of rounds'), at(4, 'live check owed'), at(3, 'spec drafted', { gates: 'I·-·-' }), at(2, 'critical finding')];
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
      entry(4, { status: 'draft', gates: 'I·-·-' }),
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

describe('inboxItems after the review round (F2, F5, F7)', () => {
  it('lists a broken blocked_by record with the words to fix it (F2)', () => {
    const got = inboxItems([at(5, 'blocked_by record broken')]);
    expect(got).toHaveLength(1);
    expect(got[0]).toMatchObject({ kind: 'broken-record', answer: "fix `blocked_by` in §5's metadata.yml, then `/drain`", rank: 2 });
  });
  it('drops a stop whose gate is recorded (F5)', () => {
    const entries = [
      at(1, 'spec drafted', { gates: 'I·S·-' }),
      at(2, 'spec drafted', { gates: 'I·-·-' }),
      at(3, 'live check owed', { live_checked: true }),
      at(4, 'live check owed'),
    ];
    expect(inboxItems(entries).map((i) => i.id)).toEqual([2, 4]);
  });
  it('lists a draft that awaits intent_accepted, not one that has it (F7)', () => {
    const got = inboxItems([entry(8, { status: 'draft', gates: '-·-·-' }), entry(9, { status: 'draft', gates: 'I·-·-' })]);
    expect(got.map((i) => [i.id, i.answer, i.rank])).toEqual([[8, 'accept 8', 7]]);
  });
  it('lists a session in needs you at rank 2 (F7)', () => {
    const sessions = [
      { id: 3, session: { state: 'needs you', detail: 'permission prompt' } },
      { id: 4, session: { state: 'idle', detail: '' } },
      { id: 99, session: { state: 'needs you', detail: '' } },
    ];
    const got = inboxItems([entry(3, { auto: 'auto · r1' }), entry(4, { auto: 'auto · r1' })], { sessions });
    expect(got.map((i) => [i.id, i.answer, i.rank, i.kind])).toEqual([[3, 'answer the session for §3', 2, 'needs-you']]);
    expect(got[0].stop).toContain('permission prompt');
  });
});

describe('behind and holder (§110 R6-2)', () => {
  it('lists only the held item for an intent another person holds that is also behind', () => {
    const e = [entry(5, { holder: 'ana@laptop' })];
    expect(inboxItems(e, { me: 'eric@new-lenovo', behind: [{ id: 5, behind: 3 }] }).map((i) => i.kind)).toEqual(['held']);
    expect(inboxItems(e, { behind: [{ id: 5, behind: 3 }] }).map((i) => i.kind)).toContain('behind');
  });
});

describe('behindRows', () => {
  const e = (id, over = {}) => ({ ...entry(id, { auto: 'auto · r1' }), type: 'feature', slug: `s${id}`, ...over });
  it('counts each open intent against its branch, skipping missing branches and closed intents', () => {
    const seen = [];
    const counts = { 'feat/1-s1': 3, 'feat/2-s2': 0 };
    const rows = behindRows([e(1), e(2), e(3), e(4, { status: 'done', merged: 'x' })], (b) => {
      seen.push(b);
      return b in counts ? counts[b] : Number.NaN;
    });
    expect(rows).toEqual([{ id: 1, behind: 3 }, { id: 2, behind: 0 }]);
    expect(seen).toEqual(['feat/1-s1', 'feat/2-s2', 'feat/3-s3']);
    expect(inboxItems([e(1)], { behind: rows }).map((i) => i.answer)).toEqual(['rebase 1']);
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

describe('inboxItems and holder: (\u00a7110 F2)', () => {
  const me = 'eric@desk';
  it('lists an intent another person holds as held, with the hold command, instead of its stop', () => {
    const got = inboxItems([at(4, 'live check owed', { holder: 'ana@laptop' })], { me });
    expect(got).toHaveLength(1);
    expect(got[0]).toMatchObject({ id: 4, kind: 'held', stop: 'held by ana@laptop', answer: 'npm run hold -- 4' });
  });
  it('keeps the stop of an intent held by me, or unheld', () => {
    const got = inboxItems([at(4, 'live check owed', { holder: me }), at(5, 'live check owed', { holder: null })], { me });
    expect(got.map((i) => `${i.id}:${i.kind}`)).toEqual(['4:live-check', '5:live-check']);
  });
  it('lists an unstopped held intent too (the drain would otherwise move it)', () => {
    expect(inboxItems([entry(6, { holder: 'ana@laptop' })], { me }).map((i) => i.kind)).toEqual(['held']);
    expect(inboxItems([entry(6, { holder: 'ana@laptop' })]).map((i) => i.kind)).toEqual(['uncovered']);
  });
});

describe('the push and the owed reads (§116 AC8)', () => {
  const shipped = (id, over = {}) => entry(id, { status: 'done', merged: 'abc1234', auto: 'auto · delivered, push pending', ...over });
  it('two delivered entries give one push main item, with the answer push main', () => {
    const items = inboxItems([shipped(7), shipped(5)], { pushPending: [shipped(7), shipped(5)] });
    const push = items.filter((i) => i.kind === 'push');
    expect(push).toHaveLength(1);
    expect(push[0]).toMatchObject({ stop: 'push main: §5, §7 auto-delivered', answer: 'push main', rank: 6.6 });
    expect(items).toHaveLength(1);
  });
  it('an owed read is one item before the push, and no read means no item', () => {
    const items = inboxItems([shipped(5)], { pushPending: [shipped(5)], owedReads: [{ id: 5, title: 'T5' }] });
    expect(items.map((i) => i.kind)).toEqual(['owed-read', 'push']);
    expect(items[0]).toMatchObject({ stop: 'sampled read owed', rank: 6.3, answer: '`sampled read §5 clean` (or `found — <what>`)' });
    expect(inboxItems([shipped(5)], { pushPending: [shipped(5)] }).map((i) => i.kind)).toEqual(['push']);
    expect(inboxItems([shipped(5)], {})).toEqual([]);
  });
  it('keeps the existing ranks, and puts the reads and the push after a delivery', () => {
    const items = inboxItems([at(6, 'ready for /deliver')], { owedReads: [{ id: 3, title: 'x' }], pushPending: [shipped(5)] });
    expect(items.map((i) => `${i.rank}:${i.kind}`)).toEqual(['6:ready', '6.3:owed-read', '6.6:push']);
  });
  it('readOwed: sampled yes and no sample-result, header only', () => {
    expect(readOwed('verdict: attest\nsampled: yes\n\n## x\n')).toBe(true);
    expect(readOwed('sampled: yes\nsample-result: clean\n')).toBe(false);
    expect(readOwed('sampled: no\n')).toBe(false);
    expect(readOwed('sampled: no\n\n## Notes\nsampled: yes\n')).toBe(false);
    expect(readOwed(null)).toBe(false);
  });
  describe('owedReadsOf (G5): only after §116 merged', () => {
    const dates = { h9ffffff: 900, h8ffffff: 800, h116fff: 700, h7ffffff: 600 }; // commit times
    const reviews = { '9-a': 'sampled: yes\n', '8-b': 'sampled: yes\nsample-result: clean\n', '7-c': 'sampled: yes\n', '116-x': 'sampled: yes\n' };
    const io = { tryGit: (...a) => (a[0] === 'log' ? String(dates[a.at(-1)]) : reviews[a[1].replace('main:intents/', '').split('/')[0]] ?? null) };
    const rows = [['9', 'a', 'h9ffffff'], ['8', 'b', 'h8ffffff'], ['116', 'x', 'h116fff'], ['7', 'c', 'h7ffffff']].map(([id, slug, merged]) => ({ id: Number(id), slug, title: `T${id}`, merged }));
    it('lists a later read, not an answered one, not an older one', () => {
      expect(owedReadsOf('/r', io, rows).map((r) => r.id).sort()).toEqual([116, 9]);
    });
    it('lists none while §116 is not merged', () => {
      expect(owedReadsOf('/r', io, rows.filter((r) => r.id !== 116))).toEqual([]);
    });
  });
});

describe('the update check on a behind branch (§123 B19)', () => {
  const row = (id, update, behind = 2) => ({ id, behind, update });
  const items = (entries, rows, me = null) => inboxItems(entries, { behind: rows, me });
  const ONLY_BEHIND = (list) => list.filter((i) => ['update', 'rebase', 'update-by-hand', 'behind'].includes(i.kind));

  it('gives no item for a clean, covered, movable intent', () => {
    expect(items([entry(1, { auto: 'auto · r1' })], [row(1, { result: 'would update' })])).toEqual([]);
    expect(items([entry(1, { auto: 'auto · r2 · ready for /deliver' })], [row(1, { result: 'would update' })]).map((i) => i.kind)).toEqual(['ready']);
  });
  it('gives update <id> when the intent has no run or waits on an answer', () => {
    const uncovered = ONLY_BEHIND(items([entry(1)], [row(1, { result: 'would update' })]));
    expect(uncovered).toEqual([expect.objectContaining({ id: 1, kind: 'update', stop: 'behind main by 2', answer: 'update 1', rank: 8 })]);
    const waiting = ONLY_BEHIND(items([at(2, 'decision needed')], [row(2, { result: 'would update' })]));
    expect(waiting.map((i) => i.answer)).toEqual(['update 2']);
  });
  it('gives rebase <id> with the paths for a conflict', () => {
    const [i] = items([entry(1, { auto: 'auto · r1' })], [row(1, { result: 'conflict', paths: ['a.txt', 'b.txt'] })]);
    expect(i).toMatchObject({ kind: 'rebase', stop: 'behind main by 2; conflict in a.txt, b.txt', answer: 'rebase 1' });
  });
  it('gives update §<id> by hand for a skip a maintainer must clear', () => {
    for (const key of ['origin-ahead', 'diverged', 'in-progress', 'prior-merge']) {
      const [i] = items([entry(1, { auto: 'auto · r1' })], [row(1, { result: 'skipped', key, reason: `why ${key}` })]);
      expect(i).toMatchObject({ kind: 'update-by-hand', answer: `update \u00a71 by hand: why ${key}`, stop: `behind main by 2; why ${key}` });
    }
  });
  it('gives update <id> with the reason for the other skips', () => {
    const [i] = items([entry(1, { auto: 'auto · r1' })], [row(1, { result: 'skipped', key: 'session', reason: 'session holds it' })]);
    expect(i).toMatchObject({ kind: 'update', stop: 'behind main by 2; session holds it', answer: 'update 1' });
  });
  it('gives no item when up to date or with no commits of its own', () => {
    expect(items([entry(1, { auto: 'auto · r1' })], [row(1, { result: 'up to date' })])).toEqual([]);
    expect(items([entry(1, { auto: 'auto · r1' })], [row(1, { result: 'skipped', key: 'no-own-commits', reason: 'x' })])).toEqual([]);
  });
  it('a held intent stays the held item only', () => {
    const got = items([entry(1, { auto: 'auto · r1', holder: 'ana@laptop' })], [row(1, { result: 'conflict', paths: ['a'] })], 'eric@x');
    expect(got.map((i) => i.kind)).toEqual(['held']);
  });
  it('an update-from-main stop gives one item, not two', () => {
    const got = items([at(1, 'update from main conflict')], [row(1, { result: 'conflict', paths: ['a'] })]);
    expect(got).toHaveLength(1);
    expect(got[0]).toMatchObject({ kind: 'conflict', answer: 'rebase 1, then `/drain`', rank: 2 });
    const red = items([at(1, 'update from main red')], [row(1, { result: 'would update' })]);
    expect(red).toHaveLength(1);
    expect(red[0]).toMatchObject({ kind: 'red', answer: 'say the cause is cleared, then `/drain`' });
  });
  it('a row with no update decision is the old rebase item', () => {
    expect(items([entry(1)], [{ id: 1, behind: 2 }]).find((i) => i.kind === 'behind')).toMatchObject({ answer: 'rebase 1' });
  });
});

describe('§116 answers for the two auto-delivery reds', () => {
  it('names rebase for an undone change and undo for a red verify after the auto merge', () => {
    expect(inboxItems([at(4, 'undone, rebase needed')]).map((i) => i.answer)).toEqual(['rebase 4']);
    expect(inboxItems([at(4, 'red verify after the auto merge')])[0].answer).toBe('undo §4, or clear the cause and `/deliver 4`');
    expect(inboxItems([at(4, 'red verify')])[0].answer).toBe('say the cause is cleared, then `/drain`');
  });
});
