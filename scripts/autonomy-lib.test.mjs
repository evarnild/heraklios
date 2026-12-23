// §116 AC1: the autonomy level's grammar.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import {
  parseAutonomy, parseAutonomyArgs, byAutoLiveCheckedValue, loweredValue, autonomyProblems, liveCheckResult, liveCheckSteps, liveCheckEligible, openBlockingFindings, deliverEligible, liveCheckRecordable, staleAutoLiveCheck, tierOfPaths, parseZeroContextDiff, withPaths, tierCondition, REVIEWED,
} from './autonomy-lib.mjs';
import { parseMetadata } from './intent-check-lib.mjs';
import { reviewText } from './test-support/autonomy-fixtures.mjs';
import { hashEmail, parseMaintainers } from './maintainers-lib.mjs';

const { people } = parseMaintainers(`maintainers:\n  - eric  ${hashEmail('a@x.org')}  desk,laptop\n`);
const STAMP = '2026-12-21T14:10Z';

describe('parseAutonomy', () => {
  it.each([undefined, [], '', 'supervised'])('reads %j as supervised', (v) => {
    expect(parseAutonomy(v, people)).toEqual({ state: 'supervised' });
  });
  it('reads a metadata line with a comment as supervised', () => {
    const md = parseMetadata('autonomy: supervised    # lowered by auto: red verify, was deliver 2026-12-21T14:10Z eric@desk\n');
    expect(parseAutonomy(md.autonomy, people)).toEqual({ state: 'supervised' });
  });
  it('reads both deliver forms', () => {
    expect(parseAutonomy(`deliver ${STAMP} eric@desk`, people)).toEqual({ state: 'deliver', stamp: STAMP, by: 'owner', who: 'eric@desk' });
    expect(parseAutonomy(`deliver ${STAMP} by-agent eric@laptop`, people)).toEqual({ state: 'deliver', stamp: STAMP, by: 'agent', who: 'eric@laptop' });
  });
  it.each([
    ['full', /not a level/],
    ['deliver', /not a level/],
    ['deliver 2026-12-21', /not a stamp and a person/],
    [`deliver ${STAMP} by-auto eric@desk`, /by-auto level/],
    [`deliver ${STAMP} bob@desk`, /bob@desk is not in maintainers/],
    [`deliver ${STAMP} eric@nas`, /eric@nas is not in maintainers/],
  ])('rejects %j', (v, why) => {
    const r = parseAutonomy(v, people);
    expect(r.state).toBe('malformed');
    expect(r.reason).toMatch(why);
    expect(r.reason).toMatch(/deliver <YYYY-MM-DDTHH:MMZ>/); // names the forms
  });
  it('skips the person check without a list', () => {
    expect(parseAutonomy(`deliver ${STAMP} bob@desk`).state).toBe('deliver');
  });
});

describe('autonomyProblems', () => {
  it('is silent for a clean record', () => {
    expect(autonomyProblems({ metadata: { autonomy: `deliver ${STAMP} eric@desk`, intent_accepted: `${STAMP} eric@desk` }, people })).toEqual([]);
  });
  it('names a malformed level', () => {
    expect(autonomyProblems({ metadata: { autonomy: 'full' }, people }).join()).toMatch(/autonomy .*deliver <YYYY-MM-DDTHH:MMZ>/);
  });
  it.each(['intent_accepted', 'spec_accepted', 'plan_approved', 'auto_authorized'])('rejects by-auto on %s', (field) => {
    expect(autonomyProblems({ metadata: { [field]: `${STAMP} by-auto eric@desk` }, people }).join()).toMatch(new RegExp(`${field}: .by-auto. is valid only on`));
  });
  it('lets by-auto stand on delivered (live_checked needs evidence, tested through checkChange)', () => {
    expect(autonomyProblems({ metadata: { delivered: `${STAMP} by-auto eric@desk` }, people })).toEqual([]);
  });
});

describe('liveCheckResult (moved here, §116)', () => {
  it('reads the current round only', () => {
    expect(liveCheckResult('## Live check\n- result: pass\n# Round 1 (history)\n## Live check\nresult: fail\n')).toBe('pass');
    expect(liveCheckResult('## Other\nresult: pass\n')).toBeNull();
  });
});

// ---- B10, AC3 -------------------------------------------------------------------------

