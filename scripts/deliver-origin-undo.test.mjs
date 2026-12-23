// §116 review round 4: an undo that only origin/main holds (F1 for "push main",
// F2 and A6 for --auto and `autonomy check`). Two clones; the end state is
// checked on origin. Throwaway repositories only.
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createWorld } from './test-support/auto-world.mjs';

let w;
beforeEach(() => {
  w = createWorld();
});
afterEach(() => w.destroy());

const ok = (r) => { if (r.status !== 0) throw new Error(r.out); };
const HELD = /origin\/main \(as last fetched\) holds an undo of §61 that main lacks/;
const originRecord = () => w.git(w.origin, 'show', 'main:intents/61-t61/metadata.yml');

/** §61 drafted and pushed; returns it with a second computer that holds its branch. */
function world() {
  const made = w.makeIntent(61, { drafted: true });
  w.git(w.repo, 'push', '-q', 'origin', 'main');
  return { made, other: w.otherComputer(made) };
}

const deliveredAndUndone = (other) => {
  other.deliver(['61', '--auto']);
  other.deliver(['61', '--undo', '--words', 'undo 61']);
};

/** origin holds the undo: no work, §61 in review, its branch kept on origin. */
function expectOriginUndone(made) {
  expect(w.onOrigin('docs/t61.md')).toBe(false);
  expect(originRecord()).toMatch(/^status: in-review$/m);
  expect(originRecord()).toMatch(/^merged:$/m);
  expect(originRecord()).not.toMatch(/^delivered:.*by-auto/m);
  expect(w.git(w.origin, 'branch', '--list', made.branch)).not.toBe('');
  expect(w.git(w.repo, 'branch', '--list', made.branch)).not.toBe('');
}

describe('"push main" refuses a delivery the other computer undid (F1)', { timeout: 240_000 }, () => {
  it('stops before it merges origin, and "undo §61" then "push main" leaves origin right', () => {
    const { made, other } = world();
    deliveredAndUndone(other);
    other.deliver(['--push']);
    ok(w.ship(['61', '--auto'])); // this clone has not fetched
    const before = w.originMain();
    const r = w.ship(['--push']);
    expect(r.status, r.out).toBe(1);
    expect(r.out).toMatch(/STOPPED\s+start\s/); // said at once, before the batch is looked at
    expect(r.out).toMatch(HELD);
    expect(r.out).toContain('npm run deliver -- 61 --undo --words');
    expect(w.originMain()).toBe(before);
    expectOriginUndone(made);

    ok(w.ship(['61', '--undo', '--words', 'undo 61']));
    ok(w.ship(['--push']));
    expectOriginUndone(made);
    expect(w.head()).toBe(w.originMain());
  });

  /** A verify command during which the second computer pushes what it holds: origin moves after the fetch. */
  const pushDuring = (other) => `git -C "${other.path.replaceAll('\\', '/')}" push -q origin main`;

  it('the same when origin moves while "push main" verifies', () => {
    const { made, other } = world();
    deliveredAndUndone(other); // not pushed yet: the verify below pushes it
    ok(w.ship(['61', '--auto']));
    const r = w.ship(['--push'], pushDuring(other));
    expect(r.status, r.out).toBe(1);
    expect(r.out).toMatch(/STOPPED\s+push\s/);
    expect(r.out).toMatch(HELD);
    expect(r.out).toContain('npm run deliver -- 61 --undo --words');
    expectOriginUndone(made);

    ok(w.ship(['61', '--undo', '--words', 'undo 61']));
    ok(w.ship(['--push']));
    expectOriginUndone(made);
    expect(w.head()).toBe(w.originMain());
  });

  it('a delivery by hand that loses the push race to the undo stops, and names no --undo', () => {
    const { made, other } = world();
    deliveredAndUndone(other);
    const r = w.ship(['61'], pushDuring(other));
    expect(r.status, r.out).toBe(1);
    expect(r.out).toMatch(/STOPPED\s+push\s/);
    expect(r.out).toMatch(HELD);
    expect(r.out).not.toContain('--undo --words');
    expect(r.out).not.toContain('git merge origin/main, resolve');
    expectOriginUndone(made);
  });
});

