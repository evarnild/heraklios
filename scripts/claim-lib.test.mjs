import { describe, expect, it } from 'vitest';
import { claimCommit, draftProblems, pastClaiming, recordOnly, refusalText, rejectedText, renumber, renumberedText, takenElsewhere, unclaimedText } from './claim-lib.mjs';

const c = (hash, files, parents = ['p']) => ({ hash, parents, subject: `s ${hash}`, files: files.map(([status, path]) => ({ status, path })) });

describe('recordOnly', () => {
  it('accepts paths under intents/ and refuses anything else', () => {
    expect(recordOnly(c('a', [['A', 'intents/a/b.md'], ['M', 'intents/9-x/metadata.yml']]))).toBeNull();
    for (const bad of ['docs/x.md', 'package.json', 'intentsx/a']) {
      expect(recordOnly(c('a', [['M', 'intents/a/b.md'], ['M', bad]])), bad).toContain(bad);
    }
  });
  it('refuses a merge commit', () => {
    expect(recordOnly(c('m', [['M', 'intents/a/b.md']], ['p', 'q']))).toContain('merge');
  });
});

describe('claimCommit', () => {
  it('finds the commit that adds the folder', () => {
    const hit = claimCommit([c('a', [['M', 'intents/1-x/metadata.yml']]), c('b', [['A', 'intents/7-a/intent.md'], ['A', 'intents/7-a/metadata.yml']])], 7);
    expect(hit.commit.hash).toBe('b');
    expect(hit.dir).toBe('7-a');
    expect(hit.problem).toBeNull();
  });
  it('is null when no commit adds it', () => {
    expect(claimCommit([c('a', [['M', 'intents/7-a/metadata.yml']])], 7)).toBeNull();
    expect(claimCommit([c('a', [['A', 'intents/70-a/metadata.yml']])], 7)).toBeNull();
  });
  it('flags a commit with a second folder or another file', () => {
    expect(claimCommit([c('a', [['A', 'intents/7-a/metadata.yml'], ['A', 'intents/8-b/metadata.yml']])], 7).problem).toContain('intents/8-b');
    expect(claimCommit([c('a', [['A', 'intents/7-a/metadata.yml'], ['M', 'README.md']])], 7).problem).toContain('README.md');
  });
});

describe('draftProblems', () => {
  const me = 'eric@old-lenovo';
  const draft = `id: 7\nslug: a\nholder: ${me}\ntype: feature\nstatus: draft\nintent_accepted:\nspec_accepted:\nplan_approved:\nlive_checked:\n`;
  it('passes a clean draft', () => {
    expect(draftProblems(draft, me)).toEqual([]);
  });
  it('flags a gate in either form', () => {
    expect(draftProblems(draft.replace('plan_approved:', 'plan_approved: 2026-12-19 by-agent'), me).join()).toContain('plan_approved');
    expect(draftProblems(draft.replace('intent_accepted:', 'intent_accepted: 2026-12-19T10:00Z eric@old-lenovo'), me).join()).toContain('intent_accepted');
    expect(draftProblems(draft.replace('intent_accepted:', 'intent_accepted: 2026-12-19'), me).join()).toContain('intent_accepted');
  });
  it('flags another holder, an empty one and another status', () => {
    expect(draftProblems(draft.replace(me, 'eric@new-lenovo'), me).join()).toContain('eric@new-lenovo');
    expect(draftProblems(draft.replace(`holder: ${me}\n`, 'holder:\n'), me).join()).toContain('holder');
    expect(draftProblems(draft.replace('status: draft', 'status: accepted'), me).join()).toContain('status');
  });
});

