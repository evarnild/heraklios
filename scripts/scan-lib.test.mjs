import { describe, expect, it } from 'vitest';
import { outcomeChanges, updateMergeCounts, artefactOrigins, deliveredShares, unrecordedReads, gateShares, metadataProblems, qualityByRun, parseReviewFields, qualityByTier, runOf, sampledReads, sampleDue, sampleDueCommand, unionReviews } from './scan-lib.mjs';

const intent = (over = {}) => ({ id: '1', merged: null, gates: {}, ...over });

describe('metadataProblems', () => {
  it('flags a merged: that is not a hash, without asking git', () => {
    let asked = false;
    const p = metadataProblems([intent({ merged: '2026-10-20' }), intent({ id: '2', merged: '--output=x' })], () => ((asked = true), true));
    expect(p.map((x) => [x.id, x.field])).toEqual([['1', 'merged'], ['2', 'merged']]);
    expect(asked).toBe(false);
  });

  it('flags a hash git cannot resolve, and passes one it can', () => {
    expect(metadataProblems([intent({ merged: 'abc1234' })], () => false)).toHaveLength(1);
    expect(metadataProblems([intent({ merged: 'abc1234' })], () => true)).toEqual([]);
  });

  it('flags a malformed gate, naming intent and field, and accepts both recorded forms', () => {
    const gates = { intent_accepted: 'yes', spec_accepted: '2026-10-20', plan_approved: '2026-10-20 by-agent', live_checked: [] };
    const p = metadataProblems([intent({ gates })], () => true);
    expect(p).toHaveLength(1);
    expect(p[0]).toMatchObject({ id: '1', field: 'intent_accepted', value: 'yes' });
  });
});

describe('metadataProblems and the maintainers list', () => {
  const people = [{ handle: 'eric', hash: 'sha256:x', computers: ['desk'] }];
  it('flags a stamp naming a person who is not listed, and passes a listed one', () => {
    const bad = intent({ gates: { plan_approved: '2026-12-19T10:42Z bob@desk' } });
    const p = metadataProblems([bad], () => true, people);
    expect(p).toHaveLength(1);
    expect(p[0]).toMatchObject({ id: '1', field: 'plan_approved', value: '2026-12-19T10:42Z bob@desk' });
    expect(metadataProblems([intent({ gates: { plan_approved: '2026-12-19T10:42Z by-agent eric@desk' } })], () => true, people)).toEqual([]);
    expect(metadataProblems([bad], () => true)).toEqual([]);
    expect(metadataProblems([intent({ holder: 'bob@desk' })], () => true, people)).toMatchObject([{ field: 'holder', value: 'bob@desk' }]);
    expect(metadataProblems([intent({ holder: 'eric@desk' })], () => true, people)).toEqual([]);
    expect(metadataProblems([intent({ delivered: '2026-12-19T10:42Z bob@desk' })], () => true, people)).toMatchObject([{ field: 'delivered' }]);
  });
});

describe('metadataProblems and found: (§125 B10)', () => {
  const fields = (over) => metadataProblems([intent(over)], () => true).filter((x) => x.field === 'found').length;
  it('flags a malformed found: on a fix', () => {
    for (const found of ['2026-12-21T10:00', '2026-13-01', '2026-02-30', 'yesterday', '2026-12-21T25:00Z', '2026-12-21T10:00Z by-agent x@y']) {
      expect(fields({ type: 'fix', found }), found).toBe(1);
    }
  });
  it('flags a valid found: on a non-fix', () => {
    expect(fields({ type: 'feature', found: '2026-12-21' })).toBe(1);
  });
  it('lists nothing for absent, empty or valid values on a fix', () => {
    for (const found of [undefined, '', [], '2026-12-21', '2026-12-21T10:00Z']) expect(fields({ type: 'fix', found }), String(found)).toBe(0);
  });
});

describe('gateShares', () => {
  it('counts owner and agent per field, ignoring empty and malformed values', () => {
    const f = 'intent_accepted';
    const shares = gateShares([
      intent({ gates: { [f]: '2026-10-20' } }),
      intent({ gates: { [f]: '2026-10-20 by-agent' } }),
      intent({ gates: { [f]: [] } }),
      intent({ gates: { [f]: 'TBD' } }),
    ]);
    expect(shares[f]).toEqual({ owner: 1, agent: 1, auto: 0 });
    expect(shares.live_checked).toEqual({ owner: 0, agent: 0, auto: 0 });
  });
});