describe('--auto and check read the undo on origin/main without fetching (A6)', { timeout: 240_000 }, () => {
  /** This clone after a fetch, with origin then out of reach. */
  function fetchedAndCutOff() {
    w.git(w.repo, 'fetch', '-q', 'origin');
    w.git(w.repo, 'remote', 'set-url', 'origin', `${w.origin}-gone`);
  }
  const reconnect = () => w.git(w.repo, 'remote', 'set-url', 'origin', w.origin);

  it('refuses all three, and the way out it names delivers the whole branch to origin', () => {
    const { made, other } = world();
    deliveredAndUndone(other);
    other.deliver(['--push']);
    fetchedAndCutOff();
    const head = w.head();
    const r = w.ship(['61', '--auto']);
    expect(r.status, r.out).toBe(1);
    expect(r.out).toMatch(HELD);
    expect(r.out).toContain('git merge --ff-only origin/main');
    expect(w.head()).toBe(head);
    for (const args of [['deliver'], ['live-check', '--recheck', '1,2']]) {
      const c = w.run('autonomy.mjs', ['check', '61', ...args]);
      expect(c.status, c.out).not.toBe(0);
      expect(c.out).toMatch(HELD);
    }

    reconnect();
    w.git(w.repo, 'merge', '-q', '--ff-only', 'origin/main');
    expectOriginUndone(made);
    const stopped = w.ship(['61']);
    expect(stopped.out).toMatch(/§61 was undone on main/);
    w.followAdvice(made, stopped.out);
    w.rework(made, { 'docs/t61-later.md': 'later\n' });
    w.git(made.path, 'push', '-q', '--force', 'origin', made.branch); // the owner's push of the rebuilt branch
    ok(w.ship(['61']));
    expect(w.onOrigin('docs/t61.md')).toBe(true);
    expect(w.onOrigin('docs/t61-later.md')).toBe(true);
    expect(originRecord()).toMatch(/^status: done$/m);
  });

  it('also when the other computer delivered it again after the undo', () => {
    const { made, other } = world();
    deliveredAndUndone(other);
    other.deliver(['--push']);
    // the second computer rebuilds the branch, reviews it again and delivers it
    w.followAdvice({ path: other.path }, w.run('deliver.mjs', ['61'], { cwd: other.path }).out);
    const reviewed = w.git(other.path, 'rev-parse', '--short', 'HEAD');
    w.change(other.path, `${made.dir}/review.md`, (t) => t.replace(/^reviewed-commit: .*$/m, `reviewed-commit: ${reviewed}`));
    w.commit(other.path, '§61: review again');
    w.git(other.path, 'push', '-q', '--force', 'origin', made.branch);
    w.git(other.path, 'switch', '-q', 'main');
    other.deliver(['61']);
    expect(w.onOrigin('docs/t61.md')).toBe(true);

    fetchedAndCutOff();
    const head = w.head();
    const r = w.ship(['61', '--auto']);
    expect(r.status, r.out).toBe(1);
    expect(r.out).toMatch(HELD);
    expect(w.head()).toBe(head);
    reconnect();
    w.git(w.repo, 'merge', '-q', '--ff-only', 'origin/main');
    expect(originRecord()).toMatch(/^status: done$/m);
    expect(w.ship(['61', '--auto']).out).not.toMatch(HELD);
    expect(w.onOrigin('docs/t61.md')).toBe(true);
  });

  it('an origin/main that is only ahead stops nothing', () => {
    w.makeIntent(61, { drafted: true });
    w.git(w.repo, 'push', '-q', 'origin', 'main');
    w.elsewhere();
    fetchedAndCutOff();
    ok(w.ship(['61', '--auto']));
    reconnect();
    ok(w.ship(['--push']));
    expect(w.onOrigin('docs/t61.md')).toBe(true);
    expect(w.onOrigin('docs/elsewhere.md')).toBe(true);
  });

  it('an undo both sides have is not held against it', () => {
    const { other } = world();
    deliveredAndUndone(other);
    other.deliver(['--push']);
    w.git(w.repo, 'pull', '-q', '--ff-only', 'origin', 'main');
    const r = w.run('autonomy.mjs', ['check', '61', 'deliver']);
    expect(r.out).not.toMatch(/origin\/main/);
    expect(r.out).toMatch(/undone/);
  });
});
