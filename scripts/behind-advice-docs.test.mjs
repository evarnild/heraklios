// §126 T4: the skills and the policy name the same actions the tools print.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { CONFLICT_COMMANDS, LINE_HEADS, NOTICE } from './behind-advice-lib.mjs';
import { sessionBrief } from './session-lib.mjs';

/** Whitespace collapsed and quote marks dropped, so a wrapped or quoted sentence matches. */
const flatText = (t) => t.replace(/\s+/g, ' ').replace(/(?:^| )> /g, ' ');
const flat = (f) => flatText(readFileSync(f, 'utf8'));

/** Who does the merge on the owner's request (§126 F4), the same sentence in each skill. */
const WHO_MERGES =
  "On the owner's `merge main into <id>`, the coordinator launches an implementer in the worktree, quoting those words in its brief, to merge `main`, resolve, `git add` the resolved files, verify, commit and push the branch; past a review this is a new round";

/** §126 F10: a held worktree gets no implementer. */
const HELD = 'If a session holds the worktree when those words arrive, the coordinator launches nothing and answers with `send §<id> the merge notice`.';

/** §126 F14: a red verify, and what the phrase does not do. */
const RED = 'On a red `npm run verify` the implementer commits and pushes nothing, leaves the merge in place and reports.';
const ONLY_STARTS = '`merge main into <id>` only starts the merge: once the merge is pushed, the coordinator clears `auto_stopped` when it is `update from main conflict`, or when the merge makes the `attest` or `escalate` review of round `auto_round` past as `/auto` step 1 says (its own commit on the branch, then `npm run push-branch -- <id>`), and any other stop stays; the run then goes on with `/auto <id>` or `/drain` as its stop allows.';

/** §126 F6: what makes a review past once the stop is cleared, and how a drain leaves an open merge. */
const REVIEW_PAST =
  'The `attest` or `escalate` review of round `auto_round` is past when `npm run deliver -- <id> --dry-run` names a merge after its `reviewed-commit` as `not a clean merge of main` (as after a resolved conflict; `REVIEW-POLICY.md` → "Merging" rule 1): the next round is then `auto_round` + 1, through the cap in step 5, item 1.';
const DRAIN_STOPPED = 'For the drain, such an intent has stopped for this drain and is named in its last output, so the loop can end.';

const ROUTE = '(`git merge --no-commit main`, resolve, `git add <resolved files>`, `npm run verify`, `git commit --no-edit`, `npm run push-branch -- <id>`)';

/** §126, after round 3 (F1): nothing is written beside an open merge. */
const MERGE_OPEN = "While a merge is open in the intent's worktree (`git -C <worktree> rev-parse -q --verify MERGE_HEAD` prints a commit), `/auto` and `/drain` write and commit nothing there, not even a resume commit or a stop reason: they stop and say so, until the merge is finished on a green `npm run verify` or aborted on the owner's word.";

/** §126, after round 3 (F5): no second agent in one worktree. */
const BUSY = '`merge main into <id>` launches nothing while an agent the coordinator launched still works in that worktree: it waits until that agent ends.';

/** §126 F9: the one merge an implementer may make, in its own definition and in /spawn's brief. */
const EXCEPTION = "only when launched for the owner's `merge main into <id>`, quoted in the brief, it merges `main` into the intent's own branch, in its worktree, pushes that branch with `npm run push-branch -- <id>`, and does nothing else.";

/** The same exception in /spawn's brief, which speaks to the implementer. */
const BRIEF_EXCEPTION = "only when you are launched for the owner's `merge main into <id>`, quoted in this brief, you merge `main` into the intent's own branch, in your worktree, push that branch with `npm run push-branch -- <id>`, and do nothing else.";

