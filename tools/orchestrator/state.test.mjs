import { describe, expect, it } from 'vitest';
import { loadState } from './state.mjs';

const ROOT = 'C:/repo';
function deps(queue, sessions, fetcher) {
  const calls = [];
  return {
    calls,
    root: ROOT,
    fetcher,
    whoami: () => ({ ok: true, who: 'eric@new-lenovo' }),
    fs: { readFile: async () => null, exists: async () => false },
    runner: {
      async run(file, args) {
        calls.push(args);
        const name = args[0] ?? '';
        const body = name.endsWith('queue.mjs') ? queue : name.endsWith('sessions.mjs') ? sessions : name.endsWith('inbox.mjs') ? [] : null;
        return body === null ? { code: 1, stdout: '', stderr: 'no' } : { code: 0, stdout: JSON.stringify(body), stderr: '' };
      },
    },
  };
}
const row = { id: 27, slug: 'x', type: 'feature', status: 'accepted', source: 'origin', holder: 'eric@old-lenovo', where: 'elsewhere', remote: { ahead: 0, behind: 0 } };

describe('loadState and the other computer (§112 B16)', () => {
  it('calls queue and sessions with --no-fetch: the poll never fetches', async () => {
    const d = deps({ inFlight: [], problems: [] }, []);
    await loadState(d);
    const reads = d.calls.filter((a) => /(queue|sessions)\.mjs$/.test(a[0]));
    expect(reads).toHaveLength(2);
    for (const a of reads) expect(a).toContain('--no-fetch');
  });
  it('an elsewhere sessions row (no path) does not make worktree.exists true, and the location is elsewhere', async () => {
    const d = deps({ inFlight: [row] }, [{ id: '27', kind: 'elsewhere', branch: 'origin/feat/27-x', path: null, session: { state: 'elsewhere (eric@old-lenovo)' } }]);
    const state = await loadState(d);
    const i = state.intents[0];
    expect(i.worktree).toMatchObject({ exists: false, path: null });
    expect(i.location).toMatchObject({ kind: 'elsewhere', holder: 'eric@old-lenovo', branch: 'origin/feat/27-x' });
  });
  it('the location is elsewhere even when a worktree row exists here, and has no branch when origin has none', async () => {
    const d = deps({ inFlight: [{ ...row, remote: null }] }, [{ id: '27', branch: 'feat/27-x', path: 'C:/wt/27-x', session: { state: 'working' } }]);
    const i = (await loadState(d)).intents[0];
    expect(i.location).toMatchObject({ kind: 'elsewhere', branch: null });
    expect(i.worktree.exists).toBe(true);
  });
  it('carries the last fetch time from the timer', async () => {
    const state = await loadState(deps({ inFlight: [] }, [], { last: () => '2026-12-21T10:00Z' }));
    expect(state.fetchedAt).toBe('2026-12-21T10:00Z');
  });
});
