import { describe, expect, it } from 'vitest';
import { doraLines, duration, rate, summary } from './dora-format.mjs';
import { areaOf, computeDora, deployments, doraWindow, frequency, group, notCounted, ownCommits, SCRIPTED_SINCE, tierOf } from './dora-lib.mjs';

let n = 0;
const commit = (subject, o = {}) => ({
  hash: o.hash ?? `c${String(++n).padStart(6, '0')}${'0'.repeat(33)}`,
  parents: o.parents ?? [],
  authorTime: o.authorTime ?? o.commitTime ?? '2026-12-01T10:00:00Z',
  commitTime: o.commitTime ?? '2026-12-01T10:00:00Z',
  subject,
});
const fix = (id, over = {}) => ({ id, dir: `${id}-x`, type: 'fix', gates: {}, merged: null, followsUp: null, review: null, delivered: undefined, ...over });
const feat = (id, over = {}) => fix(id, { type: 'feature', ...over });

describe('deployments (B1, B2, I4)', () => {
  const m1 = commit('Merge §1: one', { parents: ['a', 'b'], commitTime: '2026-12-02T10:00:00Z' });
  const m3 = commit('Merge §3: three (second parent)', { parents: ['x', 'y'], commitTime: '2026-12-03T10:00:00Z' });
  const m30 = commit('§30: land the probe findings on main', { parents: ['p'], commitTime: '2026-12-04T10:00:00Z' });
  const commits = [
    m1,
    m3,
    m30,
    commit('Merge origin/main into main (§12 delivery, 2026-12-02)', { parents: ['a', 'b'] }),
    commit('§12: update from main (abc1234)', { parents: ['a', 'b'] }),
    commit('§1: merged (abc1234); status done; delivered by eric@desk'),
    commit('Merge feat/x'),
    commit('Merge pull request #4'),
    commit('Merge §1 again'),
  ];
  const intents = [feat('1', { merged: m1.hash.slice(0, 7) }), feat('30', { merged: m30.hash.slice(0, 7) }), feat('3')];

  it('counts Merge § subjects on any parent line and merged: commits, once each', () => {
    const d = deployments({ commits, intents });
    expect(d.map((x) => x.id).sort()).toEqual(['1', '3', '30']);
  });
  it('counts a § delivered twice as two deployments', () => {
    const again = commit('Merge §1: one, again', { parents: ['a', 'b'], commitTime: '2026-12-05T10:00:00Z' });
    expect(deployments({ commits: [...commits, again], intents }).filter((x) => x.id === '1')).toHaveLength(2);
  });
  it('does not count the not-counted forms, and counts them apart', () => {
    expect(notCounted(commits)).toEqual({ mergeOriginMain: 1, updateMerges: 1 });
  });
  it('times a deployment at delivered: (UTC) with one delivery commit, else at the commit', () => {
    const c = commit('Merge §5: five', { parents: ['a', 'b'], commitTime: '2026-12-21T15:44:00+01:00' });
    const d = deployments({ commits: [c], intents: [feat('5', { delivered: '2026-12-21T14:46Z eric@desk' })] })[0];
    expect(d).toMatchObject({ timeSource: 'delivered', time: Date.parse('2026-12-21T14:46:00Z') });
    const c2 = commit('Merge §5: again', { parents: ['a', 'b'], commitTime: '2026-12-22T09:00:00Z' });
    const two = deployments({ commits: [c, c2], intents: [feat('5', { delivered: '2026-12-21T14:46Z eric@desk' })] });
    expect(two.map((x) => x.timeSource)).toEqual(['merge', 'merge']);
    expect(two[0].time).toBe(Date.parse('2026-12-21T14:44:00Z'));
  });
});

describe('window and frequency (B3, B13)', () => {
  const at = (iso) => ({ time: Date.parse(iso) });
  it('clamps from to the first deployment and divides by the weeks', () => {
    const deps = [at('2026-08-18T10:00:00Z'), at('2026-08-31T22:30:00Z'), at('2026-09-01T00:30:00+02:00'), at('2026-09-10T10:00:00Z')];
    const w = doraWindow({ since: '2026-01-01', now: new Date('2026-09-15T00:00:00Z'), deployments: deps });
    expect(w).toMatchObject({ from: '2026-08-18', to: '2026-09-15', weeks: 4, clamped: true });
    const f = frequency(deps, w);
    expect(f.perWeek).toBe(1);
    expect(f.byMonth).toEqual({ '2026-08': 3, '2026-09': 1 });
  });
  it('keeps --since when it is later, and one week at least', () => {
    const w = doraWindow({ since: '2026-09-10', now: new Date('2026-09-12T00:00:00Z'), deployments: [at('2026-08-18T10:00:00Z')] });
    expect(w).toMatchObject({ from: '2026-09-10', weeks: 1, clamped: false });
  });
});

