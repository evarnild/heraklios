// §116 review round 3, F6 and F2: a recorded live-check approval that no longer
// counts (from before the current review under the level, or before an undo) is
// refused by delivery and read as missing by the queue, inbox and page.
// Throwaway repositories only.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createWorld } from './test-support/auto-world.mjs';
import { parseMetadata } from './intent-check-lib.mjs';
import { gateAllowed, nextStep } from '../tools/orchestrator/orchestrator-lib.mjs';
import * as page from '../tools/orchestrator/orchestrator-lib.mjs';

let w;
beforeEach(() => {
  w = createWorld();
});
afterEach(() => w.destroy());

const ok = (r) => expect(r.status, r.out).toBe(0);
const section = (second) => `\n## Live check\n\n1. **[agent]** a\n2. **[${second}]** b\n\nresult: pass\n- step 1 [agent]: pass\n- step 2 [${second}]: pass\n`;
const JUDGED = { live: 'owed', tail: section('agent, owner judges') };
const APPROVED = '2026-12-02T10:00Z tester@desk';
const branchMeta = (made) => readFileSync(join(made.path, made.dir, 'metadata.yml'), 'utf8');

/** Round 1 owes a judged live check and a maintainer approves it; round 2 brings new code and owes it again. */
function twoRounds(review = JUDGED) {
  const made = w.makeIntent(81, { ...review, approved: APPROVED });
  ok(w.run('autonomy.mjs', ['check', '81', 'deliver']));
  w.rework(made, { 'docs/t81-new.md': 'new\n' }, review);
  return made;
}

describe('an approval of an earlier round does not deliver a later one (F6)', { timeout: 180_000 }, () => {
  it('check deliver, --auto and a plain delivery refuse it', () => {
    twoRounds();
    const head = w.head();
    const check = w.run('autonomy.mjs', ['check', '81', 'deliver']);
    expect(check.status, check.out).toBe(2);
    expect(check.stderr).toMatch(/a live check is owed and not recorded: .*current review/);
    for (const args of [['81', '--auto'], ['81']]) {
      const r = w.ship(args);
      expect(r.status, r.out).toBe(1);
      expect(r.out, args.join(' ')).toMatch(/owed and not recorded/);
    }
    expect(w.head()).toBe(head);
    expect(w.onMain('docs/t81-new.md')).toBe(false);
  });

  it('the dry run names an owed live check apart from other check:intent failures (round 4 F10)', () => {
    twoRounds();
    const r = w.ship(['81', '--dry-run']);
    expect(r.out).toMatch(/WOULD STOP\s+preconditions\s+check-intent: npm run check:intent reports FAIL for the branch, only because a live check is owed and not recorded/);
    expect(r.out.match(/WOULD STOP/g)).toHaveLength(1);
  });

  it('stays refused after the level is lowered, until new words replace it', () => {
    const made = twoRounds();
    ok(w.run('autonomy.mjs', ['lower', '81', '--reason', 'live check owed']));
    expect(branchMeta(made)).toContain(APPROVED);
    w.commit(made.path, '§81: auto stopped: live check owed');
    expect(w.ship(['81']).status).toBe(1);
    const r = w.ship(['81', '--live-checked', 'live check approved again']);
    ok(r);
    expect(w.meta(81)).toMatch(/^live_checked: .*live check approved again/m);
  });

  it('an approval made after the current review counts', () => {
    const made = twoRounds();
    w.change(made.path, `${made.dir}/metadata.yml`, (t) => t.replace(APPROVED, '2026-12-03T10:00Z tester@desk'));
    w.commit(made.path, '§81: live check approved again');
    ok(w.run('autonomy.mjs', ['check', '81', 'deliver']));
  });

  it('an intent that never had the level is unchanged: the earlier approval delivers (A7)', () => {
    w.makeIntent(82, { ...JUDGED, approved: APPROVED, autonomy: 'supervised' });
    w.rework({ id: 82, path: join(w.sandbox, 'heraklios-wt', '82-t82'), dir: w.dirOf(82) }, { 'docs/t82-new.md': 'new\n' }, JUDGED);
    const r = w.ship(['82']);
    ok(r);
    expect(w.onMain('docs/t82-new.md')).toBe(true);
  });

  it('the coordinator replaces it by-auto when the new check is all-agent', () => {
    const made = twoRounds({ live: 'owed', tail: section('agent') });
    ok(w.run('autonomy.mjs', ['record-live-check', '81', '--recheck', '1,2', '--run', 'drain']));
    expect(branchMeta(made)).toMatch(/^live_checked: \S+ by-auto /m);
    ok(w.run('autonomy.mjs', ['check', '81', 'deliver']));
  });
});

/** §81 delivered by auto with an approval, undone, rebuilt, reviewed again and stopped for the new check. */
function undoneAndRebuilt() {
  const made = w.makeIntent(81, { ...JUDGED, approved: APPROVED });
  ok(w.ship(['81', '--auto']));
  const undo = w.ship(['81', '--undo', '--words', 'undo 81']);
  ok(undo);
  expect(undo.out).toMatch(/`auto_round:`/);
  w.followAdvice(made, undo.out);
  w.rework(made, { 'docs/t81-new.md': 'new\n' }, JUDGED);
  if (!branchMeta(made).includes(APPROVED)) {
    w.change(made.path, `${made.dir}/metadata.yml`, (t) => t.replace(/^live_checked:.*$/m, `live_checked: ${APPROVED}`));
    w.commit(made.path, '§81: replayed approval');
  }
  w.change(made.path, `${made.dir}/metadata.yml`, (t) => `${t.replace(/^auto_(stopped|authorized):.*\n/gm, '')}auto_authorized: 2026-12-01T10:00Z by-agent tester@desk\nauto_stopped: live check owed\n`);
  w.commit(made.path, '§81: auto stopped: live check owed');
  return made;
}

describe('the queue, the inbox and the page ask again (F2)', { timeout: 180_000 }, () => {
  it('after an undo and the printed rebase', () => {
    const made = undoneAndRebuilt();
    const queue = w.run('queue.mjs', ['--json', '--no-fetch']);
    const row = Object.values(JSON.parse(queue.stdout)).flat().find((i) => i.id === 81);
    expect([row.live_checked, row.approval_void]).toEqual([false, true]);
    const inbox = JSON.parse(w.run('inbox.mjs', ['--json']).stdout);
    expect(JSON.stringify(inbox)).toContain('live check owed');
    const metadata = page.countedRecord(parseMetadata(branchMeta(made)), row);
    const reviewHeader = { verdict: 'attest', 'live-check': 'owed' };
    expect(gateAllowed('live_checked', { metadata, reviewHeader, liveResult: 'pass' })).toEqual({ ok: true });
    expect(nextStep({ metadata: { ...metadata, status: 'in-review' }, reviewHeader, liveResult: 'pass', worktree: { exists: true }, files: { spec: true, plan: true } }).gate).toBe('live_checked');
  });
});
