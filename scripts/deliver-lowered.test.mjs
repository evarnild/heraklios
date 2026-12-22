// §116 F9 (A3): a lowering or an undo leaves no record that only a hand edit
// could repair. Throwaway repositories only.
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createWorld } from './test-support/auto-world.mjs';

let w;
beforeEach(() => {
  w = createWorld();
});
afterEach(() => w.destroy());

const LIVE = { live: 'owed', tail: '\n## Live check\n\n1. **[agent]** a\n2. **[agent]** b\n\nresult: pass\n- step 1 [agent]: pass\n- step 2 [agent]: pass\n' };
const branchMeta = (made) => readFileSync(join(made.path, made.dir, 'metadata.yml'), 'utf8');

/** §81 with its live check recorded by-auto on the branch. */
const recorded = () => {
  const made = w.makeIntent(81, LIVE);
  const r = w.run('autonomy.mjs', ['record-live-check', '81', '--recheck', '1,2', '--run', '/drain']);
  expect(r.status, r.out).toBe(0);
  expect(branchMeta(made)).toMatch(/^live_checked: \S+ by-auto /m);
  return made;
};

describe('lowering after a by-auto live check (F9, A3)', { timeout: 120_000 }, () => {
  it('empties the record, so check:intent says only that it is owed and /deliver --live-checked works', () => {
    const made = recorded();
    const low = w.run('autonomy.mjs', ['lower', '81', '--reason', 'ship dry-run blocked']);
    expect(low.status, low.out).toBe(0);
    expect(branchMeta(made)).toMatch(/^live_checked:$/m);
    expect(branchMeta(made)).toMatch(/^autonomy: supervised/m);
    w.commit(made.path, '§81: auto stopped');
    const check = w.run('check-intent.mjs', [made.branch]);
    expect(check.out).not.toMatch(/by-auto/); // only the ordinary "owed" error is left
    expect(check.out.match(/^ {2}error: .*/gm)).toEqual([expect.stringContaining('A live check is owed and not recorded')]);
    const ship = w.ship(['81', '--live-checked', 'live check approved 81']);
    expect(ship.status, ship.out).toBe(0);
    expect(w.meta(81)).toMatch(/^live_checked: \S+ by-agent tester@desk/m);
  });

  it('empties it too when the level already reads supervised', () => {
    const made = recorded();
    w.change(made.path, `${made.dir}/metadata.yml`, (t) => t.replace(/^autonomy: .*$/m, 'autonomy: supervised'));
    w.commit(made.path, '§81: supervised by hand');
    const low = w.run('autonomy.mjs', ['lower', '81', '--reason', 'x']);
    expect(low.status, low.out).toBe(0);
    expect(branchMeta(made)).toMatch(/^live_checked:$/m);
  });

  it('never empties a person\u2019s record', () => {
    const person = 'live_checked: 2026-12-02T10:00Z tester@desk';
    const made = w.makeIntent(82);
    w.change(made.path, `${made.dir}/metadata.yml`, (t) => t.replace(/^live_checked:$/m, person));
    w.commit(made.path, '§82: live check');
    expect(w.run('autonomy.mjs', ['lower', '82', '--reason', 'x']).status).toBe(0);
    expect(branchMeta(made)).toContain(person);
  });

  it('lets --live-checked replace a by-auto value whose level is gone', () => {
    const made = recorded();
    w.change(made.path, `${made.dir}/metadata.yml`, (t) => t.replace(/^autonomy: .*$/m, 'autonomy: supervised'));
    w.commit(made.path, '§81: supervised by hand');
    const ship = w.ship(['81', '--live-checked', 'live check approved 81']);
    expect(ship.status, ship.out).toBe(0);
    expect(w.meta(81)).toMatch(/^live_checked: \S+ by-agent tester@desk/m);
  });
});

describe('an undo empties any live_checked: (A3)', { timeout: 120_000 }, () => {
  it.each(['2026-12-02T10:00Z tester@desk', '2026-12-02T10:00Z by-agent tester@desk'])('%s', (value) => {
    const made = w.makeIntent(83);
    w.change(made.path, `${made.dir}/metadata.yml`, (t) => t.replace(/^live_checked:$/m, `live_checked: ${value}`));
    w.commit(made.path, '§83: live check');
    expect(w.ship(['83', '--auto']).status).toBe(0);
    expect(w.ship(['83', '--undo', '--words', 'u']).status).toBe(0);
    expect(w.meta(83)).toMatch(/^live_checked:$/m);
  });
});
