import { describe, it, expect } from 'vitest';
import {
  hashEmail, parseMaintainers, resolvePerson, formatStamp, parseNamedStamp,
  isKnownPerson, unionPeople, isStamp, selfValue, agentValue,
} from './maintainers-lib.mjs';

const H1 = hashEmail('a@x.org');
const H2 = hashEmail('b@x.org');
const LIST = `# list
maintainers:
  - eric    ${H1}    desk,laptop
  - eric    ${H2}    nas
`;

describe('hashEmail', () => {
  it('lowercases and trims, and is the known SHA-256', () => {
    expect(hashEmail(' Eric@X.org ')).toBe(hashEmail('eric@x.org'));
    expect(hashEmail('abc')).toBe('sha256:ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
  });
});

describe('parseMaintainers', () => {
  it('parses a two-line list (one handle, two emails)', () => {
    const { people, errors } = parseMaintainers(LIST);
    expect(errors).toEqual([]);
    expect(people).toEqual([
      { handle: 'eric', hash: H1, computers: ['desk', 'laptop'] },
      { handle: 'eric', hash: H2, computers: ['nas'] },
    ]);
  });
  it('rejects a plain email, a bad handle and a bad label', () => {
    const t = `maintainers:\n  - eric  me@x.org  desk\n  - Eric  ${H1}  desk\n  - bob  ${H1}  De_sk\n  - al  ${H1}\n`;
    const { people, errors } = parseMaintainers(t);
    expect(people).toEqual([]);
    expect(errors).toHaveLength(4);
  });
  it('an empty or absent file is an empty list', () => {
    expect(parseMaintainers('').people).toEqual([]);
    expect(parseMaintainers(undefined).people).toEqual([]);
  });
});

describe('resolvePerson', () => {
  const { people } = parseMaintainers(LIST);
  it('resolves eric@desk from the email and the computer', () => {
    expect(resolvePerson({ email: 'A@x.org', computer: 'desk', people })).toMatchObject({ ok: true, who: 'eric@desk' });
    expect(resolvePerson({ email: 'b@x.org', computer: 'nas', people })).toMatchObject({ ok: true, who: 'eric@nas' });
  });
  it('gives each failure its own message', () => {
    const none = resolvePerson({ email: 'a@x.org', computer: '', people });
    const unknownComputer = resolvePerson({ email: 'a@x.org', computer: 'nas', people });
    const unknownEmail = resolvePerson({ email: 'z@x.org', computer: 'desk', people });
    expect(none.error).toMatch(/git config heraklios\.computer/);
    expect(unknownComputer.error).toMatch(/"nas" is not listed/);
    expect(unknownEmail.error).toMatch(/whoami -- --hash/);
    expect(new Set([none.error, unknownComputer.error, unknownEmail.error]).size).toBe(3);
  });
  it('no email is its own failure', () => {
    expect(resolvePerson({ email: '', computer: 'desk', people }).error).toMatch(/user\.email/);
  });
});

describe('stamp', () => {
  it('formats UTC to the minute', () => {
    expect(formatStamp(new Date('2026-12-19T23:59:30+02:00'))).toBe('2026-12-19T21:59Z');
  });
  it('validates the time ranges', () => {
    expect(isStamp('2026-12-19T23:59Z')).toBe(true);
    expect(isStamp('2026-12-19T24:00Z')).toBe(false);
    expect(isStamp('2026-12-19T10:60Z')).toBe(false);
    expect(isStamp('2026-12-19T10:42')).toBe(false);
    expect(isStamp('2026-12-19T10:42:07Z')).toBe(false);
  });
  it('parses the named forms and nothing nearby', () => {
    expect(parseNamedStamp('2026-12-19T10:42Z eric@desk')).toEqual({ stamp: '2026-12-19T10:42Z', date: '2026-12-19', by: 'owner', who: 'eric@desk' });
    expect(parseNamedStamp('2026-12-19T10:42Z by-agent eric@desk')).toMatchObject({ by: 'agent', who: 'eric@desk' });
    expect(parseNamedStamp('2026-12-19T10:42Z by-auto eric@desk')).toMatchObject({ by: 'auto', who: 'eric@desk' });
    expect(parseNamedStamp('2026-12-19T10:42Z by-robot eric@desk')).toBeNull();
    for (const bad of ['2026-12-19T10:42Z by-auto', '2026-12-19T10:42Z by-agent', '2026-12-19T10:42Z', '2026-12-19 eric@desk', '2026-12-19T25:00Z eric@desk', '2026-12-19T10:42Z Eric@desk', '2026-12-19T10:42Z eric@desk extra']) {
      expect(parseNamedStamp(bad), bad).toBeNull();
    }
  });
  it('builds values that parse back', () => {
    expect(parseNamedStamp(selfValue('2026-12-19T10:42Z', 'eric@desk')).by).toBe('owner');
    expect(parseNamedStamp(agentValue('2026-12-19T10:42Z', 'eric@desk')).by).toBe('agent');
  });
});

describe('isKnownPerson / unionPeople', () => {
  const { people } = parseMaintainers(LIST);
  it('checks handle and computer together', () => {
    expect(isKnownPerson(people, 'eric@laptop')).toBe(true);
    expect(isKnownPerson(people, 'eric@other')).toBe(false);
    expect(isKnownPerson(people, 'bob@desk')).toBe(false);
    expect(isKnownPerson(people, 'nonsense')).toBe(false);
  });
  it('unions without duplicates', () => {
    expect(unionPeople(people, people, null)).toHaveLength(2);
  });
  it('keeps the entries of every list, in order, and a changed computer list is a separate entry', () => {
    const a = [{ handle: 'eric', hash: 'sha256:a', computers: ['desk'] }];
    const b = [{ handle: 'bob', hash: 'sha256:b', computers: ['laptop'] }, { handle: 'eric', hash: 'sha256:a', computers: ['desk'] }];
    const c = [{ handle: 'eric', hash: 'sha256:a', computers: ['desk', 'nas'] }];
    expect(unionPeople(a, b).map((p) => p.handle)).toEqual(['eric', 'bob']);
    expect(unionPeople(b, a).map((p) => p.handle)).toEqual(['bob', 'eric']);
    expect(unionPeople(a, c)).toHaveLength(2);
    expect(unionPeople(a, undefined, c).flatMap((p) => p.computers)).toEqual(['desk', 'desk', 'nas']);
    expect(unionPeople()).toEqual([]);
  });
});
