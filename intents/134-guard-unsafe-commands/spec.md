<!-- generated-by: heraklios/spec@0.2.0 -->
# §134 spec — Commands that can lose work or publish it are stopped before they run, unless a maintainer says yes

Accepted intent: [intent.md](intent.md)

Written against `main` at `387877b8`. The behaviours are written as if every
recommendation below is taken; a line that depends on one is marked *(Q<n>)*.

The **guard** is a Claude Code hook: a small program that Claude Code starts
before a command runs, and that can let it pass, ask the person, or refuse it. A
**background agent** is one started by a session, such as an implementer or a
reviewer; nobody is there to answer it.

## Decisions

What you decide: Nothing open: Q1-Q4 are answered below.

### Open questions

**Q1. What happens to a listed command?** (B3, B4)
a) your own session asks you, a background agent is refused · b) always refused · c) always asks
Recommend a: you can answer in your session, and nobody can in the background. With b, you would type every such command yourself. → taken: a

**Q2. What counts as your yes?** (B5)
a) only your answer to the question the guard shows · b) also words you said earlier, such as "push main"
Recommend a: the guard sees the command, not what you meant earlier. The cost is one more yes after "push main". → taken: a

**Q3. If the guard itself breaks, what happens to the command?** (B8)
a) it runs, as today, with a notice · b) it is stopped
Recommend a: with b, one mistake in the guard stops every git command in every session. → taken: a

**Q4. Is the first list right?** (B1)
a) add deleting a stash and deleting a remote branch · b) keep the intent's list
Recommend a: both lose work or change GitHub, and neither appears in the commands typed so far, so they cost nothing. → taken: a

### Weak points

- **It reads the text of a command.** A git command inside a script, a variable
  or an unusual form passes. The written rules stay the main protection.
- **Two facts are not in the Claude Code documentation:** what a question does in
  a background agent (avoided by refusing there), and whether the guard's
  question reaches the orchestrator's page. The live check tests the second.
- The count of past commands below comes from a rough script, and only from the
  sessions still on this computer.

### Answers and amendments

- 2026-12-22T15:39Z eric@new-lenovo: "134 135 all recommended, spec accepted 134 135" — Q1 a, Q2 a, Q3 a, Q4 a.

## Sources that apply

| Source | What it settles |
| --- | --- |
| `CLAUDE.md` → "How work flows" | an agent pushes only with `push-branch`: "never forced, never `main`, never another branch, never a raw `git push`" |
| `.claude/agents/heraklios-reviewer.md` | `git checkout -- <path>` "silently destroys" uncommitted work |
| Claude Code docs, hooks page | a hook answers `allow`, `ask` or `deny`; it also runs for background agents, and its input then has an `agent_id`; the reason of a `deny` goes to the agent |
| same, on failures | a hook that crashes or runs out of time does not stop the command, unless set to |
| same, permissions page | permission rules match only the text, "isn't a security boundary", and miss `git -C <folder> push` |
| `scripts/push-rules-docs.test.mjs:128` | today's test: `settings.json` holds "hooks only, no permissions" (§112) |
| Trial on 343 session files, 2026-12-22 | of 20,889 commands, 7,767 use git and 43 match the list; many of the 43 ran in throwaway clones |
| Timing, same day | starting an empty hook takes about 55 ms |

## Behaviour

**The list**

- **B1** *(Q4)* The guard acts on these git commands:
  - a push to `main`, with or without naming it when `main` is checked out;
  - a forced push of any branch, `--force-with-lease` and `+branch` included;
  - deleting a remote branch by a push;
  - `git checkout … -- <files>`, `git checkout .` and `git restore <files>`, when
    a named file has uncommitted changes;
  - `git reset --hard` and `git clean`, a dry run of `clean` excepted;
  - `git branch -D`, in all its spellings;
  - `git worktree remove --force`;
  - `git stash drop` and `git stash clear`.
- **B2** It acts only in this repository and its worktrees. In another folder,
  such as an agent's throwaway clone or a test's temporary repository, everything
  passes. When it cannot tell the folder, or whether a file has changes, it
  treats the command as listed.

