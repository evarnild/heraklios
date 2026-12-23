// §116: a throwaway repository with an origin and intents at `autonomy: deliver`,
// for the delivery tests. Everything lives in a fresh folder under the OS temp
// dir; every git or script run is refused anywhere else (`assertInTemp`).
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { hashEmail } from '../maintainers-lib.mjs';
import { assertInTemp, GIT_ENV } from './two-clones.mjs';

const SCRIPTS = process.env.H116_SCRIPTS ?? join(dirname(fileURLToPath(import.meta.url)), '..');
export const VERIFY_OK = 'node -e "process.exit(0)"';
export const VERIFY_RED = 'node -e "process.exit(3)"';
export const LEVEL = 'deliver 2026-12-01T10:00Z tester@desk';

const metadataOf = (id, autonomy) => ['# generated-by: test', `id: ${id}`, `slug: t${id}`, 'type: feature', 'status: in-review', `title: Thing ${id}`, 'review_tier:', `autonomy: ${autonomy}`,
  'intent_accepted: 2026-10-01', 'spec_accepted: 2026-10-01', 'plan_approved: 2026-10-01', 'live_checked:', 'merged:', ''].join('\n');

const reviewOf = (id, reviewed, { verdict = 'attest', sampled = 'no', diffRead = 'not-needed', live = 'not-needed', tail = '' }) => {
  const header = [`verdict: ${verdict}`, 'tier: attested', `reviewed-commit: ${reviewed}`, 'round: 1', ...(sampled === null ? [] : [`sampled: ${sampled}`]), `diff-read: ${diffRead}`, `live-check: ${live}`];
  return `# §${id} review\n\n${header.join('\n')}\n\n## Type check\nPASS\n\n## Findings\n- none\n${tail}`;
};

/** The git commands a person runs after a refusal or an undo, in a world's checkouts. */
function conflictTools(git) {
  /** `git <args>` in `cwd` that may stop on a conflict. */
  const tryIn = (cwd, ...args) => {
    assertInTemp(cwd);
    return spawnSync('git', args, { cwd, env: { ...GIT_ENV, GIT_EDITOR: 'true' }, encoding: 'utf8' });
  };
  /**
   * Finishes a stopped merge, rebase, cherry-pick or revert the way the printed
   * advice says: main's metadata.yml is kept, the branch's review.md is kept.
   */
  function settle(cwd, op, mainSide) {
    for (let i = 0; i < 20; i += 1) {
      const conflicted = git(cwd, 'diff', '--name-only', '--diff-filter=U').split(/\r?\n/).filter(Boolean);
      for (const rel of conflicted) {
        const side = rel.endsWith('review.md') === (mainSide === 'ours') ? '--theirs' : '--ours';
        if (tryIn(cwd, 'checkout', side, '--', rel).status !== 0) tryIn(cwd, 'rm', '-q', rel);
        else tryIn(cwd, 'add', rel);
      }
      const next = tryIn(cwd, op === 'merge' ? 'commit' : op, ...(op === 'merge' ? ['--no-edit'] : ['--continue']));
      if (next.status === 0) return;
      if (/empty|nothing to commit/i.test(next.stderr + next.stdout)) tryIn(cwd, op, '--skip');
      if (!git(cwd, 'status').match(/progress|rebasing|picking/i)) return;
    }
    throw new Error(`could not settle the ${op} in ${cwd}`);
  }

  /** Runs the git commands a refusal printed, in the branch's worktree. */
  function followAdvice(made, output) {
    const commands = output.split(/\r?\n/).filter((l) => /^ {2}git (rebase|switch|cherry-pick) /.test(l)).map((l) => l.trim().split(' ').slice(1));
    if (!commands.length) throw new Error(`no command was printed:\n${output}`);
    for (const args of commands) if (tryIn(made.path, ...args).status !== 0) settle(made.path, args[0], 'ours');
    return commands.map((a) => a[0]);
  }
  return { tryIn, settle, followAdvice };
}

