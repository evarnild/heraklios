// §116: main's record, not the branch tip, decides what an automatic step and a
// delivery may do (review round 2, F2, F8, F9, F10, F12, F17; F15's guards).
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createWorld, VERIFY_RED } from './test-support/auto-world.mjs';

let w;
beforeEach(() => {
  w = createWorld();
});
afterEach(() => w.destroy());

const ok = (r) => expect(r.status, r.out).toBe(0);
const stopped = (r, why) => {
  expect(r.status, r.out).not.toBe(0);
  expect(r.out).toMatch(why);
};
const autonomy = (...args) => w.run('autonomy.mjs', args);
const level = (made, value) => {
  // as `/auto` resumes: the stop is cleared
  w.change(made.path, `${made.dir}/metadata.yml`, (t) => t.replace(/^autonomy:.*$/m, `autonomy: ${value}`).replace(/^auto_stopped:.*$/m, 'auto_stopped:'));
  w.git(made.path, 'commit', '-q', '--allow-empty', '-am', `§${made.id}: auto run resumed`);
};
const RECHECK = ['--recheck', '1,2'];
const refusesAll = (made, why) => {
  stopped(autonomy('check', String(made.id), 'deliver'), why);
  stopped(autonomy('check', String(made.id), 'live-check', ...RECHECK), why);
  stopped(autonomy('record-live-check', String(made.id), ...RECHECK, '--run', 'drain'), why);
  const head = w.head();
  stopped(w.ship([String(made.id), '--auto']), why);
  expect(w.head()).toBe(head);
};

describe('a lowering or an undo recorded on main stops the automatic commands (F2)', { timeout: 120_000 }, () => {
  it('after a red auto merge: a fix, a new review and a resume commit change nothing', () => {
    const made = w.makeIntent(52, { drafted: true });
    stopped(w.ship(['52', '--auto'], VERIFY_RED), /STOPPED\s+verify/);
    w.rework(made, { 'docs/t52-fix.md': 'fix\n' });
    ok(autonomy('lower', '52', '--reason', 'red verify'));
    expect(w.meta(52)).toMatch(/^autonomy: supervised/m); // main's record, although the branch tip moved
    w.commit(w.repo, '§52: auto stopped: red verify after the auto merge');
    level(made, 'deliver 2026-12-01T10:00Z tester@desk');
    refusesAll(made, /without its bookkeeping/);
    expect(w.onMain('docs/t52-fix.md')).toBe(false);
  });

  it('after an undo and the rebase an old level is refused, and one set since is taken', () => {
    const made = w.makeIntent(53, { drafted: true });
    ok(w.ship(['53', '--auto']));
    const r = w.ship(['53', '--undo', '--words', 'undo it']);
    ok(r);
    w.followAdvice(made, r.out);
    w.rework(made, { 'docs/t53-b.md': 'b\n' });
    level(made, 'deliver 2026-12-01T10:00Z tester@desk');
    refusesAll(made, /lowered or undone/);
    level(made, 'deliver 2099-01-01T00:00Z tester@desk');
    ok(autonomy('check', '53', 'deliver'));
    ok(w.ship(['53', '--auto']));
    expect(w.onMain('docs/t53-b.md')).toBe(true);
  });
});

describe('one unbooked merge at a time (F8, A5)', { timeout: 120_000 }, () => {
  it('--auto starts nothing while another id is merged and unbooked, so both can be finished', () => {
    w.makeIntent(61);
    stopped(w.ship(['61'], VERIFY_RED), /STOPPED\s+verify/);
    w.makeIntent(62);
    const head = w.head();
    stopped(w.ship(['62', '--auto']), /STOPPED\s+start\s+§61 is merged into main but not booked/);
    expect(w.head()).toBe(head);
    ok(w.ship(['61']));
    ok(w.ship(['62', '--auto']));
  });
});

describe('an unknown origin/main is not "nothing waits" (F9)', { timeout: 120_000 }, () => {
  it('--auto refuses, and a plain delivery fetches before it looks', () => {
    w.makeIntent(61);
    stopped(w.ship(['61'], VERIFY_RED), /STOPPED\s+verify/);
    w.makeIntent(62);
    const origin = w.originMain();
    w.git(w.repo, 'update-ref', '-d', 'refs/remotes/origin/main');
    stopped(w.ship(['62', '--auto']), /origin\/main is not known/);
    stopped(w.ship(['62']), /§61 is merged into main but not booked/);
    expect(w.originMain()).toBe(origin);
  });
});

