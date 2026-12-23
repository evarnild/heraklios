// §123 B19 and G2: loadInbox runs the update check per behind branch, and not the merge-tree under noMergeCheck.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { loadInbox } from './inbox-io.mjs';
import { commitIntent, makeTwoClones } from './test-support/two-clones.mjs';
import { sandboxGit } from './test-support/sandbox-git.mjs';

const made = [];
afterEach(() => {
  for (const c of made.splice(0)) c.cleanup();
});

/** Intent 5 on this computer with a worktree; the branch and main both change `same.txt`. */
function conflicting() {
  const c = makeTwoClones('h123i-');
  made.push(c);
  const git = sandboxGit(c.sandbox);
  commitIntent(c.b, 5, { holder: 'eric@new-lenovo', status: 'accepted', type: 'feature' });
  const file = join(c.b, 'intents', '5-s5', 'metadata.yml');
  writeFileSync(file, readFileSync(file, 'utf8').replace('intent_accepted:', 'intent_accepted: 2026-12-01'));
  git(c.b, 'commit', '-q', '-am', 'accepted');
  const wt = join(c.sandbox, 'wt5');
  git(c.b, 'worktree', 'add', '-q', '-b', 'feat/5-s5', wt, 'main');
  mkdirSync(wt, { recursive: true });
  writeFileSync(join(wt, 'same.txt'), 'own\n');
  git(wt, 'add', '.');
  git(wt, 'commit', '-q', '-m', 'own');
  writeFileSync(join(c.b, 'same.txt'), 'main\n');
  git(c.b, 'add', '.');
  git(c.b, 'commit', '-q', '-m', '§7: main');
  return c.b;
}
const behindItem = (items) => items.find((i) => i.id === 5 && /^behind main by/.test(i.stop));

describe('loadInbox with the update check', { timeout: 60_000 }, () => {
  it('shows merge main into <id> with the paths for a conflicting branch', () => {
    expect(behindItem(loadInbox(conflicting()))).toMatchObject({ kind: 'merge-main', stop: 'behind main by 1; conflict in same.txt', answer: 'merge main into 5' });
  });
  it('with noMergeCheck no merge-tree runs: the conflict reads as would update (G2)', () => {
    expect(behindItem(loadInbox(conflicting(), { noMergeCheck: true }))).toMatchObject({ kind: 'update', stop: 'behind main by 1', answer: 'update 5' });
  });
});
