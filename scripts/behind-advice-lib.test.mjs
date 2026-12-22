// §126 T2: `behindAdvice`'s case table, row by row.
import { describe, expect, it } from 'vitest';
import { behindAdvice, LINE_HEADS } from './behind-advice-lib.mjs';

const of = (check, reviewed = false) => behindAdvice({ id: 4, reviewed, check });
const skipped = (key) => ({ result: 'skipped', key, reason: key });

describe('behindAdvice', () => {
  it('a conflict is the merge route, reviewed or not, never an update', () => {
    expect(of({ result: 'conflict', paths: ['a'] })).toEqual({ action: 'merge-main', say: 'merge main into 4', clause: '' });
    expect(of({ result: 'conflict', paths: ['a'] }, true)).toEqual({ action: 'merge-main', say: 'merge main into 4', clause: 'then /review: a new round' });
  });
  it('a branch a session holds gets the merge notice', () => {
    expect(of(skipped('session'), true)).toEqual({ action: 'notice', say: 'send §4 the merge notice', clause: '' });
  });
  it('a skip only a maintainer can clear is by hand, with the reason, reviewed or not', () => {
    for (const key of ['origin-ahead', 'diverged', 'in-progress', 'prior-merge']) {
      for (const reviewed of [false, true]) {
        expect(of(skipped(key), reviewed)).toEqual({ action: 'by-hand', say: `update \u00a74 by hand: ${key}`, clause: '' });
      }
    }
  });
  it('gives nothing when up to date, with no commits of its own, or held by another', () => {
    for (const check of [{ result: 'up to date' }, skipped('no-own-commits'), skipped('holder')]) expect(of(check)).toBeNull();
  });
  it('a clean branch is an update, and a reviewed one says the review stays', () => {
    expect(of({ result: 'would update' })).toEqual({ action: 'update', say: 'update 4', clause: '' });
    expect(of({ result: 'would update' }, true).clause).toBe('keeps the review; deliver also merges it as is');
  });
  it('falls back to an update, never to a conflict route', () => {
    for (const check of [{ result: 'refused', reason: 'x' }, skipped('dirty'), { result: 'new thing' }, undefined]) {
      expect(of(check).action).toBe('update');
    }
  });
  it('has one head per action and review state', () => {
    expect(LINE_HEADS).toEqual([
      'Behind main (update <id>)',
      'Behind main, reviewed (update <id>: keeps the review; deliver also merges it as is)',
      'Behind main, conflicts (merge main into <id>)',
      'Behind main, reviewed, conflicts (merge main into <id>, then /review: a new round)',
      'Behind main, held by a session (send §<id> the merge notice)',
      'Behind main, reviewed, held by a session (send §<id> the merge notice)',
      'Behind main, by hand (update §<id> by hand: <reason>)',
      'Behind main, reviewed, by hand (update §<id> by hand: <reason>)',
    ]);
  });
});
