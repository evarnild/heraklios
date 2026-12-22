// End-to-end test for `npm run queue`, against a throwaway git repository in
// the OS temp dir — never this repository (same harness as spawn-intent.test.mjs).
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, relative, isAbsolute } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

const QUEUE = join(dirname(fileURLToPath(import.meta.url)), 'queue.mjs');

// No inherited GIT_* variables: they could point the sandbox's git at the real repository.
const GIT_ENV = {
  ...Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^GIT_/i.test(k))),
  GIT_AUTHOR_NAME: 't',
  GIT_AUTHOR_EMAIL: 't@example.com',
  GIT_COMMITTER_NAME: 't',
  GIT_COMMITTER_EMAIL: 't@example.com',
};

// Safety (§112's incident): every git or CLI call throws unless its cwd resolves
// under the OS temp dir, so an undefined cwd can never touch this repository or its origin.
const tmpRoot = realpathSync(tmpdir());
const sandboxed = (cwd) => {
  const real = typeof cwd === 'string' && cwd ? realpathSync(cwd) : null;
  const rel = real && relative(tmpRoot, real);
  if (!real || rel === '' || rel.startsWith('..') || isAbsolute(rel)) throw new Error(`test cwd ${String(cwd)} is not under ${tmpRoot}`);
  return cwd;
};
const gitIn = (cwd, ...args) => execFileSync('git', args, { cwd: sandboxed(cwd), env: GIT_ENV, encoding: 'utf8' }).trim();
const queueIn = (cwd, ...args) => spawnSync(process.execPath, [QUEUE, ...args], { cwd: sandboxed(cwd), env: GIT_ENV, encoding: 'utf8' });

let sandbox;
let repo;
const git = (...args) => gitIn(repo, ...args);
const queue = (...args) => queueIn(repo, ...args);
const meta = (id, slug, status, extra = '') =>
  `id: ${id}\nslug: ${slug}\ntype: fix\nstatus: ${status}\ntitle: Title ${id}\n${extra}`;
const write = (path, text) => {
  mkdirSync(dirname(join(repo, path)), { recursive: true });
  writeFileSync(join(repo, path), text);
};
const commit = (msg) => {
  git('add', '.');
  git('commit', '-q', '-m', msg);
};

beforeAll(() => {
  sandbox = mkdtempSync(join(tmpdir(), 'h47-queue-'));
  repo = join(sandbox, 'repo');
  mkdirSync(repo);
  git('init', '-q', '-b', 'main');
  git('config', 'core.autocrlf', 'false');
  write('plan-history.md', 'old work §3\n');
  write('intents/1-first/metadata.yml', meta(1, 'first', 'accepted'));
  write('intents/2-second/metadata.yml', meta(2, 'second', 'accepted'));
  commit('init');
  // §2's implementer finished on its branch; main still says accepted.
  git('checkout', '-q', '-b', 'fix/2-second');
  write('intents/2-second/metadata.yml', meta(2, 'second', 'in-review'));
  commit('§2 in review');
  // A draft started on a branch that main has never seen.
  git('checkout', '-q', 'main');
  git('checkout', '-q', '-b', 'fix/60-elsewhere');
  write('intents/60-elsewhere/metadata.yml', meta(60, 'elsewhere', 'draft'));
  commit('§60 draft');
  git('checkout', '-q', 'main');
});

afterAll(() => {
  rmSync(sandbox, { recursive: true, force: true });
});

