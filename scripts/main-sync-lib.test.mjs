import { describe, expect, it } from 'vitest';
import { PUSH_ARGS, assertSafePush, classifyMain, pushRejection, syncPlan } from './main-sync-lib.mjs';

describe('classifyMain', () => {
  it('tells the four states apart', () => {
    expect(classifyMain({ ahead: 0, behind: 0 })).toBe('same');
    expect(classifyMain({ ahead: 2, behind: 0 })).toBe('ahead');
    expect(classifyMain({ ahead: 0, behind: 3 })).toBe('behind');
    expect(classifyMain({ ahead: 2, behind: 3 })).toBe('diverged');
  });
});

describe('syncPlan', () => {
  const c = (hash) => ({ hash, parents: ['p'], subject: `s${hash}`, files: [] });
  const accept = (commit) => (commit.hash === 'x' || commit.hash === 'y' ? `bad ${commit.hash}` : null);
  it('plans none, push and rebase-then-push', () => {
    expect(syncPlan('same', [], accept).action).toBe('none');
    expect(syncPlan('behind', [], accept).action).toBe('none');
    expect(syncPlan('ahead', [c('a')], accept).action).toBe('push');
    expect(syncPlan('diverged', [c('a')], accept).action).toBe('rebase-then-push');
  });
  it('lists every refused commit, not only the first', () => {
    const plan = syncPlan('ahead', [c('x'), c('a'), c('y')], accept);
    expect(plan.refused.map((r) => r.hash)).toEqual(['x', 'y']);
    expect(plan.refused[0].reason).toBe('bad x');
  });
});

describe('push arguments', () => {
  it('are exactly push origin main', () => {
    expect([...PUSH_ARGS]).toEqual(['push', 'origin', 'main']);
    expect(() => assertSafePush([...PUSH_ARGS])).not.toThrow();
  });
  it('refuse every force, delete or other ref', () => {
    for (const bad of [['push', '--force', 'origin', 'main'], ['push', '--force-with-lease', 'origin', 'main'], ['push', '-f', 'origin', 'main'], ['push', 'origin', '+main'], ['push', 'origin', 'main:other'], ['push', 'origin', 'feat/1-x'], ['push', '--delete', 'origin', 'main'], ['push', '--mirror', 'origin', 'main']]) {
      expect(() => assertSafePush(bad), bad.join(' ')).toThrow();
    }
  });
});

describe('pushRejection', () => {
  it('reads git messages', () => {
    expect(pushRejection(' ! [rejected]        main -> main (fetch first)')).toBe('non-fast-forward');
    expect(pushRejection(' ! [rejected]        main -> main (non-fast-forward)')).toBe('non-fast-forward');
    expect(pushRejection('Updates were rejected because the remote contains work that you do not have locally.')).toBe('non-fast-forward');
    expect(pushRejection("remote: error: cannot lock ref 'refs/heads/main': is at 523d548 but expected 8fd4bfe\n ! [remote rejected] main -> main (failed to update ref)")).toBe('non-fast-forward');
    expect(pushRejection("remote: error: cannot lock ref 'refs/heads/main': Unable to create 'main.lock': File exists")).toBe('other');
    expect(pushRejection('fatal: Authentication failed for x')).toBe('other');
    expect(pushRejection('remote: error: protected branch hook declined')).toBe('other');
    expect(pushRejection('fatal: Could not resolve host: github.com')).toBe('other');
    expect(pushRejection(' ! [remote rejected] main -> main (pre-receive hook declined)')).toBe('other');
  });
});