**What happens**

- **B3** *(Q1)* In a session a person started, the guard asks. The question names
  the command, what could be lost or published, and the safer command if there
  is one. This holds in auto mode too.
- **B4** *(Q1)* In a background agent, the command is refused. The agent gets the
  reason, the safer command (`npm run push-branch -- <id>`, restoring from a
  copy, `npm run deliver`), and the words "report this to the coordinator; do not
  look for another way".
- **B5** *(Q2)* A yes covers that one command. Nothing is remembered.
- **B6** Every other command passes without a word. The guard never approves a
  command: Claude Code's own permission checks go on as today.
- **B7** Bash and PowerShell are both covered: commands joined with `&&`, `;`, `|`
  or line breaks, `git -C <folder>`, a leading `cd <folder>`, and variables set in
  front. Text inside quotes or a here-document, such as a commit message about
  `git push`, does not count.
- **B8** *(Q3)* If the guard fails or takes over 5 seconds, the command runs. A
  failure it can catch shows a one-line notice.

**In the kit**

- **B9** The kit's scripts run git themselves, not through an agent's command, so
  the guard does not see them.
- **B10** The guard writes no log and stores no command text.
- **B11** `CLAUDE.md`, `REVIEW-POLICY.md` → "Merging" and the runbook say what the
  guard does, that it is not a wall, and how to switch it off if it misbehaves.

## Interpretations

None: kit tooling, no rulebook passage.

## Acceptance criteria

- **AC1 (B1, B7)** — unit tests: for each entry, at least one command that is
  stopped and a similar harmless one that passes (`git push origin feat/1-x`,
  `git reset --soft`, `git clean -n`, `git branch -d`, `git restore --staged`),
  in both shells and in each form of B7.
- **AC2 (B1, B2)** — tests in a temporary repository: `git checkout -- <file>`
  passes on a clean file and is stopped on a changed one; the same command in
  another repository passes; an unknown folder counts as listed.
- **AC3 (B3, B4)** — unit tests: the same input gives `ask` without an `agent_id`
  and `deny` with one; both texts name the safer command.
- **AC4 (B6, B8)** — tests that start the real program: for a harmless command, a
  broken input and an input without a command, it prints no decision and exits
  0.
- **AC5 (B9)** — the existing tests of `deliver`, `claim`, `spawn`, `push-branch`
  and `update-branch` pass unchanged.
- **AC6 (B1)** — the trial again with the finished code: every match is a listed
  command, and the review report gives the number.
- **AC7 (B11)** — a docs test: the list in the runbook and the one in the code are
  the same.
- **AC8 (B3, B4, B7)** — live check, in a throwaway clone with the guard switched
  on and a local folder as its `origin`: a person's session asks before
  `git push origin main` and a "no" stops it; a background agent is refused; the
  same in PowerShell; a session started from the orchestrator shows the question
  on its page.

## Non-functional

- **Speed:** under 150 ms for each git command. Claude Code's own filter starts
  the guard for commands that contain git, about 4 in 10 today. If that filter
  proves unreliable, the guard runs for every command within the same limit.
- **Git safety:** the guard only reads (`git status`, `git rev-parse`), never
  fetches, and takes no lock.
- **Settings:** the five logging hooks stay as they are, and no `permissions`
  block is added, as §112's test asks.
- **Size and lint:** the decision is a pure function in its own file, with git
  behind a small second one. The warning cap stays at 17.
- **Tier:** Reviewed, and a live check is owed (`.claude/settings.json`).

## Out of scope

- Commands that are not git, such as deleting a folder.
- Codex agents, and GitHub's own branch protection.
- What a script does inside, and any attempt to hide a command.

## Assumptions I made

- **A hook, not permission rules:** a rule cannot look at uncommitted changes or
  tell a background agent from a session, and it misses `git -C`.
- **Correction to the intent:** §116 does not change `.claude/settings.json`; its
  branch leaves that file alone. The overlap named there does not exist.
- An implementer that the orchestrator starts as its own session counts as a
  person's session: the question goes to the page.