describe('artefactOrigins', () => {
  const stamps = (spec, plan) => ({ stamps: { 'intent.md': 'heraklios/intent@0.1.3', ...(spec !== undefined && { 'spec.md': spec }), ...(plan !== undefined && { 'plan.md': plan }) } });

  it('counts a /spec spec and a /build-plan plan as skill-made, any version', () => {
    const o = artefactOrigins([stamps('heraklios/spec@0.1.0', 'heraklios/build-plan@0.1.0'), stamps('heraklios/spec@0.2.0', 'heraklios/build-plan@1.0.0')]);
    expect(o['spec.md']).toEqual({ skill: 2, hand: 0, unstamped: 0 });
    expect(o['plan.md']).toEqual({ skill: 2, hand: 0, unstamped: 0 });
  });

  it('counts an old intent stamp as hand-made and no stamp as unstamped', () => {
    const o = artefactOrigins([stamps('heraklios/intent@0.1.2', 'heraklios/intent@0.1.1'), stamps(null, null)]);
    expect(o['spec.md']).toEqual({ skill: 0, hand: 1, unstamped: 1 });
    expect(o['plan.md']).toEqual({ skill: 0, hand: 1, unstamped: 1 });
  });

  it('does not count a stamp of the other skill as skill-made', () => {
    const o = artefactOrigins([stamps('heraklios/build-plan@0.1.0', 'heraklios/spec@0.1.0')]);
    expect(o['spec.md']).toEqual({ skill: 0, hand: 1, unstamped: 0 });
    expect(o['plan.md']).toEqual({ skill: 0, hand: 1, unstamped: 0 });
  });

  it('does not match a skill name that merely starts with the right one', () => {
    const o = artefactOrigins([stamps('heraklios/spec-x@0.1.0', 'heraklios/build-plan-x@0.1.0')]);
    expect(o['spec.md']).toEqual({ skill: 0, hand: 1, unstamped: 0 });
    expect(o['plan.md']).toEqual({ skill: 0, hand: 1, unstamped: 0 });
  });

  it('counts an intent without the file nowhere', () => {
    const o = artefactOrigins([stamps(undefined, 'heraklios/build-plan@0.1.0')]);
    expect(o['spec.md']).toEqual({ skill: 0, hand: 0, unstamped: 0 });
    expect(o['plan.md']).toEqual({ skill: 1, hand: 0, unstamped: 0 });
  });
});

describe('qualityByTier', () => {
  const rv = (tier, extra = {}) => ({ tier, verdict: 'attest', ...extra });
  const intents = [
    { id: 1, type: 'feature', followsUp: null, review: rv('attested') },
    { id: 2, type: 'refactor', followsUp: null, review: rv('reviewed') },
    { id: 3, type: 'fix', followsUp: null, review: rv('attested') }, // merged before the window
    { id: 4, type: 'adjustment', followsUp: null, review: rv('attested') },
    { id: 5, type: 'feature', followsUp: null, review: null }, // never reviewed
    { id: 10, type: 'fix', followsUp: '2', review: rv('attested') },
    { id: 11, type: 'fix', followsUp: '1', review: rv('attested') },
    { id: 12, type: 'fix', followsUp: '3', review: null },
    { id: 13, type: 'fix', followsUp: '99', review: null },
    { id: 14, type: 'feature', followsUp: '1', review: null },
  ];
  const outsideWindow = new Set([3]);
  const mergedInWindow = (i) => !outsideWindow.has(i.id);
  const reverts = [
    { subject: 'Revert "§4: tweak"' },
    { subject: 'Revert §2 merge' },
    { subject: 'Revert something' },
    { subject: 'Revert §3' },
    { subject: 'Revert § 1' },
  ];

  it('T7: counts changes, follow-ups and reverts per tier (numbers pinned against the pre-move inline code in sdlc-scan.mjs)', () => {
    expect(qualityByTier({ intents, reverts, mergedInWindow })).toEqual({
      attested: { changes: 4, followUps: 1, reverts: 2 },
      reviewed: { changes: 1, followUps: 1, reverts: 1 },
    });
  });
});