describe('ownCommits and lead time (B4, B5)', () => {
  // main: m0 <- m1 (5 days before the branch's first commit) ; branch b1 <- b2 off m0; update merge u brings m1 in
  const m0 = commit('m0', { hash: 'm0', commitTime: '2026-12-01T00:00:00Z' });
  const m1 = commit('m1', { hash: 'm1', parents: ['m0'], authorTime: '2026-12-05T10:00:00Z', commitTime: '2026-12-05T10:00:00Z' });
  const b1 = commit('b1', { hash: 'b1', parents: ['m0'], authorTime: '2026-12-10T10:00:00Z' });
  const u = commit('§7: update from main (m1)', { hash: 'u', parents: ['b1', 'm1'], authorTime: '2026-12-10T12:00:00Z' });
  const b2 = commit('b2', { hash: 'b2', parents: ['u'], authorTime: '2026-12-11T10:00:00Z' });
  const merge = commit('Merge §7: seven', { hash: 'mg', parents: ['m1', 'b2'], commitTime: '2026-12-12T10:00:00Z' });
  const commits = [m0, m1, b1, u, b2, merge];
  const byHash = new Map(commits.map((c) => [c.hash, c]));

  it('excludes main commits brought in by an update merge, and merges themselves', () => {
    expect(ownCommits(byHash, merge).map((c) => c.hash).sort()).toEqual(['b1', 'b2']);
    expect(ownCommits(byHash, m1)).toEqual([]);
  });
  it('runs lead time from the oldest own commit, and a deployment with no own commit is no data', () => {
    const direct = commit('§30: land the probe findings on main', { hash: 'd300000', parents: ['mg'], commitTime: '2026-12-13T10:00:00Z' });
    const d = computeDora({
      commits: [...commits, direct],
      intents: [feat('7', { merged: 'mg' }), feat('30', { merged: 'd300000' })],
      since: '2026-12-01',
      now: new Date('2026-12-20T00:00:00Z'),
    });
    expect(d.leadTime.commit.values).toEqual([48]);
    expect(d.leadTime.commit.noData).toBe(1);
  });
  it('keeps stamped and date-only acceptance apart, whole days for the date-only one', () => {
    const a = commit('Merge §1: a', { hash: 'a1', parents: ['m0', 'b1'], commitTime: '2026-12-02T12:00:00Z' });
    const b = commit('Merge §2: b', { hash: 'a2', parents: ['m0', 'b1'], commitTime: '2026-12-03T23:00:00Z' });
    const d = computeDora({
      commits: [...commits, a, b],
      intents: [feat('1', { gates: { intent_accepted: '2026-12-01T10:00Z eric@desk' } }), feat('2', { gates: { intent_accepted: '2026-12-01' } })],
      since: '2026-12-01',
      now: new Date('2026-12-20T00:00:00Z'),
    });
    expect(d.leadTime.acceptedStamped.values).toEqual([26]);
    expect(d.leadTime.acceptedDateOnly.values).toEqual([2]);
  });
});

