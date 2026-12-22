// End-to-end tests for `npm run claim` (§111): real git, a bare origin and two
// clones in the OS temp dir. No network and no real repository or e-mail.
import { execFileSync, spawnSync } from 'node:child_process';
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, isAbsolute, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it } from 'vitest';
import { hashEmail } from './maintainers-lib.mjs';

const CLAIM = join(dirname(fileURLToPath(import.meta.url)), 'claim.mjs');
const S = '\u00a7';
const GIT_ENV = {
  ...Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^GIT_/i.test(k))),
  GIT_AUTHOR_NAME: 't',
  GIT_AUTHOR_EMAIL: 't@example.com',
  GIT_COMMITTER_NAME: 't',
  GIT_COMMITTER_EMAIL: 't@example.com',
};
// Safety (§112's incident): every git or CLI call throws unless its cwd resolves
// under the OS temp dir, so an undefined cwd can never touch this repository or its origin.
const tmpRoot = realpathSync(tmpdir());
const sandboxed = (cwd) => {
  const real = typeof cwd === 'string' && cwd ? realpathSync(cwd) : null;
  const rel = real && relative(tmpRoot, real);
  if (!real || rel === '' || rel.startsWith('..') || isAbsolute(rel)) throw new Error(`test cwd ${String(cwd)} is not under ${tmpRoot}`);
  return cwd;
};
const git = (cwd, ...args) => execFileSync('git', args, { cwd: sandboxed(cwd), env: GIT_ENV, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
const claim = (cwd, ...args) => {
  const r = spawnSync(process.execPath, [CLAIM, ...args], { cwd: sandboxed(cwd), env: GIT_ENV, encoding: 'utf8' });
  return { status: r.status, out: r.stdout, err: r.stderr, all: `${r.stdout}\n${r.stderr}` };
};
const put = (cwd, path, text) => {
  mkdirSync(dirname(join(cwd, path)), { recursive: true });
  writeFileSync(join(cwd, path), text);
};
const metaText = (id, slug, holder, extra = '') =>
  `id: ${id}\nslug: ${slug}\nholder: ${holder}\ntype: feature\nstatus: draft\ntitle: T\nintent_accepted:\nspec_accepted:\nplan_approved:\nlive_checked:\n${extra}`;
const draft = (cwd, id, slug, holder, extra = '') => {
  put(cwd, `intents/${id}-${slug}/intent.md`, `# ${S}${id} \u2014 Title\n\nSee ${S}${id}.\n`);
  put(cwd, `intents/${id}-${slug}/metadata.yml`, metaText(id, slug, holder, extra));
};
const commitAll = (cwd, msg) => {
  git(cwd, 'add', '.');
  git(cwd, 'commit', '-q', '-m', msg);
};
const onOrigin = (box, path) => {
  try {
    return git(box.bare, 'show', `main:${path}`);
  } catch {
    return null;
  }
};
const originFolders = (box) => git(box.bare, 'ls-tree', '--name-only', 'main:intents').split(/\r?\n/);
const isAncestor = (cwd, a, b) => spawnSync('git', ['merge-base', '--is-ancestor', a, b], { cwd: sandboxed(cwd), env: GIT_ENV }).status === 0;

const boxes = [];
/** A bare origin with one commit, and clones A (old-lenovo) and B (new-lenovo) of the same person. */
function makeBox() {
  const root = mkdtempSync(join(tmpdir(), 'h111-claim-'));
  boxes.push(root);
  const bare = join(root, 'origin.git');
  git(root, 'init', '-q', '--bare', '-b', 'main', bare);
  git(bare, 'config', 'core.logAllRefUpdates', 'true');
  const seed = join(root, 'seed');
  git(root, 'init', '-q', '-b', 'main', seed);
  git(seed, 'config', 'core.autocrlf', 'false');
  put(seed, 'maintainers.yml', `maintainers:\n  - eric  ${hashEmail('person@example.com')}  old-lenovo,new-lenovo\n`);
  put(seed, 'README.md', 'probe\n');
  put(seed, 'plan-history.md', 'old \u00a73\n');
  put(seed, 'intents/1-seed/metadata.yml', metaText(1, 'seed', 'eric@old-lenovo').replace('draft', 'accepted'));
  commitAll(seed, 'init');
  git(seed, 'remote', 'add', 'origin', bare);
  git(seed, 'push', '-q', 'origin', 'main');
  const clone = (name, computer) => {
    const dir = join(root, name);
    git(root, 'clone', '-q', '-c', 'core.autocrlf=false', bare, dir);
    for (const [k, v] of [['core.autocrlf', 'false'], ['user.email', 'person@example.com'], ['user.name', 't'], ['heraklios.computer', computer]]) git(dir, 'config', k, v);
    return dir;
  };
  return { root, bare, A: clone('A', 'old-lenovo'), B: clone('B', 'new-lenovo') };
}
afterEach(() => {
  while (boxes.length) rmSync(boxes.pop(), { recursive: true, force: true });
});
const hook = (dir, name, body) => {
  const p = join(dir, 'hooks', name);
  mkdirSync(dirname(p), { recursive: true });
  writeFileSync(p, `#!/bin/sh\n${body}\n`);
  chmodSync(p, 0o755);
};
const sh = (p) => p.replace(/\\/g, '/');

describe('npm run claim', { timeout: 60_000 }, () => {
  it('commits the untracked draft alone with the B5 message and pushes it', () => {
    const b = makeBox();
    draft(b.A, 7, 'a', 'eric@old-lenovo');
    put(b.A, 'untracked-other.txt', 'not mine\n');
    const r = claim(b.A, '7');
    expect(r.status, r.all).toBe(0);
    expect(r.out.startsWith(`committed intents/7-a`) || r.out.includes(`${S}7 claimed`)).toBe(true);
    expect(r.out).toContain(`${S}7 claimed on origin/main`);
    expect(git(b.A, 'log', '-1', '--format=%s', 'main')).toMatch(/^\u00a77: intent drafted \(by \/intent; claimed by eric@old-lenovo \d{4}-\d{2}-\d{2}T\d{2}:\d{2}Z\)$/);
    expect(git(b.A, 'show', '--name-only', '--format=', 'main').split('\n').sort()).toEqual(['intents/7-a/intent.md', 'intents/7-a/metadata.yml']);
    expect(onOrigin(b, 'intents/7-a/metadata.yml')).toContain('id: 7');
    expect(existsSync(join(b.A, 'untracked-other.txt'))).toBe(true);
    expect(git(b.A, 'status', '--porcelain', '--', 'intents')).toBe('');
  });

  it('race: B is rejected, renumbers to the next id, and no push is forced', () => {
    const b = makeBox();
    draft(b.A, 7, 'a', 'eric@old-lenovo');
    expect(claim(b.A, '7', '--commit-only').status).toBe(0);
    draft(b.B, 7, 'b', 'eric@new-lenovo');
    // B's pre-push hook, once: A pushes its claim first, so B's push is rejected.
    const marker = sh(join(b.root, 'fired'));
    hook(join(b.B, '.git'), 'pre-push', `[ -e "${marker}" ] && exit 0\ntouch "${marker}"\nunset GIT_DIR GIT_WORK_TREE GIT_INDEX_FILE\ngit -C "${sh(b.A)}" push -q origin main`);
    const r = claim(b.B, '7');
    expect(r.status, r.all).toBe(0);
    expect(r.out).toContain('push rejected (non-fast-forward), try 2 of 3');
    expect(r.out).toContain(`renumbered ${S}7 \u2192 ${S}8 (${S}7 was claimed from eric@old-lenovo first)`);
    expect(r.out).toContain(`${S}8 claimed on origin/main`);
    expect(originFolders(b)).toEqual(expect.arrayContaining(['7-a', '8-b']));
    expect(originFolders(b)).not.toContain('7-b');
    expect(onOrigin(b, 'intents/8-b/intent.md')).toMatch(/^# \u00a78 /);
    expect(onOrigin(b, 'intents/8-b/metadata.yml')).toContain('id: 8');
    expect(onOrigin(b, 'intents/7-a/metadata.yml')).toContain('slug: a');
    expect(git(b.B, 'log', '-1', '--format=%s', 'main')).toContain(`${S}8: intent drafted`);
    expect(git(b.B, 'status', '--porcelain', '--', 'intents')).toBe('');
    // no forced update: every reflog step of origin/main moved forward
    const tips = git(b.bare, 'log', '-g', '--format=%H', 'main').split('\n').reverse();
    expect(tips.length).toBeGreaterThanOrEqual(3);
    for (let i = 1; i < tips.length; i += 1) expect(isAncestor(b.bare, tips[i - 1], tips[i])).toBe(true);
  });

  it('renumbers from the fetch alone when the id was already claimed (no push attempt)', () => {
    const b = makeBox();
    draft(b.A, 7, 'a', 'eric@old-lenovo');
    expect(claim(b.A, '7').status).toBe(0);
    draft(b.B, 7, 'b', 'eric@new-lenovo');
    const r = claim(b.B, '7');
    expect(r.status, r.all).toBe(0);
    expect(r.out).not.toContain('push rejected');
    expect(r.out).toContain(`renumbered ${S}7 \u2192 ${S}8`);
    expect(originFolders(b)).toEqual(expect.arrayContaining(['7-a', '8-b']));
  });

  it('stops after 3 rejected tries with the draft committed locally', () => {
    const b = makeBox();
    draft(b.B, 7, 'b', 'eric@new-lenovo');
    hook(join(b.B, '.git'), 'pre-push', `cd "${sh(b.A)}"\nunset GIT_DIR GIT_WORK_TREE GIT_INDEX_FILE\nmkdir -p intents/1-seed\necho x > intents/1-seed/n$$.md\ngit add .\ngit commit -q -m "\u00a71: note"\ngit push -q origin main`);
    const r = claim(b.B, '7');
    expect(r.status).toBe(1);
    expect(r.out.match(/push rejected/g)).toHaveLength(3);
    expect(r.out).toContain('try 3 of 3');
    expect(r.out).toContain('no tries left');
    expect(r.out).not.toContain('try 4 of 3');
    expect(r.err).toContain('npm run claim -- 7');
    expect(git(b.B, 'log', '--format=%s', 'main')).toContain(`${S}7: intent drafted`);
    expect(originFolders(b)).not.toContain('7-b');
  });

  it('a rejection that is not a race stops: nothing renumbered or rewritten', () => {
    const b = makeBox();
    draft(b.B, 7, 'b', 'eric@new-lenovo');
    hook(b.bare, 'pre-receive', 'echo "declined by test" >&2\nexit 1');
    expect(claim(b.B, '7', '--commit-only').status).toBe(0);
    const before = git(b.B, 'rev-parse', 'main');
    const r = claim(b.B, '7');
    expect(r.status).toBe(1);
    expect(r.err).toContain('declined by test');
    expect(r.err).toContain('This rejection renumbered or rewrote nothing');
    expect(r.err).toContain('npm run claim -- 7');
    expect(git(b.B, 'rev-parse', 'main')).toBe(before);
    expect(existsSync(join(b.B, 'intents', '7-b'))).toBe(true);
  });

  it('refuses an unpushed commit outside intents/, naming it, before any push', () => {
    const b = makeBox();
    put(b.A, 'docs/x.md', 'x\n');
    commitAll(b.A, 'docs change');
    draft(b.A, 7, 'a', 'eric@old-lenovo');
    const mainBefore = git(b.A, 'rev-parse', 'main');
    const originBefore = git(b.bare, 'rev-parse', 'main');
    const r = claim(b.A, '7');
    expect(r.status).toBe(1);
    expect(r.err).toContain('docs change');
    expect(r.err).toContain('docs/x.md');
    expect(git(b.bare, 'rev-parse', 'main')).toBe(originBefore);
    expect(git(b.A, 'rev-parse', 'main')).not.toBe(originBefore);
    expect(git(b.A, 'log', '-2', '--format=%s', 'main')).toContain('docs change');
    void mainBefore;
  });

  it('rebases local records onto a moved origin and pushes; a branch made before still merges', () => {
    const b = makeBox();
    put(b.A, 'intents/1-seed/note.md', 'from A\n');
    commitAll(b.A, `${S}1: record on A`);
    git(b.A, 'push', '-q', 'origin', 'main');
    const originTip = git(b.bare, 'rev-parse', 'main');
    put(b.B, 'intents/1-seed/other.md', 'from B\n');
    commitAll(b.B, `${S}1: record on B`);
    git(b.B, 'branch', 'feat/50-z');
    draft(b.B, 7, 'b', 'eric@new-lenovo');
    const r = claim(b.B, '7');
    expect(r.status, r.all).toBe(0);
    expect(isAncestor(b.bare, originTip, git(b.bare, 'rev-parse', 'main'))).toBe(true);
    expect(r.out).toContain(`${S}1: record on B`);
    git(b.B, 'checkout', '-q', 'feat/50-z');
    put(b.B, 'intents/1-seed/branch.md', 'branch\n');
    commitAll(b.B, 'on the branch');
    git(b.B, 'checkout', '-q', 'main');
    git(b.B, 'merge', '--no-ff', '-q', '-m', 'merge branch', 'feat/50-z');
    expect(existsSync(join(b.B, 'intents/1-seed/branch.md'))).toBe(true);
  });

  it('refuses outside the main checkout, off main, or with a modified tracked file', () => {
    const b = makeBox();
    draft(b.A, 7, 'a', 'eric@old-lenovo');
    const wt = join(b.root, 'wt');
    git(b.A, 'worktree', 'add', '-q', '-b', 'side', wt);
    const inWt = claim(wt, '7');
    expect(inWt.status).toBe(1);
    expect(inWt.err).toContain('main checkout');
    git(b.A, 'worktree', 'remove', '--force', wt);
    git(b.A, 'checkout', '-q', '-b', 'other');
    expect(claim(b.A, '7').err).toContain('not main');
    git(b.A, 'checkout', '-q', 'main');
    writeFileSync(join(b.A, 'README.md'), 'changed\n');
    expect(claim(b.A, '7').err).toContain('uncommitted');
    expect(git(b.A, 'log', '--format=%s', '-1')).toBe('init');
    expect(git(b.A, 'status', '--porcelain', '--', 'intents/7-a')).toContain('??');
  });

  it('refuses a draft that carries a gate', () => {
    const b = makeBox();
    draft(b.A, 7, 'a', 'eric@old-lenovo');
    put(b.A, 'intents/7-a/metadata.yml', metaText(7, 'a', 'eric@old-lenovo').replace('intent_accepted:', 'intent_accepted: 2026-12-19'));
    const before = git(b.bare, 'rev-parse', 'main');
    const r = claim(b.A, '7');
    expect(r.status).toBe(1);
    expect(r.err).toContain('intent_accepted');
    expect(git(b.bare, 'rev-parse', 'main')).toBe(before);
  });

  it('with no origin it commits, pushes nothing and says the id is unclaimed; --commit-only the same with an origin; a later claim renumbers', () => {
    const b = makeBox();
    draft(b.B, 7, 'b', 'eric@new-lenovo');
    const first = claim(b.B, '7', '--commit-only');
    expect(first.status).toBe(0);
    expect(first.out).toContain(`${S}7 is unclaimed: the other computer may take the same id. Claim it with npm run claim -- 7 before you start its spec or plan.`);
    expect(originFolders(b)).not.toContain('7-b');
    // the other computer took the id meanwhile
    draft(b.A, 7, 'a', 'eric@old-lenovo');
    expect(claim(b.A, '7').status).toBe(0);
    const later = claim(b.B, '7');
    expect(later.status, later.all).toBe(0);
    expect(later.out).toContain(`renumbered ${S}7 \u2192 ${S}8`);
    expect(originFolders(b)).toEqual(expect.arrayContaining(['7-a', '8-b']));
    // no origin at all
    const c = makeBox();
    git(c.B, 'remote', 'remove', 'origin');
    draft(c.B, 9, 'z', 'eric@new-lenovo');
    const none = claim(c.B, '9');
    expect(none.status).toBe(0);
    expect(none.out).toContain(`${S}9 is unclaimed`);
    expect(git(c.B, 'log', '-1', '--format=%s', 'main')).toContain(`${S}9: intent drafted`);
  });

  it('an id already on origin is never renumbered: a hold record is pushed, and --status says claimed', () => {
    const b = makeBox();
    draft(b.A, 7, 'a', 'eric@old-lenovo');
    expect(claim(b.A, '7').status).toBe(0);
    git(b.B, 'pull', '-q', '--ff-only', 'origin', 'main');
    put(b.B, 'intents/7-a/metadata.yml', metaText(7, 'a', 'eric@new-lenovo'));
    commitAll(b.B, `${S}7: held by eric@new-lenovo`);
    const r = claim(b.B, '7');
    expect(r.status, r.all).toBe(0);
    expect(r.out).toContain(`${S}7: held by eric@new-lenovo`);
    expect(originFolders(b)).not.toContain('8-a');
    expect(onOrigin(b, 'intents/7-a/metadata.yml')).toContain('holder: eric@new-lenovo');
    expect(claim(b.B, '7', '--status').out.trim()).toBe('claimed (on origin/main as last fetched)');
    const again = claim(b.B, '7');
    expect(again.out).toContain('already claimed');
  });

  it('--status makes no network call and says unclaimed for a local-only folder', () => {
    const b = makeBox();
    draft(b.B, 7, 'b', 'eric@new-lenovo');
    expect(claim(b.B, '7', '--commit-only').status).toBe(0);
    git(b.B, 'remote', 'set-url', 'origin', join(b.root, 'missing.git'));
    const r = claim(b.B, '7', '--status');
    expect(r.status).toBe(0);
    expect(r.out.trim()).toBe('unclaimed');
    expect(readFileSync(join(b.B, 'intents/7-b/metadata.yml'), 'utf8')).toContain('id: 7');
  });

  it('--status says unclaimed when the other computer took the id under another slug (B12)', () => {
    const b = makeBox();
    draft(b.A, 7, 'a', 'eric@old-lenovo');
    expect(claim(b.A, '7').status).toBe(0);
    draft(b.B, 7, 'b', 'eric@new-lenovo');
    expect(claim(b.B, '7', '--commit-only').status).toBe(0);
    git(b.B, 'fetch', '-q', 'origin');
    expect(claim(b.B, '7', '--status').out.trim()).toBe('unclaimed');
  });

  it('a second renumber rewrites from the id it holds: 7 to 8 to 9 ends with folder, id and title at 9 (F10)', () => {
    const b = makeBox();
    draft(b.A, 7, 'a', 'eric@old-lenovo');
    expect(claim(b.A, '7').status).toBe(0);
    draft(b.A, 8, 'c', 'eric@old-lenovo');
    commitAll(b.A, `${S}8: intent drafted (by /intent; claimed by eric@old-lenovo 2026-12-20T10:00Z)`);
    draft(b.B, 7, 'b', 'eric@new-lenovo');
    expect(claim(b.B, '7', '--commit-only').status).toBe(0);
    const marker = sh(join(b.root, 'fired'));
    hook(join(b.B, '.git'), 'pre-push', `[ -e "${marker}" ] && exit 0\ntouch "${marker}"\nunset GIT_DIR GIT_WORK_TREE GIT_INDEX_FILE\ngit -C "${sh(b.A)}" push -q origin main`);
    const r = claim(b.B, '7');
    expect(r.status, r.all).toBe(0);
    expect(r.out).toContain('push rejected (non-fast-forward), try 2 of 3');
    expect(r.out).toContain(`renumbered ${S}7 \u2192 ${S}8`);
    expect(r.out).toContain(`renumbered ${S}8 \u2192 ${S}9`);
    expect(r.out).toContain(`${S}9 claimed on origin/main`);
    expect(originFolders(b).sort()).toEqual(['1-seed', '7-a', '8-c', '9-b']);
    expect(onOrigin(b, 'intents/9-b/intent.md')).toBe(`# ${S}9 \u2014 Title\n\nSee ${S}9.`);
    expect(onOrigin(b, 'intents/9-b/metadata.yml')).toMatch(/^id: 9$/m);
    expect(onOrigin(b, 'intents/8-c/metadata.yml')).toMatch(/^id: 8$/m);
    expect(git(b.bare, 'log', '-1', '--format=%s', 'main')).toContain(`${S}9: intent drafted`);
  });

  it('the renumber target is the next free id, not the old id plus one (F5)', () => {
    const b = makeBox();
    draft(b.A, 7, 'a', 'eric@old-lenovo');
    expect(claim(b.A, '7').status).toBe(0);
    draft(b.A, 9, 'x', 'eric@old-lenovo');
    expect(claim(b.A, '9').status).toBe(0);
    draft(b.B, 7, 'b', 'eric@new-lenovo');
    const r = claim(b.B, '7');
    expect(r.status, r.all).toBe(0);
    expect(originFolders(b).sort()).toEqual(['1-seed', '10-b', '7-a', '9-x']);
  });

  describe('a taken id on a draft past claiming is refused, nothing rewritten (B9, F2)', () => {
    const cases = {
      'a tracked extra file': (b) => {
        put(b.B, 'intents/7-b/spec.md', 'spec\n');
      },
      'an untracked spec.md': (b) => {
        expect(claim(b.B, '7', '--commit-only').status).toBe(0);
        put(b.B, 'intents/7-b/spec.md', 'spec\n');
      },
      'a local branch carrying the id': (b) => {
        expect(claim(b.B, '7', '--commit-only').status).toBe(0);
        git(b.B, 'branch', 'feat/7-b');
      },
      'this draft\'s own branch on origin (F19)': (b) => {
        expect(claim(b.B, '7', '--commit-only').status).toBe(0);
        git(b.B, 'push', '-q', 'origin', 'main:refs/heads/feat/7-b');
      },
      'a worktree carrying the id': (b) => {
        expect(claim(b.B, '7', '--commit-only').status).toBe(0);
        git(b.B, 'worktree', 'add', '-q', '-b', 'side', join(b.root, 'wt', '7-b'));
      },
      'a later unpushed commit touching the folder': (b) => {
        expect(claim(b.B, '7', '--commit-only').status).toBe(0);
        put(b.B, 'intents/7-b/metadata.yml', `${metaText(7, 'b', 'eric@new-lenovo')}links: none\n`);
        commitAll(b.B, `${S}7: tweak`);
      },
    };
    for (const [name, arrange] of Object.entries(cases)) {
      it(name, () => {
        const b = makeBox();
        draft(b.A, 7, 'a', 'eric@old-lenovo');
        expect(claim(b.A, '7').status).toBe(0);
        draft(b.B, 7, 'b', 'eric@new-lenovo');
        arrange(b);
        const originBefore = git(b.bare, 'rev-parse', 'main');
        const r = claim(b.B, '7');
        expect(r.status, r.all).toBe(1);
        expect(r.err).toContain('cannot be renumbered');
        expect(git(b.bare, 'rev-parse', 'main')).toBe(originBefore);
        expect(existsSync(join(b.B, 'intents', '7-b'))).toBe(true);
        expect(existsSync(join(b.B, 'intents', '8-b'))).toBe(false);
        expect(git(b.B, 'log', '--format=%s', 'main')).toContain(`${S}7: intent drafted`);
        expect(git(b.B, 'log', '--format=%s', 'main')).not.toContain(`${S}8:`);
      });
    }
  });

  it('another slug on origin with the id, or this slug with another id, is no past claiming: the draft is renumbered (F19)', () => {
    const b = makeBox();
    draft(b.A, 7, 'a', 'eric@old-lenovo');
    expect(claim(b.A, '7').status).toBe(0);
    draft(b.B, 7, 'b', 'eric@new-lenovo');
    expect(claim(b.B, '7', '--commit-only').status).toBe(0);
    git(b.A, 'push', '-q', 'origin', 'main:refs/heads/feat/7-other');
    git(b.A, 'push', '-q', 'origin', 'main:refs/heads/feat/3-b');
    const r = claim(b.B, '7');
    expect(r.status, r.all).toBe(0);
    expect(r.out).toContain(`renumbered ${S}7 \u2192 ${S}8`);
    expect(originFolders(b).sort()).toEqual(['1-seed', '7-a', '8-b']);
  });

  it('refuses a claim commit that also adds a file in another intents/ folder (F7)', () => {
    const b = makeBox();
    draft(b.A, 7, 'a', 'eric@old-lenovo');
    put(b.A, 'intents/1-seed/x.md', 'x\n');
    commitAll(b.A, `${S}7: intent drafted (by hand)`);
    const originBefore = git(b.bare, 'rev-parse', 'main');
    const r = claim(b.A, '7');
    expect(r.status, r.all).toBe(1);
    expect(r.err).toContain('committed alone');
    expect(git(b.bare, 'rev-parse', 'main')).toBe(originBefore);
  });

  it('a renumber whose replay fails leaves main where it was, and the same claim works once it can (F8)', () => {
    const b = makeBox();
    draft(b.B, 7, 'b', 'eric@new-lenovo');
    expect(claim(b.B, '7', '--commit-only').status).toBe(0);
    put(b.B, 'intents/1-seed/n.md', 'later record\n');
    commitAll(b.B, `${S}1: later record`);
    draft(b.A, 7, 'a', 'eric@old-lenovo');
    expect(claim(b.A, '7').status).toBe(0);
    // a reference-transaction hook declines, once, the prepared update of refs/heads/main: git stops
    // mid-rebase (.git/rebase-merge exists), so only `rebase --abort` can leave the clone clean
    const marker = sh(join(b.root, 'declined'));
    hook(join(b.B, '.git'), 'reference-transaction', `[ "$1" = prepared ] || exit 0\ngrep -q " refs/heads/main$" || exit 0\n[ -e "${marker}" ] && exit 0\ntouch "${marker}"\nexit 1`);
    const before = git(b.B, 'rev-parse', 'main');
    const r = claim(b.B, '7');
    expect(r.status, r.all).toBe(1);
    expect(r.err).toContain('main is where it was');
    expect(r.err).toContain('is unclaimed: the other computer may take the same id');
    expect(r.err).not.toMatch(/\n\s+at /);
    expect(git(b.B, 'rev-parse', 'main')).toBe(before);
    expect(existsSync(join(b.B, '.git', 'rebase-merge'))).toBe(false);
    expect(existsSync(join(b.B, '.git', 'rebase-apply'))).toBe(false);
    rmSync(join(b.B, '.git', 'hooks', 'reference-transaction'));
    const again = claim(b.B, '7');
    expect(again.status, again.all).toBe(0);
    expect(originFolders(b).sort()).toEqual(['1-seed', '7-a', '8-b']);
    expect(onOrigin(b, 'intents/1-seed/n.md')).toBe('later record');
  });

  it('an origin that cannot be fetched stops the claim: exit 1, says the id is unclaimed, pushes nothing (B4, B12)', () => {
    const b = makeBox();
    const before = git(b.bare, 'rev-parse', 'main');
    git(b.B, 'remote', 'set-url', 'origin', join(b.root, 'does-not-exist.git'));
    draft(b.B, 7, 'b', 'eric@new-lenovo');
    const r = claim(b.B, '7');
    expect(r.status, r.all).toBe(1);
    expect(r.err).toContain('could not fetch origin');
    expect(r.err).toContain(`${S}7 is unclaimed: the other computer may take the same id. Claim it with npm run claim -- 7`);
    expect(r.out).not.toContain('claimed on origin/main');
    expect(git(b.bare, 'rev-parse', 'main')).toBe(before);
    expect(originFolders(b)).not.toContain('7-b');
  });
});
