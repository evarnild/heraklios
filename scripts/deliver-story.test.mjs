// §116: whole sequences around an undo and a red verify, judged by the files
// that end up on main and on origin (review round 2, F1, F3, F4, F5, F7).
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createWorld, VERIFY_RED } from './test-support/auto-world.mjs';

let w;
beforeEach(() => {
  w = createWorld();
});
afterEach(() => w.destroy());

const WORDS = ['--words', 'undo it'];
const ok = (r) => expect(r.status, r.out).toBe(0);
const stopped = (r, why) => {
  expect(r.status, r.out).not.toBe(0);
  expect(r.out).toMatch(why);
};
const undo = (id) => w.ship([String(id), '--undo', ...WORDS]);
const changed = (made) => w.git(w.repo, 'diff', '--name-only', `main...${made.branch}`).split(/\r?\n/);

describe('an undo takes back every merge of the id (F1)', { timeout: 120_000 }, () => {
  it('reverts the first, red merge too, so no other delivery publishes it', () => {
    const made = w.makeIntent(61, { drafted: true });
    stopped(w.ship(['61', '--auto'], VERIFY_RED), /STOPPED\s+verify/);
    w.rework(made, { 'docs/t61-fix.md': 'fix\n' });
    stopped(w.ship(['61'], VERIFY_RED), /STOPPED\s+verify/);
    ok(undo(61));
    expect([w.onMain('docs/t61.md'), w.onMain('docs/t61-fix.md')]).toEqual([false, false]);
    w.makeIntent(62);
    ok(w.ship(['62']));
    expect([w.onOrigin('docs/t62.md'), w.onOrigin('docs/t61.md'), w.onOrigin('docs/t61-fix.md')]).toEqual([true, false, false]);
  });

  it('reverts three merges of one id, with another id delivered between them', () => {
    const made = w.makeIntent(61, { drafted: true });
    w.auto(63);
    w.stop(63);
    stopped(w.ship(['61', '--auto'], VERIFY_RED), /STOPPED\s+verify/);
    w.rework(made, { 'docs/t61-b.md': 'b\n' });
    ok(w.ship(['61'])); // A2: finished without a push
    w.rework(made, { 'docs/t61-c.md': 'c\n' });
    w.auto(64);
    ok(w.ship(['61', '--auto']));
    w.change(w.repo, `${w.dirOf(64)}/review.md`, (t) => t.replace('sampled: yes', 'sampled: yes\nsample-result: clean'));
    w.commit(w.repo, '§64: sampled read');
    ok(undo(61));
    expect(['t61', 't61-b', 't61-c'].map((f) => w.onMain(`docs/${f}.md`))).toEqual([false, false, false]);
    ok(w.ship(['--push']));
    expect(['t61', 't61-b', 't61-c', 't63', 't64'].map((f) => w.onOrigin(`docs/${f}.md`))).toEqual([false, false, false, true, true]);
  });

  it('after an undo and the printed rebase, a red delivery is undone again, after origin moved', () => {
    const made = w.makeIntent(61, { drafted: true });
    ok(w.ship(['61', '--auto']));
    const first = undo(61);
    ok(first);
    w.followAdvice(made, first.out);
    w.rework(made, { 'docs/t61-b.md': 'b\n' });
    w.change(made.path, `${made.dir}/metadata.yml`, (t) => t.replace(/^autonomy:.*$/m, 'autonomy: deliver 2099-01-01T00:00Z tester@desk'));
    w.commit(made.path, '§61: raised again');
    stopped(w.ship(['61'], VERIFY_RED), /STOPPED\s+verify/);
    w.elsewhere();
    const second = undo(61);
    ok(second);
    expect([w.onMain('docs/t61.md'), w.onMain('docs/t61-b.md')]).toEqual([false, false]);
    w.followAdvice(made, second.out);
    expect(changed(made)).toEqual(expect.arrayContaining(['docs/t61.md', 'docs/t61-b.md']));
  });
});

describe('a branch that took main in between two red merges', { timeout: 120_000 }, () => {
  it('is rebuilt from its own commits, and every one of them comes back', () => {
    const made = w.makeIntent(61, { drafted: true });
    stopped(w.ship(['61'], VERIFY_RED), /STOPPED\s+verify/);
    if (w.tryIn(made.path, 'merge', '--no-ff', 'main', '-m', '§61: update from main (x)').status !== 0) w.settle(made.path, 'merge', 'theirs');
    w.git(made.path, 'commit', '-q', '--allow-empty', '-m', '§61: auto run resumed');
    w.rework(made, { 'docs/t61-b.md': 'b\n' });
    stopped(w.ship(['61'], VERIFY_RED), /STOPPED\s+verify/);
    const r = w.ship(['61', '--undo', '--words', 'undo it']);
    ok(r);
    expect(w.followAdvice(made, r.out)).toEqual(['switch', 'cherry-pick']);
    expect(changed(made)).toEqual(expect.arrayContaining(['docs/t61.md', 'docs/t61-b.md']));
    w.rework(made, { 'docs/t61-c.md': 'c\n' });
    ok(w.ship(['61']));
    expect(['t61', 't61-b', 't61-c'].map((f) => w.onOrigin(`docs/${f}.md`))).toEqual([true, true, true]);
  });
});

