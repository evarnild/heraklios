// §123 B14, B15, G1: `npm run deliver` accepts a clean update from main after the
// review. Throwaway repositories in the OS temp dir (two clones and a bare origin);
// every git call goes through sandboxGit, never this repository.
import { spawnSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { GIT_ENV, makeTwoClones, run as runScript, SCRIPTS } from './test-support/two-clones.mjs';
import { sandboxGit } from './test-support/sandbox-git.mjs';

const VERIFY_OK = 'node -e "process.exit(0)"';
const made = [];
afterEach(() => {
  for (const c of made.splice(0)) c.cleanup();
});

/** A reviewed intent 8: the work commit, then review.md naming it. */
function setup() {
  const c = makeTwoClones('h123d-');
  made.push(c);
  const git = sandboxGit(c.sandbox);
  const repo = c.b;
  const path = join(c.sandbox, 'wt8');
  git(repo, 'worktree', 'add', '-q', '-b', 'feat/8-t8', path, 'main');
  const dir = join(path, 'intents', '8-t8');
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, 'metadata.yml'), 'id: 8\nslug: t8\ntype: feature\nstatus: in-review\ntitle: Thing 8\nintent_accepted: 2026-10-01\nspec_accepted: 2026-10-01\nplan_approved: 2026-10-01\nlive_checked:\nmerged:\n');
  for (const f of ['intent.md', 'spec.md', 'plan.md']) writeFileSync(join(dir, f), `# 8 ${f}\n`);
  mkdirSync(join(path, 'docs'), { recursive: true });
  writeFileSync(join(path, 'docs', 't8.md'), 'work 8\n');
  git(path, 'add', '.');
  git(path, 'commit', '-q', '-m', '§8: work');
  const reviewed = git(path, 'rev-parse', '--short', 'HEAD');
  writeFileSync(join(dir, 'review.md'), `# §8 review\n\nverdict: escalate\ntier: reviewed\nreviewed-commit: ${reviewed}\nround: 2\nsampled: no\nlive-check: not-needed\n\n## Type check\nPASS\n\n## Findings\n- none\n`);
  git(path, 'add', '.');
  git(path, 'commit', '-q', '-m', '§8: review');
  const mainCommit = (file, text, msg) => {
    mkdirSync(dirname(join(repo, file)), { recursive: true });
    writeFileSync(join(repo, file), text);
    git(repo, 'add', '.');
    git(repo, 'commit', '-q', '-m', msg);
  };
  const update = () => runScript(repo, 'update-branch.mjs', ['8'], { HERAKLIOS_UPDATE_VERIFY: VERIFY_OK });
  const deliver = (...args) => spawnSync(process.execPath, [join(SCRIPTS, 'deliver.mjs'), '8', ...args], {
    cwd: repo, env: { ...GIT_ENV, HERAKLIOS_SHIP_VERIFY: VERIFY_OK }, encoding: 'utf8', timeout: 120_000,
  });
  return { c, git, repo, path, mainCommit, update, deliver };
}
const text = (r) => `${r.stdout}\n${r.stderr}`;
const parentsOf = (git, cwd) => git(cwd, 'log', '-1', '--format=%P').split(' ');

