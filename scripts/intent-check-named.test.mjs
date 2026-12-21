// §110: the named stamp in check:intent (AC2, AC7 first half).
import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { checkChange, parseGate, parseAuto, parseMetadata } from './intent-check-lib.mjs';
import { parseMaintainers, hashEmail } from './maintainers-lib.mjs';
import { metadataProblems, gateShares } from './scan-lib.mjs';

const { people } = parseMaintainers(`maintainers:\n  - eric  ${hashEmail('a@x.org')}  desk,laptop\n`);

describe('parseGate, the four forms', () => {
  it('reads each form with the right by/who', () => {
    expect(parseGate('2026-12-19')).toEqual({ state: 'recorded', date: '2026-12-19', by: 'owner' });
    expect(parseGate('2026-12-19 by-agent')).toEqual({ state: 'recorded', date: '2026-12-19', by: 'agent' });
    expect(parseGate('2026-12-19T10:42Z eric@desk', people)).toEqual({ state: 'recorded', date: '2026-12-19', time: '10:42', by: 'owner', who: 'eric@desk' });
    expect(parseGate('2026-12-19T10:42Z by-agent eric@laptop', people)).toEqual({ state: 'recorded', date: '2026-12-19', time: '10:42', by: 'agent', who: 'eric@laptop' });
  });
  it.each([
    '2026-12-19T10:42 eric@desk',
    '2026-12-19T10:42:07Z eric@desk',
    '2026-12-19T10:42Z by-agent',
    '2026-12-19T10:42Z',
    '2026-12-19T25:00Z eric@desk',
    '2026-12-19T10:60Z eric@desk',
    '2026-12-19T10:42+02:00 eric@desk',
    '2026-12-19 eric@desk',
    '2026-12-19 by-agent eric@desk',
  ])('rejects %s', (v) => {
    expect(parseGate(v, people).state).toBe('malformed');
  });
  it('rejects a person or computer that is not in the list, but only when a list is given', () => {
    expect(parseGate('2026-12-19T10:42Z eric@nas', people)).toMatchObject({ state: 'malformed', reason: expect.stringContaining('eric@nas') });
    expect(parseGate('2026-12-19T10:42Z bob@desk', people).state).toBe('malformed');
    expect(parseGate('2026-12-19T10:42Z by-agent bob@desk', people).state).toBe('malformed');
    expect(parseGate('2026-12-19T10:42Z bob@desk').state).toBe('recorded');
  });
  it('auto_authorized reads the same forms', () => {
    expect(parseAuto({ auto_authorized: '2026-12-19T10:42Z by-agent eric@desk' }, people).authorized.who).toBe('eric@desk');
    expect(parseAuto({ auto_authorized: '2026-12-19T10:42Z by-agent bob@desk' }, people).authorized.state).toBe('malformed');
  });
});

const meta = (over = {}) => ({
  id: '27', type: 'fix', status: 'in-progress',
  intent_accepted: '2026-12-19T10:42Z eric@desk', plan_approved: '2026-12-19T10:43Z by-agent eric@laptop', ...over,
});
const input = (m, maintainers = people) => ({
  branch: 'fix/27-x', metadata: m, intentDir: 'intents/27-x', intentFiles: ['intent.md', 'plan.md', 'metadata.yml'],
  diff: [{ path: 'src/engine/a.ts', added: 1, deleted: 0 }, { path: 'src/engine/a.test.ts', added: 1, deleted: 0 }],
  maintainers,
});

describe('checkChange with the list', () => {
  it('passes named gates, fails an unknown person naming the field', () => {
    expect(checkChange(input(meta())).errors).toEqual([]);
    const r = checkChange(input(meta({ plan_approved: '2026-12-19T10:43Z bob@desk' })));
    expect(r.errors.join('\n')).toMatch(/plan_approved .*bob@desk is not in maintainers\.yml/);
  });
  it('fails an unknown auto_authorized person', () => {
    expect(checkChange(input(meta({ auto_authorized: '2026-12-19T10:43Z by-agent bob@desk' }))).errors.join()).toMatch(/auto_authorized/);
  });
  it('fails a malformed holder and delivered, passes them empty or well-formed', () => {
    expect(checkChange(input(meta({ holder: [], delivered: [] }))).errors).toEqual([]);
    expect(checkChange(input(meta({ holder: 'eric@laptop', delivered: '2026-12-19T11:00Z eric@desk' }))).errors).toEqual([]);
    expect(checkChange(input(meta({ holder: 'eric' }))).errors.join()).toMatch(/holder/);
    expect(checkChange(input(meta({ holder: 'eric@nas' }))).errors.join()).toMatch(/holder.*not in maintainers/);
    expect(checkChange(input(meta({ delivered: '2026-12-19' }))).errors.join()).toMatch(/delivered/);
    expect(checkChange(input(meta({ delivered: '2026-12-19T11:00Z by-agent eric@desk' }))).errors.join()).toMatch(/delivered/);
  });
});