describe('failures and restore (B6 to B8)', () => {
  const mg = (id, t, h) => commit(`Merge §${id}: x`, { hash: h, parents: ['a', 'b'], commitTime: t });
  const base = (extra = {}) => ({ since: '2026-12-01', now: new Date('2026-12-30T00:00:00Z'), ...extra });

  it('counts two fixes naming one § as one failure, and a revert as a failure of its §', () => {
    const commits = [mg('7', '2026-12-02T00:00:00Z', 'm7'), mg('8', '2026-12-03T00:00:00Z', 'm8'), mg('20', '2026-12-04T00:00:00Z', 'm20'), mg('21', '2026-12-05T00:00:00Z', 'm21'), commit('Revert "Merge §8: x"', { commitTime: '2026-12-06T00:00:00Z' }), commit('Reverting nothing', {})];
    const d = computeDora({
      ...base(),
      commits,
      intents: [feat('7'), feat('8'), fix('20', { followsUp: '7' }), fix('21', { followsUp: '7' }), fix('22', {}), feat('9', { review: { sampleResult: 'found' } })],
    });
    expect(d.changeFailure).toMatchObject({ failed: 2, of: 4, followUps: 2, reverts: 1, noCause: 0 });
  });
  it('charges a re-delivered § at its last delivery before the fix, and an undelivered fix at the last delivery', () => {
    const commits = [mg('7', '2026-12-02T00:00:00Z', 'm7a'), mg('7', '2026-12-04T00:00:00Z', 'm7b'), mg('20', '2026-12-03T00:00:00Z', 'm20'), mg('21', '2026-12-05T00:00:00Z', 'm21')];
    const run = (fixes) => computeDora({ ...base(), commits, intents: [feat('7'), ...fixes] });
    const early = run([fix('20', { followsUp: '7' })]);
    expect(early.changeFailure.failed).toBe(1);
    expect(early.deployments.find((x) => x.hash === 'm7a')).toBeTruthy();
    const both = run([fix('20', { followsUp: '7' }), fix('21', { followsUp: '7' })]);
    expect(both.changeFailure).toMatchObject({ failed: 2, followUps: 2 });
    expect(run([fix('99', { followsUp: '7' })]).changeFailure.failed).toBe(1);
  });
  it('counts a failure whose fix landed after the window, not one before it, and a fix with no cause', () => {
    const commits = [mg('7', '2026-12-02T00:00:00Z', 'm7'), mg('20', '2026-12-05T00:00:00Z', 'm20')];
    const intents = [feat('7'), fix('20', { followsUp: '7' }), fix('30', { dir: '30-x' })];
    const wide = computeDora({ ...base({ now: new Date('2026-12-30T00:00:00Z') }), commits: [...commits, mg('30', '2026-12-06T00:00:00Z', 'm30')], intents });
    expect(wide.changeFailure).toMatchObject({ failed: 1, of: 3, noCause: 1 });
    const narrow = computeDora({ ...base({ since: '2026-12-03' }), commits, intents: [feat('7'), fix('20', { followsUp: '7' })] });
    expect(narrow.changeFailure).toMatchObject({ failed: 0, of: 1 });
  });
  it('does not count a feature\'s follows_up: as a failure (B6: a fix intent\'s)', () => {
    const commits = [mg('7', '2026-12-02T00:00:00Z', 'm7'), mg('9', '2026-12-03T00:00:00Z', 'm9')];
    const d = computeDora({ ...base(), commits, intents: [feat('7'), feat('9', { followsUp: '7' })] });
    expect(d.changeFailure).toMatchObject({ failed: 0, of: 2, followUps: 0 });
  });
  it('charges a follow-up whose target was delivered only after it to the target\'s last delivery (F2 a 2)', () => {
    const commits = [mg('20', '2026-12-03T00:00:00Z', 'm20'), mg('7', '2026-12-04T00:00:00Z', 'm7')];
    const d = computeDora({ ...base(), commits, intents: [feat('7'), fix('20', { followsUp: '7' })] });
    expect(d.changeFailure).toMatchObject({ failed: 1, followUps: 1 });
  });
  it('treats a negative duration as no data in every group (F2 a 3)', () => {
    const own = commit('own', { hash: 'own', parents: [], authorTime: '2026-12-09T00:00:00Z' });
    const lateOwn = commit('Merge §1: x', { hash: 'ml', parents: ['a', 'own'], commitTime: '2026-12-02T00:00:00Z' });
    const d = computeDora({
      ...base(),
      commits: [own, lateOwn, mg('2', '2026-12-02T00:00:00Z', 'm2'), mg('3', '2026-12-02T00:00:00Z', 'm3'), mg('20', '2026-12-02T00:00:00Z', 'm20'), mg('21', '2026-12-02T00:00:00Z', 'm21')],
      intents: [
        feat('1'),
        feat('2', { gates: { intent_accepted: '2026-12-03T10:00Z eric@desk' } }),
        feat('3', { gates: { intent_accepted: '2026-12-04' } }),
        fix('20', { found: '2026-12-03T00:00Z' }),
        fix('21'),
      ],
      drafted: { '21-x': '2026-12-05T00:00:00Z' },
    });
    expect(d.leadTime.commit).toMatchObject({ values: [], noData: 5 });
    expect(d.leadTime.acceptedStamped).toMatchObject({ values: [], noData: 1 });
    expect(d.leadTime.acceptedDateOnly).toMatchObject({ values: [], noData: 1 });
    expect(d.restore.found).toMatchObject({ values: [], noData: 1 });
    expect(d.restore.proxy).toMatchObject({ values: [], noData: 1 });
  });
  it('keeps an accepted lead time of zero (F1: same day, same instant)', () => {
    const d = computeDora({
      ...base(),
      commits: [mg('2', '2026-12-02T10:00:00Z', 'm2'), mg('3', '2026-12-02T10:00:00Z', 'm3')],
      intents: [feat('2', { gates: { intent_accepted: '2026-12-02T10:00Z eric@desk' } }), feat('3', { gates: { intent_accepted: '2026-12-02' } })],
    });
    expect(d.leadTime.acceptedStamped).toMatchObject({ values: [0], noData: 0 });
    expect(d.leadTime.acceptedDateOnly).toMatchObject({ values: [0], noData: 0 });
  });
  it('restores from found: (stamp, date-only) and from the draft time, in separate groups', () => {
    const commits = [mg('20', '2026-12-21T08:00:00Z', 'm20'), mg('21', '2026-12-21T08:00:00Z', 'm21'), mg('22', '2026-12-21T08:00:00Z', 'm22'), mg('23', '2026-12-21T08:00:00Z', 'm23')];
    const d = computeDora({
      since: '2026-12-01',
      now: new Date('2026-12-30T00:00:00Z'),
      commits,
      drafted: { '22-x': '2026-12-21T06:00:00Z' },
      intents: [fix('20', { found: '2026-12-20T08:00Z' }), fix('21', { found: '2026-12-20' }), fix('22'), fix('23')],
    });
    expect(d.restore.found.values).toEqual([24, 32]);
    expect(d.restore.found.dateOnly).toBe(1);
    expect(d.restore.proxy).toMatchObject({ values: [2], noData: 1 });
  });
  it('splits a failure by the charged deployment, and a restore by the fix', () => {
    const commits = [mg('7', '2026-12-02T00:00:00Z', 'm7'), mg('20', '2026-12-05T00:00:00Z', 'm20')];
    const d = computeDora({
      since: '2026-12-01',
      now: new Date('2026-12-30T00:00:00Z'),
      commits,
      filesOf: { m7: ['src/a.ts'], m20: ['scripts/b.mjs'] },
      intents: [feat('7', { review: { tier: 'reviewed' } }), fix('20', { followsUp: '7' })],
    });
    expect(d.byArea.game.changeFailure.failed).toBe(1);
    expect(d.byArea.tooling.changeFailure.failed).toBe(0);
    expect(d.byArea.tooling.restore.proxy.n + d.byArea.tooling.restore.proxy.noData).toBe(1);
    expect(d.byTier.reviewed.changeFailure.failed).toBe(1);
    expect(d.byTier['no review'].changeFailure.failed).toBe(0);
  });
});

