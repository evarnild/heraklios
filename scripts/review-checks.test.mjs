// §129 AC5-AC7: `npm run review:checks` against a throwaway repository with a
// bare origin in the OS temp dir. Never the real repository.
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { sandboxGit } from './test-support/sandbox-git.mjs';
import { run } from './test-support/two-clones.mjs';

let sandbox;
let repo;
let git;
let orphan;

const write = (path, text) => {
  mkdirSync(dirname(join(repo, path)), { recursive: true });
  writeFileSync(join(repo, path), text);
};
const commit = (message, files = {}) => {
  for (const [path, text] of Object.entries(files)) write(path, text);
  git(repo, 'add', '-A');
  git(repo, 'commit', '-q', '--allow-empty', '-m', message);
  return git(repo, 'rev-parse', 'HEAD');
};
const checks = (...args) => run(repo, 'review-checks.mjs', args);
const ok = (...args) => {
  const r = checks(...args);
  expect(r.status, r.stderr).toBe(0);
  return r.stdout;
};
/** The text of one "Pass …" section. */
const section = (out, title) => (out.split(`\n${title}`)[1]?.split('\n\n')[0] ?? '').trimEnd();

const testFile = (names) => names.map((n) => `it('${n}', () => {\n  expect(${n}Result).toBe(true);\n});\n`).join('');

beforeAll(() => {
  sandbox = mkdtempSync(join(tmpdir(), 'h129-checks-'));
  repo = join(sandbox, 'repo');
  mkdirSync(repo);
  git = sandboxGit(sandbox);
  git(sandbox, 'init', '-q', '--bare', '-b', 'main', join(sandbox, 'origin.git'));
  git(repo, 'init', '-q', '-b', 'main');
  git(repo, 'config', 'core.autocrlf', 'false');
  commit('init', {
    'scripts/a.test.mjs': testFile(['base']),
    'scripts/a.mjs': "say('hello');\n",
    'CLAUDE.md': 'The owner approves it.\n',
    'sdlc.md': 'Then the owner approves it.\n',
    'intents/8-old/metadata.yml': 'id: 8\nstatus: done\nmerged: abc1234\n',
  });
  git(repo, 'remote', 'add', 'origin', join(sandbox, 'origin.git'));
  git(repo, 'push', '-q', 'origin', 'main');

  // a branch whose review must hear about a hash a rebase orphaned, a short file and a merged "until"
  git(repo, 'checkout', '-q', '-b', 'feat/9-thing');
  orphan = commit('§9: before the rebase', { 'docs/x.md': 'x\n' }).slice(0, 9);
  git(repo, 'commit', '-q', '--amend', '--no-edit', '--date', '2001-01-01T00:00:00Z');
  const kept = git(repo, 'rev-parse', 'HEAD').slice(0, 9);
  commit('§9: intent', {
    'intents/9-thing/plan.md': `at ${orphan} then ${kept}, see \`scripts/a.mjs:1\` and \`scripts/a.mjs:40\`. Until §8. until §9. Word deadbeef.\n`,
    'CLAUDE.md': 'A maintainer approves it.\n',
  });
  git(repo, 'checkout', '-q', 'main');
  commit('main moves', { 'scripts/a.test.mjs': testFile(['base', 'theirs']), 'other.md': 'main\n' });

  // merges: a clean one, then a conflict settled by dropping main's test and its assertion
  git(repo, 'checkout', '-q', '-b', 'feat/10-clean', 'main~1');
  commit('§10: work', { 'docs/y.md': 'y\n', 'intents/10-clean/intent.md': 'x\n' });
  git(repo, 'merge', '-q', '--no-ff', '-m', 'merge main', 'main');

  git(repo, 'checkout', '-q', '-b', 'feat/11-hand', 'main~1');
  commit('§11: work', { 'scripts/a.test.mjs': testFile(['base', 'mine']), 'intents/11-hand/intent.md': 'x\n' });
  git.try(repo, 'merge', '--no-ff', '--no-commit', 'main');
  commit('merge main, by hand', { 'scripts/a.test.mjs': testFile(['base', 'mine']) });

  git(repo, 'checkout', '-q', '-b', 'side', 'main~1');
  commit('side work', { 'side.md': 's\n' });
  git(repo, 'checkout', '-q', '-b', 'feat/12-side', 'main~1');
  commit('§12: work', { 'intents/12-side/intent.md': 'x\n' });
  git(repo, 'merge', '-q', '--no-ff', '-m', 'merge side', 'side');
  git(repo, 'checkout', '-q', 'main');
}, 60_000);

