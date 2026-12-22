// §116 AC1: the autonomy level's grammar.
import { describe, expect, it } from 'vitest';
import { parseAutonomy, autonomyProblems, liveCheckResult } from './autonomy-lib.mjs';
import { parseMetadata } from './intent-check-lib.mjs';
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
  it('lets by-auto stand on live_checked and delivered', () => {
    expect(autonomyProblems({ metadata: { live_checked: `${STAMP} by-auto eric@desk`, delivered: `${STAMP} by-auto eric@desk` }, people })).toEqual([]);
  });
});

describe('liveCheckResult (moved here, §116)', () => {
  it('reads the current round only', () => {
    expect(liveCheckResult('## Live check\n- result: pass\n# Round 1 (history)\n## Live check\nresult: fail\n')).toBe('pass');
    expect(liveCheckResult('## Other\nresult: pass\n')).toBeNull();
  });
});