describe('scan', () => {
  it('flags holder and delivered, and counts a self stamp as owner', () => {
    const intents = [{ id: '1', merged: null, gates: { plan_approved: '2026-12-19T10:42Z eric@desk', intent_accepted: '2026-12-19T10:42Z by-agent eric@desk' }, holder: 'x', delivered: '2026-12-19' }];
    expect(metadataProblems(intents, () => true, people).map((p) => p.field).sort()).toEqual(['delivered', 'holder']);
    const s = gateShares(intents);
    expect(s.plan_approved).toEqual({ owner: 1, agent: 0 });
    expect(s.intent_accepted).toEqual({ owner: 0, agent: 1 });
  });
});

describe('existing metadata still passes (B5)', () => {
  // the real list: the recorded gates name real computers, not this file's fixture (a /drain record named eric@new-lenovo)
  const realPeople = parseMaintainers(readFileSync('maintainers.yml', 'utf8')).people;
  const dirs = readdirSync('intents').filter((d) => /^\d+-/.test(d));
  // Real records name real computers, so parse them against the repository's list, not the fixture.
  const realPeople = parseMaintainers(readFileSync('maintainers.yml', 'utf8')).people;
  it('a made-up computer or a time without Z is still malformed against the real list', () => {
    expect(parseGate('2026-12-21T13:55Z by-agent eric@nowhere', realPeople).state).toBe('malformed');
    expect(parseGate('2026-12-21T13:55 by-agent eric@new-lenovo', realPeople).state).toBe('malformed');
  });
  it('every intents/*/metadata.yml gate and auto_authorized stays well-formed', () => {
    let read = 0;
    for (const d of dirs) {
      let text;
      try { text = readFileSync(join('intents', d, 'metadata.yml'), 'utf8'); } catch { continue; }
      read += 1;
      const m = parseMetadata(text);
      for (const f of ['intent_accepted', 'spec_accepted', 'plan_approved', 'live_checked', 'auto_authorized']) {
        expect(parseGate(m[f], realPeople).state, `${d} ${f}`).not.toBe('malformed');
      }
    }
    expect(read).toBeGreaterThan(50);
  });
});

describe('\u00a7110 passes its own check with its gates in the B4 form (AC7)', () => {
  it("checkChange over a copy of this intent's metadata, every gate and auto_authorized named, has no errors", () => {
    const real = parseMaintainers(readFileSync('maintainers.yml', 'utf8')).people;
    expect(real.length).toBeGreaterThan(0);
    const dir = readdirSync('intents').find((d) => d.startsWith('110-'));
    const copy = parseMetadata(readFileSync(join('intents', dir, 'metadata.yml'), 'utf8'));
    const named = {
      ...copy,
      intent_accepted: '2026-12-19T10:00Z by-agent eric@new-lenovo',
      spec_accepted: '2026-12-19T10:05Z eric@old-lenovo',
      plan_approved: '2026-12-19T10:10Z by-agent eric@new-lenovo',
      live_checked: '2026-12-19T10:15Z eric@new-lenovo',
      auto_authorized: '2026-12-19T10:00Z by-agent eric@new-lenovo',
      holder: 'eric@new-lenovo',
      delivered: '2026-12-19T11:00Z eric@new-lenovo',
    };
    const result = checkChange({
      branch: 'feat/110-two-people-two-computers',
      metadata: named,
      intentDir: `intents/${dir}`,
      intentFiles: ['intent.md', 'spec.md', 'plan.md', 'metadata.yml'],
      diff: [{ path: 'scripts/maintainers-lib.mjs', added: 10, deleted: 0 }, { path: 'scripts/maintainers-lib.test.mjs', added: 10, deleted: 0 }],
      maintainers: real,
    });
    expect(result.errors).toEqual([]);
    expect(result.routes).toEqual([]);
    // the same copy with a computer the list does not know fails: the check is real
    expect(checkChange({ ...{ branch: 'feat/110-two-people-two-computers', metadata: { ...named, plan_approved: '2026-12-19T10:10Z eric@nas' }, intentDir: `intents/${dir}`, intentFiles: ['intent.md', 'spec.md', 'plan.md'], diff: [], maintainers: real } }).errors.join()).toMatch(/plan_approved/);
  });
});
