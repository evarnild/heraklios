import { expect, it } from 'vitest';

// If a vitest run ever collects this, it fails: the trap is meant to be unreachable (§85, B19).
it('the tool trap must never run', () => {
  expect('unity/ was picked up by vitest').toBe('unity/ is ignored');
});
