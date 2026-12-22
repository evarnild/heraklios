// §126 T4: the skills and the policy name the same actions the tools print.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { CONFLICT_COMMANDS, LINE_HEADS, NOTICE } from './behind-advice-lib.mjs';

/** Whitespace collapsed and quote marks dropped, so a wrapped or quoted sentence matches. */
const flat = (f) => readFileSync(f, 'utf8').replace(/\s+/g, ' ').replace(/(?:^| )> /g, ' ');

/** Who does the merge on the owner's request (§126 F4), the same sentence in each skill. */
const WHO_MERGES =
  "On the owner's `merge main into <id>`, the coordinator launches an implementer in the worktree to merge `main`, resolve, verify, commit and push the branch; past a review this is a new round";

describe('the /sessions skill (§126)', () => {
  const skill = flat('.claude/skills/sessions/SKILL.md');
  it('lists every behind line as npm run sessions prints it', () => {
    for (const head of LINE_HEADS) expect(skill).toContain(head);
  });
  it('says what a by-hand row and a dirty worktree need (F1)', () => {
    expect(skill).toContain('For a `by hand` row send nothing: report the reason it names, which the owner clears.');
    expect(skill).toContain('`npm run update-branch -- <id>` merges it, or names why it cannot');
    expect(skill).toContain('A worktree with uncommitted changes is skipped until it is clean, even when a session holds it.');
    expect(skill).not.toContain('it is brought up to date by a merge');
  });
  it('drafts the merge notice, sent on the owner word, and no rebase notice', () => {
    expect(skill).toContain(NOTICE);
    expect(NOTICE).toMatch(/`git merge --no-commit main`.*`npm run verify`, `git commit`, then `npm run push-branch -- <id>`/);
    expect(skill).toContain("Send it only on the owner's word");
    expect(skill).not.toContain('Rebase `<branch>`');
    expect(skill).not.toMatch(/rebase notice/);
  });
});

describe('the other places name the merge route (§126)', () => {
  for (const f of ['.claude/skills/drain/SKILL.md', '.claude/skills/auto/SKILL.md', 'CLAUDE.md', 'README.md']) {
    it(`${f} says merge main into <id>, never rebase <id>`, () => {
      expect(flat(f)).toContain('merge main into <id>');
      expect(flat(f)).not.toContain('`rebase <id>');
      expect(flat(f)).not.toMatch(/maintainer rebases|rebase notice|rebase <id>/i);
    });
  }
  it('CLAUDE.md sends a merge notice for a conflict or a held branch only, on the owner word (F3)', () => {
    expect(flat('CLAUDE.md')).toContain("sends a merge notice only for a conflict or a branch a session holds, on the owner's word (`merge main into <id>` or `send §<id> the merge notice`)");
  });
  it('/auto names the merge request in its resume row and in step 5 item 1a', () => {
    const skill = flat('.claude/skills/auto/SKILL.md');
    const row = /\| update from main conflict \|[^|]*\|/.exec(skill)?.[0] ?? '';
    expect(row).toContain(WHO_MERGES);
    const item = /1a\. \*\*Update from `main`.*?- `red`:/.exec(skill)?.[0] ?? '';
    expect(item).toContain(`You never resolve it. ${WHO_MERGES}`);
  });
  it('the /drain and /sessions skills name who merges (F4)', () => {
    for (const f of ['.claude/skills/drain/SKILL.md', '.claude/skills/sessions/SKILL.md']) expect(flat(f)).toContain(WHO_MERGES);
  });
  it('the /auto, /drain and /sessions skills give the commands, verify before commit (F5)', () => {
    for (const f of ['.claude/skills/auto/SKILL.md', '.claude/skills/drain/SKILL.md', '.claude/skills/sessions/SKILL.md']) {
      expect(flat(f)).toContain('(`git merge --no-commit main`, resolve, `npm run verify`, `git commit`, `npm run push-branch -- <id>`)');
    }
  });
  it('/auto step 10 excepts only the implementer launched for that request (F4)', () => {
    expect(flat('.claude/skills/auto/SKILL.md')).toContain(
      "you never do, except an implementer launched for the owner's `merge main into <id>`: it merges `main` into the intent's own branch, in its worktree, and nothing else",
    );
  });
  it('REVIEW-POLICY.md gives the worktree commands in its conflict sentence', () => {
    const sentence = /A merge that conflicts is aborted.*?The one conflict deliver settles/.exec(flat('REVIEW-POLICY.md'))?.[0] ?? '';
    const at = CONFLICT_COMMANDS.map((command) => sentence.indexOf(`\`${command}\``));
    expect(CONFLICT_COMMANDS).toEqual(['git merge --no-commit main', 'npm run verify', 'git commit', 'npm run push-branch -- <id>']);
    expect(at.every((i) => i >= 0)).toBe(true);
    expect(at).toEqual([...at].sort((a, b) => a - b));
    expect(sentence).not.toContain('git rebase origin/main');
  });
});
