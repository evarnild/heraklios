// End-to-end tests for §116's delivery modes (`--auto`, `--push`, `--undo`),
// against throwaway repositories in the OS temp dir, never the real one.
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { hashEmail } from './maintainers-lib.mjs';
import { assertInTemp } from './test-support/two-clones.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const SHIP = join(here, 'deliver.mjs');
const GIT_ENV = {
  ...Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^GIT_/i.test(k))),
  GIT_AUTHOR_NAME: 't',
  GIT_AUTHOR_EMAIL: 't@example.com',
  GIT_COMMITTER_NAME: 't',
  GIT_COMMITTER_EMAIL: 't@example.com',
};
const VERIFY_OK = 'node -e "process.exit(0)"';
const VERIFY_RED = 'node -e "process.exit(3)"';
const LEVEL = 'deliver 2026-12-01T10:00Z tester@desk';

let sandbox;
let repo;
let origin;
const git = (cwd, ...args) => {
  assertInTemp(cwd);
  return execFileSync('git', args, { cwd, env: GIT_ENV, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
};
const ship = (args, verify = VERIFY_OK) => {
  assertInTemp(repo);
  const r = spawnSync(process.execPath, [SHIP, ...args], { cwd: repo, env: { ...GIT_ENV, HERAKLIOS_SHIP_VERIFY: verify }, encoding: 'utf8' });
  return { status: r.status, out: `${r.stdout}\n${r.stderr}` };
};
const read = (...p) => readFileSync(join(repo, ...p), 'utf8');
const originMain = () => git(origin, 'rev-parse', 'main');
const head = () => git(repo, 'rev-parse', 'main');
const meta = (id) => read('intents', `${id}-t${id}`, 'metadata.yml');

/** An intent at `autonomy: deliver` with an attested review, on its branch and worktree. */
function makeIntent(id, { verdict = 'attest', sampled = 'no', autonomy = LEVEL } = {}) {
  const branch = `feat/${id}-t${id}`;
  const path = join(sandbox, 'heraklios-wt', `${id}-t${id}`);
  git(repo, 'worktree', 'add', '-q', '-b', branch, path, 'main');
  const dir = join(path, 'intents', `${id}-t${id}`);
  mkdirSync(dir, { recursive: true });
  const lines = ['# generated-by: test', `id: ${id}`, `slug: t${id}`, 'type: feature', 'status: in-review', `title: Thing ${id}`, 'review_tier:', `autonomy: ${autonomy}`,
    'intent_accepted: 2026-10-01', 'spec_accepted: 2026-10-01', 'plan_approved: 2026-10-01', 'live_checked:', 'merged:', ''];
  writeFileSync(join(dir, 'metadata.yml'), lines.join('\n'));
  for (const f of ['intent.md', 'spec.md', 'plan.md']) writeFileSync(join(dir, f), `# §${id} ${f}\n`);
  mkdirSync(join(path, 'docs'), { recursive: true });
  writeFileSync(join(path, 'docs', `t${id}.md`), `work ${id}\n`);
  git(path, 'add', '.');
  git(path, 'commit', '-q', '-m', `§${id}: work`);
  const reviewed = git(path, 'rev-parse', '--short', 'HEAD');
  writeFileSync(join(dir, 'review.md'), `# §${id} review\n\nverdict: ${verdict}\ntier: attested\nreviewed-commit: ${reviewed}\nround: 1\nsampled: ${sampled}\ndiff-read: not-needed\nlive-check: not-needed\n\n## Type check\nPASS\n\n## Findings\n- none\n`);
  git(path, 'add', '.');
  git(path, 'commit', '-q', '-m', `§${id}: review`);
  return { branch, path };
}

beforeEach(() => {
  sandbox = mkdtempSync(join(tmpdir(), 'h116-ship-'));
  repo = join(sandbox, 'repo');
  origin = join(sandbox, 'origin.git');
  mkdirSync(repo);
  git(sandbox, 'init', '-q', '--bare', '-b', 'main', origin);
  git(repo, 'init', '-q', '-b', 'main');
  git(repo, 'config', 'core.autocrlf', 'false');
  writeFileSync(join(repo, 'README.md'), 'probe\n');
  mkdirSync(join(repo, 'scripts'));
  writeFileSync(join(repo, 'scripts', 'autonomy-lib.mjs'), '// marks a repository that carries §116\n');
  writeFileSync(join(repo, 'maintainers.yml'), `maintainers:\n  - tester  ${hashEmail('t@example.com')}  desk\n`);
  git(repo, 'config', 'user.email', 't@example.com');
  git(repo, 'config', 'heraklios.computer', 'desk');
  git(repo, 'add', '.');
  git(repo, 'commit', '-q', '-m', 'init');
  git(repo, 'remote', 'add', 'origin', origin);
  git(repo, 'push', '-q', 'origin', 'main');
});

afterEach(() => {
  try {
    const paths = git(repo, 'worktree', 'list', '--porcelain').split(/\r?\n/).filter((l) => l.startsWith('worktree ')).map((l) => l.slice(9)).slice(1);
    for (const p of paths) git(repo, 'worktree', 'remove', '--force', p);
  } catch {
    // the sandbox goes anyway
  }
  rmSync(sandbox, { recursive: true, force: true });
});

describe('deliver --auto', { timeout: 90_000 }, () => {
  it('merges and books by-auto, keeps the worktree and branch, and never touches origin', () => {
    const w = makeIntent(21);
    const before = originMain();
    const r = ship(['21', '--auto']);
    expect(r.status, r.out).toBe(0);
    expect(originMain()).toBe(before);
    expect(git(repo, 'log', '--merges', '--format=%s', 'main')).toBe('Merge §21: Thing 21');
    expect(meta(21)).toMatch(/status: done/);
    expect(meta(21)).toMatch(/delivered: \S+Z by-auto tester@desk {4}# run: tester@desk/);
    expect(existsSync(w.path)).toBe(true);
    expect(git(repo, 'show-ref', `refs/heads/${w.branch}`)).toContain(w.branch);
    expect(r.out).toMatch(/push pending/);
  });

  it('does not fetch or compare origin (G4): a moved origin/main does not stop it', () => {
    makeIntent(22);
    const other = join(sandbox, 'other');
    git(sandbox, 'clone', '-q', origin, other);
    writeFileSync(join(other, 'x.txt'), 'x\n');
    git(other, 'add', '.');
    git(other, 'commit', '-q', '-m', 'other computer');
    git(other, 'push', '-q', 'origin', 'main');
    const r = ship(['22', '--auto']);
    expect(r.status, r.out).toBe(0);
    expect(existsSync(join(repo, 'x.txt'))).toBe(false);
  });

  it("leaves origin's older copy of the branch alone (§127 pushes it on a plain delivery); push main sends and removes it", () => {
    const w = makeIntent(29);
    git(repo, 'push', '-q', '-u', 'origin', `${w.branch}~1:refs/heads/${w.branch}`);
    git(repo, 'branch', '-q', `--set-upstream-to=origin/${w.branch}`, w.branch);
    const older = git(origin, 'rev-parse', w.branch);
    const r = ship(['29', '--auto']);
    expect(r.status, r.out).toBe(0);
    expect(r.out).not.toMatch(/push-branch/);
    expect(git(origin, 'rev-parse', w.branch)).toBe(older);
    const p = ship(['--push']);
    expect(p.status, p.out).toBe(0);
    expect(p.out).toContain(`deleted branch ${w.branch}`);
    expect(p.out).toContain(`deleted origin/${w.branch}`);
  });

  it('stops at the preconditions on an escalate review, changing nothing', () => {
    makeIntent(23, { verdict: 'escalate' });
    const before = head();
    const r = ship(['23', '--auto']);
    expect(r.status).toBe(1);
    expect(r.out).toMatch(/STOPPED\s+preconditions\s+not eligible for --auto: the verdict is escalate/);
    expect(head()).toBe(before);
    expect(git(repo, 'status', '--porcelain')).toBe('');
  });

  it('a left mutant stops it before anything is merged (§128 B11, round 4 F7)', () => {
    const w = makeIntent(28);
    const state = join(git(w.path, 'rev-parse', '--absolute-git-dir'), 'heraklios');
    mkdirSync(state, { recursive: true });
    writeFileSync(join(state, 'mutant.json'), JSON.stringify({ file: 'src/a.ts', name: 'M4', startedAt: '2026-12-22T11:00:00Z' }));
    const before = head();
    const r = ship(['28', '--auto']);
    expect(r.status, r.out).toBe(1);
    expect(r.out).toMatch(/STOPPED\s+start\s+mutant M4 is left in src\/a\.ts/);
    expect(head()).toBe(before);
    expect(existsSync(join(repo, 'docs', 't28.md'))).toBe(false);
  });

  it('stops on a supervised intent and on a branch without §116', () => {
    makeIntent(24, { autonomy: 'supervised' });
    expect(ship(['24', '--auto']).out).toMatch(/autonomy is not deliver/);
    const w = makeIntent(25);
    git(w.path, 'rm', '-q', 'scripts/autonomy-lib.mjs');
    git(w.path, 'commit', '-q', '-m', '§25: old');
    expect(ship(['25', '--auto']).out).toMatch(/branch predates §116/);
  });

  it('leaves a merge unbooked after a red verify for a maintainer', () => {
    makeIntent(26);
    expect(ship(['26', '--auto'], VERIFY_RED).status).toBe(1);
    const again = ship(['26', '--auto']);
    expect(again.status).toBe(1);
    expect(again.out).toMatch(/without its bookkeeping/);
  });

  it('counts the sampled slot over auto-delivered changes: the second is sampled', () => {
    makeIntent(27);
    makeIntent(28);
    expect(ship(['27', '--auto']).status).toBe(0);
    const r = ship(['28', '--auto']);
    expect(r.status, r.out).toBe(0);
    expect(read('intents', '27-t27', 'review.md')).toContain('sampled: no');
    expect(read('intents', '28-t28', 'review.md')).toContain('sampled: yes');
  });
});

const auto = (id, opts) => {
  const w = makeIntent(id, opts);
  const r = ship([String(id), '--auto']);
  expect(r.status, r.out).toBe(0);
  return w;
};
/** The coordinator's commit after --auto (/auto step 8). */
const stopPending = (id) => {
  const file = join(repo, 'intents', `${id}-t${id}`, 'metadata.yml');
  writeFileSync(file, `${readFileSync(file, 'utf8')}auto_stopped: delivered, push pending\n`);
  git(repo, 'commit', '-q', '-am', `§${id}: auto stopped: delivered, push pending`);
};

describe('deliver --push', { timeout: 90_000 }, () => {
  it('pushes the batch, empties its stop, and removes worktree and branch', () => {
    const w = auto(31);
    stopPending(31);
    const r = ship(['--push']);
    expect(r.status, r.out).toBe(0);
    expect(originMain()).toBe(head());
    expect(existsSync(w.path)).toBe(false);
    expect(git(repo, 'branch', '--list', w.branch)).toBe('');
    expect(meta(31)).toMatch(/^auto_stopped:$/m);
    expect(git(repo, 'log', '--format=%s', '-1')).toBe('§31: auto-delivered, pushed');
  });

  it('merges a moved origin/main first and still pushes', () => {
    auto(32);
    const other = join(sandbox, 'other');
    git(sandbox, 'clone', '-q', origin, other);
    writeFileSync(join(other, 'x.txt'), 'x\n');
    git(other, 'add', '.');
    git(other, 'commit', '-q', '-m', 'other computer');
    git(other, 'push', '-q', 'origin', 'main');
    const r = ship(['--push']);
    expect(r.status, r.out).toBe(0);
    expect(originMain()).toBe(head());
    expect(existsSync(join(repo, 'x.txt'))).toBe(true);
  });

  it('refuses while a sampled read is owed, naming it, and pushes once it is recorded', () => {
    auto(33);
    auto(34); // the second auto-delivered change is sampled
    const before = originMain();
    const main = head();
    const r = ship(['--push']);
    expect(r.status).toBe(1);
    expect(r.out).toMatch(/sampled diff read is owed.*§34/);
    expect(originMain()).toBe(before);
    expect(head()).toBe(main);
    const file = join(repo, 'intents', '34-t34', 'review.md');
    writeFileSync(file, readFileSync(file, 'utf8').replace('sampled: yes', 'sampled: yes\nsample-result: clean'));
    git(repo, 'commit', '-q', '-am', '§34: sampled read clean');
    const again = ship(['--push']);
    expect(again.status, again.out).toBe(0);
    expect(originMain()).toBe(head());
  });

  it('refuses a red main, and does nothing on an empty batch', () => {
    expect(ship(['--push']).out).toMatch(/nothing auto-delivered waits/);
    auto(35);
    const before = originMain();
    const r = ship(['--push'], VERIFY_RED);
    expect(r.status).toBe(1);
    expect(originMain()).toBe(before);
  });

  it('a plain delivery of another intent stops while the batch waits (G2); its dry run only notes it', () => {
    auto(36);
    makeIntent(37);
    const before = head();
    const r = ship(['37']);
    expect(r.status).toBe(1);
    expect(r.out).toMatch(/STOPPED\s+start\s+auto-delivered changes wait to be pushed: say `push main` first \(§36\)/);
    expect(head()).toBe(before);
    const dry = ship(['37', '--dry-run']);
    expect(dry.status, dry.out).toBe(0);
    expect(dry.out).toMatch(/note\s+start\s+auto-delivered changes wait/);
  });
});

describe('deliver --undo', { timeout: 90_000 }, () => {
  it('reverts one commit before the push, keeps the branch, and leaves verify green', () => {
    const w = auto(41);
    stopPending(41);
    const r = ship(['41', '--undo', '--words', 'undo 41']);
    expect(r.status, r.out).toBe(0);
    expect(git(repo, 'log', '--format=%s', '-1')).toBe('Revert §41: Thing 41 (auto-delivered, undone before push)');
    expect(existsSync(join(repo, 'docs', 't41.md'))).toBe(false);
    expect(meta(41)).toMatch(/^status: in-review$/m);
    expect(meta(41)).toMatch(/^merged:$/m);
    expect(meta(41)).toMatch(/^delivered:$/m);
    expect(meta(41)).toMatch(/^autonomy: supervised {4}# undone: tester@desk: "undo 41"$/m);
    expect(meta(41)).toMatch(/^auto_stopped: undone, rebase needed$/m);
    expect(git(repo, 'status', '--porcelain')).toBe('');
    expect(existsSync(w.path)).toBe(true);
    // §113's plain delivery would take the undone branch for merged
    expect(ship(['41']).out).toMatch(/was undone on main/);
    expect(ship(['41', '--undo', '--words', 'again']).out).toMatch(/no delivery of §41 to undo/);
  });

  it('reverts a sampled delivery, whose review.md the bookkeeping rewrote', () => {
    auto(42);
    auto(43);
    expect(read('intents', '43-t43', 'review.md')).toContain('sampled: yes');
    const r = ship(['43', '--undo', '--words', 'undo 43']);
    expect(r.status, r.out).toBe(0);
    expect(existsSync(join(repo, 'docs', 't43.md'))).toBe(false);
    expect(existsSync(join(repo, 'docs', 't42.md'))).toBe(true);
  });

  it('undoes a merge a red verify left unbooked', () => {
    makeIntent(44);
    expect(ship(['44', '--auto'], VERIFY_RED).status).toBe(1);
    const r = ship(['44', '--undo', '--words', 'undo 44']);
    expect(r.status, r.out).toBe(0);
    expect(existsSync(join(repo, 'docs', 't44.md'))).toBe(false);
  });

  it('aborts a conflicting revert and leaves main as it was', () => {
    auto(45);
    writeFileSync(join(repo, 'docs', 't45.md'), 'changed since\n');
    git(repo, 'commit', '-q', '-am', 'later edit');
    const before = head();
    const r = ship(['45', '--undo', '--words', 'undo 45']);
    expect(r.status).toBe(1);
    expect(r.out).toMatch(/conflicts in docs\/t45\.md/);
    expect(head()).toBe(before);
    expect(git(repo, 'status', '--porcelain')).toBe('');
  });

  it('refuses once the merge is on origin/main', () => {
    auto(46);
    expect(ship(['--push']).status).toBe(0);
    const r = ship(['46', '--undo', '--words', 'undo 46']);
    expect(r.status).toBe(1);
    expect(r.out).toMatch(/on origin\/main: the forward fix is a new intent/);
  });
});

describe('the push source (§116)', () => {
  it('has no force, lease or + refspec', () => {
    const source = readFileSync(join(here, 'deliver-push.mjs'), 'utf8');
    expect(source).not.toMatch(/--force|--force-with-lease|'\+|--hard|'reset'/);
  });
});
