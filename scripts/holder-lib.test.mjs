import { describe, expect, it } from 'vitest';
import { holderVerdict, setHolder } from './holder-lib.mjs';

describe('holderVerdict', () => {
  it('an empty holder is free (empty value parses as [])', () => {
    expect(holderVerdict({ id: '27', holder: [], me: 'eric@desk' }).state).toBe('free');
    expect(holderVerdict({ id: '27', holder: undefined, me: 'eric@desk' }).state).toBe('free');
  });
  it('my own holder is mine', () => {
    expect(holderVerdict({ id: '27', holder: 'eric@desk', me: 'eric@desk' })).toMatchObject({ state: 'mine', message: null });
  });
  it('another holder is refused, naming who and the handover command', () => {
    const v = holderVerdict({ id: '27', holder: 'eric@laptop', me: 'eric@desk' });
    expect(v.state).toBe('other');
    expect(v.message).toContain('\u00a727 is held by eric@laptop');
    expect(v.message).toContain('npm run hold -- 27');
  });
});

describe('setHolder', () => {
  const text = 'id: 9\r\nslug: x\r\ntype: fix\r\nstatus: draft\r\n';
  it('inserts after slug and changes nothing else (CRLF kept)', () => {
    expect(setHolder(text, 'eric@desk')).toBe('id: 9\r\nslug: x\r\nholder: eric@desk\r\ntype: fix\r\nstatus: draft\r\n');
  });
  it('rewrites only the holder line when present', () => {
    const had = 'id: 9\nslug: x\nholder: eric@laptop\nstatus: draft\n';
    expect(setHolder(had, 'eric@desk')).toBe('id: 9\nslug: x\nholder: eric@desk\nstatus: draft\n');
  });
  it('fills an empty holder: line', () => {
    expect(setHolder('slug: x\nholder:   # c\nstatus: a\n', 'eric@desk')).toBe('slug: x\nholder: eric@desk\nstatus: a\n');
  });
});
