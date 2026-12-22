// §116 F4, F5: an undone branch is kept off `main` until it is rebased with the
// command that keeps its work. Throwaway repositories only.
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createWorld } from './test-support/auto-world.mjs';

let w;
beforeEach(() => {
  w = createWorld();
});
afterEach(() => w.destroy());

const COMMAND = /git rebase --reapply-cherry-picks --onto main (\S+) (\S+)/;

/** An auto delivery of §71, undone. */
const undone = () => {
  const made = w.auto(71);
  w.stop(71);
  const r = w.ship(['71', '--undo', '--words', 'undo 71']);
  expect(r.status, r.out).toBe(0);
  return { ...made, report: r.out };
};

/** Runs the printed command in the worktree, settling a metadata.yml conflict with main's copy. */
function rebase(made, printed) {
  const [, base, branch] = COMMAND.exec(printed);
  try {
    w.git(made.path, 'rebase', '--reapply-cherry-picks', '--onto', 'main', base, branch);
  } catch {
    expect(w.git(made.path, 'diff', '--name-only', '--diff-filter=U')).toBe(`${made.dir}/metadata.yml`);
    w.git(made.path, 'checkout', '--ours', `${made.dir}/metadata.yml`); // in a rebase, "ours" is main's side
    w.git(made.path, 'add', `${made.dir}/metadata.yml`);
    w.git(made.path, '-c', 'core.editor=true', 'rebase', '--continue');
  }
}

/** A new review round of the branch's current tip. */
function review(made) {
  const reviewed = w.git(made.path, 'rev-parse', '--short', 'HEAD');
  w.change(made.path, `${made.dir}/review.md`, (t) => t.replace(/^reviewed-commit: .*/m, `reviewed-commit: ${reviewed}`));
  w.commit(made.path, '§71: review r2');
}

/** A rework commit and a new review on the branch as it is. */
function rework(made) {
  w.put(made.path, 'docs/fix71.md', 'fix\n');
  w.commit(made.path, '§71: rework');
  review(made);
}

describe('the command that keeps the work (F4)', { timeout: 120_000 }, () => {
  it('is in the undo report, and running it leaves the work in the diff', () => {
    const made = undone();
    expect(made.report).toMatch(COMMAND);
    rebase(made, made.report);
    expect(w.git(w.repo, 'diff', '--name-only', 'main', made.branch)).toContain('docs/t71.md');
    review(made);
    const again = w.ship(['71']);
    expect(again.status, again.out).toBe(0);
    expect(w.has('docs', 't71.md')).toBe(true);
  });

  it('is what a delivery of the branch as it is prints, and no plain rebase', () => {
    const made = undone();
    for (const args of [['71'], ['71', '--auto'], ['71', '--dry-run']]) {
      const r = w.ship(args);
      expect(r.out, args.join(' ')).toMatch(COMMAND);
      expect(r.out).not.toMatch(/git rebase (origin\/)?main/);
    }
    expect(w.ship(['71']).out).toMatch(/STOPPED\s+start\s+§71 was undone on main/);
    rebase(made, w.ship(['71']).out);
    expect(w.git(w.repo, 'diff', '--name-only', 'main', made.branch)).toContain('docs/t71.md');
  });
});

describe('an update merge from main does not switch the guard off (F5)', { timeout: 120_000 }, () => {
  it('still stops: the merged revert removed the work from the branch', () => {
    const made = undone();
    rework(made);
    try {
      w.git(made.path, 'merge', '-q', '--no-ff', 'main', '-m', 'update from main');
    } catch {
      w.git(made.path, 'checkout', '--ours', `${made.dir}/metadata.yml`);
      w.commit(made.path, 'update from main');
    }
    const r = w.ship(['71']);
    expect(r.status, r.out).toBe(1);
    expect(r.out).toMatch(/STOPPED\s+start\s+§71 was undone on main/);
  });
});

describe('a new commit does not switch the guard off (F5)', { timeout: 120_000 }, () => {
  it('stops a plain delivery and --auto before anything is merged', () => {
    const made = undone();
    rework(made);
    const head = w.head();
    for (const args of [['71'], ['71', '--auto']]) {
      const r = w.ship(args);
      expect(r.status, r.out).toBe(1);
      expect(r.out).toMatch(/STOPPED\s+start\s+§71 was undone on main/);
    }
    expect(w.head()).toBe(head);
    // the printed command still keeps both the old work and the rework
    rebase(made, w.ship(['71']).out);
    expect(w.git(w.repo, 'diff', '--name-only', 'main', made.branch)).toMatch(/docs\/fix71\.md[\s\S]*docs\/t71\.md/);
  });

  it('makes "check deliver" refuse while main records the undo', () => {
    const made = undone();
    rework(made);
    const r = w.run('autonomy.mjs', ['check', '71', 'deliver']);
    expect(r.status, r.out).toBe(2);
    expect(r.stderr).toMatch(/main records §71 as lowered or undone/);
  });
});

describe('undo after the sampled read is recorded (F7, A1)', { timeout: 120_000 }, () => {
  const recorded = (result) => {
    w.auto(42);
    w.stop(42);
    w.auto(43); // the second auto-delivered change is sampled
    w.stop(43);
    w.change(w.repo, 'intents/43-t43/review.md', (t) => t.replace(/^(sampled: yes)$/m, `$1\nsample-result: ${result}`));
    w.commit(w.repo, '§43: sampled read recorded');
  };

  it.each(['found — wrong text', 'clean'])('keeps review.md on main with "%s"', (result) => {
    recorded(result);
    const r = w.ship(['43', '--undo', '--words', 'undo 43']);
    expect(r.status, r.out).toBe(0);
    expect(w.has('docs', 't43.md')).toBe(false);
    expect(w.has('docs', 't42.md')).toBe(true);
    expect(w.read('intents/43-t43/review.md')).toContain(`sample-result: ${result}`);
    expect(w.meta(43)).toMatch(/^status: in-review$/m);
    expect(w.git(w.repo, 'status', '--porcelain')).toBe('');
    expect(w.git(w.repo, 'log', '--format=%s', '-1')).toMatch(/^Revert §43:/);
  });

  it('still aborts on any other conflict, and the by-hand text names both reverts', () => {
    recorded('found — x');
    w.put(w.repo, 'docs/t43.md', 'changed since\n');
    w.commit(w.repo, 'later edit');
    const head = w.head();
    const r = w.ship(['43', '--undo', '--words', 'undo 43']);
    expect(r.status, r.out).toBe(1);
    expect(r.out).toMatch(/conflicts in docs\/t43\.md/);
    expect(r.out).toMatch(/git revert --no-commit [0-9a-f]{7,}[\s\S]*git revert --no-commit -m 1 [0-9a-f]{7,}/);
    expect(w.head()).toBe(head);
    expect(w.git(w.repo, 'status', '--porcelain')).toBe('');
  });
});
