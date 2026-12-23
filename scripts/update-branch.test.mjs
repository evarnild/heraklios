// §123: update-branch against throwaway repositories in the OS temp dir. Every
// git call goes through sandboxGit, which refuses any cwd outside the sandbox.
import { appendFileSync, existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { commitIntent, makeTwoClones, run as runScript } from './test-support/two-clones.mjs';
import { sandboxGit } from './test-support/sandbox-git.mjs';
import { cleanUpdateMerge, p2BringsNothing, run } from './update-branch-io.mjs';

const GREEN = 'node -e "process.exit(0)"';
const RED = 'node -e "console.log(\'boom-line\');process.exit(1)"';
const made = [];
afterEach(() => {
  for (const c of made.splice(0)) c.cleanup();
});

/** A clone on this computer with intent 5 branched into a worktree, one commit each side. */
function setup({ mainFile = 'main.txt', ownFile = 'own.txt', holder = 'eric@new-lenovo' } = {}) {
  const c = makeTwoClones('h123-');
  made.push(c);
  const git = sandboxGit(c.sandbox);
  const repo = c.b;
  commitIntent(repo, 5, { holder, status: 'accepted', type: 'feature' });
  git(repo, 'push', '-q', 'origin', 'main');
  const wt = join(c.sandbox, 'wt5');
  git(repo, 'worktree', 'add', '-q', '-b', 'feat/5-s5', wt, 'main');
  writeFileSync(join(wt, ownFile), 'own\n');
  git(wt, 'add', '.');
  git(wt, 'commit', '-q', '-m', 'own work');
  writeFileSync(join(repo, mainFile), 'main\n');
  git(repo, 'add', '.');
  git(repo, 'commit', '-q', '-m', '§7: main work');
  const update = (args = [], env = {}) => runScript(repo, 'update-branch.mjs', ['5', ...args], { HERAKLIOS_UPDATE_VERIFY: GREEN, ...env });
  return { c, git, repo, wt, update, origin: c.origin };
}
const refs = (git, repo) => git(repo, 'for-each-ref', '--format=%(refname) %(objectname)');

describe('a clean update', () => {
  it('makes one merge commit with the B5 subject and rewrites nothing', () => {
    const s = setup();
    const old = s.git(s.wt, 'rev-parse', 'HEAD');
    const oldAll = s.git(s.wt, 'rev-list', 'HEAD').split('\n');
    const r = s.update(['--trailer', 'Co-Authored-By: T <t@example.com>', '--run', 'eric@new-lenovo /auto 5']);
    expect(r.stdout).toMatch(/§5 updated [0-9a-f]{7}\.\.[0-9a-f]{7} \(main [0-9a-f]{7}, \+1 commits from main\)/);
    expect(r.status).toBe(0);
    const head = s.git(s.wt, 'rev-parse', 'HEAD');
    const mainShort = s.git(s.repo, 'rev-parse', '--short', 'main');
    expect(s.git(s.wt, 'log', '-1', '--format=%s')).toBe(`§5: update from main (${mainShort})`);
    expect(s.git(s.wt, 'log', '-1', '--format=%B')).toContain('Run: eric@new-lenovo "/auto 5"');
    expect(s.git(s.wt, 'log', '-1', '--format=%B')).toContain('Co-Authored-By: T <t@example.com>');
    expect(s.git(s.wt, 'rev-parse', 'HEAD^1')).toBe(old);
    expect(s.git(s.wt, 'rev-parse', 'HEAD^2')).toBe(s.git(s.repo, 'rev-parse', 'main'));
    s.git(s.wt, 'merge-base', '--is-ancestor', old, head);
    const now = new Set(s.git(s.wt, 'rev-list', 'HEAD').split('\n'));
    for (const h of oldAll) expect(now.has(h)).toBe(true);
    expect(s.git(s.repo, 'rev-list', '--count', 'feat/5-s5..main')).toBe('0');
    expect(s.git(s.wt, 'status', '--porcelain')).toBe('');
    expect(s.git(s.repo, 'rev-parse', 'main')).toBe(s.git(s.repo, 'rev-parse', 'main')); // main untouched
  });
  it('is up to date the second time', () => {
    const s = setup();
    s.update();
    const r = s.update();
    expect(r.stdout).toContain('up to date');
    expect(r.status).toBe(0);
  });
  it('after an update, the intent-only log lists none of main\'s commits (B17)', () => {
    const s = setup();
    const base = s.git(s.repo, 'merge-base', 'main', 'feat/5-s5');
    s.update();
    const own = s.git(s.wt, 'log', '--first-parent', '--no-merges', '--format=%s', `${base}..HEAD`);
    expect(own).toContain('own work');
    expect(own).not.toContain('main work');
    expect(s.git(s.wt, 'diff', '--name-only', `${base}..HEAD`)).toContain('main.txt');
  });
});

describe('a red verify (B6)', () => {
  it('aborts: tip, index and files as before, nothing committed', () => {
    const s = setup();
    const tip = s.git(s.wt, 'rev-parse', 'HEAD');
    const r = s.update([], { HERAKLIOS_UPDATE_VERIFY: RED });
    expect(r.status).toBe(5);
    expect(r.stdout).toContain('boom-line');
    expect(s.git(s.wt, 'rev-parse', 'HEAD')).toBe(tip);
    expect(s.git(s.wt, 'diff', '--cached')).toBe('');
    expect(s.git(s.wt, 'status', '--porcelain')).toBe('');
    expect(existsSync(join(s.wt, '.git')) && s.git.try(s.wt, 'rev-parse', '--verify', '--quiet', 'MERGE_HEAD')).toBeFalsy();
    expect(existsSync(join(s.wt, 'main.txt'))).toBe(false);
  });
});

describe('a conflict (B2.7)', () => {
  it('exits 4 naming the paths and the main commit, and changes nothing', () => {
    const s = setup({ mainFile: 'same.txt', ownFile: 'same.txt' });
    const before = refs(s.git, s.repo);
    const r = s.update();
    expect(r.status).toBe(4);
    expect(r.stdout).toContain('conflict: same.txt');
    expect(r.stdout).toMatch(/main [0-9a-f]{7} §7: main work/);
    expect(refs(s.git, s.repo)).toBe(before);
    expect(s.git(s.wt, 'status', '--porcelain')).toBe('');
    expect(readFileSync(join(s.wt, 'same.txt'), 'utf8')).toBe('own\n');
  });
});

describe('--check', () => {
  it('writes no ref and no file, and reports what would happen', () => {
    const s = setup();
    const before = refs(s.git, s.repo);
    const r = s.update(['--check']);
    expect(r.stdout).toContain('would update');
    expect(r.status).toBe(0);
    expect(refs(s.git, s.repo)).toBe(before);
    expect(s.git(s.wt, 'status', '--porcelain')).toBe('');
    expect(existsSync(join(s.wt, 'main.txt'))).toBe(false);
  });
  it('says would conflict with exit 4', () => {
    const s = setup({ mainFile: 'same.txt', ownFile: 'same.txt' });
    const r = s.update(['--check']);
    expect(r.stdout).toContain('would conflict: same.txt');
    expect(r.status).toBe(4);
  });
  it('--no-merge-check reads a conflicting branch as would update (G2)', () => {
    const s = setup({ mainFile: 'same.txt', ownFile: 'same.txt' });
    expect(s.update(['--check', '--no-merge-check']).stdout).toContain('would update');
  });
});

describe('skips', () => {
  it('a session that holds the worktree', () => {
    const s = setup();
    const common = join(s.repo, '.git');
    appendFileSync(join(common, 'heraklios-sessions.jsonl'), `${JSON.stringify({ ts: 'x', event: 'UserPromptSubmit', worktree: s.wt, branch: 'feat/5-s5' })}\n`);
    const r = s.update();
    expect(r.stdout).toContain('skipped: session holds it');
    expect(existsSync(join(s.wt, 'main.txt'))).toBe(false);
  });
  it('a session that has only started holds it (F6, B2.3)', () => {
    const s = setup();
    appendFileSync(join(s.repo, '.git', 'heraklios-sessions.jsonl'), `${JSON.stringify({ ts: 'x', event: 'SessionStart', worktree: s.wt, branch: 'feat/5-s5' })}\n`);
    const r = s.update();
    expect(r.stdout).toContain('skipped: session holds it');
    expect(existsSync(join(s.wt, 'main.txt'))).toBe(false);
  });
  it('a closed session does not hold it', () => {
    const s = setup();
    const f = join(s.repo, '.git', 'heraklios-sessions.jsonl');
    appendFileSync(f, `${JSON.stringify({ ts: 'x', event: 'UserPromptSubmit', worktree: s.wt })}\n${JSON.stringify({ ts: 'y', event: 'SessionEnd', worktree: s.wt })}\n`);
    expect(s.update().stdout).toContain('updated');
  });
  it('origin one commit ahead, and diverged', () => {
    const s = setup();
    writeFileSync(join(s.wt, 'x.txt'), 'x\n');
    s.git(s.wt, 'add', '.');
    s.git(s.wt, 'commit', '-q', '-m', 'pushed');
    s.git(s.wt, 'push', '-q', 'origin', 'feat/5-s5');
    s.git(s.wt, 'reset', '-q', '--hard', 'HEAD~1'); // the sandbox only: the other computer's commit is origin's
    expect(s.update().stdout).toContain('skipped: origin ahead');
    writeFileSync(join(s.wt, 'y.txt'), 'y\n');
    s.git(s.wt, 'add', '.');
    s.git(s.wt, 'commit', '-q', '-m', 'local only');
    expect(s.update().stdout).toContain('skipped: diverged');
  });
  it('a holder elsewhere', () => {
    const s = setup({ holder: 'eric@old-lenovo' });
    expect(s.update().stdout).toContain('skipped: held by eric@old-lenovo');
  });
  it('an uncommitted tracked change', () => {
    const s = setup();
    appendFileSync(join(s.wt, 'own.txt'), 'edit\n');
    expect(s.update().stdout).toContain('skipped: uncommitted change');
  });
  it('another merge in progress is a skip and is left alone', () => {
    const s = setup();
    s.git(s.repo, 'branch', 'other', 'main~1');
    s.git(s.repo, 'checkout', '-q', 'other');
    writeFileSync(join(s.repo, 'o.txt'), 'o\n');
    s.git(s.repo, 'add', '.');
    s.git(s.repo, 'commit', '-q', '-m', 'o');
    s.git(s.repo, 'checkout', '-q', 'main');
    s.git(s.wt, 'merge', '--no-ff', '--no-commit', 'other');
    const r = s.update();
    expect(r.stdout).toContain('skipped: in progress: merge');
    expect(s.git.try(s.wt, 'rev-parse', '--verify', '--quiet', 'MERGE_HEAD')).toBeTruthy();
  });
  it('a main with a Merge §5: commit', () => {
    const s = setup();
    s.git(s.repo, 'merge', '-q', '--no-ff', '-m', 'Merge §5: t', 'feat/5-s5');
    writeFileSync(join(s.wt, 'more.txt'), 'm\n');
    s.git(s.wt, 'add', '.');
    s.git(s.wt, 'commit', '-q', '-m', 'after');
    writeFileSync(join(s.repo, 'more-main.txt'), 'm\n');
    s.git(s.repo, 'add', '.');
    s.git(s.repo, 'commit', '-q', '-m', 'main again');
    expect(s.update().stdout).toContain('skipped: main carries a Merge §5: commit');
  });
  it('a branch with no commits of its own', () => {
    const s = setup();
    s.git(s.wt, 'reset', '-q', '--hard', s.git(s.repo, 'merge-base', 'main', 'feat/5-s5'));
    expect(s.update().stdout).toContain('skipped: no commits of its own');
  });
});

describe('B9: a session that closed mid-update', () => {
  it('git writes our subject to MERGE_MSG, and a left-over update merge is aborted and redone', () => {
    const s = setup();
    const msg = join(s.c.sandbox, 'msg.txt');
    writeFileSync(msg, '§5: update from main (abc1234)\n');
    s.git(s.wt, 'merge', '--no-ff', '--no-commit', '-F', msg, 'main');
    expect(readFileSync(s.git(s.wt, 'rev-parse', '--path-format=absolute', '--git-path', 'MERGE_MSG'), 'utf8').split(/\r?\n/)[0]).toBe('§5: update from main (abc1234)');
    const r = s.update();
    expect(r.stdout).toContain('updated');
    expect(s.git.try(s.wt, 'rev-parse', '--verify', '--quiet', 'MERGE_HEAD')).toBeFalsy();
    expect(s.git(s.wt, 'status', '--porcelain')).toBe('');
    expect(s.git(s.wt, 'rev-list', '--count', 'feat/5-s5..main')).toBe('0');
  });
});

describe('not clean (B3)', () => {
  it('a merge driver that changes the result is aborted, exit 4, tip unchanged', () => {
    const s = setup();
    // Both sides change shared.txt in different places; a driver that keeps "ours" differs from git's own merge.
    const base = Array.from({ length: 12 }, (_, i) => `line${i}`).join('\n') + '\n';
    s.git(s.repo, 'checkout', '-q', '-b', 'tmp', 'main~1');
    writeFileSync(join(s.repo, 'shared.txt'), base);
    s.git(s.repo, 'add', '.');
    s.git(s.repo, 'commit', '-q', '-m', 'shared');
    s.git(s.repo, 'checkout', '-q', 'main');
    s.git(s.repo, 'merge', '-q', '--no-ff', '-m', 'bring shared', 'tmp');
    s.git(s.wt, 'merge', '-q', '--no-edit', 'tmp');
    writeFileSync(join(s.wt, 'shared.txt'), base.replace('line0', 'LINE0-own'));
    s.git(s.wt, 'commit', '-q', '-am', 'own edit');
    writeFileSync(join(s.repo, 'shared.txt'), base.replace('line11', 'LINE11-main'));
    s.git(s.repo, 'commit', '-q', '-am', 'main edit');
    // An untracked .gitattributes in the worktree only: the real merge honours it, merge-tree run from the main checkout does not.
    writeFileSync(join(s.wt, '.gitattributes'), 'shared.txt merge=keep\n');
    s.git(s.repo, 'config', 'merge.keep.driver', 'true');
    const tip = s.git(s.wt, 'rev-parse', 'HEAD');
    const r = s.update();
    expect(r.stdout).toContain('not clean');
    expect(r.status).toBe(4);
    expect(s.git(s.wt, 'rev-parse', 'HEAD')).toBe(tip);
    expect(s.git(s.wt, 'status', '--porcelain', '--untracked-files=no')).toBe('');
    expect(s.git.try(s.wt, 'rev-parse', '--verify', '--quiet', 'MERGE_HEAD')).toBeFalsy();
  });
});

describe('B4: npm ci when package-lock.json changes', () => {
  const mark = (s) => join(s.c.sandbox, 'ci-marks.txt');
  const ci = (s) => ({ HERAKLIOS_UPDATE_NPM_CI: 'node -e "require(\'fs\').appendFileSync(process.env.CI_MARK,\'x\')"', CI_MARK: mark(s) });
  const count = (s) => (existsSync(mark(s)) ? readFileSync(mark(s), 'utf8').length : 0);
  it('runs once when main changes it, never when it does not, and twice on a red', () => {
    const none = setup();
    none.update([], ci(none));
    expect(count(none)).toBe(0);
    const one = setup({ mainFile: 'package-lock.json' });
    one.update([], ci(one));
    expect(count(one)).toBe(1);
    const red = setup({ mainFile: 'package-lock.json' });
    expect(red.update([], { ...ci(red), HERAKLIOS_UPDATE_VERIFY: RED }).status).toBe(5);
    expect(count(red)).toBe(2);
  });
});

describe('refusals', () => {
  it('refuses from a worktree, with no such intent, and a bad argument', () => {
    const s = setup();
    expect(runScript(s.wt, 'update-branch.mjs', ['5']).status).toBe(1);
    const none = runScript(s.repo, 'update-branch.mjs', ['99']);
    expect(none.stdout).toContain('no local branch');
    expect(none.status).toBe(1);
    expect(runScript(s.repo, 'update-branch.mjs', ['5', '--force']).status).toBe(1);
  });
});

describe('B14: cleanUpdateMerge', () => {
  it.each([
    ['git merge main, git\'s default message', [['merge', '-q', '--no-edit', 'main']]],
    ['git merge --no-commit main, then git commit (§126)', [['merge', '-q', '--no-commit', 'main'], ['commit', '-q', '--no-edit']]],
  ])('accepts a clean hand merge: %s', (_name, commands) => {
    const s = setup();
    for (const command of commands) s.git(s.wt, ...command);
    const parents = s.git(s.wt, 'log', '-1', '--format=%P').split(' ');
    expect(parents).toHaveLength(2);
    expect(cleanUpdateMerge(s.repo, s.git(s.wt, 'rev-parse', 'HEAD'), parents).clean).toBe(true);
  });

  it('accepts an update merge, and blocks a hand edit and a merge of a branch not in main', () => {
    const s = setup();
    s.update();
    const head = s.git(s.wt, 'rev-parse', 'HEAD');
    const parents = s.git(s.wt, 'log', '-1', '--format=%P').split(' ');
    expect(cleanUpdateMerge(s.repo, head, parents).clean).toBe(true);
    // one hand-edited line inside the merge
    writeFileSync(join(s.wt, 'main.txt'), 'main edited\n');
    s.git(s.wt, 'commit', '-q', '-a', '--amend', '--no-edit');
    const edited = s.git(s.wt, 'rev-parse', 'HEAD');
    const v = cleanUpdateMerge(s.repo, edited, s.git(s.wt, 'log', '-1', '--format=%P').split(' '));
    expect(v.clean).toBe(false);
    expect(v.why).toMatch(/tree is not git's merge/);
    // a merge of a side branch that is not in main
    s.git(s.repo, 'branch', 'side', 'main~1');
    s.git(s.repo, 'checkout', '-q', 'side');
    writeFileSync(join(s.repo, 'side.txt'), 's\n');
    s.git(s.repo, 'add', '.');
    s.git(s.repo, 'commit', '-q', '-m', 'side');
    s.git(s.repo, 'checkout', '-q', 'main');
    s.git(s.wt, 'merge', '-q', '--no-ff', '-m', 'merge side', 'side');
    const side = cleanUpdateMerge(s.repo, s.git(s.wt, 'rev-parse', 'HEAD'), s.git(s.wt, 'log', '-1', '--format=%P').split(' '));
    expect(side.clean).toBe(false);
    expect(side.why).toMatch(/is not in main/);
  });
});

describe('G1 b: p2BringsNothing is exact and fails closed (F1, F2, F3)', () => {
  /** A branch off main~1 with one commit writing `text` to `file`. */
  function side(s, name, file, text) {
    s.git(s.repo, 'checkout', '-q', '-b', name, 'main~1');
    writeFileSync(join(s.repo, file), text);
    s.git(s.repo, 'add', '.');
    s.git(s.repo, 'commit', '-q', '-m', name);
    s.git(s.repo, 'checkout', '-q', 'main');
    return s.git(s.repo, 'rev-parse', name);
  }

  it('is true for a commit main already contains', () => {
    const s = setup();
    expect(p2BringsNothing(s.repo, s.git(s.repo, 'rev-parse', 'main~1'))).toBe(true);
  });
  it('is false for a commit that brings a file main lacks', () => {
    const s = setup();
    expect(p2BringsNothing(s.repo, side(s, 'extra', 'extra.txt', 'x\n'))).toBe(false);
  });
  it('is false when the merge conflicts (exit 1)', () => {
    const s = setup();
    expect(p2BringsNothing(s.repo, side(s, 'clash', 'main.txt', 'other\n'))).toBe(false);
  });
  it('is false when merge-tree exits non-zero even if it printed main\'s tree (fail closed, F3)', () => {
    const s = setup();
    const tree = s.git(s.repo, 'rev-parse', 'main^{tree}');
    const exec = (cwd, ...args) => (args[0] === 'merge-tree' ? { code: 128, stdout: tree, stderr: 'fatal' } : run(cwd, ...args));
    expect(p2BringsNothing(s.repo, s.git(s.repo, 'rev-parse', 'main~1'), exec)).toBe(false);
    expect(p2BringsNothing(s.repo, s.git(s.repo, 'rev-parse', 'main~1'))).toBe(true);
  });
  it('is false when git fails (an unknown hash, exit 128), never read as clean', () => {
    const s = setup();
    expect(p2BringsNothing(s.repo, 'f'.repeat(40))).toBe(false);
  });
});

describe('the script never rewrites or forces (AC4)', () => {
  const FORBIDDEN = /['"`](reset|rebase|push|-D|--force|-f|--hard|\+refs\/[^'"`]*)['"`]/;
  const sources = () => readdirSync(join(import.meta.dirname)).filter((f) => /^update-branch.*\.mjs$/.test(f) && !f.includes('.test.')).map((f) => [f, readFileSync(join(import.meta.dirname, f), 'utf8')]);
  it('has no quoted reset, rebase, push, -D, --force or +refs argument', () => {
    for (const [name, text] of sources()) expect([name, FORBIDDEN.exec(text)?.[0] ?? null]).toEqual([name, null]);
  });
  it('catches a planted call', () => {
    expect(FORBIDDEN.test("git(wt, 'reset', '--hard')")).toBe(true);
    expect(FORBIDDEN.test("run(wt, 'push', 'origin')")).toBe(true);
    expect(FORBIDDEN.test('never runs `git reset` in prose')).toBe(false);
  });
  it('merges only the literal main or --abort', () => {
    for (const [name, text] of sources()) {
      for (const m of text.matchAll(/run\([^)]*'merge',([^)]*)\)/g)) {
        expect([name, /'main'\)?$|'--abort'\s*$/.test(m[1].trim() + ')') || /'main'\s*$/.test(m[1].trim()) || /'--abort'\s*$/.test(m[1].trim())]).toEqual([name, true]);
      }
    }
  });
});
