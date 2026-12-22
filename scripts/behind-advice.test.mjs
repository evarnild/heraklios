// §126: for each of the four behind cases, every surface names the action
// `behindAdvice` names, and none advises a rebase of an intent branch.
import { describe, expect, it } from 'vitest';
import { behindAdvice } from './behind-advice-lib.mjs';
import { inboxItems } from './inbox-lib.mjs';
import { conflictStop } from './main-sync-lib.mjs';
import { behindLines, sessionBrief } from './session-lib.mjs';

const CLEAN = { result: 'would update' };
const CONFLICT = { result: 'conflict', paths: ['a.txt'] };
const CASES = [
  { name: 'behind and clean, no review', reviewed: false, check: CLEAN },
  { name: 'behind and clean, reviewed', reviewed: true, check: CLEAN },
  { name: 'behind and conflicting, no review', reviewed: false, check: CONFLICT },
  { name: 'behind and conflicting, reviewed', reviewed: true, check: CONFLICT },
];
const NO_REBASE = /git rebase|\brebase \d|rebase <id>/;

const entry = (auto) => ({ id: 1, title: 'T1', status: 'in-review', gates: 'I·S·P', auto, merged: null, blocked_by: [], blocked_by_open: [] });
const behindItems = (check, auto) => inboxItems([entry(auto)], { behind: [{ id: 1, behind: 2, update: check }] }).filter((i) => i.stop.startsWith('behind main'));
const stopText = () => conflictStop({ into: 'main', from: 'feat/1-s1', paths: ['a.txt'], ids: [], branch: 'feat/1-s1', id: '1', before: 'abcdef123' });
const brief = () => sessionBrief({ id: '1', slug: 's1', type: 'feature', branch: 'feat/1-s1', intentDir: 'intents/1-s1', port: 5201, coordinatorPath: '/repo' });

describe('the behind advice agrees across the surfaces', () => {
  for (const c of CASES) {
    describe(c.name, () => {
      it('npm run sessions prints the action and names the intent', () => {
        const lines = behindLines([{ id: '1', behind: 2, reviewed: c.reviewed, check: c.check, session: { state: 'idle' } }]);
        const advice = behindAdvice({ id: '<id>', reviewed: c.reviewed, check: c.check });
        expect(lines).toHaveLength(1);
        expect(lines[0]).toContain(advice.say);
        expect(lines[0]).toContain(advice.clause);
        expect(lines[0]).toContain('§1 (-2)');
        expect(lines[0]).not.toMatch(NO_REBASE);
      });

      it('the inbox answers with the same words', () => {
        const [item] = behindItems(c.check, '');
        expect(item.answer).toBe(behindAdvice({ id: 1, reviewed: c.reviewed, check: c.check }).say);
        expect(`${item.answer} ${item.stop}`).not.toMatch(NO_REBASE);
      });

      it('a run that covers the intent leaves only a conflict to a maintainer', () => {
        const got = behindItems(c.check, 'auto · r1').map((i) => i.answer);
        expect(got).toEqual(c.check === CONFLICT ? ['merge main into 1'] : []);
      });

      if (c.check !== CONFLICT) return;
      it('the delivery stop and the spawned brief name the merge route', () => {
        for (const text of [stopText(), brief()]) {
          expect(text).toContain('git merge main');
          expect(text).toContain('npm run push-branch -- 1');
          expect(text).not.toMatch(NO_REBASE);
        }
      });
    });
  }
});