describe('npm run queue', { timeout: 60_000 }, () => {
  it('reads an unmerged branch for status and main for the rest, and says which', () => {
    const r = queue();
    expect(r.status).toBe(0);
    expect(r.stdout).toMatch(/In flight \(2\)/);
    expect(r.stdout).toMatch(/§1 {2}Title 1 {2}\[fix\] accepted {2}.* main/);
    expect(r.stdout).toMatch(/§2 {2}Title 2 {2}\[fix\] in-review {2}.* branch/);
  });

  it('reads main again once the branch is merged', () => {
    git('merge', '-q', '--no-ff', '-m', 'Merge §2', 'fix/2-second');
    const sha = git('rev-parse', '--short=7', 'HEAD');
    write('intents/2-second/metadata.yml', meta(2, 'second', 'done', `merged: ${sha}\n`));
    commit('§2 done');
    const out = queue().stdout;
    expect(out).toMatch(/Shipped \(1\)\n {2}§2 .*\[fix\] done .* main {2}[0-9a-f]{7}/);
    expect(out).toMatch(/In flight \(1\)/);
  });

  it('counts an intent folder that exists only on a branch in --next-id', () => {
    expect(queue('--next-id').stdout.trim()).toBe('61');
  });

  it('--json has the same entries', () => {
    const data = JSON.parse(queue('--json').stdout);
    expect(data.inFlight.map((e) => [e.id, e.source])).toEqual([[1, 'main']]);
    expect(data.shipped.map((e) => [e.id, e.status])).toEqual([[2, 'done']]);
  });

  it('lists Shipped by merge order, newest first, not by id', () => {
    git('checkout', '-q', '-b', 'fix/1-first');
    write('intents/1-first/metadata.yml', meta(1, 'first', 'in-review'));
    commit('§1 in review');
    git('checkout', '-q', 'main');
    git('merge', '-q', '--no-ff', '-m', 'Merge §1', 'fix/1-first');
    const sha = git('rev-parse', '--short=7', 'HEAD');
    write('intents/1-first/metadata.yml', meta(1, 'first', 'done', `merged: ${sha}\n`));
    commit('§1 done');
    // §1 merged after §2, so it is the newer merge although its id is lower
    expect(queue().stdout).toMatch(/Shipped \(2\)\n {2}§1 .*\n {2}§2 /);
  });

  it('lets main win when it says done, although the branch is unmerged and says in-review', () => {
    write('intents/4-fourth/metadata.yml', meta(4, 'fourth', 'done', 'merged: abc1234\n'));
    commit('§4 done');
    git('checkout', '-q', '-b', 'fix/4-fourth');
    write('intents/4-fourth/metadata.yml', meta(4, 'fourth', 'in-review'));
    commit('§4 in review on a kept branch');
    git('checkout', '-q', 'main');
    const out = queue().stdout;
    expect(out).toMatch(/Shipped \(3\)[\s\S]*§4 .*\[fix\] done .* main {2}abc1234/);
    expect(out).toMatch(/In flight \(0\)/);
    const data = JSON.parse(queue('--json').stdout);
    expect(data.shipped.find((e) => e.id === 4)).toMatchObject({ status: 'done', source: 'main' });
  });

  it('--json says branch for an entry read from its unmerged branch', () => {
    write('intents/3-third/metadata.yml', meta(3, 'third', 'accepted'));
    commit('§3 accepted');
    git('checkout', '-q', '-b', 'fix/3-third');
    write('intents/3-third/metadata.yml', meta(3, 'third', 'in-review'));
    commit('§3 in review');
    git('checkout', '-q', 'main');
    const data = JSON.parse(queue('--json').stdout);
    expect(data.inFlight.find((e) => e.id === 3)).toMatchObject({ status: 'in-review', source: 'branch' });
    expect(data.inFlight.find((e) => e.id === 1)).toBeUndefined();
  });

  it('--next-id counts an intent folder that is not committed yet, and the listing does not show it', () => {
    write('intents/70-draft/metadata.yml', meta(70, 'draft', 'draft'));
    try {
      expect(queue('--next-id').stdout.trim()).toBe('71');
      expect(queue().stdout).not.toContain('§70');
    } finally {
      rmSync(join(repo, 'intents', '70-draft'), { recursive: true, force: true });
    }
    expect(queue('--next-id').stdout.trim()).toBe('61');
  });

  it('--next-id reads a higher §N from a working-copy OVERVIEW.md, then from main alone', () => {
    write('OVERVIEW.md', 'a note on §90\n');
    expect(queue('--next-id').stdout.trim()).toBe('91'); // only in the working copy
    write('OVERVIEW.md', 'a note on §95\n');
    commit('OVERVIEW on main');
    write('OVERVIEW.md', 'no section numbers here\n'); // uncommitted edit: §95 is now only on main
    expect(queue('--next-id').stdout.trim()).toBe('96');
    git('checkout', '--', 'OVERVIEW.md');
  });

  it('shows a branch conflict instead of crashing when two branches carry one id', () => {
    write('intents/5-fifth/metadata.yml', meta(5, 'fifth', 'accepted'));
    commit('§5 accepted');
    git('branch', 'fix/5-aaa');
    git('branch', 'fix/5-bbb');
    const r = queue();
    expect(r.status).toBe(0);
    expect(r.stdout).toMatch(/§5 .*\[fix\] accepted .* branch conflict/);
  });
});