describe('the ways out a message offers are open (F10)', { timeout: 120_000 }, () => {
  it("does not offer the undo of a person's merge", () => {
    w.makeIntent(61, { autonomy: 'supervised' });
    stopped(w.ship(['61'], VERIFY_RED), /STOPPED\s+verify/);
    w.makeIntent(62);
    const r = w.ship(['62']);
    stopped(r, /finish it \(\/deliver 61\)/);
    expect(r.out).not.toContain('undo §61');
  });

  const lowered = () => {
    w.auto(63);
    w.stop(63);
    w.makeIntent(61, { drafted: true });
    stopped(w.ship(['61', '--auto'], VERIFY_RED), /STOPPED\s+verify/);
    w.change(w.repo, `${w.dirOf(61)}/metadata.yml`, (t) => t.replace(/^autonomy:.*$/m, 'autonomy: supervised'));
    w.commit(w.repo, '§61: lowered by hand');
  };
  it('a hand-written supervised after a red auto merge: /deliver still finishes it beside a batch', () => {
    lowered();
    ok(w.ship(['61']));
    ok(w.ship(['--push']));
    expect([w.onOrigin('docs/t61.md'), w.onOrigin('docs/t63.md')]).toEqual([true, true]);
  });
  it('and --undo still takes it back', () => {
    lowered();
    ok(w.ship(['61', '--undo', '--words', 'undo it']));
    ok(w.ship(['--push']));
    expect([w.onOrigin('docs/t61.md'), w.onOrigin('docs/t63.md')]).toEqual([false, true]);
  });

  it("a person's unbooked merge is not finished behind a waiting batch", () => {
    w.auto(63);
    const made = w.makeIntent(61, { autonomy: 'supervised' });
    w.git(w.repo, 'merge', '-q', '--no-ff', '-m', 'Merge §61: Thing 61', made.branch);
    stopped(w.ship(['61']), /say `push main` first/);
  });
});

describe('a batch that reached origin some other way (F12)', { timeout: 120_000 }, () => {
  it('"push main" clears its stop, and the inbox stops asking', () => {
    const made = w.auto(63, { drafted: true });
    w.stop(63);
    w.git(w.repo, 'push', '-q', 'origin', 'main');
    expect(w.run('inbox.mjs', ['--no-fetch']).out).toContain('push main');
    ok(w.ship(['--push']));
    expect(w.meta(63)).not.toContain('delivered, push pending');
    expect(w.git(w.origin, 'show', `main:${w.dirOf(63)}/metadata.yml`)).not.toContain('delivered, push pending');
    expect(w.run('inbox.mjs', ['--no-fetch']).out).not.toContain('push main');
    expect(existsSync(made.path)).toBe(false);
  });
});

describe('a recorded live check is not checked or recorded again (F17)', { timeout: 120_000 }, () => {
  it('refuses with its own message and leaves the record', () => {
    const made = w.makeIntent(81, { approved: '2020-01-01T00:00Z by-agent tester@desk' });
    for (const args of [['check', '81', 'live-check'], ['record-live-check', '81', '--run', 'drain']]) {
      const r = autonomy(...args, ...RECHECK);
      stopped(r, /already recorded/);
      expect(r.status).toBe(1);
    }
    expect(w.git(made.path, 'status', '--porcelain')).toBe('');
  });
});

describe('the guards on a push and an undo (F15)', { timeout: 120_000 }, () => {
  it('refuses a push from a clone with no known person (b6)', () => {
    w.auto(63);
    const origin = w.originMain();
    w.git(w.repo, 'config', 'heraklios.computer', 'nobody-knows-it');
    stopped(w.ship(['--push']), /STOPPED\s+start/);
    expect(w.originMain()).toBe(origin);
  });

  it('gives up an undo whose revert fails without a conflict, leaving main as it was (b8)', () => {
    w.put(w.repo, 'docs/gone.md', 'here\n');
    w.commit(w.repo, 'a file the branch removes');
    w.git(w.repo, 'push', '-q', 'origin', 'main');
    const made = w.makeIntent(65);
    w.rework(made, { 'docs/gone.md': null });
    ok(w.ship(['65', '--auto']));
    w.put(w.repo, 'docs/gone.md', 'in the way\n');
    const head = w.head();
    stopped(w.ship(['65', '--undo', '--words', 'undo it']), /revert of §65 failed/);
    expect([w.head(), w.read('docs', 'gone.md')]).toEqual([head, 'in the way\n']);
    expect(existsSync(join(w.repo, '.git', 'REVERT_HEAD'))).toBe(false);
  });
});