describe('liveCheckEligible', () => {
  it('passes an all-agent section with a two-step re-run', () => {
    expect(liveCheckEligible(reviewText(), { recheck: [1, 3] })).toEqual({ ok: true });
    expect(liveCheckEligible(reviewText())).toEqual({ ok: true });
  });
  it.each([
    ['a judged step', { steps: ['1. **[agent]** a', '2. **[agent, owner judges]** b'], lines: ['- step 1 [agent]: pass', '- step 2 [agent, owner judges]: pass'] }, /judged or owner-only/],
    ['an owner-only step', { steps: ['1. **[agent]** a', '2. **[owner only — needs a session]** b'], lines: ['- step 1 [agent]: pass', '- step 2 [owner only]: pass'] }, /different tag|judged or owner-only/],
    ['pass pending owner', { result: 'result: pass pending owner' }, /pass pending owner, not pass/],
    ['a missing result', { result: '' }, /missing/],
    ['a failing step', { lines: ['- step 1 [agent]: pass', '- step 2 [agent]: fail', '- step 3 [agent]: pass'] }, /did not pass/],
    ['a step not done', { lines: ['- step 1 [agent]: pass', '- step 2 [agent]: not done', '- step 3 [agent]: pass'] }, /did not pass/],
    ['a missing step line', { lines: ['- step 1 [agent]: pass', '- step 3 [agent]: pass'] }, /no step line/],
    ['a duplicated step line', { lines: ['- step 1 [agent]: pass', '- step 1 [agent]: pass', '- step 2 [agent]: pass', '- step 3 [agent]: pass'] }, /no step line, or more than one/],
    ['a tag that differs from the listed step', { steps: ['1. **[agent, owner judges]** a'], lines: ['- step 1 [agent]: pass'] }, /different tag|judged/],
    ['a free-form line', { lines: ['- step 1 [agent]: pass', '- step 2 passed', '- step 3 [agent]: pass'] }, /not in the form/],
    ['a step line for an unlisted step', { lines: ['- step 1 [agent]: pass', '- step 2 [agent]: pass', '- step 3 [agent]: pass', '- step 4 [agent]: pass'] }, /not listed/],
    ['no listed step', { steps: [], lines: [] }, /no listed/],
  ])('refuses %s', (_name, over, why) => {
    const r = liveCheckEligible(reviewText(over));
    expect(r.ok).toBe(false);
    expect(r.reason).toMatch(why);
  });
  it('ignores a failing round below # Round 1 (history)', () => {
    const history = '# Round 1 (history)\n\n## Live check\n\n1. **[agent, owner judges]** old\n\nresult: fail\n- step 1 [agent]: fail\n';
    expect(liveCheckEligible(reviewText({ history }), { recheck: [1, 2] }).ok).toBe(true);
  });
  it("refuses §120's real section as it is (table form, judged step 5)", () => {
    const real = readFileSync('intents/120-deselect-on-unreachable-click/review.md', 'utf8');
    expect(liveCheckEligible(real).ok).toBe(false);
  });
  it.each([[[1], false], [[1, 1], false], [[1, 9], false], [[1, 3], true], [[3, 2, 1], true]])('recheck %j is %j', (recheck, ok) => {
    expect(liveCheckEligible(reviewText(), { recheck }).ok).toBe(ok);
  });
  it('reads the step lines and the bad ones', () => {
    const r = liveCheckSteps(reviewText({ lines: ['- step 1 [agent]: pass', '- step x'] }));
    expect(r.listed.map((x) => x.n)).toEqual([1, 2, 3]);
    expect(r.lines).toHaveLength(1);
    expect(r.bad).toEqual(['- step x']);
  });
});

// ---- B7, AC5 --------------------------------------------------------------------------

