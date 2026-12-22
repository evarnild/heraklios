// §125 AC10: the DORA section of `sdlc:scan`, run in a throwaway repository.
// Every helper that runs git or the scan refuses a cwd outside the sandbox
// (`inSandbox`), so this never touches this repository or any real origin.
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, relative, isAbsolute } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

const SCAN = join(dirname(fileURLToPath(import.meta.url)), 'sdlc-scan.mjs');
const BASE_ENV = {
  ...Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^GIT_/i.test(k))),
  GIT_AUTHOR_NAME: 't',
  GIT_AUTHOR_EMAIL: 't@example.com',
  GIT_COMMITTER_NAME: 't',
  GIT_COMMITTER_EMAIL: 't@example.com',
};
let sandbox;
let repo;

/** Throws unless `cwd` is inside the sandbox (both sides resolved, Windows 8.3 names included). */
export function inSandbox(cwd) {
  const rel = relative(realpathSync.native(sandbox), realpathSync.native(cwd));
  if (rel.startsWith('..') || isAbsolute(rel)) throw new Error(`refusing to run outside the sandbox: ${cwd}`);
}
const at = (day) => ({ GIT_AUTHOR_DATE: `2026-12-${day}T10:00:00+0000`, GIT_COMMITTER_DATE: `2026-12-${day}T10:00:00+0000` });
const git = (cwd, day, ...args) => {
  inSandbox(cwd);
  return execFileSync('git', args, { cwd, env: { ...BASE_ENV, ...at(day) }, encoding: 'utf8' }).trim();
};
const scan = (cwd, ...args) => {
  inSandbox(cwd);
  return spawnSync(process.execPath, [SCAN, ...args], { cwd, env: BASE_ENV, encoding: 'utf8' });
};
const write = (rel, text) => {
  mkdirSync(dirname(join(repo, rel)), { recursive: true });
  writeFileSync(join(repo, rel), text);
};
const meta = (id, type, extra = '') => `id: ${id}\nslug: x\ntype: ${type}\nstatus: done\n${extra}`;
const merge = (day, branch, subject) => {
  git(repo, day, 'merge', '--no-ff', '-q', '-m', subject, branch);
};
const branchFrom = (day, name, file) => {
  git(repo, day, 'checkout', '-q', '-b', name, 'main');
  write(file, `${name}\n`);
  git(repo, day, 'add', '.');
  git(repo, day, 'commit', '-q', '-m', `work on ${name}`);
  git(repo, day, 'checkout', '-q', 'main');
};

