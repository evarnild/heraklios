import { describe, expect, it } from 'vitest';
import { createFetchTimer } from './fetch-timer.mjs';

function setup(code = 0) {
  let t = Date.parse('2026-12-21T10:00:00Z');
  const calls = [];
  let release = null;
  const runner = {
    async run(file, args, opts) {
      calls.push({ file, args, opts });
      if (release) await release;
      return { code, stdout: '', stderr: '' };
    },
  };
  const timer = createFetchTimer({ runner, root: 'C:/repo', now: () => t });
  return { timer, calls, advance: (ms) => (t += ms), hold: () => { let go; release = new Promise((r) => (go = r)); return () => { release = null; go(); }; }, runner };
}

describe('the orchestrator fetch timer (§112 B7)', () => {
  it('runs one fetch at 0 s, none at 30 s and 59 s, a second at 60 s', async () => {
    const { timer, calls, advance } = setup();
    expect(await timer.tick()).toBe(true);
    advance(30_000);
    expect(await timer.tick()).toBe(false);
    advance(29_000);
    expect(await timer.tick()).toBe(false);
    expect(calls).toHaveLength(1);
    advance(1_000);
    expect(await timer.tick()).toBe(true);
    expect(calls).toHaveLength(2);
    expect(calls[0].args).toEqual(['fetch', '--prune', '--quiet', 'origin']);
    expect(calls[0].opts).toMatchObject({ cwd: 'C:/repo', env: { GIT_TERMINAL_PROMPT: '0' }, timeoutMs: 15000 });
  });
  it('skips a tick while a fetch is still running', async () => {
    const { timer, calls, advance, hold } = setup();
    const done = hold();
    const first = timer.tick();
    advance(120_000);
    expect(await timer.tick()).toBe(false);
    done();
    await first;
    expect(calls).toHaveLength(1);
  });
  it('last() is the last success; a failed fetch is not recorded as a fetch time', async () => {
    const ok = setup();
    expect(ok.timer.last()).toBeNull();
    await ok.timer.tick();
    expect(ok.timer.last()).toBe('2026-12-21T10:00Z');
    const bad = setup(128);
    await bad.timer.tick();
    expect(bad.timer.last()).toBeNull();
  });
});