describe('qualityByRun (spec §50 B14)', () => {
  // The T7 fixture again, with run kinds: 1 and 10 are auto, 4 says manual,
  // and 2 and 11 predate auto mode (no run: line at all).
  const rv = (tier, run) => ({ tier, verdict: 'attest', ...(run ? { run } : {}) });
  const intents = [
    { id: 1, type: 'feature', followsUp: null, review: rv('attested', 'auto') },
    { id: 2, type: 'refactor', followsUp: null, review: rv('reviewed') },
    { id: 4, type: 'adjustment', followsUp: null, review: rv('attested', 'manual') },
    { id: 10, type: 'fix', followsUp: '2', review: rv('attested', 'auto') },
    { id: 11, type: 'fix', followsUp: '1', review: rv('attested') },
  ];
  const reverts = [{ subject: 'Revert "§4: tweak"' }, { subject: 'Revert §2 merge' }, { subject: 'Revert § 1' }];
  const input = { intents, reverts, mergedInWindow: () => true };

  it('T8: splits changes, follow-ups and reverts by the run kind of the change they name; a missing run: is manual', () => {
    expect(qualityByRun(input)).toEqual({
      auto: { attested: { changes: 2, followUps: 1, reverts: 1 } },
      'auto-delivered': {},
      manual: {
        attested: { changes: 2, followUps: 0, reverts: 1 },
        reviewed: { changes: 1, followUps: 1, reverts: 1 },
      },
    });
  });

  it('T8: the split adds up to the unsplit per-tier numbers', () => {
    const all = qualityByTier(input);
    const { auto, manual } = qualityByRun(input);
    for (const tier of Object.keys(all)) {
      for (const key of ['changes', 'followUps', 'reverts']) {
        expect((auto[tier]?.[key] ?? 0) + (manual[tier]?.[key] ?? 0)).toBe(all[tier][key]);
      }
    }
  });

  it('T8: runOf reads auto, and everything else (missing, manual, junk, no review) as manual', () => {
    expect(runOf({ run: 'auto' })).toBe('auto');
    expect(runOf({ run: 'manual' })).toBe('manual');
    expect(runOf({})).toBe('manual');
    expect(runOf({ run: 'Auto' })).toBe('manual');
    expect(runOf(null)).toBe('manual');
  });
});

describe('sampleDue (spec §50 B14)', () => {
  const att = (run, id) => ({ id, verdict: 'attest', ...(run ? { run } : {}) });
  const autos = (n) => Array.from({ length: n }, (_, k) => att('auto', 100 + k));
  const manuals = (n) => Array.from({ length: n }, (_, k) => att('manual', 200 + k));

  it('T9: every third attested auto change is due, the others are not', () => {
    const due = [0, 1, 2, 3, 4, 5].map((prior) => sampleDue({ reviews: autos(prior), run: 'auto' }));
    expect(due.map((d) => d.nth)).toEqual([1, 2, 3, 4, 5, 6]);
    expect(due.map((d) => d.due)).toEqual([false, false, true, false, false, true]);
  });

  it('T9: every fifth attested manual change is due, the third is not', () => {
    expect(sampleDue({ reviews: manuals(4), run: 'manual' })).toMatchObject({ nth: 5, due: true, every: 5 });
    expect(sampleDue({ reviews: manuals(2), run: 'manual' })).toMatchObject({ nth: 3, due: false });
    expect(sampleDue({ reviews: manuals(9), run: 'manual' })).toMatchObject({ nth: 10, due: true });
  });

  it('T9: the two kinds count separately, and a review with no run: line is manual', () => {
    const reviews = [...autos(2), ...manuals(4), att(null, 300)];
    expect(sampleDue({ reviews, run: 'auto' })).toMatchObject({ nth: 3, due: true });
    expect(sampleDue({ reviews, run: 'manual' })).toMatchObject({ nth: 6, due: false });
  });

  it('T9: rework and unreadable verdicts do not count', () => {
    const reviews = [
      ...autos(2),
      { id: 2, verdict: 'rework', run: 'auto' },
      { id: 3, verdict: null, run: 'auto' },
    ];
    expect(sampleDue({ reviews, run: 'auto' })).toMatchObject({ nth: 3, due: true });
  });

  it('§104 B8: escalate counts with attest, a diff-read: needed review is skipped, kinds and the excluded id stay apart', () => {
    const reviews = [
      att('auto', 1),
      { id: 2, verdict: 'escalate', run: 'auto', diffRead: 'not-needed' },
      { id: 3, verdict: 'rework', run: 'auto' },
      { id: 4, verdict: 'escalate', run: 'auto', diffRead: 'needed' },
      att('manual', 5),
      { id: 6, verdict: 'escalate', run: 'auto' },
    ];
    // 1 and 2 count; 3 (rework), 4 (read already), 5 (manual) do not; 6 is the excluded id.
    expect(sampleDue({ reviews, run: 'auto', excludeId: 6 })).toMatchObject({ nth: 3, due: true });
    expect(sampleDue({ reviews, run: 'auto' }).nth).toBe(4);
    expect(sampleDue({ reviews, run: 'manual' }).nth).toBe(2);
  });

  it('T9: the intent under review is left out, so its earlier rounds are not another change', () => {
    const reviews = [...autos(2), att('auto', 50)];
    expect(sampleDue({ reviews, run: 'auto' }).nth).toBe(4);
    expect(sampleDue({ reviews, run: 'auto', excludeId: '50' }).nth).toBe(3);
    expect(sampleDue({ reviews, run: 'auto', excludeId: 50 }).nth).toBe(3);
  });

  it('refuses a run kind it does not know', () => {
    expect(() => sampleDue({ reviews: [], run: 'bot' })).toThrow(/unknown run kind/);
  });
});