describe('deliver after an update from main (B14, B15)', { timeout: 120_000 }, () => {
  it('delivers a branch updated after its review, and says so in the dry run', () => {
    const s = setup();
    s.mainCommit('docs/main-only.md', 'main\n', '§9: main work');
    expect(s.update().stdout).toContain('updated');
    const dry = s.deliver('--dry-run');
    expect(dry.status, text(dry)).toBe(0);
    expect(dry.stdout).toMatch(/ok\s+preconditions/);
    expect(dry.stdout).toMatch(/accepted after reviewed-commit: [0-9a-f]{7} update from main \(clean merge of [0-9a-f]{7}\)/);
    expect(dry.stdout).not.toContain('main-only');
    const real = s.deliver();
    expect(real.status, text(real)).toBe(0);
    expect(real.stdout).toMatch(/accepted after reviewed-commit/);
  });

  it('blocks a merge of main with one hand-edited line, without listing main\'s commits', () => {
    const s = setup();
    s.mainCommit('docs/main-only.md', 'main\n', '§9: main work');
    s.update();
    writeFileSync(join(s.path, 'docs', 'main-only.md'), 'main, edited by hand\n');
    s.git(s.path, 'commit', '-q', '-a', '--amend', '--no-edit');
    const r = s.deliver('--dry-run');
    expect(r.stdout).toMatch(/WOULD STOP\s+preconditions\s+unreviewed-changes/);
    expect(r.stdout).toContain("not a clean merge of main: its tree is not git's merge of its parents");
    expect(r.stdout).not.toContain('§9: main work');
  });

  it('blocks a merge of a branch that is not in main', () => {
    const s = setup();
    s.git(s.path, 'checkout', '-q', '-b', 'side', 'HEAD~2');
    writeFileSync(join(s.path, 'side.md'), 'side\n');
    s.git(s.path, 'add', '.');
    s.git(s.path, 'commit', '-q', '-m', 'side');
    s.git(s.path, 'checkout', '-q', 'feat/8-t8');
    s.git(s.path, 'merge', '-q', '--no-ff', '-m', 'merge side', 'side');
    const r = s.deliver('--dry-run');
    expect(r.stdout).toMatch(/WOULD STOP\s+preconditions\s+unreviewed-changes/);
    expect(r.stdout).toMatch(/is not in main/);
  });

  it('a rebased branch still gives the ancestor message', () => {
    const s = setup();
    s.mainCommit('docs/main-only.md', 'main\n', '§9: main work');
    s.git(s.path, 'rebase', '-q', 'main');
    const r = s.deliver('--dry-run');
    expect(r.stdout).toMatch(/not an ancestor of the branch \(rebased since the review/);
  });

  it('reviewed-commit reachable only through a second parent blocks', () => {
    const s = setup();
    // the branch's first-parent line is now only main's history: the reviewed commit sits behind a second parent
    s.git(s.path, 'checkout', '-q', '-b', 'fresh', 'main');
    s.git(s.path, 'merge', '-q', '--no-ff', '-m', 'fold the branch in', 'feat/8-t8');
    s.git(s.path, 'branch', '-f', 'feat/8-t8', 'fresh');
    s.git(s.path, 'checkout', '-q', 'feat/8-t8');
    const r = s.deliver('--dry-run');
    expect(r.stdout).toMatch(/WOULD STOP\s+preconditions/);
    expect(r.stdout).not.toMatch(/ok\s+preconditions/);
  });
});

describe('G1 (b): main\'s unpushed commit rebased after the update', { timeout: 120_000 }, () => {
  /** Another computer's commit on origin's main, then this clone's local main rebased onto it (as §113 B3 does). */
  function moveOrigin(s, { rebase, text = 'different text\n' }) {
    const other = join(s.c.sandbox, 'other');
    s.git(s.c.sandbox, 'clone', '-q', s.c.origin, other);
    s.git(other, 'config', 'user.email', 't@example.com');
    writeFileSync(join(other, 'elsewhere.md'), 'x\n');
    s.git(other, 'add', '.');
    s.git(other, 'commit', '-q', '-m', 'from the other computer');
    s.git(other, 'push', '-q', 'origin', 'main');
    s.git(s.repo, 'fetch', '-q', 'origin');
    if (rebase) s.git(s.repo, 'rebase', '-q', 'origin/main');
    else {
      s.git(s.repo, 'reset', '-q', '--hard', 'origin/main'); // the unpushed commit is dropped, and a different one made
      s.mainCommit('docs/local-only.md', text, '§9: another local commit');
    }
  }

  it('accepts when the rebased copy keeps the tree main has when P2 merges (B3 gave the commit a new hash)', () => {
    const s = setup();
    s.mainCommit('docs/local-only.md', 'local\n', '§9: local, unpushed');
    s.update();
    const p2 = parentsOf(s.git, s.path)[1];
    moveOrigin(s, { rebase: true });
    expect(s.git.try(s.repo, 'merge-base', '--is-ancestor', p2, 'main')).toBeNull();
    const r = s.deliver('--dry-run');
    expect(r.status, text(r)).toBe(0);
    expect(r.stdout).toMatch(/ok\s+preconditions/);
    expect(r.stdout).toMatch(/accepted after reviewed-commit/);
  });

  it('blocks when the commit is not equivalent (a different file)', () => {
    const s = setup();
    s.mainCommit('docs/local-only.md', 'local\n', '§9: local, unpushed');
    s.update();
    moveOrigin(s, { rebase: false });
    const r = s.deliver('--dry-run');
    expect(r.stdout).toMatch(/WOULD STOP\s+preconditions\s+unreviewed-changes/);
    expect(r.stdout).toMatch(/is not in main/);
  });

  it('blocks a local commit and its revert, both rebased, so P2 holds the old commit (F1)', () => {
    const s = setup();
    s.mainCommit('docs/local-only.md', 'local\n', '§9: local, unpushed');
    s.update();
    s.git(s.repo, 'revert', '--no-edit', 'HEAD');
    moveOrigin(s, { rebase: true });
    const r = s.deliver('--dry-run');
    expect(r.stdout).toMatch(/WOULD STOP\s+preconditions\s+unreviewed-changes/);
    expect(r.stdout).toMatch(/is not in main/);
  });

  it('blocks a P2 that differs from main only in whitespace (F1)', () => {
    const s = setup();
    s.mainCommit('docs/ws.md', 'a b\n', '§9: pushed base');
    s.git(s.repo, 'push', '-q', 'origin', 'main');
    s.mainCommit('docs/ws.md', 'a  b\n', '§9: whitespace, unpushed');
    s.update();
    moveOrigin(s, { rebase: false }); // main keeps 'a b'; P2 holds 'a  b': a clean merge with a different tree
    const r = s.deliver('--dry-run');
    expect(r.stdout).toMatch(/WOULD STOP\s+preconditions\s+unreviewed-changes/);
    expect(r.stdout).toMatch(/is not in main/);
  });
});
