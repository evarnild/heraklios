---
name: spawn
description: Start a parallel heraklios session for an intent — a worktree on the intent's branch in ../heraklios-wt/, its own node_modules, a reserved dev port and a CLAUDE.local.md brief — or take one down after merge. Use from the main checkout when the owner wants to work on an intent alongside others. Invoke as /spawn <id> [--base <ref>], or /spawn <id> --remove.
metadata:
  owner: evarnild
  version: 0.1.2
  scope: repository
  status: experimental
  review-tier: reviewed
---

# /spawn — one intent, one worktree, one session

You are the **coordinator** (the main checkout). This skill wraps
`npm run spawn`; the rules it serves are in `CLAUDE.md` → "Parallel sessions".

## Spawning

1. **Check you are the coordinator.** `git rev-parse --show-toplevel` must be
   the first entry of `git worktree list`. If not, stop and say so.
2. **Find the intent.** `intents/<id>-*/metadata.yml` must exist here. If the
   owner names work that has no intent yet, run `/intent` first and stop.
   Spawning doesn't require gates, because a session can draft the missing
   spec or plan. But say which gates are still empty, because the session
   may not write code before them.
3. **Check the load.** Run `npm run sessions`. If five or more intent
   sessions are already open (anything not `closed`) or implementers you
   launched are still running, say so and ask before adding a sixth.
   Merges are serial and the owner reviews each one, so more sessions
   mostly add waiting.
4. **Spawn.** `npm run spawn -- <id>`. The script refuses an intent with an
   open `blocked_by` blocker (or a broken record) before creating anything;
   relay its message and stop. There is no override: editing `blocked_by` is
   the override. It also refuses an intent another `<handle>@<computer>` holds
   (`npm run whoami` is this clone's person): relay its message, which names
   the holder and the handover command, and stop; `npm run hold -- <id>` is run
   only on the maintainer's explicit request. An empty holder is taken by this clone
   with a commit on `main` before the branch is created. A dependency is never a reason for `--base`: add `--base
   <ref>` only when the owner asks for a stacked branch, and say so. If the intent folder was
   uncommitted here, the script moves it into the worktree. Tell the owner
   that.
5. **Launch or hand over.** Read the worktree's `metadata.yml`. The gate the
   type needs is `plan_approved` for a feature, fix or refactor, and
   `intent_accepted` for an adjustment or experiment. The four forms
   (`YYYY-MM-DDTHH:MMZ <handle>@<computer>`, the same with `by-agent`, and the
   old `YYYY-MM-DD` and `YYYY-MM-DD by-agent`) count as recorded; anything else
   does not.
   - **Recorded:** launch `heraklios-implementer` with the `Agent` tool and
     `run_in_background: true`, working in the spawned worktree (not
     `isolation: "worktree"`). The brief carries the worktree path, branch,
     dev port and intent folder, and says the branch already exists and is
     checked out there (so skip the agent's "branch from main" step), to use
     absolute paths there and to leave the main checkout alone. Report that it was launched, with path,
     branch, port and gates. The brief also says: "the coordinator may merge `main` into the branch between steps, never while you work; you never do, with one exception: only when you are launched for the owner's `merge main into <id>`, quoted in this brief, you merge `main` into the intent's own branch, in your worktree, push that branch with `npm run push-branch -- <id>`, and do nothing else." (The brief does not name the command: the coordinator runs `npm run update-branch -- <id>`, §123, never the implementer.) Don't poll; you are notified when it ends.
   - `npm run spawn` pushes the branch once the worktree exists (§112 B15) through
     `npm run push-branch -- <id>`; a `rejected` or `refused` push is reported and the
     worktree is kept (`rejected`: the other computer pushed first, `git fetch origin`
     and `git log <branch>..origin/<branch>` show what; it is never forced). The
     implementer pushes its own branch the same way after each `## Progress` commit
     and its `in-review` commit, and after the merge the owner asked for with
     `merge main into <id>`.
   - **Missing:** don't launch. Report the path, branch, port and gates, say
     which gate is missing, and give the hand-over: `cd "<path>" && claude`,
     or open the folder in the Claude Code desktop app.
6. **On completion.** Report the implementer's result (branch, commits,
   verify output, assumptions) and offer `/review`. Outside an `/auto <id>`
   run (`.claude/skills/auto/SKILL.md`), don't run it unprompted; never
   record a gate or merge; those stay with the owner.

## Removing (`--remove`)

Only after the owner has merged the branch.

1. `npm run spawn -- <id> --remove`. The script refuses when the branch isn't
   merged into `main`, when the worktree has uncommitted files, or when its
   `node_modules` is a link (`docs/runbook.md` §4). Report the refusal as it is. Don't
   reach for `--unmerged` or `--force` unless the owner asks.
2. Mention the `git branch -d <branch>` the script prints. Deleting the
   branch is the owner's call.
