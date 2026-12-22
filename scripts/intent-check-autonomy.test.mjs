// §116 AC1, AC2 (form half): checkChange and the by-auto recorder.
import { describe, expect, it } from 'vitest';
import { checkChange } from './intent-check-lib.mjs';
import { deliveredProblem } from './intent-check-lib.mjs';
import { hashEmail, parseMaintainers } from './maintainers-lib.mjs';
import { gateShares } from './scan-lib.mjs';
import { reviewText } from './test-support/autonomy-fixtures.mjs';

const { people } = parseMaintainers(`maintainers:\n  - eric  ${hashEmail('a@x.org')}  desk,laptop\n`);
const S = '2026-12-21T14:10Z';
const LEVEL = `deliver ${S} eric@desk`;
const meta = (over = {}) => ({ id: '27', type: 'fix', status: 'in-progress', intent_accepted: `${S} eric@desk`, plan_approved: `${S} eric@desk`, ...over });
const run = (m) => checkChange({
  branch: 'fix/27-x', metadata: m, intentDir: 'intents/27-x', intentFiles: ['intent.md', 'plan.md', 'metadata.yml'],
  diff: [{ path: 'src/engine/a.ts', added: 1, deleted: 0 }, { path: 'src/engine/a.test.ts', added: 1, deleted: 0 }], maintainers: people,
});

describe('checkChange and autonomy', () => {
  it('passes empty, supervised and a good level', () => {
    expect(run(meta()).errors).toEqual([]);
    expect(run(meta({ autonomy: 'supervised' })).errors).toEqual([]);
    expect(run(meta({ autonomy: LEVEL })).errors).toEqual([]);
  });
  it.each(['full', 'deliver', 'deliver 2026-12-21', `deliver ${S} by-auto eric@desk`, `deliver ${S} bob@desk`])('FAILs %j naming the forms', (v) => {
    const e = run(meta({ autonomy: v })).errors.join('\n');
    expect(e).toMatch(/intents\/27-x\/metadata\.yml: autonomy/);
    expect(e).toMatch(/deliver <YYYY-MM-DDTHH:MMZ>/);
  });
  it.each(['intent_accepted', 'plan_approved', 'auto_authorized'])('FAILs by-auto on %s', (f) => {
    expect(run(meta({ [f]: `${S} by-auto eric@desk` })).errors.join('\n')).toMatch(/by-auto. is valid only on/);
  });
});

describe('deliveredProblem and by-auto', () => {
  const v = `${S} by-auto eric@desk`;
  it('accepts it only with a matching deliver level', () => {
    expect(deliveredProblem(v, people, { autonomy: LEVEL })).toBeNull();
    expect(deliveredProblem(v, people, { autonomy: `deliver ${S} by-agent eric@desk` })).toBeNull();
    expect(deliveredProblem(v, people, { autonomy: 'supervised' })).toMatch(/by-auto/);
    expect(deliveredProblem(v, people, null)).toMatch(/by-auto/);
    expect(deliveredProblem(v, people, { autonomy: `deliver ${S} eric@laptop` })).toMatch(/by-auto/);
  });
  it('still accepts an owner stamp and refuses by-agent', () => {
    expect(deliveredProblem(`${S} eric@desk`, people)).toBeNull();
    expect(deliveredProblem(`${S} by-agent eric@desk`, people)).not.toBeNull();
  });
});

describe('gateShares counts by-auto without NaN', () => {
  it('counts a by-auto live_checked', () => {
    const s = gateShares([{ id: '1', gates: { live_checked: `${S} by-auto eric@desk` } }]);
    expect(s.live_checked).toEqual({ owner: 0, agent: 0, auto: 1 });
    expect(s.plan_approved).toEqual({ owner: 0, agent: 0, auto: 0 });
  });
});

describe('a by-auto live_checked (AC2)', () => {
  const LC = '2026-12-21T14:20Z by-auto eric@desk';
  const evidence = (over = {}) => ({
    reviewText: reviewText(),
    reviewedAt: '2026-12-21T14:30:12+00:00',
    changes: [{ path: 'src/ui/x.ts', lines: [] }, { path: 'scripts/y.mjs', lines: [] }],
    ...over,
  });
  const check = (m = {}, ev = evidence()) => {
    const r = checkChange({ ...base(meta({ autonomy: LEVEL, live_checked: LC, ...m })), evidence: ev });
    return r.errors.join('\n');
  };
  const base = (m) => ({
    branch: 'fix/27-x', metadata: m, intentDir: 'intents/27-x', intentFiles: ['intent.md', 'plan.md', 'metadata.yml'],
    diff: [{ path: 'src/engine/a.ts', added: 1, deleted: 0 }, { path: 'src/engine/a.test.ts', added: 1, deleted: 0 }], maintainers: people,
  });

  it('passes the qualifying record', () => {
    expect(check()).toEqual('');
  });
  const bad = [
    ['the level is supervised', { autonomy: 'supervised' }, undefined, /autonomy is not deliver set by eric@desk/],
    ['the level was set by another person', { autonomy: `deliver ${S} eric@laptop` }, undefined, /autonomy is not deliver set by eric@desk/],
    ['the level stamp equals the reviewed commit minute', { autonomy: 'deliver 2026-12-21T14:30Z eric@desk' }, undefined, /not set before the reviewed commit/],
    ['the level is later than the reviewed commit', { autonomy: 'deliver 2026-12-21T15:00Z eric@desk' }, undefined, /not set before the reviewed commit/],
    ['a judged step', {}, { reviewText: reviewText({ steps: ['1. **[agent, owner judges]** a'], lines: ['- step 1 [agent, owner judges]: pass'] }) }, /judged/],
    ['a failing step', {}, { reviewText: reviewText({ lines: ['- step 1 [agent]: pass', '- step 2 [agent]: fail', '- step 3 [agent]: pass'] }) }, /did not pass/],
    ['the tier is reviewed', {}, { reviewText: reviewText().replace('tier: attested', 'tier: reviewed') }, /tier is reviewed/],
    ['the verdict is escalate', {}, { reviewText: reviewText().replace('verdict: attest', 'verdict: escalate') }, /not attest/],
    ['a REVIEW-POLICY.md path in the diff', {}, { changes: [{ path: 'REVIEW-POLICY.md', lines: [] }] }, /Reviewed/],
    ['review_tier: reviewed', { review_tier: 'reviewed' }, undefined, /review_tier/],
    ['no reviewed commit found', {}, { reviewedAt: null }, /reviewed-commit/],
    ['no review at all', {}, null, /no committed review\.md/],
  ];
  it.each(bad)('FAILs when %s', (_n, over, ev, why) => {
    const e = ev === null ? check(over, null) : check(over, evidence(ev ?? {}));
    expect(e).toMatch(/live_checked: a by-auto value is not allowed/);
    expect(e).toMatch(why);
  });
  it.each(['intent_accepted', 'spec_accepted', 'plan_approved', 'auto_authorized'])('FAILs by-auto on %s even with a qualifying level', (f) => {
    expect(check({ [f]: LC })).toMatch(/is valid only on/);
  });
});