/** The `/auto` resume row and step 5 item 1a of the update conflict. */
const autoPlaces = () => {
  const skill = flat('.claude/skills/auto/SKILL.md');
  return [/\| update from main conflict \|[^|]*\|/.exec(skill)?.[0] ?? '', /1a\. \*\*Update from `main`.*?- `red`:/.exec(skill)?.[0] ?? ''];
};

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
    expect(NOTICE).toMatch(/`git merge --no-commit main`.*resolve any conflict and `git add` the resolved files, `npm run verify`, `git commit --no-edit`, then `npm run push-branch -- <id>`/);
    expect(skill).not.toContain('Rebase `<branch>`');
    expect(skill).not.toMatch(/rebase notice/);
  });
  it('drafts a notice for a held row only, and sends it on its own phrase (F10, F11)', () => {
    expect(skill).toContain('For a `merge main into <id>` row draft no notice: no session holds that worktree. For a `send §<id> the merge notice` row only, draft the merge notice:');
    expect(skill).toContain("Send it only on the owner's word (`send §<id> the merge notice`), never by yourself.");
    expect(skill).toContain("draft the merge notice for each `send §<id> the merge notice` row only (sent only on the owner's word), and suggest");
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
  it('CLAUDE.md gives each phrase one meaning (F10)', () => {
    expect(flat('CLAUDE.md')).toContain(
      "sends a merge notice only for a branch a session holds, on the owner's word (`send §<id> the merge notice`); on the owner's `merge main into <id>` it launches an implementer in the worktree, or, where a session holds that worktree, launches nothing and answers with the other phrase.",
    );
  });
  it('/auto names the merge request in its resume row and in step 5 item 1a', () => {
    const [row, item] = autoPlaces();
    expect(row).toContain(WHO_MERGES);
    expect(item).toContain(`You never resolve it. ${WHO_MERGES}`);
    expect(row).toContain('a conflict on a branch with no review yet goes on at step 5 item 1a');
  });
  it('the /drain and /sessions skills name who merges (F4)', () => {
    for (const f of ['.claude/skills/drain/SKILL.md', '.claude/skills/sessions/SKILL.md']) expect(flat(f)).toContain(WHO_MERGES);
  });
  it('/auto, /drain and /sessions say what a held worktree, a red verify and the phrase itself do (F10, F14)', () => {
    const places = [...autoPlaces(), flat('.claude/skills/drain/SKILL.md'), flat('.claude/skills/sessions/SKILL.md')];
    for (const text of places) for (const sentence of [HELD, RED, ONLY_STARTS]) expect(text).toContain(sentence);
  });
  it('/auto says what an open merge stops, where it writes: resume, update skip and stop (F1)', () => {
    const skill = flat('.claude/skills/auto/SKILL.md');
    const between = (from, to) => skill.slice(skill.indexOf(from), skill.indexOf(to, skill.indexOf(from)));
    expect(between('## 1. Start or resume', '1. Read `metadata.yml`')).toContain(MERGE_OPEN);
    expect(between('`up to date` or `skipped: <reason>`: go on', '- `conflict` or `not clean`')).toContain(`go on, except as follows. ${MERGE_OPEN}`);
    expect(between('## 9. Every stop is visible', '1. Write `auto_round: <n>`')).toContain(MERGE_OPEN);
  });
  it('/drain and /sessions say the same about an open merge (F1)', () => {
    const drain = flat('.claude/skills/drain/SKILL.md');
    expect(drain.slice(drain.indexOf('## 1. Start'), drain.indexOf('## 2. A pass'))).toContain(MERGE_OPEN);
    expect(flat('.claude/skills/sessions/SKILL.md')).toContain(`${ONLY_STARTS} ${MERGE_OPEN}`);
  });
  it('/auto resumes a cleared stop past a resolved merge with a new round (F6)', () => {
    expect(flat('.claude/skills/auto/SKILL.md')).toContain(`review is redone as the same round. ${REVIEW_PAST}`);
  });
  it('/drain ends over an intent with an open merge (F1)', () => {
    expect(flat('.claude/skills/drain/SKILL.md')).toContain(`${MERGE_OPEN} ${DRAIN_STOPPED}`);
  });
  it('the three places that limit the dry run allow the resume check (F6)', () => {
    const auto = flat('.claude/skills/auto/SKILL.md');
    expect(auto).toContain('You never run `/deliver` or `npm run deliver` except `npm run deliver -- <id> --dry-run` at step 8 and for the resume check in step 1.');
    expect(auto).toContain('(the coordinator alone runs `--dry-run` at step 8 and for the resume check in step 1)');
    expect(flat('.claude/skills/drain/SKILL.md')).toContain('`npm run deliver -- <id> --dry-run` at `/auto` step 8 and for the resume check in its step 1).');
  });
  it('the launch waits for an agent already in the worktree, beside the held-session rule (F5)', () => {
    for (const text of [...autoPlaces(), flat('.claude/skills/drain/SKILL.md'), flat('.claude/skills/sessions/SKILL.md')]) expect(text).toContain(`${HELD} ${BUSY}`);
    expect(flat('CLAUDE.md')).toContain(`launches nothing and answers with the other phrase. ${BUSY} A maintainer merges`);
  });
  it('the /auto, /drain and /sessions skills give the commands, verify before commit (F5)', () => {
    for (const f of ['.claude/skills/auto/SKILL.md', '.claude/skills/drain/SKILL.md', '.claude/skills/sessions/SKILL.md']) {
      expect(flat(f)).toContain(ROUTE);
    }
  });
  it('/auto step 10 excepts only the implementer launched for that request (F4)', () => {
    expect(flat('.claude/skills/auto/SKILL.md')).toContain(
      "you never do, except an implementer launched for the owner's `merge main into <id>`: it merges `main` into the intent's own branch, in its worktree, and nothing else",
    );
  });
  it('the implementer definitions and the /spawn brief carry the one exception, no wider (F9)', () => {
    for (const f of ['.claude/agents/heraklios-implementer.md', '.codex/agents/heraklios-implementer.toml']) {
      expect(flat(f)).toContain(`an implementer never merges, with one exception: ${EXCEPTION}`);
    }
    expect(flat('.claude/agents/heraklios-implementer.md')).toContain("Pushes only the intent's own branch, through `npm run push-branch`; never touches main, and merges only as rule 6 allows.");
    expect(flat('.claude/skills/spawn/SKILL.md')).toContain(
      `The brief also says: "the coordinator may merge \`main\` into the branch between steps, never while you work; you never do, with one exception: ${BRIEF_EXCEPTION}"`,
    );
  });
  it('the exception adds a push and keeps every push limit beside it (F9, F4)', () => {
    for (const f of ['.claude/agents/heraklios-implementer.md', '.codex/agents/heraklios-implementer.toml']) {
      expect(flat(f)).toContain('push only the intent\'s own branch through `npm run push-branch -- <id>` (never forced, never');
      expect(flat(f)).toMatch(/\(never forced, never `?main`?, never another branch, never a raw `?git push`?\)/);
    }
  });
  it('the five push lists name the merge asked for with merge main into <id>', () => {
    const MAINTAINER = 'and after the merge a maintainer asked for with `merge main into <id>`';
    expect(flat('CLAUDE.md')).toContain(`and the implementer after each \`## Progress\` commit and its \`in-review\` commit, ${MAINTAINER}. The reviewer, live checker and KonMari agents push nothing.`);
    expect(flat('README.md')).toContain(`and the implementer after each \`## Progress\` entry and its \`in-review\` commit, ${MAINTAINER}.`);
    expect(flat('tools/orchestrator/orchestrator-lib.mjs')).toContain(`Run it after each \`## Progress\` commit and after the \`in-review\` commit, ${MAINTAINER}; on`);
    expect(flat('.claude/skills/spawn/SKILL.md')).toContain(
      'The implementer pushes its own branch the same way after each `## Progress` commit and its `in-review` commit, and after the merge the owner asked for with `merge main into <id>`.',
    );
    const brief = flatText(sessionBrief({ id: '7', slug: 's', type: 'fix', branch: 'fix/7-s', intentDir: 'intents/7-s', port: 5207, coordinatorPath: '/repo' }));
    expect(brief).toContain(
      "intent's own branch through `npm run push-branch -- 7`: never forced, never `main`, never another branch; never a raw `git push` (after each `## Progress` commit and after the `in-review` commit, and after the merge the owner asked for with `merge main into 7`).",
    );
  });
  it('the spawned brief keeps the owner word and the review limits (F11, F14)', () => {
    const brief = flatText(sessionBrief({ id: '7', slug: 's', type: 'fix', branch: 'fix/7-s', intentDir: 'intents/7-s', port: 5207, coordinatorPath: '/repo' }));
    expect(brief).toContain(
      "- On the owner's merge notice (`main` moved), run `git merge --no-commit main` in this worktree, never a rebase (push-branch never forces a push); resolve any conflict and `git add` the resolved files, `npm run verify`, `git commit --no-edit`, then `npm run push-branch -- 7`. A clean merge keeps a committed review (§123); a conflict resolved after a review means a new review round (§113).",
    );
  });
  it('README.md names the inbox words for a conflict, never a rebase (F11)', () => {
    const readme = flat('README.md');
    expect(readme).toContain('(the inbox says `merge main into <id>, then /drain`)');
    expect(readme).toContain('open branches now behind `main` as a conflict (`merge main into <id>`) for the owner to ask for');
  });
  it('REVIEW-POLICY.md gives the worktree commands in its conflict sentence', () => {
    const sentence = /A merge that conflicts is aborted.*?The one conflict deliver settles/.exec(flat('REVIEW-POLICY.md'))?.[0] ?? '';
    const at = CONFLICT_COMMANDS.map((command) => sentence.indexOf(`\`${command}\``));
    expect(CONFLICT_COMMANDS).toEqual(['git merge --no-commit main', 'git add <resolved files>', 'npm run verify', 'git commit --no-edit', 'npm run push-branch -- <id>']);
    expect(at.every((i) => i >= 0)).toBe(true);
    expect(at).toEqual([...at].sort((a, b) => a - b));
    expect(sentence).not.toContain('git rebase origin/main');
    expect(sentence).toContain('never a rebase, which `push-branch` cannot follow');
  });
});