describe('parseReviewFields (spec §50 B14)', () => {
  const review = (...head) => ['<!-- generated-by: heraklios/review@0.1.5 -->', '# §1 review', '', ...head, '', '## Passes', ''].join('\n');
  it('MS1: reads the header fields, run included', () => {
    const f = parseReviewFields(review('verdict: attest', 'tier: attested', 'round: 2', 'sampled: yes', 'run: auto', 'live-check: owed'));
    expect(f).toEqual({ verdict: 'attest', tier: 'attested', round: '2', sampled: 'yes', run: 'auto', diffRead: null, sampleResult: null });
    expect(parseReviewFields(review('verdict: attest', 'run: manual')).run).toBe('manual');
  });
  it('reads CRLF text', () => {
    expect(parseReviewFields(review('verdict: attest', 'run: auto').replace(/\n/g, '\r\n')).run).toBe('auto');
  });
  it('a review with no run: line has run null, which counts as manual', () => {
    const f = parseReviewFields(review('verdict: attest', 'tier: attested'));
    expect(f.run).toBeNull();
    expect(runOf(f)).toBe('manual');
  });
  it('the template line "run: auto | manual" and other junk are not auto', () => {
    for (const v of ['auto | manual', 'automatic', 'Auto', 'auto manual', '']) {
      const f = parseReviewFields(review('verdict: attest', `run: ${v}`));
      expect(f.run).toBeNull();
      expect(runOf(f)).toBe('manual');
    }
  });
  it('does not take a run: line from the report body', () => {
    expect(parseReviewFields(review('verdict: attest') + 'run: auto\n').run).toBeNull();
  });
});

describe('parseReviewFields diff-read and sample-result (§104)', () => {
  const review = (...head) => ['# §1 review', '', ...head, '', '## Findings', ''].join('\n');
  it('reads diff-read from the header', () => {
    expect(parseReviewFields(review('verdict: escalate', 'diff-read: needed — five hunks')).diffRead).toBe('needed');
    expect(parseReviewFields(review('verdict: escalate', 'diff-read: not-needed')).diffRead).toBe('not-needed');
    expect(parseReviewFields(review('verdict: escalate')).diffRead).toBeNull();
  });
  it('reads sample-result from the header', () => {
    expect(parseReviewFields(review('sample-result: clean')).sampleResult).toBe('clean');
    expect(parseReviewFields(review('sample-result: found — §105')).sampleResult).toBe('found');
    expect(parseReviewFields(review('sample-result: ok')).sampleResult).toBeNull();
    expect(parseReviewFields(review('verdict: attest')).sampleResult).toBeNull();
  });
  it('does not take either line from under a ## heading', () => {
    const f = parseReviewFields(review('verdict: attest') + 'diff-read: needed — x\nsample-result: clean\n');
    expect(f.diffRead).toBeNull();
    expect(f.sampleResult).toBeNull();
  });
});

describe('sampledReads (§104 B9)', () => {
  it('counts sampled reads and their results', () => {
    expect(sampledReads([{ sampleResult: 'clean' }, { sampleResult: 'found' }, { sampleResult: 'clean' }, { sampleResult: null }, {}])).toEqual({
      sampled: 3,
      clean: 2,
      found: 1,
    });
  });
});

