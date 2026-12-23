// §116 review round 3: F1 (an undo made on the other computer), F7 (finishing a
// red automatic merge) and F8 (the rebuild commands while a batch waits).
// Throwaway repositories only.
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createWorld, VERIFY_RED } from './test-support/auto-world.mjs';

let w;
beforeEach(() => {
  w = createWorld();
});
afterEach(() => w.destroy());

const ok = (r) => { if (r.status !== 0) throw new Error(r.out); };
const COMMAND = /git rebase --reapply-cherry-picks --onto main \S+ \S+/;

/** Clone B delivers §61 by auto from the pushed branch, undoes it and sends both with "push main". */
function undoneElsewhere(made) {
  const other = w.otherComputer(made);
  other.deliver(['61', '--auto']);
  other.deliver(['61', '--undo', '--words', 'undo 61']);
  other.deliver(['--push']);
}

/** What a delivery that was refused must leave: no work on main, the record in review, the branch and worktree. */
function expectNothingBooked(made) {
  expect(w.onMain('docs/t61.md')).toBe(false);
  expect(w.onOrigin('docs/t61.md')).toBe(false);
  expect(w.meta(61)).toMatch(/^status: in-review$/m);
  expect(w.meta(61)).toMatch(/^merged:$/m);
  expect(w.git(w.repo, 'branch', '--list', made.branch)).not.toBe('');
  expect(w.has('..', 'heraklios-wt', '61-t61')).toBe(true);
  expect(w.git(w.origin, 'branch', '--list', made.branch)).not.toBe('');
}

describe('an undo made on the other computer is seen (F1)', { timeout: 180_000 }, () => {
  it('a delivery whose main is behind stops with the rebuild command, and books nothing', () => {
    const made = w.makeIntent(61, { drafted: true });
    w.git(w.repo, 'push', '-q', 'origin', 'main');
    undoneElsewhere(made);
    const r = w.ship(['61']);
    expect(r.status, r.out).toBe(1);
    expect(r.out).toMatch(/STOPPED\s+start\s+§61 was undone on main/);
    expect(r.out).toMatch(COMMAND);
    expectNothingBooked(made);
  });

  it('with one more commit on the branch: no plain rebase, and the printed commands keep all the work', () => {
    const made = w.makeIntent(61, { drafted: true });
    w.git(w.repo, 'push', '-q', 'origin', 'main');
    undoneElsewhere(made);
    w.rework(made, { 'docs/t61-later.md': 'later\n' });
    const r = w.ship(['61']);
    expect(r.status, r.out).toBe(1);
    expect(r.out).not.toMatch(/git rebase (origin\/)?main/);
    expect(r.out).toMatch(/STOPPED\s+start\s+§61 was undone on main/);
    expectNothingBooked(made);
    w.followAdvice(made, r.out);
    expect(w.git(w.repo, 'diff', '--name-only', `main...${made.branch}`)).toMatch(/docs\/t61-later\.md[\s\S]*docs\/t61\.md/);
  });
});

const LIVE = { live: 'owed', tail: '\n## Live check\n\n1. **[agent]** a\n2. **[agent]** b\n\nresult: pass\n- step 1 [agent]: pass\n- step 2 [agent]: pass\n' };

const LIVE_BY_AUTO = { ...LIVE, approved: '2026-12-02T10:00Z by-auto tester@desk' };

/** §61 recorded by-auto, merged by auto with a red verify, then lowered and stopped on main. */
function redAndLowered() {
  const made = w.makeIntent(61, LIVE);
  ok(w.run('autonomy.mjs', ['record-live-check', '61', '--recheck', '1,2', '--run', 'drain']));
  expect(w.ship(['61', '--auto'], VERIFY_RED).status).toBe(1);
  ok(w.run('autonomy.mjs', ['lower', '61', '--reason', 'red verify after the auto merge']));
  w.stop(61, 'red verify after the auto merge');
  expect(w.meta(61)).toMatch(/^live_checked:$/m);
  return made;
}