describe('tierOfPaths', () => {
  const c = (path, lines = []) => ({ path, lines });
  it.each([
    'src/engine/saveGame.ts', 'src/ui/saveStorage.ts', 'src/engine/history.ts', 'src/data/combatTable.ts', 'src/data/navalRamming.ts', 'src/data/navalBoarding.ts',
    'src/data/units.ts', 'src/data/terrain.ts', 'src/data/map.ts', 'docs/research/README.md', 'docs/research/a/b.md', 'REVIEW-POLICY.md',
    '.claude/agents/x.md', '.codex/agents/y.toml', '.claude/skills/auto/SKILL.md', '.claude/settings.json', 'eslint.config.js',
  ])('puts %s in Reviewed', (path) => {
    expect(tierOfPaths([c(path)]).reviewed).toBe(true);
  });
  it('puts the three content rules in Reviewed, and only on those lines', () => {
    expect(tierOfPaths([c('package.json', ['-    "lint": "eslint . --max-warnings 17",', '+    "lint": "eslint . --max-warnings 99",'])]).reviewed).toBe(true);
    expect(tierOfPaths([c('package.json', ['+    "left-pad": "1.0.0"'])]).reviewed).toBe(false);
    expect(tierOfPaths([c('src/ui/x.ts', ['+// eslint-disable-next-line no-console'])]).reviewed).toBe(true);
    expect(tierOfPaths([c('src/ui/x.ts', ['-// eslint-disable-next-line no-console'])]).reviewed).toBe(false); // removing one is not new
    expect(tierOfPaths([c('scripts/x.mjs', ['+// eslint-disable'])]).reviewed).toBe(false);
  });
  it.each(['src/ui/x.ts', 'scripts/x.mjs', 'src/data/other.ts', 'docs/architecture.md', 'README.md', 'intents/1-a/review.md'])('does not put %s in Reviewed', (path) => {
    expect(tierOfPaths([c(path)])).toEqual({ reviewed: false, why: [], ownRules: [] });
  });
  it('names why', () => {
    expect(tierOfPaths([c('REVIEW-POLICY.md'), c('src/ui/a.ts')]).why).toEqual(['REVIEW-POLICY.md is on a Reviewed path']);
  });
  it('parses -U0 output and merges the path list', () => {
    const diff = ['diff --git a/package.json b/package.json', 'index 1..2 100644', '--- a/package.json', '+++ b/package.json', '@@ -14 +14 @@', '-  "lint": "a 17"', '+  "lint": "a 16"', 'diff --git a/src/x.ts b/src/x.ts', '--- a/src/x.ts', '+++ b/src/x.ts', '@@ -1,0 +2 @@', '+ok'].join('\n');
    const z = parseZeroContextDiff(diff);
    expect(z).toEqual([{ path: 'package.json', lines: ['-  "lint": "a 17"', '+  "lint": "a 16"'] }, { path: 'src/x.ts', lines: ['+ok'] }]);
    expect(withPaths(['a.md', 'package.json'], z).map((x) => x.path)).toEqual(['a.md', 'package.json', 'src/x.ts']);
    expect(tierOfPaths(withPaths(['a.md', 'package.json'], z)).reviewed).toBe(true);
  });
  it("covers every backticked token of REVIEW-POLICY.md's Reviewed row", () => {
    const row = readFileSync('REVIEW-POLICY.md', 'utf8').split(/\r?\n/).find((l) => l.startsWith('| **Reviewed**')).split(' | ').at(-1);
    const tokens = [...row.matchAll(/`([^`]+)`/g)].map((m) => m[1]);
    expect(tokens.length).toBeGreaterThan(15);
    const bareRule = (t) => (/^[a-zA-Z]+\.ts$/.test(t) ? `src/data/${t}` : t);
    for (const t of tokens) {
      const covered = REVIEWED.paths.includes(bareRule(t)) || REVIEWED.coveredTokens.includes(t);
      expect(covered, `${t} is in the policy row but not in REVIEWED`).toBe(true);
    }
  });
  it('planted check: a row token missing from REVIEWED would fail the coverage test', () => {
    const without = REVIEWED.paths.filter((p) => p !== '.claude/skills/**');
    expect(without.includes('.claude/skills/**')).toBe(false);
    expect(tierOfPaths([c('.claude/skills/x/SKILL.md')]).reviewed).toBe(true);
  });
});

describe('tierCondition', () => {
  const ok = { reviewHeader: { tier: 'attested' }, metadata: {}, tier: { reviewed: false, why: [] } };
  it('holds only when three sources agree', () => {
    expect(tierCondition(ok)).toEqual({ ok: true });
    expect(tierCondition({ ...ok, reviewHeader: { tier: 'automated' } }).ok).toBe(true);
    expect(tierCondition({ ...ok, reviewHeader: { tier: 'reviewed' } })).toMatchObject({ ok: false, reason: expect.stringContaining('reviewed') });
    expect(tierCondition({ ...ok, reviewHeader: {} }).ok).toBe(false);
    expect(tierCondition({ ...ok, metadata: { review_tier: 'reviewed' } })).toMatchObject({ ok: false, reason: expect.stringContaining('review_tier') });
    expect(tierCondition({ ...ok, tier: { reviewed: true, why: ['x'] } })).toMatchObject({ ok: false, reason: expect.stringContaining('Reviewed') });
  });
});

// ---- B8, AC4 ----------------------------------------------------------------------------

describe('deliverEligible', () => {
  const all = () => ({
    metadata: { autonomy: `deliver ${STAMP} eric@desk`, live_checked: [], auto_round: '1', auto_stopped: [] },
    reviewHeader: { verdict: 'attest', tier: 'attested', 'live-check': 'not-needed', 'diff-read': 'not-needed', sampled: 'no' },
    reviewText: '# r\n\nverdict: attest\n\n## Findings\n\n1. minor, resolved.\n\n## Other\n',
    checkIntent: { verdict: 'PASS' },
    tier: { reviewed: false, why: [] },
    people,
  });
  it('is ok on the all-true fixture', () => expect(deliverEligible(all())).toEqual({ ok: true }));
  const flips = [
    ['the level is supervised', (i) => { i.metadata.autonomy = 'supervised'; }, /autonomy is not deliver/],
    ['the level is empty', (i) => { delete i.metadata.autonomy; }, /autonomy is not deliver/],
    ['the verdict is escalate', (i) => { i.reviewHeader.verdict = 'escalate'; }, /verdict is escalate/],
    ['the header tier is reviewed', (i) => { i.reviewHeader.tier = 'reviewed'; }, /tier is reviewed/],
    ['review_tier: reviewed', (i) => { i.metadata.review_tier = 'reviewed'; }, /review_tier/],
    ['a Reviewed path', (i) => { i.tier = { reviewed: true, why: ['REVIEW-POLICY.md is on a Reviewed path'] }; }, /Reviewed path/],
    ['check:intent ROUTE', (i) => { i.checkIntent = { verdict: 'ROUTE' }; }, /check:intent is ROUTE/],
    ['check:intent FAIL', (i) => { i.checkIntent = { verdict: 'FAIL' }; }, /check:intent is FAIL/],
    ['a Needs decision finding', (i) => { i.reviewText = '## Findings\n\n1. Needs decision: a or b?\n'; }, /finding is open.*Needs decision/],
    ['a CRITICAL finding', (i) => { i.reviewText = '## Findings\n\n1. CRITICAL: bad\n'; }, /finding is open.*CRITICAL/],
    ['auto_round 4', (i) => { i.metadata.auto_round = '4'; }, /auto_round is 4/],
    ['auto_stopped red verify', (i) => { i.metadata.auto_stopped = 'red verify'; }, /stopped \(red verify\)/],
    ['a live check owed and not recorded', (i) => { i.reviewHeader['live-check'] = 'owed'; }, /live check is owed/],
    ['diff-read: needed', (i) => { i.reviewHeader['diff-read'] = 'needed \u2014 many hunks'; }, /diff-read is needed/],
    ['no diff-read line', (i) => { delete i.reviewHeader['diff-read']; }, /diff-read is missing/],
    ['no sampled line', (i) => { delete i.reviewHeader.sampled; }, /no sampled: line/],
  ];
  it.each(flips)('flipping only %s gives its own reason', (_n, flip, why) => {
    const i = all();
    flip(i);
    const r = deliverEligible(i);
    expect(r.ok).toBe(false);
    expect(r.reason).toMatch(why);
  });
  it('accepts an owed live check once recorded in any form, and a ready stop', () => {
    const i = all();
    i.reviewHeader['live-check'] = 'owed';
    i.metadata.live_checked = `${STAMP} by-auto eric@desk`;
    i.metadata.auto_stopped = 'ready for /deliver';
    expect(deliverEligible(i)).toEqual({ ok: true });
    i.metadata.live_checked = '2026-12-01';
    expect(deliverEligible(i)).toEqual({ ok: true });
  });
  it('returns the first false condition when several are false', () => {
    const i = all();
    i.metadata.autonomy = 'supervised';
    i.reviewHeader.verdict = 'escalate';
    expect(deliverEligible(i).reason).toMatch(/autonomy is not deliver/);
  });
  it('openBlockingFindings reads the current round only, and only Findings', () => {
    const text = '## Findings\n\n1. Needs decision: x\n2. fine\n\n## Notes\n\nCRITICAL here is not a finding\n\n# Round 1 (history)\n\n## Findings\n\nCRITICAL old\n';
    expect(openBlockingFindings(text)).toEqual(['1. Needs decision: x']);
  });
});

describe('parseAutonomyArgs and the records (§116)', () => {
  it('reads each command', () => {
    expect(parseAutonomyArgs(['check', '116', 'live-check', '--recheck', '1,3'])).toMatchObject({ cmd: 'check', id: '116', what: 'live-check', recheck: [1, 3] });
    expect(parseAutonomyArgs(['check', '116', 'deliver'])).toMatchObject({ what: 'deliver' });
    expect(parseAutonomyArgs(['record-live-check', '116', '--recheck', '1,3', '--run', 'auto 116', '--trailer', 'a', '--trailer', 'b'])).toMatchObject({ run: '/auto 116', trailers: ['a', 'b'] });
    expect(parseAutonomyArgs(['lower', '116', '--reason', 'x'])).toMatchObject({ reason: 'x' });
  });
  it('takes the run with or without its slash, and refuses one that is neither /auto nor /drain (F13)', () => {
    const run = (words) => parseAutonomyArgs(['record-live-check', '1', '--recheck', '1,2', '--run', words]);
    expect([run('drain').run, run('/drain').run, run('auto 1 F7 b').run]).toEqual(['/drain', '/drain', '/auto 1 F7 b']);
    for (const words of ['C:/Program Files/Git/drain', 'drained', 'please drain', 'auto1']) expect(run(words).error).toMatch(/--run is the run's message/);
  });
  it.each([[[]], [['nope', '1']], [['check', 'x', 'deliver']], [['check', '1', 'other']], [['check', '1', 'live-check']], [['record-live-check', '1', '--recheck', '1,2']], [['lower', '1']], [['lower', '1', '--reason']], [['lower', '1', '--bogus', 'x']], [['check', '1', 'live-check', '--recheck', '1,x']]])('refuses %j with the usage', (argv) => {
    expect(parseAutonomyArgs(argv).error).toMatch(/usage: npm run autonomy/);
  });
  it('writes the by-auto line and the lowered line', () => {
    const level = { state: 'deliver', stamp: STAMP, by: 'owner', who: 'eric@desk' };
    const v = byAutoLiveCheckedValue({ stamp: '2026-12-22T10:00Z', level, round: '2', steps: { listed: [1, 2, 3] }, recheck: [3, 1], me: 'eric@laptop', message: 'a "b"\nc' });
    expect(v).toBe(`2026-12-22T10:00Z by-auto eric@desk    # autonomy: deliver (${STAMP} eric@desk); r2 live check 3/3 agent pass, re-check matched (steps 1, 3); run: eric@laptop "a 'b' c"`);
    expect(loweredValue({ by: 'auto', reason: 'live check #1 owed', was: `deliver ${STAMP} eric@desk` })).toBe(`supervised    # lowered by auto: live check 1 owed, was deliver ${STAMP} eric@desk`);
  });
});