/** The intents of a world: made with a branch, a worktree and a review, and reworked. */
function intentTools({ sandbox, repo, dirOf, git, put, change, commit }) {
  /** An intent at `autonomy: deliver` with an attested review, on its branch and worktree. `files` are extra work files. */
  function makeIntent(id, { autonomy = LEVEL, files = {}, date = null, drafted = false, approved = null, ...review } = {}) {
    const branch = `feat/${id}-t${id}`;
    const path = join(sandbox, 'heraklios-wt', `${id}-t${id}`);
    const dir = dirOf(id);
    if (drafted) {
      // the folder is on main before the branch, as `/intent` leaves it
      put(repo, `${dir}/metadata.yml`, metadataOf(id, 'supervised').replace('in-review', 'accepted'));
      commit(repo, `§${id}: drafted`);
    }
    git(repo, 'worktree', 'add', '-q', '-b', branch, path, 'main');
    put(path, `${dir}/metadata.yml`, metadataOf(id, autonomy));
    for (const f of ['intent.md', 'spec.md', 'plan.md']) put(path, `${dir}/${f}`, `# §${id} ${f}\n`);
    put(path, `docs/t${id}.md`, `work ${id}\n`);
    for (const [rel, text] of Object.entries(files)) put(path, rel, text);
    commit(path, `§${id}: work`, date);
    const reviewed = git(path, 'rev-parse', '--short', 'HEAD');
    put(path, `${dir}/review.md`, reviewOf(id, reviewed, review));
    commit(path, `§${id}: review`);
    if (approved) {
      change(path, `${dir}/metadata.yml`, (t) => t.replace(/^live_checked:.*$/m, `live_checked: ${approved}`));
      commit(path, `§${id}: live check recorded`);
    }
    return { id, branch, path, dir };
  }

  /** A rework round on the branch of `made`: `files` (null removes one), then a new review of them. */
  function rework(made, files, review = {}) {
    for (const [rel, text] of Object.entries(files)) {
      if (text === null) git(made.path, 'rm', '-q', rel);
      else put(made.path, rel, text);
    }
    commit(made.path, `§${made.id}: rework`);
    const reviewed = git(made.path, 'rev-parse', '--short', 'HEAD');
    put(made.path, `${made.dir}/review.md`, reviewOf(made.id, reviewed, review));
    commit(made.path, `§${made.id}: review again`);
  }

  return { makeIntent, rework };
}

/** A second computer's clone, holding `made`'s pushed branch: its checkout and its `deliver`. */
const secondComputer = ({ sandbox, origin, git, run }) => (made) => {
  git(made.path, 'push', '-q', 'origin', made.branch);
  const path = join(sandbox, 'other');
  git(sandbox, 'clone', '-q', '--config', 'core.autocrlf=false', origin, path);
  for (const [k, v] of [['user.email', 't@example.com'], ['heraklios.computer', 'desk']]) git(path, 'config', k, v);
  git(path, 'branch', made.branch, `origin/${made.branch}`);
  const deliver = (args) => {
    const r = run('deliver.mjs', args, { cwd: path });
    if (r.status !== 0) throw new Error(r.out);
  };
  return { path, deliver };
};

