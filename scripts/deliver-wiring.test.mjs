// §116 F6: the pure rules have their own tests; these prove the scripts feed
// them real evidence. Throwaway repositories only.
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createWorld, VERIFY_RED } from './test-support/auto-world.mjs';

let w;
beforeEach(() => {
  w = createWorld();
});
afterEach(() => w.destroy());

const LIVE = { live: 'owed', tail: '\n## Live check\n\n1. **[agent]** a\n2. **[agent]** b\n\nresult: pass\n- step 1 [agent]: pass\n- step 2 [agent]: pass\n' };
/** A code change: without its plan gate check:intent fails. */
const CODE_FILE = { 'src/x.ts': 'export const x = 1;\n' };
const REVIEWED_FILE = { 'REVIEW-POLICY.md': 'changed\n' };
const BY_AUTO = 'live_checked: 2026-12-10T10:00Z by-auto tester@desk';

/** Edits the branch's metadata.yml and commits it (allowed after the reviewed commit). */
const onBranch = (made, edit) => {
  w.change(made.path, `${made.dir}/metadata.yml`, edit);
  w.commit(made.path, 'metadata');
};
const handRecord = (made) => onBranch(made, (t) => t.replace(/^live_checked:$/m, BY_AUTO));
const noPlanGate = (made) => onBranch(made, (t) => t.replace(/^plan_approved: .*$/m, 'plan_approved:'));
/** A level set after the reviewed commit (January) and before now. */
const LATE = { date: '2026-01-01T10:00:00Z', autonomy: 'deliver 2026-06-01T10:00Z tester@desk' };

const autonomy = (...args) => w.run('autonomy.mjs', args);
const checkIntent = (made) => w.run('check-intent.mjs', [made.branch]);
const moveOrigin = () => {
  const other = `${w.sandbox}/other`;
  w.git(w.sandbox, 'clone', '-q', w.origin, other);
  w.put(other, 'x.txt', 'x\n');
  w.commit(other, 'other computer');
  w.git(other, 'push', '-q', 'origin', 'main');
};

describe('--auto judges real evidence', { timeout: 120_000 }, () => {
  const stops = (id, why) => {
    const head = w.head();
    const r = w.ship([String(id), '--auto']);
    expect(r.status, r.out).toBe(1);
    expect(r.out).toMatch(why);
    expect(w.head()).toBe(head);
  };
  it('runs check:intent', () => {
    noPlanGate(w.makeIntent(1, { files: CODE_FILE }));
    stops(1, /not eligible for --auto: check:intent is FAIL/);
  });
  it('reads the changed paths', () => {
    w.makeIntent(2, { files: REVIEWED_FILE });
    stops(2, /REVIEW-POLICY\.md is on a Reviewed path/);
  });
  it('reads the changed lines', () => {
    w.makeIntent(3, { files: { 'src/x.ts': '// eslint-disable-next-line\nexport const x = 1;\n' } });
    stops(3, /adds an eslint-disable/);
  });
});

describe('npm run autonomy judges real evidence', { timeout: 120_000 }, () => {
  const refuses = (args, why) => {
    const r = autonomy(...args);
    expect(r.status, r.out).toBe(2);
    expect(r.stderr).toMatch(why);
  };
  it('passes the re-run steps on', () => {
    w.makeIntent(4, LIVE);
    refuses(['check', '4', 'live-check', '--recheck', '1'], /two or more distinct/);
    expect(autonomy('check', '4', 'live-check', '--recheck', '1,2').status).toBe(0);
  });
  it('runs check:intent for "check deliver"', () => {
    noPlanGate(w.makeIntent(5, { files: CODE_FILE }));
    refuses(['check', '5', 'deliver'], /check:intent is FAIL/);
  });
  it('reads the changed paths for "check deliver"', () => {
    w.makeIntent(6, { files: REVIEWED_FILE });
    refuses(['check', '6', 'deliver'], /Reviewed path/);
  });
  it('reads the reviewed commit\u2019s own time', () => {
    w.makeIntent(7, { ...LIVE, ...LATE });
    refuses(['check', '7', 'live-check', '--recheck', '1,2'], /not set before the reviewed commit/);
  });
});