afterAll(() => rmSync(sandbox, { recursive: true, force: true }));

describe('npm run review:checks (§129 T13)', { timeout: 60_000 }, () => {
  it('says "clean" for a merge git made by itself', () => {
    const out = ok('feat/10-clean');
    expect(section(out, 'Pass 11')).toMatch(/^, merges from main\n {2}[0-9a-f]{8}: clean$/);
    expect(out.split('\n')[0]).toBe('Do not apply: 3 (no game path), 9 (no kit path).');
  });

  it('names the file, the test and the line a merge settled by hand dropped', () => {
    const merges = section(ok('feat/11-hand'), 'Pass 11');
    expect(merges).toContain('settled by hand (git show --remerge-diff ');
    expect(merges).toContain('    scripts/a.test.mjs\n      lost test: theirs\n');
    expect(merges).toContain('      lost line: expect(theirsResult).toBe(true);');
    expect(merges).not.toContain('lost test: mine');
  });

  it('does not list a merge of another branch as one of main', () => {
    const out = ok('feat/12-side');
    expect(section(out, 'Pass 11')).toMatch(/not a merge of main: [0-9a-f]{8}$/);
    expect(out.split('\n')[0]).toContain('11 (no merge of main)');
  });

  it('lists the orphaned hash, the line past the end, the merged "until", the leftover and a phrase', () => {
    const out = ok('feat/9-thing', '--phrase', 'owner approves');
    const cited = section(out, 'Pass 6');
    expect(cited).toContain(`commit on neither the branch nor the base: ${orphan} (intents/9-thing/plan.md)`);
    expect(cited).toContain('scripts/a.mjs:40 (intents/9-thing/plan.md:1): scripts/a.mjs has 1 lines');
    expect(cited).toContain('"until §8" (intents/9-thing/plan.md:1): §8 is merged');
    expect(cited).not.toContain('until §9');
    expect(cited).not.toContain('a.mjs:1 ');
    expect(cited.match(/commit on neither/g)).toHaveLength(1);
    expect(cited).toContain('1 hex word(s) name no commit here');
    expect(section(out, 'Pass 7, leftovers')).toContain('"owner approves": sdlc.md:1');
    expect(section(out, 'Pass 7, phrase')).toContain('sdlc.md:1');
  });

  it('opens with the Do not apply line, reads the current branch by default and takes --base', () => {
    const merged = ok('feat/11-hand', '--base', 'main~1');
    expect(merged.split('\n')[0]).toMatch(/^Do not apply: 3 \(no game path\)/);
    git(repo, 'checkout', '-q', 'feat/10-clean');
    try {
      expect(section(ok(), 'Pass 11')).toContain(': clean');
    } finally {
      git(repo, 'checkout', '-q', 'main');
    }
  });

  it('changes no ref, index, status or origin', () => {
    const state = () => [
      git(repo, 'for-each-ref'),
      git(repo, 'status', '--porcelain'),
      readFileSync(join(repo, '.git', 'index'), 'base64'),
      git(join(sandbox, 'origin.git'), 'for-each-ref'),
    ];
    write('untracked.txt', 'u\n');
    const before = state();
    for (const b of ['feat/9-thing', 'feat/11-hand', 'feat/12-side']) ok(b, '--phrase', 'x y');
    expect(state()).toEqual(before);
    rmSync(join(repo, 'untracked.txt'));
  });

  it('exits 1 on an unknown branch, an unknown base and a bad argument', () => {
    for (const args of [['feat/99-none'], ['--base', 'nope'], ['--phrase'], ['--wat'], ['main', 'main']]) {
      const r = checks(...args);
      expect(r.status, args.join(' ')).toBe(1);
      expect(r.stderr).toContain('usage: npm run review:checks');
    }
  });

  it('says "could not check" when git cannot read a file, never an empty section (last: it damages the repository)', () => {
    for (const path of ['scripts/a.test.mjs', 'scripts/a.mjs']) {
      const blob = git(repo, 'rev-parse', `feat/11-hand:${path}`);
      rmSync(join(repo, '.git', 'objects', blob.slice(0, 2), blob.slice(2)), { force: true });
    }
    const out = ok('feat/11-hand');
    expect(section(out, 'Pass 11')).toContain('could not check: ');
    expect(section(out, 'Pass 7, leftovers')).toContain('could not check: ');
  });
});