describe('sampleDueCommand', () => {
  const att = (id, run) => ({ id, review: { verdict: 'attest', tier: 'attested', ...(run ? { run } : {}) } });
  const intents = [att('1', 'auto'), att('2', 'auto'), att('3', 'auto')];
  it('is null without the flag, so the normal scan runs', () => {
    expect(sampleDueCommand(['--json'], intents)).toBeNull();
  });
  it('prints the decision for the next attested change of that kind', () => {
    expect(sampleDueCommand(['--sample-due', 'auto'], intents)).toEqual({
      exit: 0,
      stdout: 'sample-due auto: nth approved auto change = 4, every 3, sampled: no',
    });
    expect(sampleDueCommand(['--sample-due', 'auto'], intents.slice(0, 2)).stdout).toContain('= 3, every 3, sampled: yes');
  });
  it('§104: counts a reviewed (escalate) change too, and says approved', () => {
    const mixed = [att('1', 'auto'), { id: '2', review: { verdict: 'escalate', run: 'auto', diffRead: 'not-needed' } }];
    expect(sampleDueCommand(['--sample-due', 'auto'], mixed).stdout).toContain('approved auto change = 3, every 3, sampled: yes');
  });
  it('MS3: --exclude leaves the named intent out', () => {
    expect(sampleDueCommand(['--sample-due', 'auto', '--exclude', '3'], intents).stdout).toContain('= 3, every 3, sampled: yes');
    expect(sampleDueCommand(['--exclude', '3', '--sample-due', 'auto'], intents).stdout).toContain('= 3,');
  });
  it('exits 2 with a usage line when the value is missing or unknown', () => {
    for (const args of [['--sample-due'], ['--sample-due', '--json'], ['--sample-due', 'bot'], ['--sample-due', 'auto', '--exclude'], ['--sample-due', 'auto', '--exclude', '--json']]) {
      const r = sampleDueCommand(args, intents);
      expect(r.exit).toBe(2);
      expect(r.stderr).toMatch(/usage: sdlc:scan -- --sample-due <auto\|manual\|auto-delivered>/);
      expect(r.stdout).toBeUndefined();
    }
  });
});

describe('branch updates from main, counted apart (\u00a7123 B18)', () => {
  const subjects = ['\u00a75: update from main (abc1234)', '\u00a75: update from main (def5678)', '\u00a79: update from main (a)', 'Merge \u00a75: t', '\u00a75: work'];
  it('counts only the update subjects, per intent', () => {
    expect(updateMergeCounts(subjects)).toEqual({ total: 3, byId: { 5: 2, 9: 1 } });
    expect(updateMergeCounts(['\u00a75: update from main'])).toEqual({ total: 0, byId: {} });
  });
  it('never counts them, or a plan-only commit, as a change', () => {
    const log = subjects.map((subject) => ({ subject })).concat([{ subject: 'Plan: x' }]);
    expect(outcomeChanges(log).map((c) => c.subject)).toEqual(['Merge \u00a75: t', '\u00a75: work']);
  });
});

describe('unionReviews and sample-due with origin/main (§113 B10)', () => {
  const rv = (id, run = 'auto') => ({ id, verdict: 'attest', run });
  it('has no duplicate by id, counts remote-only reviews, and the local copy wins', () => {
    const local = [{ ...rv('1'), tier: 'local' }, rv('2')];
    const remote = [{ ...rv('2'), tier: 'remote' }, rv('3')];
    const u = unionReviews(local, remote);
    expect(u.map((r) => String(r.id))).toEqual(['1', '2', '3']);
    expect(u.find((r) => r.id === '2').tier).toBeUndefined();
    expect(unionReviews(local, [{ ...rv(1) }]).length).toBe(2); // 1 and '1' are the same id
  });
  it('sampleDueCommand counts the union and says so; without remote reviews its output is unchanged', () => {
    const intents = [{ id: '1', review: { verdict: 'attest', run: 'auto' } }];
    const r = sampleDueCommand(['--sample-due', 'auto'], intents, [rv('2'), rv('1')]);
    expect(r.stdout).toBe('sample-due auto: nth approved auto change = 3, every 3, sampled: yes (counted with origin/main as last fetched)');
    expect(sampleDueCommand(['--sample-due', 'auto'], intents).stdout).not.toContain('origin/main');
    expect(sampleDueCommand(['--sample-due', 'auto'], intents, []).stdout).toContain('= 2,');
  });
});

