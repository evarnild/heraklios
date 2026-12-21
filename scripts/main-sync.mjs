// The git half of syncing local `main` with `origin/main` (§111). Shared with
// §113's delivery, which adds a fast-forward and its own commit filter. Works
// on one checkout (`root`). The fetch is branch-copy-io.mjs's `fetchOrigin` (§112). Push never prompts for credentials.
import { spawnSync } from 'node:child_process';
import { PUSH_ARGS, assertSafePush } from './main-sync-lib.mjs';

const ENV = { ...process.env, GIT_TERMINAL_PROMPT: '0' };

function run(root, args, opts = {}) {
  const r = spawnSync('git', args, { cwd: root, encoding: 'utf8', env: ENV, ...opts });
  return { ok: r.status === 0, out: (r.stdout ?? '').trim(), err: (r.stderr ?? '').trim() || (r.error ? String(r.error.message) : '') };
}

/** Whether an `origin` remote exists. */
export const hasOrigin = (root) => run(root, ['remote', 'get-url', 'origin']).ok;

/** `{ahead, behind}` of local main against origin/main, or null when origin/main is unknown. */
export function aheadBehind(root) {
  const r = run(root, ['rev-list', '--left-right', '--count', 'main...origin/main']);
  if (!r.ok) return null;
  const [ahead, behind] = r.out.split(/\s+/).map(Number);
  return { ahead, behind };
}

/** The commits in `origin/main..main`, oldest first: `{hash, parents, subject, files:[{status, path}]}`. */
export function unpushedCommits(root) {
  const hashes = run(root, ['rev-list', '--reverse', 'origin/main..main']).out.split(/\r?\n/).filter(Boolean);
  return hashes.map((hash) => {
    const parents = run(root, ['rev-list', '--parents', '-n', '1', hash]).out.split(' ').slice(1);
    const subject = run(root, ['log', '-1', '--format=%s', hash]).out;
    const files = run(root, ['diff-tree', '--no-commit-id', '--name-status', '-r', '-m', '--first-parent', hash]).out
      .split(/\r?\n/).filter(Boolean).map((l) => {
        const [status, ...rest] = l.split('\t');
        return { status: status[0], path: rest[rest.length - 1] };
      });
    return { hash, parents, subject, files };
  });
}

/** `git rebase origin/main`; any failure is aborted and the conflicted files returned. */
export function rebaseOntoOrigin(root) {
  const r = run(root, ['rebase', 'origin/main']);
  if (r.ok) return { ok: true };
  const files = run(root, ['diff', '--name-only', '--diff-filter=U']).out.split(/\r?\n/).filter(Boolean);
  run(root, ['rebase', '--abort']);
  return { ok: false, files, message: r.err };
}

/** Pushes `main` with the one safe argument list. Returns `{ok}` or `{ok:false, stderr}`. */
export function pushMain(root) {
  assertSafePush(PUSH_ARGS);
  const r = run(root, [...PUSH_ARGS]);
  return r.ok ? { ok: true } : { ok: false, stderr: r.err };
}
