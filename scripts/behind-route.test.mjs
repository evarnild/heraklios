// §126 T5: the conflict route the delivery stop prints, followed in a sandbox
// with a bare origin, ends in a branch `push-branch` accepts (a rebase does
// not); `npm run inbox` and `npm run sessions` name the same actions. Every git
// call goes through sandboxGit, never this repository.
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { makeTwoClones, run } from './test-support/two-clones.mjs';
import { sandboxGit } from './test-support/sandbox-git.mjs';

const VERIFY_OK = 'node -e "process.exit(0)"';
const made = [];
afterEach(() => {
  for (const c of made.splice(0)) c.cleanup();
});

const out = (r) => `${r.stdout}\n${r.stderr}`;

function write(root, file, text) {
  mkdirSync(dirname(join(root, file)), { recursive: true });
  writeFileSync(join(root, file), text);
}

function sandbox() {
  const c = makeTwoClones('h126-');
  made.push(c);
  return { c, git: sandboxGit(c.sandbox), repo: c.b };
}

/** An intent with its own worktree and one commit of `file`. */
function intent({ c, git, repo }, id, file, status) {
  const path = join(c.sandbox, `wt${id}`);
  git(repo, 'worktree', 'add', '-q', '-b', `fix/${id}-t${id}`, path, 'main');
  const dir = `intents/${id}-t${id}`;
  write(path, `${dir}/metadata.yml`, `id: ${id}\nslug: t${id}\ntype: fix\nstatus: ${status}\ntitle: Thing ${id}\nintent_accepted: 2026-10-01\nplan_approved: 2026-10-01\nlive_checked:\nmerged:\n`);
  for (const f of ['intent.md', 'plan.md']) write(path, `${dir}/${f}`, `# ${id} ${f}\n`);
  write(path, file, `work ${id}\n`);
  write(path, `scripts/t${id}.test.mjs`, `// the fix carries a test (check:intent)\n`);
  git(path, 'add', '.');
  git(path, 'commit', '-q', '-m', `§${id}: work`);
  return { path, dir };
}

/** Intent 8, reviewed (attest) and pushed, then `main` changes the same file. */
function reviewedAndConflicting() {
  const s = sandbox();
  const b = intent(s, 8, 'docs/t8.md', 'in-review');
  const reviewed = s.git(b.path, 'rev-parse', '--short', 'HEAD');
  write(b.path, `${b.dir}/review.md`, `# §8 review\n\nverdict: attest\ntier: auto\nreviewed-commit: ${reviewed}\nround: 1\nsampled: no\nlive-check: not-needed\n\n## Type check\nPASS\n\n## Findings\n- none\n`);
  s.git(b.path, 'add', '.');
  s.git(b.path, 'commit', '-q', '-m', '§8: review');
  const pushed = run(s.repo, 'push-branch.mjs', ['8']);
  expect(pushed.status, out(pushed)).toBe(0);
  write(s.repo, 'docs/t8.md', 'main says\n');
  s.git(s.repo, 'add', '.');
  s.git(s.repo, 'commit', '-q', '-m', '§9: main work');
  return { ...s, path: b.path };
}

/** Runs one printed `git ...` command in the worktree; a conflicting merge leaves it open. */
function follow(s, command) {
  const args = command.split(' ').slice(1);
  if (args[0] === 'merge') return s.git.try(s.path, ...args);
  return s.git.env(s.path, { GIT_EDITOR: 'true' }, ...args);
}

const deliver = (s) => run(s.repo, 'deliver.mjs', ['8'], { HERAKLIOS_SHIP_VERIFY: VERIFY_OK });

describe('the conflict route (§126)', { timeout: 180_000 }, () => {
  it('following the delivery stop ends in a branch push-branch accepts', () => {
    const s = reviewedAndConflicting();
    const stop = deliver(s);
    expect(stop.status, out(stop)).toBe(1);
    expect(stop.stdout).toMatch(/STOPPED\s+merge/);
    const block = /Run these in the intent's worktree:\r?\n([\s\S]*?)\r?\nthen \/review/.exec(stop.stdout)?.[1] ?? '';
    const commands = block.split(/\r?\n/).map((l) => l.trim());
    expect(commands).toEqual(['git merge --no-commit main', '(resolve docs/t8.md, then git add the resolved files)', 'npm run verify', 'git commit --no-edit', 'npm run push-branch -- 8']);
    const [merge, , , commit] = commands;
    expect(follow(s, merge)).toBeNull(); // the conflict
    write(s.path, 'docs/t8.md', 'resolved\n');
    s.git(s.path, 'add', 'docs/t8.md');
    expect(s.git(s.path, 'rev-parse', 'MERGE_HEAD')).toBeTruthy(); // `npm run verify` runs on the uncommitted merge
    follow(s, commit);
    expect(s.git(s.path, 'log', '-1', '--format=%P').split(' ')).toHaveLength(2);
    const pushed = run(s.path, 'push-branch.mjs', ['8']);
    expect(pushed.status, out(pushed)).toBe(0);
    expect(pushed.stdout).toContain('pushed');
  });

  it('a rebase of the same branch is rejected by push-branch (the control)', () => {
    const s = reviewedAndConflicting();
    expect(s.git.try(s.path, 'rebase', 'main')).toBeNull();
    write(s.path, 'docs/t8.md', 'resolved\n');
    s.git(s.path, 'add', 'docs/t8.md');
    s.git.env(s.path, { GIT_EDITOR: 'true' }, 'rebase', '--continue');
    const pushed = run(s.path, 'push-branch.mjs', ['8']);
    expect(pushed.status, out(pushed)).toBe(1);
    expect(pushed.stdout + pushed.stderr).toContain('rejected');
  });

  it('npm run inbox and npm run sessions name the same action per behind branch', () => {
    const s = reviewedAndConflicting();
    intent(s, 7, 'docs/t7.md', 'accepted');
    expect(run(s.repo, 'push-branch.mjs', ['7']).status).toBe(0); // as spawn does: the queue lists an intent from main or origin
    write(s.repo, 'docs/other.md', 'main\n');
    s.git(s.repo, 'add', '.');
    s.git(s.repo, 'commit', '-q', '-m', '§10: more main work');
    const inbox = run(s.repo, 'inbox.mjs', ['--no-fetch']);
    const sessions = run(s.repo, 'sessions.mjs', ['--no-fetch']);
    expect(inbox.status, out(inbox)).toBe(0);
    expect(sessions.status, out(sessions)).toBe(0);
    for (const words of ['update 7', 'merge main into 8']) {
      expect(inbox.stdout).toContain(words);
      expect(sessions.stdout).toContain(words);
    }
    expect(sessions.stdout).toMatch(/Behind main \(update <id>\): §7 \(-\d+\)/);
    expect(sessions.stdout).toMatch(/Behind main, reviewed, conflicts \(merge main into <id>, then \/review: a new round\): §8 \(-\d+\)/);
    expect(inbox.stdout + sessions.stdout).not.toMatch(/git rebase|\brebase \d|rebase <id>/);
  });
});