describe('a red automatic merge is not finished without a live-check approval (F7)', { timeout: 180_000 }, () => {
  it('stops while main records none, in a dry run too, and pushes nothing', () => {
    redAndLowered();
    const [head, origin] = [w.head(), w.originMain()];
    expect(w.ship(['61', '--dry-run']).out).toMatch(/WOULD STOP\s+live-check/);
    const r = w.ship(['61']);
    expect(r.status, r.out).toBe(1);
    expect(r.out).toMatch(/STOPPED\s+live-check\s+.*--live-checked/);
    expect([w.head(), w.originMain()]).toEqual([head, origin]);
  });

  it('with --live-checked writes the words to main\u2019s record first, then books and pushes', () => {
    redAndLowered();
    const r = w.ship(['61', '--live-checked', 'live check approved 61']);
    ok(r);
    expect(w.meta(61)).toMatch(/^live_checked: \S+ by-agent tester@desk {4}# tester@desk: "live check approved 61"$/m);
    expect(w.meta(61)).toMatch(/^status: done$/m);
    expect(w.originMain()).toBe(w.head());
  });
});

describe('the rebuild commands are printed while a batch waits too (F8)', { timeout: 180_000 }, () => {
  it('in the dry run and the refusal of the undone intent', () => {
    w.auto(71);
    w.stop(71);
    ok(w.ship(['71', '--undo', '--words', 'undo 71']));
    w.auto(63);
    w.stop(63);
    for (const args of [['71', '--dry-run'], ['71']]) {
      const r = w.ship(args);
      expect(r.out, args.join(' ')).toMatch(/push main/);
      expect(r.out, args.join(' ')).toMatch(COMMAND);
    }
  });
});

// The queue, the inbox, the drain and `npm run sessions` read main's record while it speaks.
describe('main\u2019s record speaks while main holds the automatic merge (F8)', { timeout: 180_000 }, () => {
  it('even when the branch has a commit main lacks', () => {
    const made = redAndLowered();
    w.put(made.path, 'docs/fix61.md', 'fix\n');
    w.commit(made.path, '\u00a761: fix');
    const queue = w.run('queue.mjs', ['--json', '--no-fetch']);
    const row = Object.values(JSON.parse(queue.stdout)).flat().find((i) => i.id === 61);
    expect([row.main_speaks, row.source]).toEqual([true, 'main']);
    expect(row.auto).toContain('red verify after the auto merge');
    const sessions = JSON.parse(w.run('sessions.mjs', ['--json', '--no-fetch']).stdout);
    expect(sessions.find((s) => String(s.id) === '61').auto).toContain('red verify after the auto merge');
  });

  it('and after an undo until the branch is rebuilt', () => {
    const made = w.auto(71);
    w.stop(71);
    ok(w.ship(['71', '--undo', '--words', 'undo 71']));
    w.put(made.path, 'docs/fix71.md', 'fix\n');
    w.commit(made.path, '\u00a771: rework on the old branch');
    const row = () => Object.values(JSON.parse(w.run('queue.mjs', ['--json', '--no-fetch']).stdout)).flat().find((i) => i.id === 71);
    expect([row().main_speaks, row().auto]).toEqual([true, expect.stringContaining('undone, rebase needed')]);
    w.followAdvice(made, w.ship(['71']).out);
    expect(row().main_speaks).toBe(false);
  });
});

// Round 4 F4, F9: `/auto` and `/deliver` read one field, the queue row's `main_speaks`.
describe('main_speaks says when only main\u2019s record is written (round 4 F4, F9)', { timeout: 180_000 }, () => {
  const speaks = (id) => Object.values(JSON.parse(w.run('queue.mjs', ['--json', '--no-fetch']).stdout)).flat().find((i) => i.id === id)?.main_speaks;

  it('is true for a booked automatic delivery until "push main" sends it', () => {
    w.auto(61);
    expect(speaks(61)).toBe(true);
    w.git(w.repo, 'push', '-q', 'origin', 'main'); // by hand: the worktree stays
    expect(speaks(61)).toBe(false);
  });

  it('is false for a supervised intent, after a red delivery and after a delivery long pushed', () => {
    w.makeIntent(61, { drafted: true, autonomy: 'supervised' });
    expect(w.ship(['61'], VERIFY_RED).status).toBe(1);
    expect(speaks(61)).toBe(false);
    w.makeIntent(62, { autonomy: 'supervised' });
    w.git(w.repo, 'reset', '-q', '--hard', 'origin/main');
    ok(w.ship(['62']));
    expect(speaks(62)).not.toBe(true);
  });
});

// F4: guards on an undo and a level that no other test held.
describe('what an undo and a lowering may not do (F4)', { timeout: 180_000 }, () => {
  /** Two red merges of \u00a761, the second after a rework. */
  const twoRed = () => {
    const made = w.makeIntent(61, { drafted: true });
    expect(w.ship(['61', '--auto'], VERIFY_RED).status).toBe(1);
    const first = w.git(made.path, 'rev-parse', 'HEAD');
    w.rework(made, { 'docs/t61-b.md': 'b\n' });
    expect(w.ship(['61'], VERIFY_RED).status).toBe(1);
    return { made, first };
  };

  it('no undo when only one of the merges is on origin', () => {
    const made = w.makeIntent(61, { drafted: true });
    expect(w.ship(['61', '--auto'], VERIFY_RED).status).toBe(1);
    w.git(w.repo, 'push', '-q', 'origin', 'main');
    w.rework(made, { 'docs/t61-b.md': 'b\n' });
    expect(w.ship(['61'], VERIFY_RED).status).toBe(1);
    const head = w.head();
    const r = w.ship(['61', '--undo', '--words', 'u']);
    expect(r.status, r.out).toBe(1);
    expect(r.out).toMatch(/is on origin\/main/);
    expect(w.head()).toBe(head);
  });

  it('refuses a branch that holds only the first of two undone merges', () => {
    const { made, first } = twoRed();
    ok(w.ship(['61', '--undo', '--words', 'u']));
    w.git(made.path, 'reset', '-q', '--hard', first);
    const head = w.head();
    const r = w.ship(['61']);
    expect(r.status, r.out).toBe(1);
    expect(r.out).toMatch(/STOPPED\s+start\s+\u00a761 was undone on main/);
    expect(w.head()).toBe(head);
  });

  it('a level lowered on main before any merge stops --auto', () => {
    w.makeIntent(61, { drafted: true });
    w.change(w.repo, `${w.dirOf(61)}/metadata.yml`, (t) => t.replace(/^autonomy:.*$/m, 'autonomy: supervised    # lowered by tester@desk (orchestrator), was deliver 2026-12-01T10:00Z tester@desk'));
    w.commit(w.repo, '\u00a761: lowered');
    const head = w.head();
    const r = w.ship(['61', '--auto']);
    expect(r.status, r.out).toBe(1);
    expect(r.out).toMatch(/main records \u00a761 as lowered or undone/);
    expect(w.head()).toBe(head);
  });
});

describe('nothing is lowered once main has booked the delivery (round 4 F6)', { timeout: 180_000 }, () => {
  it('lower leaves the record of a delivered intent alone, its by-auto approval with it', () => {
    w.auto(61, LIVE_BY_AUTO);
    const before = w.meta(61);
    expect(before).toMatch(/^live_checked: .* by-auto /m);
    const r = w.run('autonomy.mjs', ['lower', '61', '--reason', 'mutant left in worktree']);
    expect(r.status, r.out).toBe(0);
    expect(r.out).toMatch(/nothing is lowered/);
    expect(w.meta(61)).toBe(before);
    expect(w.git(w.repo, 'status', '--porcelain')).toBe('');
  });
});