describe('check:intent re-checks a by-auto record against the branch', { timeout: 120_000 }, () => {
  const fails = (made, why) => {
    const r = checkIntent(made);
    expect(r.status, r.out).toBe(1);
    expect(r.out).toMatch(why);
  };
  it('accepts one the evidence supports', () => {
    const made = w.makeIntent(8, LIVE);
    expect(autonomy('record-live-check', '8', '--recheck', '1,2', '--run', '/drain').status).toBe(0);
    const r = checkIntent(made);
    expect(r.status, r.out).toBe(0);
  });
  it('refuses one on a Reviewed path', () => {
    const made = w.makeIntent(9, { ...LIVE, files: REVIEWED_FILE });
    handRecord(made);
    fails(made, /by-auto value is not allowed: the paths are Reviewed/);
  });
  it('refuses one whose level was set after the reviewed commit', () => {
    const made = w.makeIntent(10, { ...LIVE, ...LATE });
    handRecord(made);
    fails(made, /not set before the reviewed commit/);
  });
  it('accepts a by-auto delivered: under the matching level', () => {
    const made = w.makeIntent(11);
    onBranch(made, (t) => `${t}delivered: 2026-12-10T10:00Z by-auto tester@desk\n`);
    const r = checkIntent(made);
    expect(r.status, r.out).toBe(0);
  });
});

describe('push and undo refuse what they should', { timeout: 120_000 }, () => {
  const refused = (args, why) => {
    const [head, origin] = [w.head(), w.originMain()];
    const r = w.ship(args);
    expect(r.status, r.out).toBe(1);
    expect(r.out).toMatch(why);
    expect(w.head()).toBe(head);
    expect(w.originMain()).toBe(origin);
  };
  const UNDO = ['41', '--undo', '--words', 'u'];

  it('from a main checkout that is on another branch', () => {
    w.auto(41);
    w.git(w.repo, 'checkout', '-q', '-b', 'other-branch');
    refused(['--push'], /is on "other-branch", not main/);
    refused(UNDO, /is on "other-branch", not main/);
  });
  it('a merge another path already pushed, found by fetching', () => {
    w.auto(41);
    w.git(w.repo, 'push', '-q', w.origin, 'main'); // by path: origin/main here stays where it was
    refused(UNDO, /on origin\/main: the forward fix is a new intent/);
  });
  it('when origin cannot be fetched', () => {
    w.auto(41);
    w.git(w.repo, 'remote', 'set-url', 'origin', `${w.sandbox}/nowhere.git`);
    for (const args of [['--push'], UNDO]) {
      const head = w.head();
      const r = w.ship(args);
      expect(r.status, r.out).toBe(1);
      expect(r.out).toMatch(/git fetch origin failed/);
      expect(w.head()).toBe(head);
    }
  });
  it('an intent folder with uncommitted changes', () => {
    w.auto(41);
    w.change(w.repo, 'intents/41-t41/metadata.yml', (t) => `${t}# another session\n`);
    refused(['--push'], /uncommitted changes on main/);
    refused(UNDO, /uncommitted changes on main/);
  });
  it('a batch with an unbooked merge in it', () => {
    w.auto(51);
    w.makeIntent(52);
    expect(w.ship(['52', '--auto'], VERIFY_RED).status).toBe(1);
    refused(['--push'], /§52 is merged but not booked/);
  });
  it('an undo while something else is staged', () => {
    w.auto(41);
    w.put(w.repo, 'staged.txt', 'x\n');
    w.git(w.repo, 'add', 'staged.txt');
    refused(UNDO, /staged changes/);
  });
});

describe('what push and undo verify', { timeout: 120_000 }, () => {
  it('merges a moved origin/main before the first push', () => {
    w.auto(32);
    moveOrigin();
    const r = w.ship(['--push']);
    expect(r.status, r.out).toBe(0);
    expect(r.out).toMatch(/verify\s+merged origin\/main into main; verify is green/);
    expect(r.out).not.toMatch(/after merging origin\/main/); // not found out by a rejected push
  });
  it('re-checks without a review of its own, and prints no warning', () => {
    w.auto(33);
    const r = w.ship(['--push']);
    expect(r.status, r.out).toBe(0);
    expect(r.stderr).not.toMatch(/Warning/);
  });
  it('runs verify after an undo and reports a red one', () => {
    w.auto(41);
    const r = w.ship(['41', '--undo', '--words', 'u'], VERIFY_RED);
    expect(r.status, r.out).toBe(1);
    expect(r.out).toMatch(/the undo is committed on main, and verify is red/);
  });
});
