// §113: `npm run deliver` with main moving on another computer, against a bare
// origin and two clones of it in the OS temp dir ("a" is the computer
// old-lenovo, "b" is new-lenovo). Never the real repository and never the
// network: every helper below refuses to run git (or deliver) outside the
// sandbox, so a wrong working directory cannot reach a real repository.
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { hashEmail } from './maintainers-lib.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const SHIP = join(here, 'deliver.mjs');
const GIT_ENV = {
  ...Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^GIT_/i.test(k))),
  GIT_AUTHOR_NAME: 't',
  GIT_AUTHOR_EMAIL: 't@example.com',
  GIT_COMMITTER_NAME: 't',
  GIT_COMMITTER_EMAIL: 't@example.com',
};
const LOCK_LINE = 'package-lock.json changed on the other computer';
const TRAILER = 'Co-Authored-By: T <t@example.com>';

let sandbox;
let origin;
let a;
let b;

/** The one gate: a working directory is accepted only inside the sandbox. */
function inside(cwd) {
  if (!sandbox || typeof cwd !== 'string') throw new Error(`refusing to run outside the sandbox (cwd ${String(cwd)})`);
  const r = resolve(cwd);
  const root = resolve(sandbox);
  if (r !== root && !r.startsWith(root + sep)) throw new Error(`refusing to run outside the sandbox: ${cwd}`);
  return r;
}
const git = (cwd, ...args) => execFileSync('git', args, { cwd: inside(cwd), env: GIT_ENV, encoding: 'utf8' }).trim();
const ship = (clone, args, { verify = 'node -e "process.exit(0)"', env = {} } = {}) =>
  spawnSync(process.execPath, [SHIP, ...args], { cwd: inside(clone), env: { ...GIT_ENV, HERAKLIOS_SHIP_VERIFY: verify, ...env }, encoding: 'utf8' });
const out = (r) => `${r.stdout}\n${r.stderr}`;
const read = (clone, ...p) => readFileSync(join(inside(clone), ...p), 'utf8');
const wtPath = (id) => join(sandbox, 'heraklios-wt', `${id}-t${id}`);
const isAncestor = (cwd, x, y) => {
  try {
    git(cwd, 'merge-base', '--is-ancestor', x, y);
    return true;
  } catch {
    return false;
  }
};
const verifyLint = (warnings) => `node "${join(sandbox, 'verify-lint.mjs').replace(/\\/g, '/')}" ${warnings}`;
const lines = (n, tag) => Array.from({ length: n }, (_, i) => `// ${tag} ${i + 1}\n`).join('');

const PKG = (cap) => `{\n  "name": "sandbox",\n  "scripts": {\n    "lint": "eslint . --max-warnings ${cap}"\n  }\n}\n`;

const metadataText = (id) =>
  ['# generated-by: test', `id: ${id}`, `slug: t${id}`, 'type: feature', 'status: in-review', `title: Thing ${id}`, 'intent_accepted: 2026-10-01', 'spec_accepted: 2026-10-01', 'plan_approved: 2026-10-01', 'live_checked:', 'merged:', ''].join('\n');

/**
 * An intent branch with a worktree off `clone`'s main: a work commit writing
 * `files` (path -> text), then the review naming it. Reviews carry
 * `diff-read: needed` so they stay out of the sampling counts unless a test
 * asks for `sampling` (then it is `run: <run>` and counts).
 */
function makeIntent(clone, id, { files = {}, run = null, sampling = false } = {}) {
  const branch = `feat/${id}-t${id}`;
  const path = wtPath(id);
  git(clone, 'worktree', 'add', '-q', '-b', branch, path, 'main');
  const dir = join(path, 'intents', `${id}-t${id}`);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, 'metadata.yml'), metadataText(id));
  for (const f of ['intent.md', 'spec.md', 'plan.md']) writeFileSync(join(dir, f), `# §${id} ${f}\n`);
  for (const [f, text] of Object.entries({ [`docs/t${id}.md`]: `work ${id}\n`, ...files })) {
    mkdirSync(dirname(join(path, f)), { recursive: true });
    writeFileSync(join(path, f), text);
  }
  git(path, 'add', '.');
  git(path, 'commit', '-q', '-m', `§${id}: work`);
  const reviewed = git(path, 'rev-parse', '--short', 'HEAD');
  const extra = sampling ? `run: ${run ?? 'auto'}\n` : 'diff-read: needed - sandbox\n';
  writeFileSync(
    join(dir, 'review.md'),
    `# §${id} review\n\nverdict: escalate\ntier: reviewed\nreviewed-commit: ${reviewed}\nround: 1\nsampled: no\n${extra}live-check: not-needed\n\n## Findings\n- none\n`,
  );
  git(path, 'add', '.');
  git(path, 'commit', '-q', '-m', `§${id}: review`);
  return { branch, path, tip: git(path, 'rev-parse', 'HEAD') };
}

/** Both clones back at origin's main (inside the sandbox only). */
function reset(clone) {
  git(clone, 'fetch', '-q', 'origin');
  git(clone, 'checkout', '-q', 'main');
  git(clone, 'reset', '-q', '--hard', 'origin/main');
  git(clone, 'clean', '-fdq');
}

/** A commit on top of `clone`'s main (a record, a hand edit), optionally pushed. */
function commitOn(clone, file, text, subject, push = false) {
  mkdirSync(dirname(join(clone, file)), { recursive: true });
  writeFileSync(join(inside(clone), file), text);
  git(clone, 'add', '.');
  git(clone, 'commit', '-q', '-m', subject);
  if (push) git(clone, 'push', '-q', 'origin', 'main');
}

