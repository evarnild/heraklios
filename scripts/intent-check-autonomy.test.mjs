// §116 AC1, AC2 (form half): checkChange and the by-auto recorder.
import { describe, expect, it } from 'vitest';
import { checkChange } from './intent-check-lib.mjs';
import { deliveredProblem } from './intent-check-lib.mjs';
import { hashEmail, parseMaintainers } from './maintainers-lib.mjs';
import { gateShares } from './scan-lib.mjs';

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