describe('npm run queue and the holder', { timeout: 60_000 }, () => {
  it('shows the holder the speaking copy says (B9 supersedes \u00a7110: the branch carries it too)', () => {
    write('intents/80-held/metadata.yml', meta(80, 'held', 'accepted', 'holder: eric@desk\n'));
    commit('\u00a780 held on main');
    git('checkout', '-q', '-b', 'fix/80-held');
    write('intents/80-held/metadata.yml', meta(80, 'held', 'in-review', 'holder: bob@laptop\n'));
    commit('\u00a780 branch disagrees');
    git('checkout', '-q', 'main');
    const entry = JSON.parse(queue('--json').stdout).inFlight.find((e) => e.id === 80);
    expect(entry).toMatchObject({ status: 'in-review', source: 'branch', holder: 'bob@laptop' });
  });
});

describe('npm run queue and blocked_by (git seams)', { timeout: 60_000 }, () => {
  const lineOf = (text, id) => text.split('\n').find((l) => l.trim().startsWith(`§${id} `)) ?? '';

  it('a merged: on the blocker branch copy does not clear it; main decides', () => {
    write('intents/70-up/metadata.yml', meta(70, 'up', 'accepted', 'merged:\n'));
    write('intents/71-down/metadata.yml', meta(71, 'down', 'accepted', 'blocked_by:\n  - 70    needs it\n'));
    commit('§70 and §71');
    git('checkout', '-q', '-b', 'fix/70-up');
    write('intents/70-up/metadata.yml', meta(70, 'up', 'in-review', 'merged: x\n'));
    commit('§70 branch says merged');
    git('checkout', '-q', 'main');
    const out = queue().stdout;
    expect(lineOf(out, 71)).toContain('blocked by §70');
    expect(JSON.parse(queue('--json').stdout).inFlight.find((e) => e.id === 71).blocked_by_open).toEqual([70]);
  });

  it('a blocker that exists only on a branch is open, not an unknown id', () => {
    write('intents/72-waits/metadata.yml', meta(72, 'waits', 'accepted', 'blocked_by:\n  - 73    only on a branch\n'));
    commit('§72');
    git('checkout', '-q', '-b', 'feat/73-only');
    write('intents/73-only/metadata.yml', meta(73, 'only', 'draft'));
    commit('§73 on a branch');
    git('checkout', '-q', 'main');
    const out = queue().stdout;
    expect(lineOf(out, 72)).toContain('blocked by §73');
    expect(out).not.toContain('on no branch');
    const data = JSON.parse(queue('--json').stdout);
    expect(data.inFlight.find((e) => e.id === 72).blocked_by_open).toEqual([73]);
    expect(data.problems.filter((p) => p.includes('on no branch'))).toEqual([]);
  });

  it('main merged: clears a blocker even when its status there is not terminal and a branch is shown', () => {
    write('intents/74-up/metadata.yml', meta(74, 'up', 'accepted', 'merged: abc1234\n'));
    write('intents/75-down/metadata.yml', meta(75, 'down', 'accepted', 'blocked_by:\n  - 74    needs it\n'));
    commit('§74 and §75');
    git('checkout', '-q', '-b', 'fix/74-up');
    write('intents/74-up/metadata.yml', meta(74, 'up', 'in-review', ''));
    commit('§74 on a branch');
    git('checkout', '-q', 'main');
    expect(lineOf(queue().stdout, 75)).not.toContain('blocked by');
    expect(JSON.parse(queue('--json').stdout).inFlight.find((e) => e.id === 75).blocked_by_open).toEqual([]);
  });
});

