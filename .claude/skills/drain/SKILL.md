---
name: drain
description: Carry every accepted, unmerged heraklios intent as far as it can go, several at once, and end with one inbox of what waits on a maintainer. Use only when a maintainer types /drain (or /drain <id> <id> ...) in the coordinator session. Invoke as /drain.
metadata:
  owner: evarnild
  version: 0.1.2
  scope: repository
  status: experimental
  review-tier: reviewed
---

# /drain: every open intent, as far as it can go

`/drain` runs `/auto`'s steps (`.claude/skills/auto/SKILL.md`) for each intent
that can move and gathers the stops that need a maintainer in one list. It adds
a loop and a scope to `/auto`. It does not change `/auto`'s steps, stops,
three-round cap, KonMari step or live-check step: **read that skill first and
follow it for each intent; this one does not copy it.** The decisions are
tested code: `scripts/drain-lib.mjs` (`drainScope`, `canMove`, `nextLaunches`),
`scripts/stops-lib.mjs` and `scripts/inbox-lib.mjs`.

## Read before approving

What a maintainer's `/drain` authorises, in the same words as `intents/README.md`
("Who edits what"), `CLAUDE.md` and `sdlc.md`:

> A maintainer's `/drain` (or `/drain <id> …`) message is the same request for each intent whose `intent_accepted` is recorded and which is not merged at that message (narrowed to the ids the message names, if any): `auto_authorized` and `plan_approved`, that run only, recorded as `# <who>: "<the message>"`. An intent accepted later needs a new `/drain`.
> The same `/auto <id>` or `/drain` message is also the request to run `npm run update-branch -- <id>` at `/auto`'s three update points, for that intent and that run; a maintainer's "update <id>" asks for it once, outside a run; a rebase, a conflict resolution and any other merge stay a maintainer's.

That is the whole authorisation. It is not a standing instruction, and it
covers no intent accepted after the message. These stay the maintainers', never
recorded or done without a maintainer's words naming them:

- `intent_accepted`, `spec_accepted` and `live_checked`;
- every `/deliver`, merge into `main` or another branch (except `npm run update-branch -- <id>`, which merges `main` into the intent's own branch at `/auto`'s update points, §123), push (except the intent's own branch through `npm run push-branch -- <id>`, never forced, never `main`, never another branch, never a raw `git push`), branch deletion, worktree removal and rebase
  of an intent branch (`npm run deliver` is never run, except
  `npm run deliver -- <id> --dry-run` at `/auto` step 8 and for the resume check in its step 1).

A subagent never records a gate: the coordinator writes the two this skill
allows, in this conversation. A feature's run still stops once for
`spec_accepted`.

## 0. Preconditions

As `/auto` step 0, without the id: you are the coordinator (the first entry of
`git worktree list`) and on `main`. Stop and say so if not.

Find `me` with `npm run whoami` (this clone's `<handle>@<computer>`; if it fails, stop with its message, as `/auto` step 0) and pass it
to `drainScope` and `canMove`. The drain honours `holder:` (§110): an intent
another person holds is not in the scope, is never authorised or moved, and the
inbox lists it as `held by <who>` with `npm run hold -- <id>` (run on this
computer, on the explicit request of the maintainer taking it over). An unheld intent, or one held by `me`, moves as
before.

## 1. Start: record the scope

1. Run `drainScope` over `npm run queue -- --json` (`node -e` or the
   library), with the ids the message names, if any. The result is exactly the
   accepted, unmerged intents (or the named subset), minus those another person holds.
2. For each id, when its run starts or resumes (as `/auto` step 1: on `main`
   before the branch exists, on the branch after), write
   `auto_authorized: <stamp> by-agent <who>    # <who>: "<the message as written>"`
   (the current UTC time to the minute, `YYYY-MM-DDTHH:MMZ`, and `npm run whoami`'s
   person, as `/auto` step 1 writes it)
   and commit it (`§<id>: auto run started` or `auto run resumed`). The
   same comment goes on the `plan_approved` that `/auto` step 3 writes.
   While a merge is open in the intent's worktree (`git -C <worktree> rev-parse -q --verify MERGE_HEAD` prints a commit), `/auto` and `/drain` write and commit nothing there, not even a resume commit or a stop reason: they stop and say so, until the merge is finished on a green `npm run verify` or aborted on the owner's word. For the drain, such an intent has stopped for this drain and is named in its last output, so the loop can end.
3. Report every id the drain covers. An intent not in the list is not covered.
4. In the worktree of each covered intent that has one, run `npm run mutant --
   --status`. One that a session or one of your own agents is using is skipped.
   Handle the answer as `/auto` step 1 does (§128): a run in progress is left
   for the next pass with nothing written, never a stop; a leftover is restored;
   only a restore refused for another reason, or failed, stops that intent.

## 2. A pass

1. Read `npm run queue -- --json` and `npm run sessions -- --json`.
2. `canMove` for each covered intent (accepted, unmerged, no open blocker, no
   stop that needs an answer, no session you did not start holding its
   worktree), with `options.heldBy` (the ids whose worktree a session you did
   not start holds, from `npm run sessions -- --json`), `options.dryRun`
   (`{ [id]: main's tip at that intent's dry run }`) and `options.mainTip`
   (`git rev-parse main`) so a ready
   intent moves once per drain and again after `main` moves. `nextLaunches(movable, { openRuns, heavyRunning, blockers })`
   says which start now: at most five open runs (counting sessions you did not
   start), blockers before the intents they block, then by id. The sixth waits
   for the next pass; that is not a stop. An intent left for a mutant run in
   progress (§128) does not count as able to move until something else has
   finished.
3. For each launch, run `/auto`'s next step for that intent (its resume table
   decides which). Launch implementers, reviewers, KonMari and live checkers
   as background agents.
4. **Heavy steps one at a time**, across all runs and agents: `npm run verify`,
   `npm run mutant` (each one runs the full suite; `npm run verify:covered` is
   not heavy, it runs nothing), `npm run e2e`, a live check, a trace or build a plan
   names, and an `npm run update-branch` (§123), which runs `npm run verify`. Each agent's brief names the heavy step it may run, and the next
   heavy step starts only after that agent reports. Keep the `/auto` step 10
   safety rules in every brief, unchanged.
5. **Never poll, and set no timer.** A background agent's completion starts
   the next step of that run. Keep only each agent's report in your context;
   each run's state is its `metadata.yml` (`auto_round`, `auto_stopped`).

## 3. Stops, answers, and what a merge does

- A stop that needs no answer is resumed by the drain itself: no run yet or a
  closed session, `blocked by <n>` once every blocker is merged, `spec drafted`
  once `spec_accepted` is recorded, `live check owed` once `live_checked` is,
  and `ready for /deliver` for its dry run, **once per drain** (note `main`'s
  tip at that dry run) and again only after `main` moves. Otherwise a ready
  intent does not move: it stays in the inbox as a delivery (`/deliver <id>`),
  so the loop can end. A recorded gate drops its stop from the inbox.
  Every other stop stays in the inbox until a maintainer answers: each
  `NEEDS_ANSWER` reason, `spec drafted` and `live check owed` while their gate
  is missing, `blocked_by record broken` (say "fix `blocked_by` in §<id>'s
  metadata.yml, then `/drain`"), `escalate, owner reads the diff`, `out of rounds`, and a
  red or an error until a maintainer says the cause is cleared.
- **One message may answer several stops**, if it names each gate or delivery
  as today: "spec accepted 114, live check approved 108, /deliver 109". Record
  each gate named, under its own rule (`by-agent`, the words quoted), run each
  `/deliver` as the `/deliver` skill runs it, one at a time, then start the
  next pass. Words that name no id authorise nothing.
- After a merge a maintainer asked for, the next pass starts every intent the
  merge unblocked. An open branch now behind `main` is brought up to date by its
  own run at that run's next update point (`/auto` step 5 item 1a, step 7, step 8: `npm run
  update-branch -- <id>`, a merge of `main` into the branch, never a rebase); a conflict shows in
  the inbox as `merge main into <id>`, for a maintainer to ask for: the drain never rebases and never
  resolves a conflict.
  On the owner's `merge main into <id>`, the coordinator launches an implementer in the
  worktree, quoting those words in its brief, to merge `main`, resolve, `git add` the
  resolved files, verify, commit and push the branch; past a review this is a new round.
  If a session holds the worktree when those words arrive, the coordinator launches nothing and answers with `send §<id> the merge notice`.
  `merge main into <id>` launches nothing while an agent the coordinator launched still works in that worktree: it waits until that agent ends.
  The commands it runs are
  (`git merge --no-commit main`, resolve, `git add <resolved files>`, `npm run verify`, `git commit --no-edit`, `npm run push-branch -- <id>`).
  On a red `npm run verify` the implementer commits and pushes nothing, leaves the merge in place and reports.
  `merge main into <id>` only starts the merge: once the merge is pushed, the coordinator clears `auto_stopped` when it is `update from main conflict`, or when the merge makes the `attest` or `escalate` review of round `auto_round` past as `/auto` step 1 says (its own commit on the branch, then `npm run push-branch -- <id>`), and any other stop stays; the run then goes on with `/auto <id>` or `/drain` as its stop allows.
  A branch
  with no commits beyond `main`'s old tip (a fresh spawn) is re-spawned from the
  new `main` instead, which changes no work.

## 4. The loop ends

It ends when no intent can move (a ready intent dry-run at `main`'s current
tip does not count as one) and none of its agents is running, when a
maintainer interrupts, or after a red it cannot trace (`red verify` or `red
check:intent` that `/auto` would stop on): that run stops with its reason (step
9 of `/auto`), nothing new starts, and the drain ends once the running agents
have finished. Its last output is `npm run inbox`: every intent waiting on a
maintainer, the stop, and the words that move it. `npm run sessions` shows the same
list under "Waiting on you". Name each intent left for a mutant run in
progress, with its process id, and point to `docs/runbook.md` §4.

**No ledger file.** The drain writes nothing of its own: a new coordinator
session resumes with `/drain`, from each `metadata.yml`.