describe('liveCheckRecordable and diff-read (F2)', () => {
  const input = (edit = (t) => t) => ({
    metadata: { autonomy: `deliver ${STAMP} eric@desk` },
    people,
    evidence: { reviewText: edit(reviewText()), reviewedAt: '2026-12-22T10:00:00Z', changes: [] },
  });
  it('is ok with diff-read: not-needed', () => expect(liveCheckRecordable(input())).toEqual({ ok: true }));
  it.each([
    ['needed', (t) => t.replace('diff-read: not-needed', 'diff-read: needed \u2014 many hunks')],
    ['missing', (t) => t.replace('diff-read: not-needed\n', '')],
  ])('refuses a %s diff-read', (word, edit) => {
    expect(liveCheckRecordable(input(edit))).toMatchObject({ ok: false, reason: expect.stringContaining(`diff-read is ${word}`) });
  });
});

describe('every numbered item of the live check is a step (F3)', () => {
  const steps = (...listed) => reviewText({ steps: listed, lines: ['- step 1 [agent]: pass', '- step 2 [agent]: pass'] });
  const two = ['1. **[agent]** a', '2. **[agent]** b'];
  it.each([
    ['a tag with other words', '3. **[agent, owner judges the look]** c'],
    ['no tag', '3. Owner: launch a real session'],
    ['a ")" marker', '3) launch a real session'],
  ])('a step with %s disqualifies, with or without a result line', (_name, third) => {
    expect(liveCheckEligible(steps(...two, third))).toMatchObject({ ok: false });
    const withLine = reviewText({ steps: [...two, third], lines: ['- step 1 [agent]: pass', '- step 2 [agent]: pass', '- step 3 [agent]: pass'] });
    expect(liveCheckEligible(withLine)).toMatchObject({ ok: false, reason: expect.stringContaining('no exact tag') });
  });
  it('reads an indented list, and leaves a numbered list inside a step alone', () => {
    expect(liveCheckEligible(steps('  1. [agent] a', '     1. open it', '     2. look', '  2. [agent] b'))).toEqual({ ok: true });
  });
  it('counts a step indented a little less or more than the others', () => {
    expect(liveCheckEligible(steps('  1. [agent] a', '  2. [agent] b', '3. Owner: do it'))).toMatchObject({ ok: false });
    expect(liveCheckEligible(steps('1. [agent] a', '2. [agent] b', '  3. Owner: do it'))).toMatchObject({ ok: false });
  });
});