const stateOf = (clone) => ({ main: git(clone, 'rev-parse', 'main'), origin: git(origin, 'rev-parse', 'main') });

beforeAll(() => {
  sandbox = mkdtempSync(join(tmpdir(), 'h113-sync-'));
  origin = join(sandbox, 'origin.git');
  a = join(sandbox, 'a');
  b = join(sandbox, 'b');
  mkdirSync(a);
  git(sandbox, 'init', '-q', '--bare', '-b', 'main', origin);
  git(a, 'init', '-q', '-b', 'main');
  git(a, 'config', 'core.autocrlf', 'false');
  git(a, 'config', 'user.email', 't@example.com');
  git(a, 'config', 'heraklios.computer', 'old-lenovo');
  writeFileSync(join(a, 'README.md'), 'probe\n');
  writeFileSync(join(a, 'maintainers.yml'), `maintainers:\n  - tester  ${hashEmail('t@example.com')}  old-lenovo,new-lenovo\n`);
  writeFileSync(join(a, 'package.json'), PKG(17));
  writeFileSync(join(a, 'package-lock.json'), '{}\n');
  mkdirSync(join(a, 'scripts'));
  writeFileSync(join(a, 'scripts', 'big.mjs'), lines(300, 'big'));
  writeFileSync(join(a, 'scripts', 'large.mjs'), lines(520, 'large'));
  writeFileSync(join(a, 'scripts', 'size-baseline.json'), `${JSON.stringify({ 'scripts/large.mjs': 520 }, null, 2)}\n`);
  // The verify seam: prints npm's echo line and eslint's summary; once a marker file exists
  // it first pushes a commit from the other clone (RACE_CLONE), the race of B11.
  writeFileSync(
    join(sandbox, 'verify-lint.mjs'),
    `import { execFileSync } from 'node:child_process';
import { existsSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve, sep } from 'node:path';
const { RACE_MARKER: marker, RACE_CLONE: clone, RACE_SANDBOX: box, RACE_KEEP: keep, RACE_FILE: file, RACE_TEXT: text, RACE_RED: red } = process.env;
if (red && existsSync(red)) {
  console.log('verify is red');
  process.exit(1);
}
if (marker && existsSync(marker)) {
  if (!box || !resolve(clone).startsWith(resolve(box) + sep)) throw new Error('race clone outside the sandbox');
  if (keep !== '1') rmSync(marker);
  const g = (...args) => execFileSync('git', args, { cwd: clone, stdio: 'pipe' });
  g('fetch', '-q', 'origin');
  g('merge', '-q', '--ff-only', 'origin/main');
  writeFileSync(join(clone, file || 'race-' + Date.now() + '-' + Math.random().toString(16).slice(2) + '.txt'), text ?? 'raced\\n');
  g('add', '.');
  g('commit', '-q', '-m', 'a commit from the other computer');
  g('push', '-q', 'origin', 'main');
  if (red) writeFileSync(red, ''); // every verify after this one is red
}
console.log('> eslint . --max-warnings 17');
const w = Number(process.argv[2] ?? 17);
if (w > 0) console.log('✖ ' + w + ' problems (0 errors, ' + w + ' warnings)');
`,
  );
  git(a, 'add', '.');
  git(a, 'commit', '-q', '-m', 'init');
  git(a, 'remote', 'add', 'origin', origin);
  git(a, 'push', '-q', 'origin', 'main');
  git(sandbox, 'clone', '-q', origin, b);
  git(b, 'config', 'core.autocrlf', 'false');
  git(b, 'config', 'user.email', 't@example.com');
  git(b, 'config', 'heraklios.computer', 'new-lenovo');
}, 60_000);

// F15: shared clones are put back after EVERY case, passed or failed, so one failure
// cannot cascade: origin's url, no merge or dirty file in a, the marker gone, the cap at 17.
afterEach(() => {
  if (!sandbox) return;
  git(a, 'remote', 'set-url', 'origin', origin);
  rmSync(join(sandbox, 'race-marker'), { force: true });
  reset(a);
  reset(b);
  if (read(a, 'package.json') !== PKG(17)) commitOn(a, 'package.json', PKG(17), 'the cap back at 17', true);
});

afterAll(() => {
  if (sandbox) rmSync(sandbox, { recursive: true, force: true });
});

describe('the sandbox guard', () => {
  it('refuses a directory outside the sandbox, or none at all', () => {
    expect(() => git(here, 'status')).toThrow(/outside the sandbox/);
    expect(() => git(undefined, 'status')).toThrow(/outside the sandbox/);
    expect(() => ship(here, ['1'])).toThrow(/outside the sandbox/);
  });
});

