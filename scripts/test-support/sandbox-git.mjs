// Test helper (§123): a git runner bound to one temp directory. It refuses any
// cwd outside that directory (this repository included) and always runs with
// the sandbox environment of two-clones.mjs (no inherited GIT_* variable).
import { execFileSync } from 'node:child_process';
import { isAbsolute, relative, resolve } from 'node:path';
import { assertInTemp, GIT_ENV } from './two-clones.mjs';

/** Whether `cwd` is `root` or inside it. */
export function insideRoot(root, cwd) {
  if (typeof cwd !== 'string') return false;
  const rel = relative(resolve(root), resolve(cwd));
  return rel === '' || (!rel.startsWith('..') && !isAbsolute(rel));
}

/** `git(cwd, ...args)` that throws unless `root` is in the OS temp dir and `cwd` is inside `root`. */
export function sandboxGit(root) {
  assertInTemp(root);
  const run = (cwd, env, ...args) => {
    if (!insideRoot(root, cwd)) throw new Error(`sandbox git refused: ${String(cwd)} is outside ${root}`);
    return execFileSync('git', args, { cwd, env: { ...GIT_ENV, ...env }, encoding: 'utf8' }).trim();
  };
  const git = (cwd, ...args) => run(cwd, {}, ...args);
  git.env = (cwd, env, ...args) => run(cwd, env, ...args);
  git.try = (cwd, ...args) => {
    try {
      return run(cwd, {}, ...args);
    } catch {
      return null;
    }
  };
  return git;
}