/** A fresh sandbox: `repo` (main pushed to a bare `origin`) that carries the §116 marker file. */
export function createWorld() {
  const sandbox = mkdtempSync(join(tmpdir(), 'h116-world-'));
  const repo = join(sandbox, 'repo');
  const origin = join(sandbox, 'origin.git');
  const git = (cwd, ...args) => {
    assertInTemp(cwd);
    return execFileSync('git', args, { cwd, env: GIT_ENV, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
  };
  const run = (script, args, { cwd = repo, verify = VERIFY_OK } = {}) => {
    assertInTemp(cwd);
    const r = spawnSync(process.execPath, [join(SCRIPTS, script), ...args], { cwd, env: { ...GIT_ENV, HERAKLIOS_SHIP_VERIFY: verify }, encoding: 'utf8' });
    return { status: r.status, out: `${r.stdout}\n${r.stderr}`, stdout: r.stdout, stderr: r.stderr };
  };
  const ship = (args, verify = VERIFY_OK) => run('deliver.mjs', args, { verify });
  const dirOf = (id) => `intents/${id}-t${id}`;
  const read = (...p) => readFileSync(join(repo, ...p), 'utf8');
  /** Commits everything under `cwd`; `date` sets the commit time. */
  const commit = (cwd, message, date = null) => {
    git(cwd, 'add', '-A');
    execFileSync('git', ['commit', '-q', '-m', message], { cwd, env: date ? { ...GIT_ENV, GIT_COMMITTER_DATE: date } : GIT_ENV, stdio: 'ignore' });
  };
  /** Writes `text` to `rel` under `cwd`, making its folder. */
  const put = (cwd, rel, text) => {
    assertInTemp(cwd);
    mkdirSync(dirname(join(cwd, rel)), { recursive: true });
    writeFileSync(join(cwd, rel), text);
  };
  /** Rewrites `rel` under `cwd` with `edit(old)`. */
  const change = (cwd, rel, edit) => put(cwd, rel, edit(readFileSync(join(cwd, rel), 'utf8')));

  const { makeIntent, rework } = intentTools({ sandbox, repo, dirOf, git, put, change, commit });
  const { tryIn, settle, followAdvice } = conflictTools(git);

  mkdirSync(repo);
  git(sandbox, 'init', '-q', '--bare', '-b', 'main', origin);
  git(repo, 'init', '-q', '-b', 'main');
  git(repo, 'config', 'core.autocrlf', 'false');
  put(repo, 'README.md', 'probe\n');
  put(repo, 'scripts/autonomy-lib.mjs', '// marks a repository that carries §116\n');
  put(repo, 'maintainers.yml', `maintainers:\n  - tester  ${hashEmail('t@example.com')}  desk\n`);
  git(repo, 'config', 'user.email', 't@example.com');
  git(repo, 'config', 'heraklios.computer', 'desk');
  commit(repo, 'init');
  git(repo, 'remote', 'add', 'origin', origin);
  git(repo, 'push', '-q', 'origin', 'main');

  return {
    sandbox, repo, origin, git, run, ship, read, commit, put, change, makeIntent, dirOf, rework, followAdvice, settle, tryIn,
    onOrigin: (rel) => spawnSync('git', ['cat-file', '-e', `main:${rel}`], { cwd: origin, env: GIT_ENV }).status === 0,
    onMain: (rel) => spawnSync('git', ['cat-file', '-e', `main:${rel}`], { cwd: repo, env: GIT_ENV }).status === 0,
    /** Another computer: a commit that reaches origin/main while this clone is not looking. */
    elsewhere(rel = 'docs/elsewhere.md') {
      const other = join(sandbox, 'other');
      if (!existsSync(other)) git(sandbox, 'clone', '-q', '--config', 'core.autocrlf=false', origin, other);
      git(other, 'config', 'user.email', 't@example.com');
      git(other, 'config', 'core.autocrlf', 'false');
      git(other, 'pull', '-q', '--ff-only');
      put(other, rel, `${rel}\n`);
      commit(other, `elsewhere: ${rel}`);
      git(other, 'push', '-q', 'origin', 'main');
    },
    otherComputer: secondComputer({ sandbox, origin, git, run }),
    has: (...p) => existsSync(join(repo, ...p)),
    head: () => git(repo, 'rev-parse', 'main'),
    originMain: () => git(origin, 'rev-parse', 'main'),
    meta: (id) => read(dirOf(id), 'metadata.yml'),
    /** `--auto` that must succeed. */
    auto(id, opts) {
      const made = makeIntent(id, opts);
      const r = ship([String(id), '--auto']);
      if (r.status !== 0) throw new Error(r.out);
      return made;
    },
    /** The coordinator's commit on main after `--auto` (`/auto` step 8, or its red-verify stop). */
    stop(id, reason = 'delivered, push pending') {
      // an authorised run, as `/auto` records it, so the queue shows the stop
      change(repo, `${dirOf(id)}/metadata.yml`, (t) => `${t.replace(/^auto_(stopped|authorized):.*\n/gm, '')}auto_authorized: 2026-12-01T10:00Z by-agent tester@desk\nauto_stopped: ${reason}\n`);
      commit(repo, `§${id}: auto stopped: ${reason}`);
    },
    destroy() {
      try {
        const lines = git(repo, 'worktree', 'list', '--porcelain').split(/\r?\n/).filter((l) => l.startsWith('worktree '));
        for (const l of lines.slice(1)) git(repo, 'worktree', 'remove', '--force', l.slice(9));
      } catch {
        // the sandbox goes anyway
      }
      rmSync(sandbox, { recursive: true, force: true });
    },
  };
}