describe('npm run deliver: bringing main up to date (B1 to B4)', { timeout: 120_000 }, () => {
  it('a failed fetch stops at start with git\'s message, main unchanged (B1)', () => {
    reset(a);
    makeIntent(a, 101);
    const before = stateOf(a);
    const good = git(a, 'remote', 'get-url', 'origin');
    git(a, 'remote', 'set-url', 'origin', join(sandbox, 'no-such-origin.git'));
    try {
      const r = ship(a, ['101']);
      expect(r.status, out(r)).toBe(1);
      expect(r.stdout).toMatch(/STOPPED\s+start\s+git fetch origin failed/);
      expect(r.stdout).toMatch(/does not appear to be a git repository|does not exist|not a git repository/i);
    } finally {
      git(a, 'remote', 'set-url', 'origin', good);
    }
    expect(stateOf(a)).toEqual(before);
  });

  it('fast-forwards a behind main, merges the behind branch as reviewed, and pushes both deliveries (AC2a)', () => {
    reset(a);
    reset(b);
    makeIntent(b, 111);
    const other = ship(b, ['111', '--trailer', TRAILER]);
    expect(other.status, out(other)).toBe(0);
    const w = makeIntent(a, 112); // cut from an a that has not seen 111
    const originBefore = git(origin, 'rev-parse', 'main');
    const r = ship(a, ['112']);
    expect(r.status, out(r)).toBe(0);
    expect(r.stdout).toMatch(/done\s+sync\s+fast-forwarded main [0-9a-f]{7}\.\.[0-9a-f]{7} \(§111 delivered by tester@new-lenovo/);
    expect(r.stdout).toMatch(/note\s+merge\s+merging feat\/112-t112 as reviewed \(-\d+ behind main; verify runs on the result\)/);
    const merge = git(a, 'log', '--merges', '--format=%P', '-1', '--grep=^Merge §112:', 'main').split(' ');
    expect(merge).toHaveLength(2);
    expect(merge[1]).toBe(w.tip);
    expect(isAncestor(a, originBefore, 'main')).toBe(true);
    expect(git(origin, 'rev-parse', 'main')).toBe(git(a, 'rev-parse', 'main'));
    const subjects = git(origin, 'log', '--format=%s', 'main');
    expect(subjects).toContain('Merge §111:');
    expect(subjects).toContain('Merge §112:');
  });

  it('stops at start, naming the file, when the fast-forward would overwrite a dirty one, and main is unchanged', () => {
    reset(a);
    reset(b);
    commitOn(b, 'README.md', 'changed on the other computer\n', 'readme on b', true);
    writeFileSync(join(a, 'README.md'), 'my uncommitted edit\n');
    makeIntent(a, 121);
    const before = stateOf(a);
    const r = ship(a, ['121']);
    expect(r.status, out(r)).toBe(1);
    expect(r.stdout).toMatch(/STOPPED\s+start\s+git merge --ff-only origin\/main refused/);
    expect(r.stdout).toContain('README.md');
    expect(git(a, 'rev-parse', 'main')).toBe(before.main);
    expect(read(a, 'README.md')).toBe('my uncommitted edit\n');
  });

  it('G1 (a): stops at start before any merge when the other computer changed package-lock.json, and a re-run goes on', () => {
    reset(a);
    reset(b);
    commitOn(b, 'package-lock.json', '{"changed": true}\n', 'lock on b', true);
    const w = makeIntent(a, 131);
    const r = ship(a, ['131']);
    expect(r.status, out(r)).toBe(1);
    expect(r.stdout).toMatch(/STOPPED\s+start\s+package-lock\.json changed on the other computer: run `npm ci`, then re-run/);
    expect(git(a, 'log', '--merges', '--format=%s', '-3', 'main')).not.toContain('Merge §131');
    expect(isAncestor(a, w.branch, 'main')).toBe(false);
    const again = ship(a, ['131']);
    expect(again.status, out(again)).toBe(0);
  });

  it('carries a local record commit over origin/main and completes the delivery (AC3)', () => {
    reset(a);
    reset(b);
    commitOn(a, 'intents/900-record/note.md', 'a record\n', '§900: a record commit');
    commitOn(b, 'from-b-1.txt', 'b\n', 'b moves main', true);
    makeIntent(a, 141);
    const originBefore = git(origin, 'rev-parse', 'main');
    const r = ship(a, ['141']);
    expect(r.status, out(r)).toBe(0);
    expect(r.stdout).toMatch(/done\s+sync\s+carried 1 local commit\(s\) over origin\/main/);
    expect(isAncestor(a, originBefore, 'main')).toBe(true);
    expect(git(origin, 'log', '--format=%s', 'main')).toContain('§900: a record commit');
    expect(git(origin, 'rev-parse', 'main')).toBe(git(a, 'rev-parse', 'main'));
  });

  it("stops at start on a local merge commit of another delivery, naming that id, and changes nothing (AC3)", () => {
    reset(a);
    reset(b);
    const w = makeIntent(a, 151);
    git(a, 'merge', '-q', '--no-ff', '-m', 'Merge §151: Thing 151', w.branch);
    commitOn(b, 'from-b-2.txt', 'b\n', 'b moves main', true);
    makeIntent(a, 152);
    const before = stateOf(a);
    const r = ship(a, ['152']);
    expect(r.status, out(r)).toBe(1);
    expect(r.stdout).toMatch(/STOPPED\s+start\s+main has a local merge commit that origin\/main lacks/);
    expect(r.stdout).toContain('npm run deliver -- 151');
    expect(stateOf(a)).toEqual(before);
  });

  it('aborts a carry that conflicts: main at its old hash, no rebase left behind, the file named (B3)', () => {
    reset(a);
    reset(b);
    commitOn(a, 'docs/shared.md', 'a says\n', '§901: a edits shared');
    commitOn(b, 'docs/shared.md', 'b says\n', 'b edits shared', true);
    makeIntent(a, 161);
    const before = stateOf(a);
    const r = ship(a, ['161']);
    expect(r.status, out(r)).toBe(1);
    expect(r.stdout).toMatch(/STOPPED\s+start\s+carrying 1 local commit\(s\) over origin\/main conflicts in docs\/shared\.md/);
    expect(git(a, 'rev-parse', 'main')).toBe(before.main);
    expect(existsSync(join(a, '.git', 'rebase-merge'))).toBe(false);
    expect(existsSync(join(a, '.git', 'rebase-apply'))).toBe(false);
    expect(git(a, 'status', '--porcelain')).toBe('');
  });

  it('a carry stops at start with the npm ci line when the other computer changed package-lock.json (G1 a, B3)', () => {
    reset(a);
    reset(b);
    commitOn(a, 'intents/902-record/note.md', 'a record\n', '§902: a record commit');
    commitOn(b, 'package-lock.json', '{"changed": 2}\n', 'lock on b', true);
    makeIntent(a, 171);
    const r = ship(a, ['171']);
    expect(r.status, out(r)).toBe(1);
    expect(r.stdout).toMatch(/STOPPED\s+start\s+package-lock\.json changed on the other computer: run `npm ci`, then re-run/);
    expect(git(a, 'log', '--merges', '--format=%s', '-3', 'main')).not.toContain('Merge §171');
  });
});

describe('npm run deliver: merge conflicts and the shared counts (B5 to B9)', { timeout: 120_000 }, () => {
  it('a real conflict aborts the merge and says the paths, the id that touched them and the worktree commands (AC4)', () => {
    reset(a);
    const w = makeIntent(a, 201, { files: { 'docs/c.md': 'branch says\n' } });
    commitOn(a, 'docs/c.md', 'main says\n', '§202: a conflicting change on main', true);
    const before = stateOf(a);
    const r = ship(a, ['201']);
    expect(r.status, out(r)).toBe(1);
    expect(r.stdout).toMatch(/STOPPED\s+merge/);
    for (const needle of ['docs/c.md', '§202', 'git merge --no-commit main', 'npm run push-branch -- 201', '/review feat/201-t201']) expect(r.stdout).toContain(needle);
    expect(stateOf(a)).toEqual(before);
    expect(existsSync(join(a, '.git', 'MERGE_HEAD'))).toBe(false);
    expect(git(a, 'rev-parse', w.branch)).toBe(w.tip);
  });

  it('two branches that lower the cap deliver back to back; the merge takes the higher cap, then the ratchet lowers it (AC5)', () => {
    reset(a);
    makeIntent(a, 211, { files: { 'package.json': PKG(15) } });
    makeIntent(a, 212, { files: { 'package.json': PKG(16) } });
    const first = ship(a, ['211'], { verify: verifyLint(15) });
    expect(first.status, out(first)).toBe(0);
    expect(read(a, 'package.json')).toBe(PKG(15));
    const second = ship(a, ['212'], { verify: verifyLint(15) });
    expect(second.status, out(second)).toBe(0);
    expect(second.stdout).toMatch(/note\s+merge\s+Resolved the shared counts: lint cap 15\|16 -> 16/);
    const merge = git(a, 'log', '-1', '--merges', '--format=%h', '--grep=^Merge §212:', 'main');
    expect(`${git(a, 'show', `${merge}:package.json`)}\n`).toBe(PKG(16)); // the higher side, never the lower
    expect(git(a, 'log', '-1', '--format=%B', merge)).toContain('Resolved the shared counts: lint cap 15|16 -> 16');
    expect(read(a, 'package.json')).toBe(PKG(15)); // B8 lowered it to what verify measured
    expect(second.stdout).toMatch(/lint cap 16 -> 15/);
    expect(git(origin, 'rev-parse', 'main')).toBe(git(a, 'rev-parse', 'main'));
  });

  it('stops at verify, nothing pushed, when the merged file passes 500 though each branch is green alone (AC6)', () => {
    reset(a);
    const big = read(a, 'scripts', 'big.mjs');
    makeIntent(a, 221, { files: { 'scripts/big.mjs': lines(150, 'top') + big } });
    makeIntent(a, 222, { files: { 'scripts/big.mjs': big + lines(150, 'bottom') } });
    expect(ship(a, ['221']).status).toBe(0);
    const originBefore = git(origin, 'rev-parse', 'main');
    const r = ship(a, ['222']);
    expect(r.status, out(r)).toBe(1);
    expect(r.stdout).toMatch(/STOPPED\s+verify\s+the size budget fails on main AFTER the merge/);
    expect(r.stdout).toMatch(/scripts\/big\.mjs has 600 lines, over 500, and is not in scripts\/size-baseline\.json/);
    expect(git(origin, 'rev-parse', 'main')).toBe(originBefore);
    expect(read(a, 'intents', '222-t222', 'metadata.yml')).toContain('status: in-review'); // no bookkeeping
    expect(git(a, 'log', '--format=%s', '-3', 'main')).not.toContain('§222: merged');
  });

  it('the bookkeeping commit holds exactly metadata.yml, the lowered cap and the lowered baseline (AC7)', () => {
    reset(a);
    const large = read(a, 'scripts', 'large.mjs');
    const rows = large.split('\n');
    const baseline = `${JSON.stringify({ 'scripts/large.mjs': 515 }, null, 2)}\n`;
    // each branch drops five lines in a different place and lowers the ceiling to 515: a clean merge, 510 lines, ceiling 515
    makeIntent(a, 231, { files: { 'scripts/large.mjs': rows.slice(5).join('\n'), 'scripts/size-baseline.json': baseline } });
    makeIntent(a, 232, { files: { 'scripts/large.mjs': rows.slice(0, -6).join('\n') + '\n', 'scripts/size-baseline.json': baseline } });
    const first = ship(a, ['231'], { verify: verifyLint(17) });
    expect(first.status, out(first)).toBe(0);
    const second = ship(a, ['232'], { verify: verifyLint(15) });
    expect(second.status, out(second)).toBe(0);
    expect(second.stdout).toMatch(/lint cap 17 -> 15/);
    expect(second.stdout).toMatch(/size-baseline scripts\/large\.mjs 515 -> 510/);
    const book = git(a, 'log', '-1', '--format=%h', '--grep=^§232: merged', 'main');
    expect(git(a, 'show', '--name-only', '--format=', book).split('\n').sort()).toEqual(['intents/232-t232/metadata.yml', 'package.json', 'scripts/size-baseline.json']);
    expect(read(a, 'package.json')).toBe(PKG(15));
    expect(JSON.parse(read(a, 'scripts', 'size-baseline.json'))).toEqual({ 'scripts/large.mjs': 510 });
    expect(git(a, 'status', '--porcelain')).toBe('');
  });

  it('check:intent fails a branch that raises the lint cap, so delivery stops at the preconditions (B18)', () => {
    reset(a);
    makeIntent(a, 251, { files: { 'package.json': PKG(19) } });
    const before = stateOf(a);
    const r = ship(a, ['251']);
    expect(r.status, out(r)).toBe(1);
    expect(r.stdout).toMatch(/STOPPED\s+preconditions\s+check-intent/);
    expect(r.stdout).toMatch(/never raise it/);
    expect(stateOf(a)).toEqual(before);
  });

  it('never raises the cap and leaves it alone when the verify output cannot be read (B8)', () => {
    reset(a);
    makeIntent(a, 241);
    const r = ship(a, ['241']); // the plain seam prints nothing: unreadable
    expect(r.status, out(r)).toBe(0);
    expect(r.stdout).toMatch(/lint cap \d+ left alone: the verify output could not be read/);
    makeIntent(a, 242);
    const high = ship(a, ['242'], { verify: verifyLint(40) });
    expect(high.status, out(high)).toBe(0);
    expect(high.stdout).not.toMatch(/lint cap \d+ ->/);
    expect(JSON.parse(read(a, 'package.json')).scripts.lint).toMatch(/--max-warnings 1[57]$/);
  });

  it('a conflict on the cap AND another file aborts: the cap alone would resolve, the pair never does (B5, B6)', () => {
    reset(a);
    if (read(a, 'package.json') !== PKG(17)) commitOn(a, 'package.json', PKG(17), 'the cap back at 17', true);
    commitOn(a, 'docs/x236.md', 'base\n', '§903: base', true);
    makeIntent(a, 236, { files: { 'package.json': PKG(15), 'docs/x236.md': 'branch\n' } });
    commitOn(a, 'package.json', PKG(16), '§904: main lowers the cap', true);
    commitOn(a, 'docs/x236.md', 'main\n', '§904: main edits x236', true);
    const before = stateOf(a);
    const r = ship(a, ['236']);
    expect(r.status, out(r)).toBe(1);
    expect(r.stdout).toMatch(/STOPPED\s+merge/);
    expect(r.stdout).toContain('package.json');
    expect(r.stdout).toContain('docs/x236.md');
    expect(stateOf(a)).toEqual(before);
    expect(existsSync(join(a, '.git', 'MERGE_HEAD'))).toBe(false);
    expect(git(a, 'status', '--porcelain')).toBe('');
    git(a, 'worktree', 'remove', '--force', wtPath(236));
  });

  it('a review.md with no sampled: line is nothing to change, not a stop (F10)', () => {
    reset(a);
    const w = makeIntent(a, 241);
    const file = join(w.path, 'intents', '241-t241', 'review.md');
    writeFileSync(file, readFileSync(file, 'utf8').replace('sampled: no\n', ''));
    git(w.path, 'commit', '-q', '-am', '§241: review without sampled');
    const r = ship(a, ['241']);
    expect(r.status, out(r)).toBe(0);
    expect(r.stdout).not.toMatch(/sampled:/);
    expect(read(a, 'intents', '241-t241', 'review.md')).not.toContain('sampled:');
  });
});

describe('npm run deliver: sampling in delivery order (B9)', { timeout: 120_000 }, () => {
  it('the third auto delivery on main is sampled whichever computer delivers it, and the fourth is not (AC8)', () => {
    reset(a);
    reset(b);
    makeIntent(b, 301, { sampling: true });
    makeIntent(b, 302, { sampling: true });
    expect(ship(b, ['301']).status).toBe(0);
    expect(ship(b, ['302']).status).toBe(0);
    makeIntent(a, 303, { sampling: true });
    makeIntent(a, 304, { sampling: true });
    const third = ship(a, ['303']);
    expect(third.status, out(third)).toBe(0);
    expect(third.stdout).toMatch(/sampled: no -> yes \(nth approved auto change = 3, counted on main at delivery\)/);
    expect(read(a, 'intents', '303-t303', 'review.md')).toContain('sampled: yes');
    const book = git(a, 'log', '-1', '--format=%h', '--grep=^§303: merged', 'main');
    expect(git(a, 'show', '--name-only', '--format=', book)).toContain('intents/303-t303/review.md');
    const fourth = ship(a, ['304']);
    expect(fourth.status, out(fourth)).toBe(0);
    expect(fourth.stdout).not.toMatch(/sampled:/);
    expect(read(a, 'intents', '304-t304', 'review.md')).toContain('sampled: no');
  });
});

describe('sdlc:scan --sample-due counts the reviews on origin/main as last fetched (B10)', { timeout: 120_000 }, () => {
  const scan = (clone, ...args) => spawnSync(process.execPath, [join(here, 'sdlc-scan.mjs'), '--sample-due', 'auto', ...args], { cwd: inside(clone), env: GIT_ENV, encoding: 'utf8' });
  const nthOf = (r) => Number(/nth approved auto change = (\d+)/.exec(r.stdout)?.[1]);

  it('a fetched, unmerged delivery from the other computer counts: two auto reviews raise the nth by two (M21)', () => {
    reset(a);
    reset(b);
    const before = scan(a, '--exclude', '999');
    expect(before.status, out(before)).toBe(0);
    expect(before.stdout).toContain('(counted with origin/main as last fetched)');
    makeIntent(b, 601, { sampling: true });
    makeIntent(b, 602, { sampling: true });
    expect(ship(b, ['601']).status).toBe(0);
    expect(ship(b, ['602']).status).toBe(0);
    git(a, 'fetch', '-q', 'origin'); // fetched, not merged: a's main lacks both reviews
    expect(existsSync(join(a, 'intents', '601-t601'))).toBe(false);
    const after = scan(a, '--exclude', '999');
    expect(after.status, out(after)).toBe(0);
    expect(nthOf(after)).toBe(nthOf(before) + 2);
    expect(after.stdout).toContain(`sampled: ${nthOf(after) % 3 === 0 ? 'yes' : 'no'}`);
  });
});

describe('npm run deliver: pushing (B11, B12)', { timeout: 120_000 }, () => {
  const marker = () => join(sandbox, 'race-marker');
  const raceEnv = (keep = false) => ({ RACE_MARKER: marker(), RACE_CLONE: b, RACE_SANDBOX: sandbox, RACE_KEEP: keep ? '1' : '0' });

  it('a lost push race merges origin/main, re-checks and pushes again without rewriting anything (AC2b)', () => {
    reset(a);
    reset(b);
    makeIntent(a, 401);
    const earlier = git(origin, 'rev-parse', 'main');
    writeFileSync(marker(), '');
    const r = ship(a, ['401', '--trailer', TRAILER], { verify: verifyLint(17), env: raceEnv() });
    rmSync(marker(), { force: true });
    expect(r.status, out(r)).toBe(0);
    expect(r.stdout).toMatch(/done\s+push\s+pushed origin\/main [0-9a-f]{7}\.\.[0-9a-f]{7} \(after merging origin\/main 1x\)/);
    expect(isAncestor(a, earlier, 'main')).toBe(true);
    const subjects = git(origin, 'log', '--format=%s', 'main');
    expect(subjects).toMatch(/Merge origin\/main into main \(§401 delivery, \d{4}-\d\d-\d\dT\d\d:\d\dZ\)/);
    expect(subjects).toContain('a commit from the other computer');
    expect(git(origin, 'rev-parse', 'main')).toBe(git(a, 'rev-parse', 'main'));
    expect(git(a, 'log', '-1', '--merges', '--format=%B', '--grep=^Merge origin/main into main', 'main')).toContain(TRAILER);
    expect(git(a, 'log', '--format=%s', 'main', '--grep=^§401: merged').split('\n')).toHaveLength(1);
  });

  it('three lost races stop at push, and a re-run resumes and pushes (B11)', () => {
    reset(a);
    reset(b);
    makeIntent(a, 411);
    writeFileSync(marker(), '');
    const r = ship(a, ['411'], { verify: verifyLint(17), env: raceEnv(true) });
    rmSync(marker(), { force: true });
    expect(r.status, out(r)).toBe(1);
    expect(r.stdout).toMatch(/STOPPED\s+push\s+lost the push race 3 times/);
    expect(git(origin, 'log', '--format=%s', 'main')).not.toContain('Merge §411:');
    expect(git(a, 'log', '--format=%s', 'main', '--grep=^Merge origin/main into main (§411').split('\n')).toHaveLength(2); // pushes 1 and 2 merge; the third stops
    const again = ship(a, ['411'], { verify: verifyLint(17) });
    expect(again.status, out(again)).toBe(0);
    expect(again.stdout).toMatch(/note\s+sync\s+main holds this delivery's own unpushed merge/);
    expect(again.stdout).toMatch(/skipped\s+bookkeeping/);
    expect(git(origin, 'rev-parse', 'main')).toBe(git(a, 'rev-parse', 'main'));
    expect(git(a, 'log', '--format=%s', 'main', '--grep=^§411: merged').split('\n')).toHaveLength(1);
  });

  it('a conflict while merging origin/main is aborted and stopped with the paths, never resolved by guess (B11)', () => {
    reset(a);
    reset(b);
    makeIntent(a, 421, { files: { 'docs/race.md': 'a\n' } });
    // b pushes the same file while a verifies
    writeFileSync(
      join(sandbox, 'race-conflict.mjs'),
      `import { execFileSync } from 'node:child_process';
import { writeFileSync, mkdirSync } from 'node:fs';
import { join, resolve, sep } from 'node:path';
const clone = process.env.RACE_CLONE;
if (!resolve(clone).startsWith(resolve(process.env.RACE_SANDBOX) + sep)) throw new Error('outside');
const g = (...args) => execFileSync('git', args, { cwd: clone, stdio: 'pipe' });
g('fetch', '-q', 'origin'); g('merge', '-q', '--ff-only', 'origin/main');
mkdirSync(join(clone, 'docs'), { recursive: true });
writeFileSync(join(clone, 'docs', 'race.md'), 'b\\n');
g('add', '.'); g('commit', '-q', '-m', '§999: b edits race.md'); g('push', '-q', 'origin', 'main');
`,
    );
    const r = ship(a, ['421'], { verify: `node "${join(sandbox, 'race-conflict.mjs').replace(/\\/g, '/')}"`, env: raceEnv() });
    expect(r.status, out(r)).toBe(1);
    expect(r.stdout).toMatch(/STOPPED\s+push\s+merging origin\/main into main conflicts in docs\/race\.md/);
    expect(r.stdout).toContain('npm run deliver -- 421');
    expect(existsSync(join(a, '.git', 'MERGE_HEAD'))).toBe(false);
  });

  it('a race whose pushed commit changes package-lock.json and a red re-verify stop at verify with the npm ci line (G1 a, B11)', () => {
    reset(a);
    reset(b);
    makeIntent(a, 461);
    const red = join(sandbox, 'red-461');
    rmSync(red, { force: true });
    writeFileSync(marker(), '');
    const r = ship(a, ['461'], { verify: verifyLint(17), env: { ...raceEnv(), RACE_FILE: 'package-lock.json', RACE_TEXT: '{"raced": 1}\n', RACE_RED: red } });
    rmSync(marker(), { force: true });
    rmSync(red, { force: true });
    expect(r.status, out(r)).toBe(1);
    expect(r.stdout).toMatch(/STOPPED\s+verify\s+.*failed on main AFTER the merge/);
    expect(r.stdout).toContain('package-lock.json changed on the other computer: run `npm ci`, then re-run');
  });

  it('a race that lowers the cap elsewhere is re-checked: the merge keeps the higher cap, then a re-check commit lowers it (B8, B11)', () => {
    reset(a);
    reset(b);
    if (read(a, 'package.json') !== PKG(17)) commitOn(a, 'package.json', PKG(17), 'the cap back at 17', true);
    reset(b);
    makeIntent(a, 441);
    writeFileSync(marker(), '');
    const r = ship(a, ['441'], { verify: verifyLint(15), env: { ...raceEnv(), RACE_FILE: 'package.json', RACE_TEXT: PKG(16) } });
    rmSync(marker(), { force: true });
    expect(r.status, out(r)).toBe(0);
    const recheck = git(a, 'log', '-1', '--format=%h', '--grep=^§441: shared counts re-checked', 'main');
    expect(recheck).not.toBe('');
    expect(git(a, 'show', '--name-only', '--format=', recheck)).toBe('package.json');
    expect(read(a, 'package.json')).toBe(PKG(15));
    expect(git(origin, 'rev-parse', 'main')).toBe(git(a, 'rev-parse', 'main'));
  });

  it('a resumed push re-checks first: a red re-check stops at verify and a re-run that is still red pushes nothing (F1, B7, B11)', () => {
    reset(a);
    reset(b);
    makeIntent(a, 451);
    const red = join(sandbox, 'red-451');
    rmSync(red, { force: true });
    writeFileSync(marker(), '');
    const first = ship(a, ['451'], { verify: verifyLint(17), env: { ...raceEnv(), RACE_RED: red } });
    rmSync(marker(), { force: true });
    expect(first.status, out(first)).toBe(1);
    expect(first.stdout).toMatch(/STOPPED\s+verify/);
    expect(first.stdout).not.toContain(LOCK_LINE); // R2: the other computer did not change the lock
    const originAfterRace = git(origin, 'rev-parse', 'main');
    expect(git(a, 'log', '--format=%s', 'main', '--grep=^§451: merged').split('\n')).toHaveLength(1); // bookkept, not pushed
    const again = ship(a, ['451'], { verify: verifyLint(17), env: { RACE_RED: red } });
    expect(again.status, out(again)).toBe(1);
    expect(again.stdout).toMatch(/skipped\s+bookkeeping/);
    expect(again.stdout).toMatch(/STOPPED\s+verify/);
    expect(again.stdout).not.toMatch(/done\s+push/);
    expect(again.stdout).not.toContain(LOCK_LINE); // R2
    expect(git(origin, 'rev-parse', 'main')).toBe(originAfterRace);
    rmSync(red, { force: true });
    const green = ship(a, ['451'], { verify: verifyLint(17) }); // green again: the re-check passes and it pushes
    expect(green.status, out(green)).toBe(0);
    expect(green.stdout).toMatch(/re-checked before the resumed push/);
    expect(git(origin, 'rev-parse', 'main')).toBe(git(a, 'rev-parse', 'main'));
  });

  it('a resumed push that is still red names the npm ci line when the other computer changed package-lock.json after the bookkeeping (R1, F13)', () => {
    reset(a);
    reset(b);
    makeIntent(a, 471);
    const red = join(sandbox, 'red-471');
    rmSync(red, { force: true });
    writeFileSync(marker(), '');
    const first = ship(a, ['471'], { verify: verifyLint(17), env: { ...raceEnv(), RACE_FILE: 'package-lock.json', RACE_TEXT: '{"raced": 2}\n', RACE_RED: red } });
    rmSync(marker(), { force: true });
    expect(first.status, out(first)).toBe(1);
    expect(first.stdout).toContain(LOCK_LINE);
    const originAfterRace = git(origin, 'rev-parse', 'main');
    const again = ship(a, ['471'], { verify: verifyLint(17), env: { RACE_RED: red } });
    expect(again.status, out(again)).toBe(1);
    expect(again.stdout).toMatch(/skipped\s+bookkeeping/);
    expect(again.stdout).toMatch(/STOPPED\s+verify/);
    expect(again.stdout).toContain(LOCK_LINE); // the resumed lock base is the bookkeeping commit: the raced lock is after it
    expect(git(origin, 'rev-parse', 'main')).toBe(originAfterRace);
    rmSync(red, { force: true });
    const green = ship(a, ['471'], { verify: verifyLint(17) });
    expect(green.status, out(green)).toBe(0);
  });

  it('a resumed red re-check does not blame the other computer for the intent\'s own package-lock.json change (F13)', () => {
    reset(a);
    reset(b);
    makeIntent(a, 481, { files: { 'package-lock.json': '{"own": 1}\n' } });
    const red = join(sandbox, 'red-481');
    rmSync(red, { force: true });
    writeFileSync(marker(), '');
    const first = ship(a, ['481'], { verify: verifyLint(17), env: { ...raceEnv(), RACE_RED: red } });
    rmSync(marker(), { force: true });
    expect(first.status, out(first)).toBe(1);
    const again = ship(a, ['481'], { verify: verifyLint(17), env: { RACE_RED: red } });
    expect(again.status, out(again)).toBe(1);
    expect(again.stdout).toMatch(/STOPPED\s+verify/);
    expect(again.stdout).not.toContain(LOCK_LINE);
    rmSync(red, { force: true });
    expect(ship(a, ['481'], { verify: verifyLint(17) }).status).toBe(0);
  });

  it('--dry-run fetches nothing and says how stale origin/main is, +A/-B (AC9)', () => {
    reset(a);
    reset(b);
    makeIntent(a, 431);
    commitOn(b, 'from-b-3.txt', 'b\n', 'b moves main', true);
    const tracking = git(a, 'rev-parse', 'origin/main');
    const r = ship(a, ['431', '--dry-run']);
    expect(r.status, out(r)).toBe(0);
    expect(r.stdout).toMatch(/does not fetch; origin\/main as last fetched .+ ago: main is \+0\/-0/);
    expect(git(a, 'rev-parse', 'origin/main')).toBe(tracking);
    git(a, 'fetch', '-q', 'origin');
    const stale = ship(a, ['431', '--dry-run']);
    expect(stale.stdout).toMatch(/main is \+0\/-1; would fast-forward main to origin\/main; would merge as reviewed, -1 behind/);
  });
});

describe('npm run sessions with origin/main moving (B13 to B15)', { timeout: 60_000 }, () => {
  const sessions = (clone, ...args) => spawnSync(process.execPath, [join(here, 'sessions.mjs'), ...args], { cwd: inside(clone), env: GIT_ENV, encoding: 'utf8' });

  it('fetches by default (§112; --no-fetch skips it), then shows the moved line with who delivered; --json keeps the array', () => {
    reset(a);
    reset(b);
    makeIntent(b, 501);
    expect(ship(b, ['501']).status).toBe(0); // b delivers
    const tracking = git(a, 'rev-parse', 'origin/main');
    const quiet = sessions(a, '--no-fetch');
    expect(quiet.status, out(quiet)).toBe(0);
    expect(git(a, 'rev-parse', 'origin/main')).toBe(tracking); // --no-fetch: no network
    expect(quiet.stdout).not.toContain('origin/main moved');
    const fetched = sessions(a);
    expect(fetched.status, out(fetched)).toBe(0);
    expect(git(a, 'rev-parse', 'origin/main')).not.toBe(tracking);
    expect(fetched.stdout).toMatch(/^origin\/main moved: \+\d+ \(§501 delivered by tester@new-lenovo\), fetched .+ ago — npm run deliver brings main up to date, or git merge --ff-only origin\/main/);
    const json = JSON.parse(sessions(a, '--json', '--no-fetch').stdout);
    expect(Array.isArray(json)).toBe(true);
    expect(json.filter((r) => r.originMain)).toHaveLength(1);
    expect(json.find((r) => r.originMain).branch).toBe('main');
  });

  it('counts a branch behind against origin/main and splits reviewed from unreviewed', () => {
    reset(a);
    reset(b);
    const w = makeIntent(a, 511); // reviewed (committed review.md, escalate)
    git(a, 'push', '-q', 'origin', w.branch); // as spawn does: the queue lists an intent from main or origin
    commitOn(b, 'from-b-sessions.txt', 'b\n', 'b moves main', true);
    const r = sessions(a); // sessions fetches by itself: the behind base must be taken after that fetch (F11)
    expect(r.stdout).toMatch(/§511\s+feat\/511-t511.*\+\d+\/-1\s/);
    // §126: behind origin/main only, so there is nothing to update from yet (the moved line covers it).
    expect(r.stdout).not.toContain('Behind main');
    git(a, 'merge', '-q', '--ff-only', 'origin/main');
    const updated = sessions(a, '--no-fetch');
    expect(updated.stdout).toMatch(/Behind main, reviewed \(update <id>: keeps the review; deliver also merges it as is\): .*§511 \(-1\)/);
    expect(updated.stdout).not.toMatch(/git rebase|rebase before review/);
  });
});

describe('the sources never force a push (B11)', () => {
  it('has no --force, --force-with-lease or + refspec in deliver.mjs or main-sync.mjs', () => {
    for (const f of ['deliver.mjs', 'main-sync.mjs']) {
      const text = readFileSync(join(here, f), 'utf8');
      expect(text, f).not.toMatch(/--force|force-with-lease|--mirror|'\+/);
      expect(text, f).not.toMatch(/\[\s*'push'/); // a push argument list is only ever PUSH_ARGS
    }
  });
});
