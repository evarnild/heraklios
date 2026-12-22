import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  PUSH_ARGS,
  assertSafePush,
  behindNote,
  classifyMain,
  conflictStop,
  deliverSyncPlan,
  deliveriesIn,
  deliveriesText,
  idsIn,
  lintCapOf,
  mergeOwner,
  pushOutcome,
  pushRejection,
  resolveSharedCounts,
  sharedFilesCheck,
  stalenessLine,
  syncPlan,
  withLintCap,
} from './main-sync-lib.mjs';

describe('classifyMain', () => {
  it('tells the four states apart', () => {
    expect(classifyMain({ ahead: 0, behind: 0 })).toBe('same');
    expect(classifyMain({ ahead: 2, behind: 0 })).toBe('ahead');
    expect(classifyMain({ ahead: 0, behind: 3 })).toBe('behind');
    expect(classifyMain({ ahead: 2, behind: 3 })).toBe('diverged');
  });
});

describe('syncPlan (shared with §111)', () => {
  const c = (hash, parents = ['p']) => ({ hash, parents, subject: `s${hash}`, files: [] });
  const accept = (commit) => (commit.hash === 'x' ? `bad ${commit.hash}` : null);
  it('plans none, push and rebase-then-push, and lists every refused commit', () => {
    expect(syncPlan('same', [], accept).action).toBe('none');
    expect(syncPlan('ahead', [c('a')], accept).action).toBe('push');
    expect(syncPlan('diverged', [c('a')], accept).action).toBe('rebase-then-push');
    expect(syncPlan('ahead', [c('x'), c('a')], accept).refused.map((r) => r.hash)).toEqual(['x']);
  });
  it('a behind main has nothing local to send (§111)', () => {
    expect(syncPlan('behind', [], accept).action).toBe('none');
  });
  it('lists every refused commit, not only the first (§111)', () => {
    const both = (commit) => (commit.hash === 'x' || commit.hash === 'y' ? `bad ${commit.hash}` : null);
    const plan = syncPlan('ahead', [c('x'), c('a'), c('y')], both);
    expect(plan.refused.map((r) => r.hash)).toEqual(['x', 'y']);
    expect(plan.refused[0].reason).toBe('bad x');
  });
  it('an intents-only predicate (§111) refuses a src/ commit', () => {
    const intentsOnly = (commit) => (commit.files.every((f) => f.path.startsWith('intents/')) ? null : 'not a record');
    const code = { ...c('z'), files: [{ status: 'M', path: 'src/x.ts' }] };
    expect(syncPlan('diverged', [code], intentsOnly).refused).toHaveLength(1);
  });
});

describe('push', () => {
  it('is exactly push origin main, and every force or other ref is refused', () => {
    expect([...PUSH_ARGS]).toEqual(['push', 'origin', 'main']);
    expect(() => assertSafePush([...PUSH_ARGS])).not.toThrow();
    for (const bad of [['push', '--force', 'origin', 'main'], ['push', '--force-with-lease', 'origin', 'main'], ['push', 'origin', '+main']]) {
      expect(() => assertSafePush(bad)).toThrow();
    }
  });
  it('refuses every force, delete or other ref (§111)', () => {
    for (const bad of [['push', '-f', 'origin', 'main'], ['push', 'origin', 'main:other'], ['push', 'origin', 'feat/1-x'], ['push', '--delete', 'origin', 'main'], ['push', '--mirror', 'origin', 'main']]) {
      expect(() => assertSafePush(bad), bad.join(' ')).toThrow();
    }
  });
  it('pushOutcome: a rejection is a race only when origin/main is not contained in main', () => {
    expect(pushOutcome({ ok: true, originInMain: false })).toBe('pushed');
    expect(pushOutcome({ ok: false, originInMain: false })).toBe('race');
    expect(pushOutcome({ ok: false, originInMain: true })).toBe('stop');
  });
  it('reads a non-fast-forward rejection (§111)', () => {
    expect(pushRejection(' ! [rejected] main -> main (fetch first)')).toBe('non-fast-forward');
    expect(pushRejection('fatal: Authentication failed')).toBe('other');
  });
  it('reads the other git messages (§111)', () => {
    expect(pushRejection(' ! [rejected]        main -> main (non-fast-forward)')).toBe('non-fast-forward');
    expect(pushRejection('Updates were rejected because the remote contains work that you do not have locally.')).toBe('non-fast-forward');
    expect(pushRejection("remote: error: cannot lock ref 'refs/heads/main': is at 523d548 but expected 8fd4bfe\n ! [remote rejected] main -> main (failed to update ref)")).toBe('non-fast-forward');
    expect(pushRejection("remote: error: cannot lock ref 'refs/heads/main': Unable to create 'main.lock': File exists")).toBe('other');
    expect(pushRejection('remote: error: protected branch hook declined')).toBe('other');
    expect(pushRejection('fatal: Could not resolve host: github.com')).toBe('other');
    expect(pushRejection(' ! [remote rejected] main -> main (pre-receive hook declined)')).toBe('other');
  });
});

