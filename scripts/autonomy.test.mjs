// §116 subtask 5: `npm run autonomy`, against a throwaway repository in the OS temp dir.
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { hashEmail } from './maintainers-lib.mjs';
import { reviewText } from './test-support/autonomy-fixtures.mjs';
import { assertInTemp, GIT_ENV } from './test-support/two-clones.mjs';

const CLI = join(dirname(fileURLToPath(import.meta.url)), 'autonomy.mjs');
let sandbox;
let repo;
const git = (cwd, ...args) => {
  assertInTemp(cwd);
  return execFileSync('git', args, { cwd, env: GIT_ENV, encoding: 'utf8' }).trim();
};
const cli = (...args) => {
  assertInTemp(repo);
  return spawnSync(process.execPath, [CLI, ...args], { cwd: repo, env: GIT_ENV, encoding: 'utf8' });
};
const LEVEL = 'deliver 2020-01-01T00:00Z tester@desk';
const meta = (id, over = {}) =>
  Object.entries({
    id, slug: `t${id}`, type: 'feature', status: 'in-review', title: `Thing ${id}`, review_tier: '', autonomy: LEVEL,
    intent_accepted: '2026-10-01', spec_accepted: '2026-10-01', plan_approved: '2026-10-01', live_checked: '', merged: '', ...over,
  }).map(([k, v]) => `${k}:${v === '' ? '' : ` ${v}`}`).join('\n') + '\n';

/** An intent branch with a worktree, a work commit and a review naming it. `review` edits the text. */
function makeIntent(id, { metadata = {}, review = (t) => t, predates = false } = {}) {
  const path = join(sandbox, 'wt', `${id}-t${id}`);
  const branch = `feat/${id}-t${id}`;
  git(repo, 'worktree', 'add', '-q', '-b', branch, path, 'main');
  const dir = join(path, 'intents', `${id}-t${id}`);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, 'metadata.yml'), meta(id, metadata));
  mkdirSync(join(path, 'docs'), { recursive: true });
  writeFileSync(join(path, 'docs', `t${id}.md`), 'work\n');
  if (predates) git(path, 'rm', '-q', 'scripts/autonomy-lib.mjs');
  git(path, 'add', '.');
  git(path, 'commit', '-q', '-m', `§${id}: work`);
  const reviewed = git(path, 'rev-parse', '--short', 'HEAD');
  writeFileSync(join(dir, 'review.md'), review(reviewText().replace('abc1234', reviewed)));
  git(path, 'add', '.');
  git(path, 'commit', '-q', '-m', `§${id}: review`);
  return { path, dir: `intents/${id}-t${id}`, branch };
}

beforeAll(() => {
  sandbox = mkdtempSync(join(tmpdir(), 'h116-auto-'));
  repo = join(sandbox, 'repo');
  mkdirSync(join(repo, 'scripts'), { recursive: true });
  git(repo, 'init', '-q', '-b', 'main');
  git(repo, 'config', 'core.autocrlf', 'false');
  writeFileSync(join(repo, 'README.md'), 'probe\n');
  writeFileSync(join(repo, 'scripts', 'autonomy-lib.mjs'), '// stands for the code a branch must carry\n');
  writeFileSync(join(repo, 'maintainers.yml'), `maintainers:\n  - tester  ${hashEmail('t@example.com')}  desk\n`);
  git(repo, 'config', 'user.email', 't@example.com');
  git(repo, 'config', 'heraklios.computer', 'desk');
  git(repo, 'add', '.');
  git(repo, 'commit', '-q', '-m', 'init');
});

afterAll(() => {
  try {
    for (const l of git(repo, 'worktree', 'list', '--porcelain').split(/\r?\n/).filter((x) => x.startsWith('worktree ')).slice(1)) git(repo, 'worktree', 'remove', '--force', l.slice(9));
  } catch {
    // the sandbox goes anyway
  }
  rmSync(sandbox, { recursive: true, force: true });
});