describe('areaOf and tierOf (B14)', () => {
  it('reads the paths', () => {
    expect(areaOf(['src/a.ts', 'scripts/b.mjs'])).toBe('game');
    expect(areaOf(['scripts/b.mjs', 'intents/1-x/plan.md'])).toBe('tooling');
    expect(areaOf(['index.html'])).toBe('game');
    expect(areaOf(['e2e/x.spec.ts'])).toBe('tooling');
    expect(areaOf([])).toBe('tooling');
  });
  it('says no review when there is none', () => {
    expect(tierOf({ review: null })).toBe('no review');
    expect(tierOf(null)).toBe('no review');
    expect(tierOf({ review: { tier: 'attested' } })).toBe('attested');
  });
});

describe('the formatter (B11)', () => {
  it('prints counts, and a percentage only from 20', () => {
    expect(rate(3, 12)).toBe('3 of 12');
    expect(rate(5, 25)).toBe('5 of 25 (20%)');
    expect(rate(4, 19)).toBe('4 of 19');
    expect(rate(4, 20)).toBe('4 of 20 (20%)');
    expect(rate(8, 90, 'deliveries')).toBe('8 of 90 deliveries (9%)');
  });
  it('lists values below 5, a median from 5, none for 0', () => {
    expect(summary(group([]))).toBe('none');
    expect(summary(group([1, 2, 3, 4].map((value, i) => ({ id: i, value }))))).toBe('1.0 h, 2.0 h, 3.0 h, 4.0 h');
    const five = summary(group([1, 2, 3, 4, 5].map((value, i) => ({ id: i, value }))));
    expect(five).toMatch(/median 3\.0 h · p25–p75 2\.0 h–4\.0 h · longest 5\.0 h \(§4\)/);
  });
  it('switches to days at 48 hours', () => {
    expect(duration(47.9)).toBe('47.9 h');
    expect(duration(48)).toBe('2.0 d');
  });
});