describe('deliveriesIn', () => {
  it('reads ids from Merge subjects and who from the bookkeeping subject', () => {
    const subjects = ['Merge §12: Thing', '§12: merged (abc1234); status done; delivered by eric@new-lenovo', 'Merge §13: Other', '§13: merged (def5678); status done'];
    expect(deliveriesIn(subjects)).toEqual([{ id: '12', who: 'eric@new-lenovo' }, { id: '13', who: null }]);
    expect(deliveriesText(deliveriesIn(subjects))).toBe('§12 delivered by eric@new-lenovo, §13');
  });
  it('invents no who', () => {
    expect(deliveriesIn(['Merge §5: x'])[0].who).toBeNull();
  });
  it('reads the owner of a local merge', () => {
    expect(mergeOwner('Merge §7: x')).toBe('7');
    expect(mergeOwner('Merge origin/main into main (§7 delivery, 2026-12-20T10:00Z)')).toBe('7');
    expect(mergeOwner('Merge branch x')).toBeNull();
  });
});

describe('deliverSyncPlan', () => {
  const c = (subject, parents = ['p']) => ({ hash: 'abcdef123', parents, subject, files: [] });
  it('a behind main fast-forwards', () => {
    expect(deliverSyncPlan({ kind: 'behind', commits: [], id: 5 }).action).toBe('ff');
  });
  it('same and ahead need nothing', () => {
    expect(deliverSyncPlan({ kind: 'same', commits: [], id: 5 }).action).toBe('none');
    expect(deliverSyncPlan({ kind: 'ahead', commits: [c('x')], id: 5 }).action).toBe('none');
  });
  it('diverged with only non-merge commits carries them', () => {
    expect(deliverSyncPlan({ kind: 'diverged', commits: [c('§9: claimed')], id: 5 }).action).toBe('carry');
  });
  it("a local merge of another id stops, naming the command; this id's own merge resumes", () => {
    const other = deliverSyncPlan({ kind: 'diverged', commits: [c('§9: claimed'), c('Merge §8: T', ['a', 'b'])], id: 5 });
    expect(other.action).toBe('stop');
    expect(other.text).toContain('npm run deliver -- 8');
    expect(deliverSyncPlan({ kind: 'diverged', commits: [c('Merge §5: T', ['a', 'b'])], id: 5 }).action).toBe('resume');
    expect(deliverSyncPlan({ kind: 'diverged', commits: [c('Merge origin/main into main (§5 delivery, x)', ['a', 'b'])], id: 5 }).action).toBe('resume');
  });
  it('a merge deliver did not make stops without inventing a command', () => {
    const p = deliverSyncPlan({ kind: 'diverged', commits: [c('Merge branch foo', ['a', 'b'])], id: 5 });
    expect(p.action).toBe('stop');
    expect(p.text).not.toContain('npm run deliver --');
  });
});

const PKG = (cap, extra = '') => `{\n  "name": "x",\n  "scripts": {\n    "lint": "eslint . --max-warnings ${cap}",\n    "test": "vitest run${extra}"\n  }\n}\n`;

describe('the lint cap text', () => {
  it('reads and sets the number, touching nothing else', () => {
    expect(lintCapOf(PKG(17))).toBe(17);
    expect(withLintCap(PKG(17), 15)).toBe(PKG(15));
    expect(lintCapOf('{}')).toBeNull();
    expect(lintCapOf('not json')).toBeNull();
  });
});

