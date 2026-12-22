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

const SCRIPTS = join(dirname(fileURLToPath(import.meta.url)), '..');
export const VERIFY_OK = 'node -e "process.exit(0)"';
export const VERIFY_RED = 'node -e "process.exit(3)"';
export const LEVEL = 'deliver 2026-12-01T10:00Z tester@desk';

const metadataOf = (id, autonomy) => ['# generated-by: test', `id: ${id}`, `slug: t${id}`, 'type: feature', 'status: in-review', `title: Thing ${id}`, 'review_tier:', `autonomy: ${autonomy}`,
  'intent_accepted: 2026-10-01', 'spec_accepted: 2026-10-01', 'plan_approved: 2026-10-01', 'live_checked:', 'merged:', ''].join('\n');

const reviewOf = (id, reviewed, { verdict = 'attest', sampled = 'no', diffRead = 'not-needed', live = 'not-needed', tail = '' }) => {
  const header = [`verdict: ${verdict}`, 'tier: attested', `reviewed-commit: ${reviewed}`, 'round: 1', ...(sampled === null ? [] : [`sampled: ${sampled}`]), `diff-read: ${diffRead}`, `live-check: ${live}`];
  return `# §${id} review\n\n${header.join('\n')}\n\n## Type check\nPASS\n\n## Findings\n- none\n${tail}`;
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

  /** An intent at `autonomy: deliver` with an attested review, on its branch and worktree. `files` are extra work files. */
  function makeIntent(id, { autonomy = LEVEL, files = {}, date = null, ...review } = {}) {
    const branch = `feat/${id}-t${id}`;
    const path = join(sandbox, 'heraklios-wt', `${id}-t${id}`);
    git(repo, 'worktree', 'add', '-q', '-b', branch, path, 'main');
    const dir = dirOf(id);
    put(path, `${dir}/metadata.yml`, metadataOf(id, autonomy));
    for (const f of ['intent.md', 'spec.md', 'plan.md']) put(path, `${dir}/${f}`, `# §${id} ${f}\n`);
    put(path, `docs/t${id}.md`, `work ${id}\n`);
    for (const [rel, text] of Object.entries(files)) put(path, rel, text);
    commit(path, `§${id}: work`, date);
    const reviewed = git(path, 'rev-parse', '--short', 'HEAD');
    put(path, `${dir}/review.md`, reviewOf(id, reviewed, review));
    commit(path, `§${id}: review`);
    return { branch, path, dir };
  }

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
    sandbox, repo, origin, git, run, ship, read, commit, put, change, makeIntent, dirOf,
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