// §111: --next-id fetches origin and counts it (B1-B4, B14). Its own sandbox,
// so the no-remote cases above keep theirs. Bare origin plus two clones; no network.
describe('--next-id with an origin (§111)', () => {
  let box;
  let bare;
  let here;
  let other;
  const g = gitIn;
  const run = (...args) => queueIn(here, ...args);
  const put = (cwd, path, text) => {
    mkdirSync(dirname(join(cwd, path)), { recursive: true });
    writeFileSync(join(cwd, path), text);
  };
  const commitIn = (cwd, msg) => {
    g(cwd, 'add', '.');
    g(cwd, 'commit', '-q', '-m', msg);
  };

  beforeAll(() => {
    box = mkdtempSync(join(tmpdir(), 'h111-queue-'));
    bare = join(box, 'origin.git');
    g(box, 'init', '-q', '--bare', '-b', 'main', bare);
    here = join(box, 'here');
    g(box, 'clone', '-q', bare, here);
    g(here, 'checkout', '-q', '-b', 'main');
    g(here, 'config', 'core.autocrlf', 'false');
    put(here, 'plan-history.md', 'old §3\n');
    put(here, 'intents/4-a/metadata.yml', meta(4, 'a', 'accepted'));
    commitIn(here, 'init');
    g(here, 'push', '-q', 'origin', 'main');
    other = join(box, 'other');
    g(box, 'clone', '-q', bare, other);
    g(other, 'config', 'core.autocrlf', 'false');
  });
  afterAll(() => rmSync(box, { recursive: true, force: true }));

  it('prints the local count first', () => {
    expect(run('--next-id').stdout.trim()).toBe('5');
  });

  it('counts a folder another clone pushed to origin main (B1, B2)', () => {
    put(other, 'intents/80-x/metadata.yml', meta(80, 'x', 'draft'));
    commitIn(other, 'x');
    g(other, 'push', '-q', 'origin', 'main');
    expect(run('--next-id', '--no-fetch').stdout.trim()).toBe('5');
    expect(g(here, 'rev-parse', 'origin/main')).not.toBe(g(other, 'rev-parse', 'main'));
    expect(run('--next-id').stdout.trim()).toBe('81');
  });

  it('counts a remote intent branch, and stops counting it once origin deletes it (the fetch prunes, §112)', () => {
    g(other, 'checkout', '-q', '-b', 'feat/90-y');
    put(other, 'intents/90-y/metadata.yml', meta(90, 'y', 'draft'));
    commitIn(other, 'y');
    g(other, 'push', '-q', 'origin', 'feat/90-y');
    g(other, 'checkout', '-q', 'main');
    expect(run('--next-id').stdout.trim()).toBe('91');
    g(other, 'push', '-q', 'origin', '--delete', 'feat/90-y');
    expect(run('--next-id').stdout.trim()).toBe('81');
  });

  it('counts an abandoned folder (B14)', () => {
    put(other, 'intents/95-gone/metadata.yml', meta(95, 'gone', 'abandoned'));
    commitIn(other, 'gone');
    g(other, 'push', '-q', 'origin', 'main');
    expect(run('--next-id').stdout.trim()).toBe('96');
  });

  it("counts origin's plan-history.md, which only origin has (B1)", () => {
    put(other, 'plan-history.md', 'old \u00a73\nlater \u00a7120\n');
    commitIn(other, 'history');
    g(other, 'push', '-q', 'origin', 'main');
    expect(run('--next-id').stdout.trim()).toBe('121');
  });

  it('the listing fetches like --next-id, and --no-fetch skips it (B1, §112 B7)', () => {
    put(other, 'intents/99-late/metadata.yml', meta(99, 'late', 'draft'));
    commitIn(other, 'late');
    g(other, 'push', '-q', 'origin', 'main');
    const before = g(here, 'rev-parse', 'origin/main');
    run('--no-fetch');
    expect(g(here, 'rev-parse', 'origin/main')).toBe(before);
    run('--json');
    expect(g(here, 'rev-parse', 'origin/main')).not.toBe(before);
  });

  it('a failing fetch still prints one number; the warning is on stderr (B4)', () => {
    g(here, 'remote', 'set-url', 'origin', join(box, 'missing.git'));
    try {
      const r = run('--next-id');
      expect(r.status).toBe(0);
      expect(r.stdout).toMatch(/^\d+\n$/);
      expect(r.stderr).toContain('not fetched (');
      expect(r.stderr).toContain(`npm run claim -- ${r.stdout.trim()}`);
    } finally {
      g(here, 'remote', 'set-url', 'origin', bare);
    }
  });

  it('no origin remote gives the same line with its reason (B4)', () => {
    const r = queueIn(repo, '--next-id');
    expect(r.stdout).toMatch(/^\d+\n$/);
    expect(r.stderr).toContain('not fetched (no origin remote)');
  });
});