describe('takenElsewhere and pastClaiming', () => {
  it('ignores our own folder and names the ref of another', () => {
    expect(takenElsewhere(7, { 'origin/main': ['7-a', '1-x'] }, '7-a')).toBeNull();
    expect(takenElsewhere(7, { 'origin/main': ['1-x'], 'origin/feat/7-b': ['7-b'] }, '7-a')).toEqual({ ref: 'origin/feat/7-b', dir: '7-b' });
    expect(takenElsewhere(7, { 'origin/main': ['70-z'] }, '7-a')).toBeNull();
  });
  it('refuses a folder with a spec, a branch, a worktree or a later commit', () => {
    expect(pastClaiming({ files: ['intent.md', 'metadata.yml'] })).toBeNull();
    expect(pastClaiming({ files: ['intent.md', 'metadata.yml', 'spec.md'] })).toContain('spec.md');
    expect(pastClaiming({ branches: ['feat/111-x'] })).toContain('branch');
    expect(pastClaiming({ branches: ['origin/feat/111-x'] })).toContain('branch');
    expect(pastClaiming({ worktrees: ['/w/111-x'] })).toContain('worktree');
    expect(pastClaiming({ laterCommitsTouching: ['abc1234'] })).toContain('abc1234');
  });
});

describe('renumber', () => {
  const S = '\u00a7';
  const intentText = `# ${S}111 \u2014 Title\r\n\r\nSee ${S}111 and ${S}111.2 but not ${S}1110, ${S}1111 or ${S}11.\r\n`;
  const metadataText = 'id: 111\r\nslug: intent-x\r\ntitle: ' + `${S}111 stays slug\r\n# stamp 2026-12-19T10:00Z\r\n`;
  const message = `${S}111: intent drafted (by /intent; claimed by eric@old-lenovo 2026-12-19T10:00Z)`;
  const out = renumber({ oldId: 111, newId: 114, dir: '111-intent-x', intentText, metadataText, message });
  it('rewrites the folder, id, title, in-text ids and the message', () => {
    expect(out.dir).toBe('114-intent-x');
    expect(out.intentText).toBe(`# ${S}114 \u2014 Title\r\n\r\nSee ${S}114 and ${S}114.2 but not ${S}1110, ${S}1111 or ${S}11.\r\n`);
    expect(out.metadataText).toBe('id: 114\r\nslug: intent-x\r\ntitle: ' + `${S}114 stays slug\r\n# stamp 2026-12-19T10:00Z\r\n`);
    expect(out.message).toBe(`${S}114: intent drafted (by /intent; claimed by eric@old-lenovo 2026-12-19T10:00Z)`);
  });
  it('leaves every other byte alone (CRLF kept, slug kept)', () => {
    expect(out.metadataText).toContain('slug: intent-x\r\n');
    expect(out.intentText.split('\r\n').length).toBe(intentText.split('\r\n').length);
  });
});

describe('texts', () => {
  it('say what B11 and B12 say', () => {
    expect(unclaimedText(7)).toBe('\u00a77 is unclaimed: the other computer may take the same id. Claim it with npm run claim -- 7 before you start its spec or plan.');
    expect(renumberedText(7, 8, 'eric@old-lenovo')).toBe('renumbered \u00a77 \u2192 \u00a78 (\u00a77 was claimed from eric@old-lenovo first)');
    expect(renumberedText(7, 8, null)).toContain('holder unknown');
  });
  it('a non-race rejection says it renumbered or rewrote nothing, never the old "Nothing was" (F21)', () => {
    const t = rejectedText('remote: declined', 7);
    expect(t).toContain('remote: declined');
    expect(t).toContain('This rejection renumbered or rewrote nothing.');
    expect(t).not.toContain('Nothing was renumbered');
  });
  it('the refusal names each commit and points at deliver', () => {
    const t = refusalText([{ hash: 'abcdef123', subject: 'fix x', reason: 'touches a, outside intents/' }]);
    expect(t).toContain('abcdef1 fix x');
    expect(t).toContain('npm run deliver');
  });
  it('a refused delivery merge ends with push main first (\u00a7116 B16)', () => {
    const t = refusalText([{ hash: 'abcdef123', subject: 'Merge \u00a75: T', reason: 'is a merge commit, not a record' }]);
    expect(t.endsWith('say `push main` first, or `--no-claim`')).toBe(true);
    expect(refusalText([{ hash: 'a', subject: 'Merge origin/main into main', reason: 'x' }])).not.toContain('push main');
  });
});