beforeAll(() => {
  sandbox = mkdtempSync(join(tmpdir(), 'h125-dora-'));
  expect(realpathSync.native(sandbox).startsWith(realpathSync.native(tmpdir()))).toBe(true);
  repo = join(sandbox, 'repo');
  mkdirSync(repo);
  git(repo, '01', 'init', '-q', '-b', 'main');
  git(repo, '01', 'config', 'core.autocrlf', 'false');
  write('package.json', '{"scripts":{}}\n');
  write('intents/1-one/metadata.yml', meta(1, 'feature'));
  write('intents/3-three/metadata.yml', meta(3, 'feature'));
  write('intents/4-four/metadata.yml', meta(4, 'fix', 'follows_up: 1\nfound: 2026-12-09T10:00Z\n'));
  write('intents/5-five/metadata.yml', meta(5, 'feature'));
  write('intents/6-six/metadata.yml', meta(6, 'fix'));
  git(repo, '01', 'add', '.');
  git(repo, '01', 'commit', '-q', '-m', 'start');
  // F5: §6's intent.md is added (day 02), removed (03) and added again (04): the oldest add is day 02.
  write('intents/6-six/intent.md', 'six\n');
  git(repo, '02', 'add', '.');
  git(repo, '02', 'commit', '-q', '-m', 'draft six');
  git(repo, '03', 'rm', '-q', 'intents/6-six/intent.md');
  git(repo, '03', 'commit', '-q', '-m', 'drop six draft');
  write('intents/6-six/intent.md', 'six again\n');
  git(repo, '04', 'add', '.');
  git(repo, '04', 'commit', '-q', '-m', 'draft six again');
  branchFrom('02', 'feat/1', 'src/one.ts');
  branchFrom('03', 'feat/3', 'scripts/three.mjs');
  branchFrom('04', 'fix/4', 'scripts/four.mjs');
  branchFrom('04', 'feat/5', 'src/five.ts');
  branchFrom('04', 'fix/6', 'scripts/six.mjs');
  merge('05', 'feat/1', 'Merge §1: one');
  // main moves on, then an update merge into a branch, then a delivery through Merge origin/main
  git(repo, '06', 'checkout', '-q', 'feat/3');
  git(repo, '06', 'merge', '--no-ff', '-q', '-m', '§3: update from main (abc1234)', 'main');
  git(repo, '06', 'checkout', '-q', 'main');
  merge('08', 'feat/3', 'Merge §3: three');
  git(repo, '09', 'checkout', '-q', '-b', 'side', 'main');
  git(repo, '09', 'checkout', '-q', 'main');
  merge('10', 'fix/4', 'Merge §4: four');
  // `Merge origin/main into main (§3 delivery, …)`: a merge of a side line, which is not a delivery
  write('side.txt', 's\n');
  git(repo, '11', 'checkout', '-q', 'side');
  git(repo, '11', 'add', '.');
  git(repo, '11', 'commit', '-q', '-m', 'other computer');
  // §5 is delivered on the other computer's line: it reaches main only through the update merge below
  git(repo, '11', 'merge', '--no-ff', '-q', '-m', 'Merge §5: five', 'feat/5');
  git(repo, '11', 'checkout', '-q', 'main');
  merge('12', 'side', 'Merge origin/main into main (§3 delivery, 2026-12-12)');
  merge('13', 'fix/6', 'Merge §6: six');
}, 60_000);
afterAll(() => rmSync(sandbox, { recursive: true, force: true }));

describe('the guard', () => {
  it('refuses a cwd outside the sandbox and accepts one inside', () => {
    expect(() => inSandbox(process.cwd())).toThrow();
    expect(() => inSandbox(repo)).not.toThrow();
  });
});

describe('sdlc-scan DORA section (AC10)', { timeout: 60_000 }, () => {
  const state = () => [git(repo, '20', 'for-each-ref'), git(repo, '20', 'status', '--porcelain')];

  it('counts the deliveries, charges the follow-up, and reads without writing', () => {
    const before = state();
    const j = scan(repo, '--json');
    expect(j.status, j.stderr).toBe(0);
    const { dora } = JSON.parse(j.stdout);
    expect(dora.deployments.map((d) => d.id).sort()).toEqual(['1', '3', '4', '5', '6']);
    const area = Object.fromEntries(dora.deployments.map((d) => [d.id, d.area]));
    expect(area).toMatchObject({ 1: 'game', 3: 'tooling', 5: 'game' });
    expect(dora.restore.found.n).toBe(1);
    expect(dora.notCounted).toEqual({ mergeOriginMain: 1, updateMerges: 1 });
    expect(dora.changeFailure).toMatchObject({ failed: 1, of: 5, followUps: 1 });
    const t = scan(repo);
    expect(t.status, t.stderr).toBe(0);
    expect(t.stdout).toMatch(/^## DORA \(deliveries on main, window 2026-12-05 → /m);
    expect(t.stdout).toContain('1 of 5 deliveries');
    expect(t.stdout).toContain('not counted: 1 Merge origin/main, 1 update-from-main merges');
    expect(state()).toEqual(before);
  });
  it('measures a proxy restore from the oldest add of intent.md', () => {
    const { dora } = JSON.parse(scan(repo, '--json').stdout);
    // drafted 2026-12-02T10:00Z, delivered 2026-12-13T10:00Z: 11 days
    expect(dora.restore.proxy.values[0]).toBeCloseTo(264, 5);
  });
  it('does not compute it for --sample-due', () => {
    const r = scan(repo, '--sample-due', 'auto');
    expect(r.stdout).not.toContain('DORA');
  });
});