describe('auto-delivered as a run kind (§116 AC9)', () => {
  const rv = (over = {}) => ({ tier: 'attested', verdict: 'attest', run: 'auto', ...over });
  it('runOf puts a by-auto delivery in its own kind, and not in auto', () => {
    expect(runOf(rv({ deliveredBy: 'auto' }))).toBe('auto-delivered');
    expect(runOf(rv({ deliveredBy: 'owner' }))).toBe('auto');
    expect(runOf(rv({ deliveredBy: null, run: 'manual' }))).toBe('manual');
  });
  it('sampleDue fires on the 2nd and 4th auto-delivered change, and counts no auto one', () => {
    const delivered = (id) => ({ id, ...rv({ deliveredBy: 'auto' }) });
    const reviews = [delivered(1), { id: 9, ...rv() }, { id: 10, ...rv() }];
    expect(sampleDue({ reviews, run: 'auto-delivered' })).toEqual({ nth: 2, due: true, every: 2 });
    expect(sampleDue({ reviews: [], run: 'auto-delivered' })).toMatchObject({ nth: 1, due: false });
    expect(sampleDue({ reviews: [delivered(1), delivered(2)], run: 'auto-delivered' })).toMatchObject({ nth: 3, due: false });
    expect(sampleDue({ reviews: [delivered(1), delivered(2), delivered(3)], run: 'auto-delivered' })).toMatchObject({ nth: 4, due: true });
    expect(sampleDue({ reviews, run: 'auto' })).toMatchObject({ nth: 3 }); // the delivered one is not in auto
  });
  it('sampleDueCommand accepts the kind and names it in the usage', () => {
    const intents = [{ id: 1, review: rv({ deliveredBy: 'auto' }) }];
    expect(sampleDueCommand(['--sample-due', 'auto-delivered'], intents).stdout).toContain('nth approved auto-delivered change = 2, every 2, sampled: yes');
    expect(sampleDueCommand(['--sample-due', 'x'], intents).stderr).toMatch(/auto-delivered/);
  });
  it('qualityByRun has the row, and an (auto-delivered revert counts against its tier though merged: is empty', () => {
    const intents = [
      { id: 1, type: 'feature', followsUp: null, review: rv({ deliveredBy: 'auto' }) },
      { id: 2, type: 'feature', followsUp: null, review: rv({ tier: 'attested', deliveredBy: null }) }, // undone: delivered: emptied
    ];
    const reverts = [{ subject: 'Revert §2: Thing (auto-delivered, undone before push)' }, { subject: 'Revert §1 plain' }];
    const merged = (i) => i.id === 1; // §2's merged: was emptied by the undo
    const run = qualityByRun({ intents, reverts, mergedInWindow: merged });
    expect(run['auto-delivered']).toEqual({ attested: { changes: 1, followUps: 0, reverts: 2 } });
    expect(run.auto).toEqual({});
    expect(qualityByTier({ intents, reverts, mergedInWindow: merged })).toEqual({ attested: { changes: 1, followUps: 0, reverts: 2 } });
  });
  it('gateShares and deliveredShares count auto without NaN', () => {
    const intents = [{ id: 1, gates: { live_checked: '2026-12-22T10:00Z by-auto eric@desk' }, delivered: '2026-12-22T10:00Z by-auto eric@desk' }, { id: 2, gates: {}, delivered: '2026-12-22T10:00Z eric@desk' }, { id: 3, gates: {} }];
    expect(gateShares(intents).live_checked).toEqual({ owner: 0, agent: 0, auto: 1 });
    expect(deliveredShares(intents)).toEqual({ owner: 1, auto: 1 });
  });
  it('unrecordedReads counts sampled: yes with no result', () => {
    expect(unrecordedReads([{ sampled: 'yes', sampleResult: null }, { sampled: 'yes', sampleResult: 'clean' }, { sampled: 'no', sampleResult: null }])).toBe(1);
  });
});

describe('§116: a reverted auto-delivery whose review left main with the revert', () => {
  it('counts against the tier read before the revert', () => {
    const intents = [{ id: '7', merged: null, gates: {}, revertedTier: 'attested' }];
    const reverts = [{ subject: 'Revert §7: T (auto-delivered, undone before push)' }];
    expect(qualityByRun({ intents, reverts, mergedInWindow: () => false })['auto-delivered']).toEqual({ attested: { changes: 0, followUps: 0, reverts: 1 } });
  });
});

describe('a by-auto delivered: in the scan\u2019s metadata problems (\u00a7116)', () => {
  const intent = { id: '1', merged: null, gates: {}, delivered: '2026-12-22T09:00Z by-auto eric@desk' };
  it('is fine under the matching level, and a problem without it', () => {
    expect(metadataProblems([{ ...intent, autonomy: 'deliver 2026-12-01T10:00Z eric@desk' }], () => true)).toEqual([]);
    expect(metadataProblems([intent], () => true)).toMatchObject([{ field: 'delivered' }]);
  });
});