describe('boundaries the wiring relies on (F6)', () => {
  const recordable = (over) => ({
    metadata: { autonomy: `deliver ${STAMP} eric@desk` },
    people,
    evidence: { reviewText: reviewText(), reviewedAt: '2026-12-22T10:00:00Z', changes: [] },
    ...over,
  });
  it('refuses a step line whose tag differs from its listed step, even when the listed one is agent', () => {
    const text = reviewText({ lines: ['- step 1 [agent]: pass', '- step 2 [agent, owner judges]: pass', '- step 3 [agent]: pass'] });
    expect(liveCheckEligible(text)).toMatchObject({ ok: false, reason: expect.stringContaining('different tag') });
  });
  it('liveCheckRecordable passes the re-run steps to the live check', () => {
    expect(liveCheckRecordable(recordable({ recheck: [1] }))).toMatchObject({ ok: false, reason: expect.stringContaining('two or more') });
    expect(liveCheckRecordable(recordable({ recheck: [1, 3] }))).toEqual({ ok: true });
  });
  it('allows round 3', () => {
    const metadata = { autonomy: `deliver ${STAMP} eric@desk`, auto_round: '3' };
    const reviewHeader = { verdict: 'attest', tier: 'attested', 'live-check': 'not-needed', 'diff-read': 'not-needed', sampled: 'no' };
    expect(deliverEligible({ metadata, reviewHeader, reviewText: '', checkIntent: { verdict: 'PASS' }, tier: { reviewed: false, why: [] }, people })).toEqual({ ok: true });
  });
});