describe('resolveSharedCounts', () => {
  it('package.json: two cap-lowering sides take the higher number', () => {
    const r = resolveSharedCounts({ path: 'package.json', base: PKG(17), ours: PKG(15), theirs: PKG(16) });
    expect(r.text).toBe(PKG(16));
    expect(r.line).toBe('lint cap 15|16 -> 16');
    expect(resolveSharedCounts({ path: 'package.json', base: PKG(17), ours: PKG(16), theirs: PKG(15) }).text).toBe(PKG(16));
  });
  it('package.json: any other difference is not resolvable', () => {
    expect(resolveSharedCounts({ path: 'package.json', base: PKG(17), ours: PKG(15, ' --x'), theirs: PKG(16) })).toBeNull();
    expect(resolveSharedCounts({ path: 'package.json', base: PKG(17), ours: PKG(15), theirs: PKG(16, ' --y') })).toBeNull();
    expect(resolveSharedCounts({ path: 'package.json', base: PKG(17), ours: PKG(15), theirs: null })).toBeNull();
  });
  it('package.json keeps CRLF', () => {
    const crlf = (t) => t.replace(/\n/g, '\r\n');
    expect(resolveSharedCounts({ path: 'package.json', base: crlf(PKG(17)), ours: crlf(PKG(15)), theirs: crlf(PKG(16)) }).text).toBe(crlf(PKG(16)));
  });
  const bl = (o, eol = '\n') => `${JSON.stringify(o, null, 2).replace(/\n/g, eol)}${eol}`;
  it('baseline: each entry takes the higher ceiling', () => {
    const r = resolveSharedCounts({ path: 'scripts/size-baseline.json', base: bl({ a: 900, b: 800 }), ours: bl({ a: 880, b: 800 }), theirs: bl({ a: 890, b: 790 }) });
    expect(JSON.parse(r.text)).toEqual({ a: 890, b: 800 });
    expect(r.line).toContain('size-baseline a 880|890 -> 890');
  });
  it('baseline: deleted and unchanged is deleted; deleted and changed keeps the change', () => {
    const base = bl({ a: 900, b: 800 });
    const r = resolveSharedCounts({ path: 'scripts/size-baseline.json', base, ours: bl({ b: 800 }), theirs: bl({ a: 900, b: 700 }) });
    expect(JSON.parse(r.text)).toEqual({ b: 800 });
    const keep = resolveSharedCounts({ path: 'scripts/size-baseline.json', base, ours: bl({ b: 800 }), theirs: bl({ a: 850, b: 800 }) });
    expect(JSON.parse(keep.text)).toEqual({ a: 850, b: 800 });
  });
  it('baseline keeps CRLF and sorted keys', () => {
    const r = resolveSharedCounts({ path: 'scripts/size-baseline.json', base: bl({ b: 5 }, '\r\n'), ours: bl({ b: 5 }, '\r\n'), theirs: bl({ a: 1, b: 5 }, '\r\n') });
    expect(r.text).toBe(bl({ a: 1, b: 5 }, '\r\n'));
  });
  it('any other path is not resolvable', () => {
    expect(resolveSharedCounts({ path: 'docs/x.md', base: 'a', ours: 'b', theirs: 'c' })).toBeNull();
  });
});

describe('conflictStop and idsIn', () => {
  it('names the paths, the ids and the worktree commands ending in /review', () => {
    const t = conflictStop({ into: 'main', from: 'feat/7-x', paths: ['docs/c.md'], ids: ['5'], branch: 'feat/7-x', id: '7', before: 'abcdef123' });
    for (const needle of ['docs/c.md', '§5', 'git fetch origin && git rebase origin/main', 'npm run verify', '/review feat/7-x', 'abcdef1']) expect(t).toContain(needle);
  });
  it('an origin merge conflict points at the main checkout and the re-run', () => {
    const t = conflictStop({ into: 'main', from: 'origin/main', paths: ['a'], ids: [], branch: null, id: '7', before: 'abcdef123' });
    expect(t).toContain('npm run deliver -- 7');
    expect(t).not.toContain('/review');
  });
  it('reads ids from subjects', () => {
    expect(idsIn(['§5: work', 'Merge §6: x', 'no id', '§5: more'])).toEqual(['5', '6']);
  });
});

