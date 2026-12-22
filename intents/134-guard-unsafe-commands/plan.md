<!-- generated-by: heraklios/build-plan@0.3.0 -->
# §134 plan — Commands that can lose work or publish it are stopped before they run, unless a maintainer says yes

Spec: [spec.md](spec.md) · Intent: [intent.md](intent.md)

Approved before any code exists. If the plan turns out wrong mid-execution,
stop, fix the plan, and re-approve — don't push through.

## Decisions

What you decide: Nothing open: approve or say what to change.

### Gaps

None.

### Weak points

- **It becomes active in every session at the merge**, this one included. The
  runbook's way to switch it off is written before the hook is.
- **Not on the spec's list, so not stopped:** `git checkout -f`, `git switch
  --discard-changes`, and a git command inside `bash -c "…"`.
- The trial of Claude Code's filter was made with version 2.1.355. A later version
  could behave differently; the live check repeats the main cases.

### Answers and amendments

None.

## Goal

An agent that types a git command that can lose work or publish it is stopped
first: a person's session asks, a background agent is refused and told the safe
way. All other commands run as before.

## Risks

- **A guard that stops harmless work.** The parser must not take a commit message
  or a here-document for a command. AC1 has a harmless twin for each entry, and
  the trial on past commands shows real use.
- **A guard that never stops anything.** A test that only checks the decision
  function would miss a wrong output form. AC4's tests start the real program and
  compare its JSON; the live check sees a real refusal.
- **Checks in the wrong folder.** `cd`, `git -C` and worktrees change where a
  command acts. The folder is worked out per command, and unknown means listed.
- **Editing `.claude/settings.json` may be refused to the implementer.** Then it
  stops and reports; it does not write the file another way.
- **Tests that touch the real repository.** All git runs in a temporary folder,
  behind the guard `assertInTemp` of §112.

## Verified against the codebase

Re-read on `main` at `3812ad6b`.

- `.claude/settings.json` — five logging hooks, each `node "$CLAUDE_PROJECT_DIR/scripts/session-event.mjs"` with a `timeout`; no `PreToolUse`, no `permissions` (S4)
- `scripts/session-event.mjs` — the pattern for a hook: read the input from file descriptor 0, swallow every error, exit 0 (S3)
- `scripts/push-rules-docs.test.mjs:128` — "settings.json is untouched by this rule: hooks only, no permissions": still true after this change (S4)
- `scripts/test-support/two-clones.mjs:14,28,31` — `GIT_ENV`, `assertInTemp`, `git` for tests in temporary repositories (S2, S3)
- `CLAUDE.md:110-122` and `REVIEW-POLICY.md:214-226` — the push and merge rules the guard supports (S5)
- `docs/runbook.md:345` — section 7 is the last one (S5)
- Trial with Claude Code 2.1.355, 2026-12-22, in an empty repository: a hook with `"if": "Bash(git *)"` or `"PowerShell(git *)"` was started for 12 of 12 git commands (after `cd … &&`, with `-C`, after a variable, inside `if … fi`, after `;`, and in a background agent) and not for `echo "git push origin main"`; `agent_id` was present only in the background agent; `ask` and `deny` both stopped the command, `ask` because nobody could answer (S3, S4)

## Where this goes

- **Modules touched:** `.claude/settings.json`, `CLAUDE.md`, `REVIEW-POLICY.md`,
  `docs/runbook.md`.
- **New modules:**
  - `scripts/command-guard-lib.mjs`: splits a command into git calls, matches them
    against the list, and builds the answer. Pure.
  - `scripts/command-guard-io.mjs`: the three questions to git (which repository a
    folder belongs to, which branch it has, whether files have changes).
  - `scripts/command-guard.mjs`: the hook itself, a few lines.
  - `scripts/command-guard-lib.test.mjs`, `scripts/command-guard.test.mjs`,
    `scripts/command-guard-docs.test.mjs`.
- **Why there:** the `-lib` / `-io` / command split of the other scripts (rule 15,
  "Logic is testable without a browser").
- **Budget lines:** none. If the parser and the list pass 300 lines together, the
  parser gets its own file, `scripts/command-split-lib.mjs`.

## Subtasks

0. **Re-read.** On the branch's base, re-read every entry under "Verified against
   the codebase". Note a moved line in `## Progress`; a changed meaning stops
   (`spec or plan amendment needed`).