describe('a live check approved before an undo does not come back (F3)', { timeout: 120_000 }, () => {
  const APPROVED = '2020-01-01T00:00Z by-agent tester@desk    # tester@desk: "looks right"';
  it('through the printed rebase: check:intent and deliver ask for a new one, and --live-checked replaces it', () => {
    const made = w.makeIntent(61, { drafted: true, live: 'owed', approved: APPROVED });
    ok(w.ship(['61', '--auto']));
    const r = undo(61);
    ok(r);
    w.followAdvice(made, r.out);
    w.rework(made, { 'docs/t61-b.md': 'b\n' }, { live: 'owed' });
    stopped(w.run('check-intent.mjs', [made.branch]), /live check is owed and not recorded/);
    stopped(w.ship(['61']), /live check is owed/);
    expect(w.onOrigin('docs/t61.md')).toBe(false);
    ok(w.ship(['61', '--live-checked', 'seen it again']));
    expect(w.meta(61)).toMatch(/^live_checked: .*"seen it again"/m);
    expect(w.onOrigin('docs/t61.md')).toBe(true);
  });
});

describe('an undone branch that took main in (F4)', { timeout: 120_000 }, () => {
  it('is told to rebase, and the printed commands keep the work', () => {
    const made = w.makeIntent(71, { drafted: true });
    ok(w.ship(['71', '--auto']));
    ok(undo(71));
    w.rework(made, { 'docs/t71-b.md': 'b\n' });
    if (w.tryIn(made.path, 'merge', '--no-ff', 'main', '-m', '§71: update from main (x)').status !== 0) w.settle(made.path, 'merge', 'theirs');
    const inbox = w.run('inbox.mjs', ['--no-fetch']).out;
    expect(inbox).toMatch(/say: {3}rebase 71/);
    expect(inbox).not.toMatch(/by hand/);
    const refused = w.ship(['71']);
    stopped(refused, /still holds the reverted commits/);
    expect(w.followAdvice(made, refused.out)).toEqual(['switch', 'cherry-pick']);
    expect(changed(made)).toEqual(expect.arrayContaining(['docs/t71.md', 'docs/t71-b.md']));
    w.rework(made, { 'docs/t71-c.md': 'c\n' });
    ok(w.ship(['71']));
    expect(['t71', 't71-b', 't71-c'].map((f) => w.onOrigin(`docs/${f}.md`))).toEqual([true, true, true]);
  });
});

describe('an undo finished by hand as printed (F5)', { timeout: 120_000 }, () => {
  it('counts as an undo: others deliver, and the undone one is refused, not booked', () => {
    w.auto(49, { drafted: true });
    w.put(w.repo, 'docs/t49.md', 'changed on main since\n');
    w.commit(w.repo, 'a later edit');
    const stop = undo(49);
    stopped(stop, /conflicts in docs\/t49\.md/);
    const text = stop.out.slice(stop.out.indexOf('By hand'));
    for (const line of text.split(/\r?\n/).filter((l) => l.startsWith('  git revert'))) {
      w.tryIn(w.repo, ...line.trim().split(' ').slice(1));
      if (w.git(w.repo, 'diff', '--name-only', '--diff-filter=U')) {
        w.tryIn(w.repo, 'rm', '-q', '-r', '--', 'docs/t49.md');
        for (const rel of w.git(w.repo, 'diff', '--name-only', '--diff-filter=U').split(/\r?\n/).filter(Boolean)) w.tryIn(w.repo, 'rm', '-q', rel);
        w.tryIn(w.repo, 'revert', '--quit');
      }
    }
    const lines = text.split(/\r?\n/);
    const record = lines.slice(lines.findIndex((l) => l.startsWith('Then in ')) + 1, lines.findIndex((l) => l.startsWith('  git add ')));
    w.put(w.repo, `${w.dirOf(49)}/metadata.yml`, `id: 49\nslug: t49\ntype: feature\ntitle: Thing 49\n${record.map((l) => l.trim()).join('\n')}\n`);
    w.git(w.repo, 'add', `${w.dirOf(49)}/metadata.yml`);
    const subject = /git commit -m "(.*)"\s*$/m.exec(text)[1];
    w.git(w.repo, 'commit', '-q', '-m', subject);
    w.makeIntent(50);
    ok(w.ship(['50']));
    stopped(w.ship(['49']), /was undone on main/);
    expect([w.onOrigin('docs/t50.md'), w.onOrigin('docs/t49.md')]).toEqual([true, false]);
    expect(w.meta(49)).toContain('status: in-review');
    expect(w.git(w.repo, 'branch', '--list', 'feat/49-t49')).not.toBe('');
  });
});

describe('an undone merge blocks nothing once origin has moved (F7, A4)', { timeout: 120_000 }, () => {
  const undone = () => {
    w.auto(71, { drafted: true });
    ok(undo(71));
    w.elsewhere();
  };
  it('another delivery merges origin/main and goes on', () => {
    undone();
    w.makeIntent(72);
    ok(w.ship(['72']));
    expect([w.onOrigin('docs/t72.md'), w.onOrigin('docs/elsewhere.md'), w.onOrigin('docs/t71.md')]).toEqual([true, true, false]);
  });
  it('"push main" verifies and sends it when nothing else waits', () => {
    undone();
    stopped(w.ship(['--push'], VERIFY_RED), /STOPPED\s+verify|verify/);
    expect(w.onOrigin(`${w.dirOf(71)}/review.md`)).toBe(false);
    ok(w.ship(['--push']));
    expect(w.git(w.origin, 'log', '--format=%s', 'main')).toMatch(/^Revert §71:/m);
    expect([w.onOrigin('docs/elsewhere.md'), w.onOrigin('docs/t71.md')]).toEqual([true, false]);
    expect(w.git(w.repo, 'branch', '--list', 'feat/71-t71')).not.toBe('');
  });
});
