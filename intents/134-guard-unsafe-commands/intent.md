<!-- generated-by: heraklios/intent@0.1.8 -->
# §134 — Commands that can lose work or publish it are stopped before they run, unless a maintainer says yes

**Type:** feature
**Originator:** the owner: "draft 2 and 4", from the proposals made after the grid refresh of 2026-12-22
**Source:** `docs/sdlc-grid.md`, the Build row

## Problem

The rules about dangerous git commands exist only as sentences that every agent
has to read and follow. `CLAUDE.md` says an agent pushes only through `npm run
push-branch`, "never a raw `git push`". The reviewer, KonMari, `/auto` and
`/review` texts forbid `git checkout --`, because it "silently destroys"
uncommitted work. `/deliver` forbids `--force`, reset and `branch -D`.

Nothing checks them. The five hooks in `.claude/settings.json` only log what a
session is doing. The scripts refuse unsafe cases, but an agent that types the
git command itself does not go through a script.

No damage from this is recorded so far. The risk grows with the work done
without anyone watching: up to five agents run at once, on two computers, and
`main` is public.

## Outcome

- When an agent is about to run a command on a short, written list, the command
  does not run by itself. The agent is told why and which command to use
  instead.
- A maintainer can still have such a command run, by saying so for that one
  case.
- The kit's own scripts (`deliver`, `claim`, `spawn`, `push-branch`,
  `update-branch`) work exactly as before.
- Each entry on the list has a test with a command it stops and a similar,
  harmless one it lets through.

## Constraints

- **The first list:** a push to `main`, a forced push, `git checkout --` or
  `git restore` on files with uncommitted changes, `git reset --hard`, `git
  clean`, `git branch -D`, and a forced worktree removal.
- **A safety net, not a wall.** A hook sees the text of a command, not what a
  script does inside. The written rules stay.
- **Both shells:** agents here use Bash and PowerShell.
- **Fast and quiet:** it runs before every command of every session. A command
  that is not on the list costs no noticeable time and prints nothing.
- The session log keeps recording no command text and no prompt text.
- `.claude/settings.json` is on the Reviewed tier, and a change to it owes a
  live check.
- Out of scope: commands that are not git, the Codex agents (they do not read
  these hooks), and GitHub's own branch protection.

## Type-specific questions

### Feature
- **Users:** maintainers; every agent and session in this repository, the
  orchestrator's included.
- **Rulebook basis:** kit tooling — no rule.
- **Known simplification it removes:** none.
- **Open design questions:**
  1. Does a listed command ask the maintainer on the spot, or is it refused
     outright? Should that differ between the coordinator, which a person is
     talking to, and a background agent, which nobody is watching?
  2. How does a maintainer's yes count: the answer to that question only, or
     also words already said in the conversation, such as "push main"?
  3. If the check itself fails, does the command run or stop?
  4. Is the first list right? `git stash drop` and deleting a remote branch are
     candidates.

## Assumptions I made

- It is a feature: new behaviour, with choices for the spec.
- A hook that runs before a command, in `.claude/settings.json`, is the likely
  way, since the logging hooks already work like that. The spec decides.
- "Uncommitted changes" matters for `git checkout --`: on a clean file it loses
  nothing and need not be stopped.
- §116 also changes `.claude/settings.json`. That is an overlap, not a blocker.
