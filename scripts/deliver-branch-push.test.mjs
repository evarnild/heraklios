// §127: `npm run deliver` pushes the live-check commit to origin/<b> (through
// push-branch) so `git branch -d` is never refused for it. The branch here is
// pushed by push-branch itself, so it has an upstream, as in production.
// Throwaway repositories in the OS temp dir (two clones and a bare origin).
import { spawnSync } from 'node:child_process';
import { appendFileSync, chmodSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { GIT_ENV, makeTwoClones, run as runScript, SCRIPTS } from './test-support/two-clones.mjs';
import { hashEmail } from './maintainers-lib.mjs';
import { sandboxGit } from './test-support/sandbox-git.mjs';

const VERIFY_OK = 'node -e "process.exit(0)"';
const BRANCH = 'feat/8-t8';
const made = [];
afterEach(() => {
  for (const c of made.splice(0)) c.cleanup();
});

/** A reviewed intent 8 that owes a live check; `push` sends the branch with push-branch (upstream set). */
function setup({ push = true, holder = '', liveChecked = '' } = {}) {
  const c = makeTwoClones('h127-');
  made.push(c);
  const git = sandboxGit(c.sandbox);
  const repo = c.b;
  const path = join(c.sandbox, 'b', 'heraklios-wt', '8-t8');
  if (holder) {
    // a second maintainer, so the holder can be another person
    appendFileSync(join(repo, 'maintainers.yml'), `  - ${holder.split('@')[0]}  ${hashEmail('a@example.com')}  ${holder.split('@')[1]}\n`);
    git(repo, 'commit', '-q', '-am', 'add a maintainer');
    git(repo, 'push', '-q', 'origin', 'main');
  }
  git(repo, 'worktree', 'add', '-q', '-b', BRANCH, path, 'main');
  const dir = join(path, 'intents', '8-t8');
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, 'metadata.yml'), 'id: 8\nslug: t8\ntype: feature\nstatus: in-review\ntitle: Thing 8\n' + (holder && `holder: ${holder}\n`) + 'intent_accepted: 2026-10-01\nspec_accepted: 2026-10-01\nplan_approved: 2026-10-01\nlive_checked:' + (liveChecked && ` ${liveChecked}`) + '\nmerged:\n');
  for (const f of ['intent.md', 'spec.md', 'plan.md']) writeFileSync(join(dir, f), `# 8 ${f}\n`);
  mkdirSync(join(path, 'docs'), { recursive: true });
  writeFileSync(join(path, 'docs', 't8.md'), 'work 8\n');
  git(path, 'add', '.');
  git(path, 'commit', '-q', '-m', '§8: work');
  const reviewed = git(path, 'rev-parse', '--short', 'HEAD');
  writeFileSync(join(dir, 'review.md'), `# §8 review\n\nverdict: escalate\ntier: reviewed\nreviewed-commit: ${reviewed}\nround: 2\nsampled: no\ndiff-read: needed - sandbox\nlive-check: owed\n\n## Type check\nPASS\n\n## Findings\n- none\n`);
  git(path, 'add', '.');
  git(path, 'commit', '-q', '-m', '§8: review');
  // push-branch refuses another holder's intent: there the holder pushed it (same upstream)
  if (push && holder) git(repo, 'push', '-q', '-u', 'origin', BRANCH);
  else if (push) {
    const pushed = runScript(repo, 'push-branch.mjs', ['8']);
    expect(pushed.status, text(pushed)).toBe(0);
  }
  const deliver = (...args) => {
    const r = spawnSync(process.execPath, [join(SCRIPTS, 'deliver.mjs'), '8', ...args], {
      cwd: repo, env: { ...GIT_ENV, HERAKLIOS_SHIP_VERIFY: VERIFY_OK }, encoding: 'utf8', timeout: 120_000,
    });
    // §127: no report may ever name a forced delete
    expect(text(r)).not.toMatch(/branch -D/);
    return r;
  };
  const origin = (ref) => git.try(c.origin, 'rev-parse', '--verify', '--quiet', ref);
  const local = () => git.try(repo, 'rev-parse', '--verify', '--quiet', `refs/heads/${BRANCH}`);
  const liveCommits = (ref) => git(repo, 'log', ref, '--format=%s', '--grep=^§8: live check recorded').split('\n').filter(Boolean);
  /** The bare origin declines updates of feat/* and allows main and deletes: a push that lost the race. */
  const hookFile = join(c.origin, 'hooks', 'pre-receive');
  const rejectBranches = () => {
    mkdirSync(join(c.origin, 'hooks'), { recursive: true });
    writeFileSync(hookFile, '#!/bin/sh\nwhile read old new ref; do\n  case "$new" in *[!0]*) ;; *) continue;; esac\n  case "$ref" in refs/heads/feat/*) echo declined; exit 1;; esac\ndone\nexit 0\n');
    chmodSync(hookFile, 0o755);
  };
  const allowBranches = () => rmSync(hookFile);
  /** Only pushes fail; fetch still reads origin. */
  const cutPush = () => git(repo, 'remote', 'set-url', '--push', 'origin', join(c.sandbox, 'no-such-origin.git'));
  const restorePush = () => git(repo, 'config', '--unset', 'remote.origin.pushurl');
  return { c, git, repo, path, deliver, origin, local, liveCommits, rejectBranches, allowBranches, cutPush, restorePush };
}
const text = (r) => `${r.stdout}\n${r.stderr}`;