describe('npm run autonomy (§116)', () => {
  it('check live-check says eligible for an all-agent pass and not eligible for a judged step', () => {
    makeIntent(1);
    const r = cli('check', '1', 'live-check', '--recheck', '1,3');
    expect(r.status).toBe(0);
    expect(r.stdout).toMatch(/eligible/);
    makeIntent(2, { review: (t) => t.replace('2. **[agent]** Click the thing.', '2. **[agent, owner judges]** Click.').replace('- step 2 [agent]', '- step 2 [agent, owner judges]') });
    const bad = cli('check', '2', 'live-check', '--recheck', '1,3');
    expect(bad.status).toBe(2);
    expect(bad.stderr).toMatch(/not eligible: .*judged/);
  });

  it('record-live-check refuses on a judged step and writes nothing', () => {
    const it3 = makeIntent(3, { review: (t) => t.replace('- step 2 [agent]: pass', '- step 2 [agent]: fail') });
    const before = git(it3.path, 'rev-parse', 'HEAD');
    const r = cli('record-live-check', '3', '--recheck', '1,3', '--run', 'drain');
    expect(r.status).toBe(2);
    expect(git(it3.path, 'rev-parse', 'HEAD')).toBe(before);
    expect(readFileSync(join(it3.path, it3.dir, 'metadata.yml'), 'utf8')).toBe(meta(3));
  });

  it('record-live-check writes and commits the by-auto line when eligible', () => {
    const it4 = makeIntent(4);
    const r = cli('record-live-check', '4', '--recheck', '3,1', '--run', 'auto 4 "run"', '--trailer', 'Co-Authored-By: T <t@example.com>');
    expect(r.status).toBe(0);
    const text = readFileSync(join(it4.path, it4.dir, 'metadata.yml'), 'utf8');
    const line = text.split('\n').find((l) => l.startsWith('live_checked:'));
    expect(line).toMatch(/^live_checked: \d{4}-\d\d-\d\dT\d\d:\d\dZ by-auto tester@desk {4}# autonomy: deliver \(2020-01-01T00:00Z tester@desk\); r1 live check 3\/3 agent pass, re-check matched \(steps 1, 3\); run: tester@desk "\/auto 4 'run'"$/);
    expect(git(it4.path, 'log', '-1', '--format=%s')).toBe('§4: live check recorded (by-auto, autonomy: deliver)');
    expect(git(it4.path, 'log', '-1', '--format=%b')).toMatch(/Co-Authored-By/);
    expect(git(it4.path, 'status', '--porcelain')).toBe('');
    expect(cli('record-live-check', '4', '--recheck', '1,3', '--run', 'drain').status).toBe(1); // already recorded
  });

  it('record-live-check refuses a dirty metadata.yml', () => {
    const it5 = makeIntent(5);
    writeFileSync(join(it5.path, it5.dir, 'metadata.yml'), `${meta(5)}# dirty\n`);
    const r = cli('record-live-check', '5', '--recheck', '1,3', '--run', 'drain');
    expect(r.status).toBe(1);
    expect(r.stderr).toMatch(/uncommitted/);
  });

  it('lower edits without committing, and does nothing when already supervised', () => {
    const it6 = makeIntent(6);
    const head = git(it6.path, 'rev-parse', 'HEAD');
    expect(cli('lower', '6', '--reason', 'live check owed').status).toBe(0);
    const text = readFileSync(join(it6.path, it6.dir, 'metadata.yml'), 'utf8');
    expect(text).toContain(`autonomy: supervised    # lowered by auto: live check owed, was ${LEVEL}`);
    expect(git(it6.path, 'rev-parse', 'HEAD')).toBe(head);
    expect(git(it6.path, 'status', '--porcelain')).toMatch(/metadata\.yml/);
    expect(cli('lower', '6', '--reason', 'again').stdout).toMatch(/already supervised/);
    expect(readFileSync(join(it6.path, it6.dir, 'metadata.yml'), 'utf8')).toBe(text);
  });

  it('lower writes main\u2019s record once main has merged the branch (after --auto)', () => {
    const it9 = makeIntent(9);
    git(repo, 'merge', '-q', '--no-ff', it9.branch, '-m', 'Merge \u00a79: Thing 9');
    expect(cli('lower', '9', '--reason', 'red verify after the auto merge').status).toBe(0);
    expect(readFileSync(join(repo, it9.dir, 'metadata.yml'), 'utf8')).toContain('autonomy: supervised');
    expect(git(it9.path, 'status', '--porcelain')).toBe('');
    git(repo, 'commit', '-q', '-am', 'lowered');
  });

  it('a branch that predates the level exits 3', () => {
    makeIntent(7, { predates: true });
    expect(cli('check', '7', 'live-check', '--recheck', '1,3').status).toBe(3);
    expect(cli('record-live-check', '7', '--recheck', '1,3', '--run', 'drain').status).toBe(3);
  });

  it('check deliver reports the first false condition', () => {
    makeIntent(8, { metadata: { autonomy: 'supervised' } });
    const r = cli('check', '8', 'deliver');
    expect(r.status).toBe(2);
    expect(r.stderr).toMatch(/autonomy is not deliver/);
  });

  it('never writes a deliver level (source scan)', () => {
    const src = readFileSync(CLI, 'utf8');
    expect(src).not.toMatch(/autonomy: deliver [^(]/);
    expect(src).not.toMatch(/['"`]deliver ['"`]/);
    expect(src).not.toMatch(/value: ['"`]deliver/);
  });
});