describe('stalenessLine and behindNote', () => {
  it('says the age, +A/-B, the plan and the behind branch', () => {
    const t = stalenessLine({ ageSeconds: 600, ahead: 0, behind: 1, plan: 'would fast-forward', branchBehind: 2 });
    expect(t).toBe('origin/main as last fetched 10 min ago: main is +0/-1; would fast-forward; would merge as reviewed, -2 behind');
    expect(stalenessLine({ ageSeconds: null, ahead: 0, behind: 0, plan: 'p', branchBehind: 0 })).toContain('an unknown time ago');
    expect(behindNote('feat/1-x', 3)).toBe('merging feat/1-x as reviewed (-3 behind main; verify runs on the result)');
  });
});

describe('sharedFilesCheck (B17, B18)', () => {
  const none = { diff: [], capBranch: 17, capBase: 17 };
  it('a raised cap is an error that says never raise it; equal or lower passes', () => {
    expect(sharedFilesCheck({ ...none, capBranch: 18 }).errors[0]).toMatch(/never raise it/);
    expect(sharedFilesCheck({ ...none, capBranch: 17 }).errors).toEqual([]);
    expect(sharedFilesCheck({ ...none, capBranch: 15 }).errors).toEqual([]);
  });
  it('an unreadable cap on either side gives nothing', () => {
    expect(sharedFilesCheck({ ...none, capBranch: null }).errors).toEqual([]);
    expect(sharedFilesCheck({ ...none, capBase: null, capBranch: 99 }).errors).toEqual([]);
  });
  it('OVERVIEW.md and the grid route; other files do not', () => {
    const r = sharedFilesCheck({ ...none, diff: [{ path: 'OVERVIEW.md' }, { path: 'docs/sdlc-grid.md' }, { path: 'README.md' }] });
    expect(r.routes).toHaveLength(2);
    expect(r.routes[0]).toMatch(/main only|up-to-date main only/);
    expect(r.errors).toEqual([]);
  });
});

describe('the docs say it (B17, B19)', () => {
  const root = join(dirname(fileURLToPath(import.meta.url)), '..');
  const doc = (p) => readFileSync(join(root, p), 'utf8');
  it('/grid fetches, stops when main is behind, and edits on main only', () => {
    const t = doc('.claude/skills/grid/SKILL.md');
    expect(t).toMatch(/git fetch -q origin/);
    expect(t).toMatch(/stop if `origin\/main` has commits `main` lacks/);
    expect(t).toMatch(/on `main` only/);
    expect(t).toMatch(/holds a merge commit, it is\s+normally a delivery that did not finish: `npm run deliver -- <that id>` finishes it/);
    expect(t).toMatch(/git log origin\/main\.\.main` before delivering anything/);
    expect(t).toMatch(/never `git rebase origin\/main` it, which would flatten that merge/);
    expect(t).toMatch(/every commit in\s+`origin\/main\.\.main` is a non-merge commit, `git rebase origin\/main` of them is the safe/);
  });
  it('REVIEW-POLICY.md describes the fetch, the fast-forward, the retry and what the request covers', () => {
    const t = doc('REVIEW-POLICY.md');
    for (const needle of ['git merge --ff-only origin/main', 'merged **as reviewed**', 'Resolved the shared counts', 'at most three times', 'covers these moves of `main`']) expect(t).toContain(needle);
  });
  it('the spawned brief says to rebase only before a review is committed', () => {
    expect(doc('scripts/session-lib.mjs')).toMatch(/no review is committed yet, rebase/);
  });
});

describe('an undone merge blocks no other delivery (§116 A4)', () => {
  const merge = (subject) => ({ hash: 'abcdef1234', subject, parents: ['a', 'b'] });
  const commits = [merge('Merge §71: x'), { hash: '1', subject: 'Revert §71: x', parents: ['a'] }];
  it('goes on over an undone one, stops on one that stands', () => {
    expect(deliverSyncPlan({ kind: 'diverged', commits, id: 72, undone: ['71'] }).action).toBe('resume');
    expect(deliverSyncPlan({ kind: 'diverged', commits, id: 72 }).action).toBe('stop');
    expect(deliverSyncPlan({ kind: 'diverged', commits: [...commits, merge('Merge §73: y')], id: 72, undone: ['71'] }).text).toContain('Merge §73');
  });
});
