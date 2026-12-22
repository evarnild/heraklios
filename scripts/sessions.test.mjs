// `npm run sessions` across two clones of a throwaway origin (§112 AC4, B13).
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { commitIntent, git, makeTwoClones, run } from './test-support/two-clones.mjs';

let t;
let wtA;
const rows = (cwd, ...extra) => JSON.parse(run(cwd, 'sessions.mjs', ['--json', ...extra]).stdout);
beforeAll(() => {
  t = makeTwoClones('h112-s-');
  wtA = `${t.sandbox}/a/wt27`;
  commitIntent(t.a, 27, { holder: 'eric@old-lenovo', status: 'accepted' });
  commitIntent(t.a, 28, { status: 'accepted' }); // held by nobody
  git(t.a, 'worktree', 'add', '-q', '-b', 'fix/27-s27', wtA, 'main');
  git(wtA, 'commit', '-q', '--allow-empty', '-m', 'work');
  git(t.a, 'branch', 'fix/28-s28', 'fix/27-s27'); // carries id 28 but no intent folder of its own holder
  git(t.a, 'push', '-q', 'origin', 'fix/27-s27', 'fix/28-s28');
}, 60_000);
afterAll(() => t.cleanup(), 60_000);

describe('npm run sessions with an origin', { timeout: 120_000 }, () => {
  it('shows clone b one elsewhere row for the intent a holds, without session detail', () => {
    const data = rows(t.b);
    const els = data.filter((r) => r.kind === 'elsewhere');
    expect(els.map((r) => r.id)).toEqual(['27']);
    expect(els[0]).toMatchObject({ branch: 'origin/fix/27-s27', path: null, port: null, dirty: null, holder: 'eric@old-lenovo', session: { state: 'elsewhere (eric@old-lenovo)', since: null, ageSeconds: null, detail: '' } });
    expect(data.at(-1).kind).toBe('elsewhere'); // last
  });

  it('shows no elsewhere row for an intent held by nobody, and --no-fetch sees nothing new', () => {
    expect(rows(t.b).some((r) => r.id === '28')).toBe(false);
    const fresh = makeTwoClones('h112-s2-');
    try {
      commitIntent(fresh.a, 27, { holder: 'eric@old-lenovo' });
      git(fresh.a, 'worktree', 'add', '-q', '-b', 'fix/27-s27', `${fresh.sandbox}/a/wt`, 'main');
      git(`${fresh.sandbox}/a/wt`, 'commit', '-q', '--allow-empty', '-m', 'work');
      git(fresh.a, 'push', '-q', 'origin', 'fix/27-s27');
      expect(rows(fresh.b, '--no-fetch').some((r) => r.kind === 'elsewhere')).toBe(false);
      expect(rows(fresh.b).some((r) => r.kind === 'elsewhere')).toBe(true);
    } finally {
      fresh.cleanup();
    }
  });

  it('gives a worktree row its pushed column and holder, and no elsewhere row for it', () => {
    const data = rows(t.a);
    const mine = data.find((r) => r.id === '27');
    expect(mine).toMatchObject({ kind: 'worktree', pushed: '=', holder: 'eric@old-lenovo', branch: 'fix/27-s27' });
    git(wtA, 'commit', '-q', '--allow-empty', '-m', 'local');
    expect(rows(t.a).find((r) => r.id === '27').pushed).toBe('\u21911');
    expect(rows(t.a).filter((r) => r.kind === 'elsewhere')).toEqual([]);
    expect(run(t.a, 'sessions.mjs').stdout).toMatch(/pushed/);
  });

  it('names a mutant left in a worktree, in --json, the dirty column and a line under the table (§128 B10)', () => {
    const dir = join(git(wtA, 'rev-parse', '--absolute-git-dir'), 'heraklios');
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, 'mutant.json'), JSON.stringify({ file: 'src/a.ts', name: 'M3', startedAt: '2026-12-22T11:00:00Z' }));
    try {
      const data = rows(t.a, '--no-fetch');
      expect(data.find((r) => r.id === '27').mutant).toEqual({ file: 'src/a.ts', name: 'M3', since: '2026-12-22T11:00:00Z' });
      expect(data.find((r) => r.branch === 'main').mutant).toBeNull();
      const text = run(t.a, 'sessions.mjs', ['--no-fetch']).stdout;
      expect(text).toMatch(/§27: mutant M3 in src\/a\.ts since 2026-12-22T11:00:00Z; npm run mutant -- --restore in .*wt27/);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('prints the unreachable line on stderr and still prints rows', () => {
    git(t.b, 'remote', 'set-url', 'origin', `${t.sandbox}/missing.git`);
    const r = run(t.b, 'sessions.mjs', ['--json']);
    expect(r.stderr).toMatch(/^origin not reached/);
    expect(JSON.parse(r.stdout).length).toBeGreaterThan(0);
  });
});
