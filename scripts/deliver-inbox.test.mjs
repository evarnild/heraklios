// §116 F10, B11: whatever waits to be pushed is on the inbox, read from the
// merges themselves and not only from the stop. Throwaway repositories only.
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { chmodSync } from 'node:fs';
import { join } from 'node:path';
import { createWorld } from './test-support/auto-world.mjs';

let w;
beforeEach(() => {
  w = createWorld();
});
afterEach(() => w.destroy());

const pushItem = () => {
  const r = w.run('inbox.mjs', ['--json']);
  expect(r.status, r.out).toBe(0);
  return JSON.parse(r.stdout).find((i) => i.kind === 'push');
};

describe('the "push main" item (F10)', { timeout: 120_000 }, () => {
  it('stays after a rejected push has already emptied the stop', () => {
    w.auto(91);
    w.stop(91);
    w.put(w.origin, 'hooks/pre-receive', '#!/bin/sh\nexit 1\n');
    chmodSync(join(w.origin, 'hooks', 'pre-receive'), 0o755);
    const r = w.ship(['--push']);
    expect(r.status, r.out).toBe(1);
    expect(w.meta(91)).toMatch(/^auto_stopped:$/m);
    expect(pushItem()).toMatchObject({ answer: 'push main', stop: 'push main: §91 auto-delivered' });
  });

  it('is there when the coordinator never wrote the stop, and gone once pushed', () => {
    w.auto(92);
    expect(pushItem()).toMatchObject({ stop: 'push main: §92 auto-delivered' });
    expect(w.ship(['--push']).status).toBe(0);
    expect(pushItem()).toBeUndefined();
  });
});