1. **The parser and the list** (B1, B7), in `command-guard-lib.mjs`:
   - `gitCalls(command, shell)`: the git calls, each with its words and the folder
     it runs in (from `cd`, `Set-Location` and `-C`, or `null` when unknown).
     Quoted text is a word, never a command. Here-documents and PowerShell
     here-strings are skipped. `$( … )` outside quotes is read as commands;
   - `GUARDED`: the list, one entry per bullet of B1, with an id, what it may lose
     or publish, and the safer command. `git push --all` and `--mirror` count as a
     push to `main`; a word that is a variable is unknown and does not match;
   - `matchCall(call)`: the entry, or none, and what still has to be asked of git.
2. **The questions to git** (B1, B2), in `command-guard-io.mjs`: read-only, with
   `--no-optional-locks`, a 2 s limit each, and `null` for "cannot tell". The
   repository is this one when its common git folder is the project's.
3. **The hook** (B3 to B6, B8, B10): `decide(input, git)` gives nothing, `ask` or
   `deny` (`deny` when the input has an `agent_id`), with the texts of B3 and B4.
   `command-guard.mjs` prints it in the form the docs give. On an error it catches
   it prints a `systemMessage` of one line, with no decision, and exits 0. It never
   answers `allow` and writes no file.
4. **Switch it on:** the runbook section first (step 5), then two `PreToolUse`
   entries, for Bash and PowerShell, each with its `if` filter and `timeout: 5`.
5. **Docs** (B11): runbook section 8, "The command guard": the list, what it does
   not see, how to switch it off (remove the two entries). One sentence each in
   `CLAUDE.md` and `REVIEW-POLICY.md` → "Merging". Then `status: in-review`.

## Tests

- **`command-guard-lib.test.mjs`** (AC1, AC3): a table with, for each entry, the
  commands that match and their harmless twins, run through each form of B7 and
  both shells. Also `git commit -m "… git push origin main …"`, a here-document
  holding `git reset --hard`, `git push origin main:feat/1-x`, `git push origin
  feat/1-x:main`, `git push origin :feat/1-x`, `git branch -d -f`, `git clean -nd`,
  `git restore --staged`. Removing any one entry from the list must fail a test.
- **`command-guard.test.mjs`** (AC2, AC4, AC5), in temporary repositories with the
  real program: a clean and a changed file; a worktree of the same repository
  (stopped) and another repository (passes); a bare `git push` on `main` and on a
  branch; `ask` without and `deny` with `agent_id`, compared as JSON; broken input,
  no command, and git missing from the path: exit 0 and no decision; no file
  written.
- **`command-guard-docs.test.mjs`** (AC7): the runbook's list and `GUARDED` have the
  same ids; the settings hold the two entries, the five old hooks and no
  `permissions`.
- AC6 is the coordinator's: the trial script over the past commands, using
  `gitCalls` and `matchCall`, with the number in the review report.

## Validation

- `npm run verify` green, lint at the same 17 warnings
- `npm run check:intent` PASS
- By the coordinator: AC6, and the time for one git command, under 150 ms
- `npm run e2e`: not needed, no game code
- Live check: owed (rule 2)
  1. `agent` In a throwaway clone with the guard on and a local folder as its
     `origin`, a headless session is asked to run one command of each kind, in
     Bash and in PowerShell: each is stopped, the file and the `origin` are
     unchanged, and the harmless twins run.
  2. `agent` The same from a background agent: refused, and its answer repeats the
     safer command.
  3. `agent, owner judges` The texts of the question and of the refusal.
  4. `owner only — a real permission prompt` In that clone, start `claude`, ask for
     `git push origin main`, answer no, then yes.
  5. `owner only — a real permission prompt` The same from a session started on the
     orchestrator's page, pointed at the clone.

## Assumptions I made

- **The notice of B8 is a `systemMessage`,** the field Claude Code shows to the
  person. A time-out or a crash cannot print one; the command then runs without it.
- Two filtered entries rather than one: the filter takes one rule, with one tool.

## Progress

<!-- The implementer appends here, one entry per phase: date, commits, what
shipped, test counts, anything that diverged from the plan. Nothing above
this line is the implementer's to edit. -->