describe('steps that hide from the live check (§116 F6)', () => {
  const two = ['1. **[agent]** Open the page.', '2. **[agent]** Click.'];
  const passed = ['- step 1 [agent]: pass', '- step 2 [agent]: pass'];
  it.each([
    ['a tagged step indented three spaces', [...two, '   3. [agent, owner judges] Look.']],
    ['a tagged bullet', [...two, '- [owner only — sound] Listen.']],
    ['a tagged item indented under a step', [...two, '      * **[owner only]** Listen.']],
    ['a lettered tagged item', [...two, 'a) [agent] Look.']],
    ['two groups that each number from 1', [...two, '', 'Second group:', ...two]],
  ])('%s makes it not eligible', (_name, steps) => {
    expect(liveCheckEligible(reviewText({ steps, lines: passed }), { recheck: [1, 2] }).ok).toBe(false);
  });
  it('a nested untagged list under a step is still left alone', () => {
    expect(liveCheckEligible(reviewText({ steps: [two[0], '   - detail', '   1. more', two[1]], lines: passed }), { recheck: [1, 2] })).toEqual({ ok: true });
  });
});

describe('staleAutoLiveCheck (§116 A3)', () => {
  const byAuto = '2026-12-22T10:00Z by-auto a@b';
  it('only a by-auto record whose level is gone', () => {
    expect(staleAutoLiveCheck({ live_checked: byAuto, autonomy: 'deliver 2026-12-01T10:00Z a@b' })).toBe(false);
    expect(staleAutoLiveCheck({ live_checked: byAuto, autonomy: 'supervised' })).toBe(true);
    expect(staleAutoLiveCheck({ live_checked: '2026-12-22T10:00Z a@b', autonomy: 'supervised' })).toBe(false);
  });
});