describe('deliver pushes the live-check commit before git branch -d (§127)', { timeout: 120_000 }, () => {
  it('finishes a --live-checked delivery of a pushed branch in one run', () => {
    const s = setup();
    const r = s.deliver('--live-checked', 'ok');
    expect(r.status, text(r)).toBe(0);
    expect(r.stdout).not.toMatch(/STOPPED|LEFT/);
    expect(r.stdout).toMatch(/done\s+push-branch\s+pushed/);
    expect(r.stdout.indexOf('push-branch')).toBeLessThan(r.stdout.search(/done\s+merge/));
    expect(r.stdout).toMatch(/done\s+remove/);
    expect(r.stdout).toContain(`deleted origin/${BRANCH}`);
    expect(s.local()).toBeNull();
    expect(s.origin(`refs/heads/${BRANCH}`)).toBeNull();
    expect(existsSync(s.path)).toBe(false);
    expect(s.liveCommits(s.origin('refs/heads/main'))).toHaveLength(1);
  });

  it('stops before the merge when the branch push is rejected, and a re-run finishes', () => {
    const s = setup();
    const mains = [s.git(s.repo, 'rev-parse', 'main'), s.origin('refs/heads/main')];
    s.rejectBranches();
    const r = s.deliver('--live-checked', 'ok');
    expect(r.status, text(r)).toBe(1);
    expect(r.stdout).toMatch(/STOPPED\s+push-branch\s+rejected/);
    expect(r.stdout).toContain('Nothing was merged');
    expect([s.git(s.repo, 'rev-parse', 'main'), s.origin('refs/heads/main')]).toEqual(mains);
    expect(s.liveCommits(BRANCH)).toHaveLength(1);
    s.allowBranches();
    const again = s.deliver('--live-checked', 'ok');
    expect(again.status, text(again)).toBe(0);
    expect(again.stdout).not.toMatch(/done\s+live-check/);
    expect(again.stdout).toMatch(/done\s+remove/);
    expect(s.liveCommits('main')).toHaveLength(1);
    expect(s.local()).toBeNull();
    expect(s.origin(`refs/heads/${BRANCH}`)).toBeNull();
  });

  it('notes an unreachable origin, keeps the branch, and the one re-run pushes and removes it', () => {
    const s = setup();
    s.cutPush();
    const r = s.deliver('--live-checked', 'ok');
    expect(r.status, text(r)).toBe(1);
    expect(r.stdout).toMatch(/note\s+push-branch\s+origin not reached; the remove step pushes it/);
    expect(r.stdout).toMatch(/STOPPED\s+push\s/);
    expect(s.local()).not.toBeNull();
    s.restorePush();
    const again = s.deliver();
    expect(again.status, text(again)).toBe(0);
    expect(again.stdout).toMatch(/done\s+remove\s.*pushed .* to origin\/feat\/8-t8/);
    expect(again.stdout).toContain(`deleted origin/${BRANCH}`);
    expect(again.stdout).not.toMatch(/LEFT|STOPPED/);
    expect(s.local()).toBeNull();
    expect(s.origin(`refs/heads/${BRANCH}`)).toBeNull();
  });

  it('ends LEFT, keeping both branches, when the push fails at remove', () => {
    const s = setup();
    s.cutPush();
    s.deliver('--live-checked', 'ok');
    s.restorePush();
    s.rejectBranches();
    const evidence = join(dirname(s.path), 'live-checks', '8-r1');
    mkdirSync(evidence, { recursive: true });
    const r = s.deliver();
    expect(r.status, text(r)).toBe(0);
    expect(r.stdout).toMatch(/LEFT\s+remove\s.*kept feat\/8-t8 and origin\/feat\/8-t8/);
    expect(r.stdout).toMatch(/Left for you:[\s\S]*Look first:[\s\S]*npm run deliver -- 8 --cleanup/);
    expect(s.origin('refs/heads/main')).toBe(s.git(s.repo, 'rev-parse', 'main'));
    expect(s.local()).not.toBeNull();
    expect(s.origin(`refs/heads/${BRANCH}`)).not.toBeNull();
    expect(existsSync(s.path)).toBe(false);
    expect(existsSync(evidence)).toBe(false);
    // the session log keeps one line per event: only the first line of what is left
    const events = readFileSync(join(s.repo, '.git', 'heraklios-sessions.jsonl'), 'utf8').trim().split('\n').map((l) => JSON.parse(l));
    const shipped = events.filter((e) => e.event === 'shipped').at(-1);
    expect(shipped.detail).toMatch(/^rejected: origin\/feat\/8-t8/);
    expect(shipped.detail).not.toContain('\n');
    s.allowBranches();
    const again = s.deliver('--cleanup');
    expect(again.status, text(again)).toBe(0);
    expect(again.stdout).toMatch(/done\s+remove/);
    expect(s.local()).toBeNull();
    expect(s.origin(`refs/heads/${BRANCH}`)).toBeNull();
  });

  it('stops at remove with safe commands when git refuses -d for another reason', () => {
    const s = setup();
    s.git(s.repo, 'push', '-q', 'origin', `${BRANCH}~2:refs/heads/elsewhere`);
    s.git(s.repo, 'branch', '-q', '--set-upstream-to=origin/elsewhere', BRANCH);
    const r = s.deliver('--live-checked', 'ok');
    expect(r.status, text(r)).toBe(1);
    expect(r.stdout).toMatch(/STOPPED\s+remove\s+git branch -d feat\/8-t8 refused/);
    expect(r.stdout).toContain(`git log --oneline main..${BRANCH}`);
    expect(r.stdout).toContain(`git branch -vv --list ${BRANCH}`);
    expect(r.stdout).toContain('npm run deliver -- 8 --cleanup');
    expect(r.stdout).not.toMatch(/^\s*hint:/m);
    expect(s.local()).not.toBeNull();
  });

  it('refuses --cleanup on a pushed, unmerged branch with an unpushed commit, and pushes nothing', () => {
    const s = setup();
    s.git(s.path, 'commit', '-q', '--allow-empty', '-m', '§8: unpushed');
    s.git(s.repo, 'worktree', 'remove', s.path);
    const before = [s.local(), s.origin(`refs/heads/${BRANCH}`)];
    const r = s.deliver('--cleanup');
    expect(r.status, text(r)).toBe(1);
    expect(r.stdout).toMatch(/STOPPED\s+remove\s+git branch -d feat\/8-t8 refused/);
    expect(r.stdout).toContain('npm run deliver -- 8 --cleanup');
    expect(r.stdout).not.toContain('push-branch');
    expect([s.local(), s.origin(`refs/heads/${BRANCH}`)]).toEqual(before);
  });

  it('never pushes a branch origin does not have', () => {
    const s = setup({ push: false });
    const dry = s.deliver('--dry-run', '--live-checked', 'ok');
    expect(dry.status, text(dry)).toBe(0);
    expect(dry.stdout).not.toMatch(/push-branch|would push/);
    const r = s.deliver('--live-checked', 'ok');
    expect(r.status, text(r)).toBe(0);
    expect(r.stdout).not.toContain('push-branch');
    expect(r.stdout).toContain(`skipped origin/${BRANCH}`);
    expect(s.origin(`refs/heads/${BRANCH}`)).toBeNull();
    expect(s.local()).toBeNull();
  });

  it('leaves a branch with nothing to push alone, also for an intent another person holds', () => {
    const s = setup({ holder: 'anna@her-laptop', liveChecked: '2026-10-01' });
    expect(s.local()).toBe(s.origin(`refs/heads/${BRANCH}`));
    const r = s.deliver();
    expect(r.status, text(r)).toBe(0);
    expect(r.stdout).toMatch(/done\s+remove/);
    expect(r.stdout).not.toContain('push-branch');
    expect(s.local()).toBeNull();
    expect(s.origin(`refs/heads/${BRANCH}`)).toBeNull();
  });

  it('says in the dry run that it would push, and changes nothing', () => {
    const s = setup();
    const before = [s.local(), s.origin(`refs/heads/${BRANCH}`)];
    const r = s.deliver('--dry-run', '--live-checked', 'ok');
    expect(r.status, text(r)).toBe(0);
    expect(r.stdout).toMatch(/note\s+push-branch\s+would push feat\/8-t8 to origin\/feat\/8-t8 \(push-branch\) after recording the live check/);
    expect(r.stdout).toMatch(/remove\s.*would push feat\/8-t8 first/);
    expect([s.local(), s.origin(`refs/heads/${BRANCH}`)]).toEqual(before);
    // nothing to push and no live check to record: no push line
    expect(s.deliver('--dry-run').stdout).not.toMatch(/push-branch|would push/);
    // origin/<b> already behind: the count, with or without the live check pending
    s.git(s.path, 'commit', '-q', '--allow-empty', '-m', '§8: unpushed');
    const behind = s.deliver('--dry-run');
    expect(behind.stdout).toMatch(/note\s+push-branch\s+would push .*\(1 commit origin\/feat\/8-t8 lacks\)/);
    expect(behind.stdout).toMatch(/remove\s.*would push feat\/8-t8 first/);
    expect(s.origin(`refs/heads/${BRANCH}`)).toBe(before[1]);
  });
});
