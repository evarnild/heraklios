import { describe, expect, it } from 'vitest';
import { reviewPageLink } from './inbox-io.mjs';

describe('reviewPageLink', () => {
  it('reads the live checker page line', () => {
    expect(reviewPageLink('x\n- page: https://claude.ai/artifact/abc (private to the owner) · evidence\n')).toBe('https://claude.ai/artifact/abc');
  });
  it('is null without one', () => {
    expect(reviewPageLink('no link here')).toBeNull();
    expect(reviewPageLink(null)).toBeNull();
  });
});