describe('limits (B12) and the JSON shape (B15)', () => {
  const mg = (id, t, h) => commit(`Merge §${id}: x`, { hash: h, parents: ['a', 'b'], commitTime: t });
  const dora = (o) => computeDora({ since: '2026-01-01', now: new Date('2027-03-01T00:00:00Z'), ...o });
  const keys = (d) => d.limits.map((l) => l.key);

  it('lists each limit only when its condition holds', () => {
    const delivered = '2026-11-30T10:05Z eric@desk';
    const clean = dora({ commits: [mg('1', '2026-11-30T10:00:00Z', 'm1')], intents: [feat('1', { delivered, gates: { intent_accepted: '2026-11-29T10:00Z eric@desk' } })], since: '2026-11-30' });
    expect(keys(clean)).toEqual([]);
    const old = dora({ commits: [mg('1', '2026-10-01T10:00:00Z', 'm1')], intents: [feat('1')] });
    expect(keys(old)).toEqual(expect.arrayContaining(['noDelivered', 'byHand', 'clamped']));
    expect(keys(old)).not.toContain('dateOnlyGates');
    const dateOnly = dora({ commits: [mg('1', '2026-12-01T10:00:00Z', 'm1')], intents: [feat('1', { gates: { intent_accepted: '2026-11-30' } })] });
    expect(keys(dateOnly)).toContain('dateOnlyGates');
    const noFound = dora({ commits: [mg('1', '2026-12-01T10:00:00Z', 'm1')], intents: [fix('1')] });
    expect(keys(noFound)).toContain('noFound');
    const withFound = dora({ commits: [mg('1', '2026-12-01T10:00:00Z', 'm1')], intents: [fix('1', { found: '2026-11-30' })] });
    expect(keys(withFound)).not.toContain('noFound');
  });
  it('treats 27 days as recent and 28 as not', () => {
    const t = (days) => new Date(Date.parse('2027-03-01T00:00:00Z') - days * 86400000).toISOString();
    expect(keys(dora({ commits: [mg('1', t(27), 'm1')], intents: [feat('1')] }))).toContain('recent');
    expect(keys(dora({ commits: [mg('1', t(28), 'm1')], intents: [feat('1')] }))).not.toContain('recent');
  });
  it('pins the byHand boundary to §46 and keeps its date', () => {
    expect(SCRIPTED_SINCE).toBe('2026-10-22T11:09Z');
    const after = dora({ commits: [mg('1', '2026-10-22T11:10:00Z', 'm1')], intents: [feat('1')] });
    expect(keys(after)).not.toContain('byHand');
  });
  it('has the keys B15 names, and keeps the values of a small group', () => {
    const d = dora({ commits: [mg('1', '2026-12-01T10:00:00Z', 'm1')], intents: [feat('1')] });
    expect(Object.keys(d)).toEqual(expect.arrayContaining(['deployments', 'frequency', 'leadTime', 'changeFailure', 'restore', 'byArea', 'byTier', 'limits', 'notCounted']));
    expect(Object.keys(d.leadTime)).toEqual(['commit', 'acceptedStamped', 'acceptedDateOnly']);
    expect(Object.keys(d.deployments[0])).toEqual(['id', 'hash', 'time', 'timeSource', 'area', 'tier']);
    expect(group([{ id: 1, value: 3 }, { id: 2, value: 1 }, { id: 3, value: 2 }]).values).toEqual([1, 2, 3]);
  });
  it('prints the counts of a section with 20 deliveries (F2, F3)', () => {
    const ids = Array.from({ length: 20 }, (_, i) => String(i + 1));
    const d = dora({
      commits: ids.map((id) => mg(id, '2026-12-01T10:00:00Z', `m${id}`)),
      intents: ids.map((id) => feat(id, id === '1' ? { gates: { intent_accepted: '2026-12-05T10:00Z eric@desk' } } : {})),
    });
    const lines = doraLines(d);
    expect(lines.find((l) => l.includes('change failure rate'))).toMatch(/: \d+ of \d+ deliveries \(\d+%\) · from/);
    expect(lines.find((l) => l.startsWith('  game:') || l.startsWith('  tooling:'))).toMatch(/failure \d+ of \d+ deliveries/);
    expect(lines.find((l) => l.includes('stamped gate'))).toContain('n=0, no data 1');
    // F1 (M32): the date-only group must not take the stamped group's negative.
    expect(d.leadTime.acceptedDateOnly.noData).toBe(0);
    expect(d.leadTime.acceptedStamped.noData).toBe(1);
    expect(lines.find((l) => l.includes('date-only'))).not.toContain('no data');
  });
  it('prints the section lines', () => {
    const d = dora({ commits: [mg('1', '2026-12-01T10:00:00Z', 'm1')], intents: [feat('1')] });
    const text = doraLines(d).join('\n');
    expect(text).toMatch(/^## DORA \(deliveries on main, window 2026-12-01 → 2027-03-01\)/m);
    expect(text).toMatch(/change failure rate .*: 0 of 1 deliveries ·/);
    expect(text).toMatch(/not counted: 0 Merge origin\/main, 0 update-from-main merges/);
  });
});

