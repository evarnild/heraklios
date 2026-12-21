<!-- generated-by: heraklios/intent@0.1.5 -->
# §123 — The coordinator brings a clean, locally held intent branch up to date with main by merging main into it

**Type:** feature
**Originator:** eric (2026-12-21): "Could rebase be done automatically by the coordinator?", then "yes, draft the intent for the automatic update"
**Source:** that conversation, during the `/drain` of §93, §110-§113 and §116

## Problem

Each time `main` moves, every open intent branch falls behind it, and only a maintainer's words bring a branch up to date:
- The inbox lists `rebase <id>` for each branch behind `main` (`scripts/inbox-lib.mjs:41`).
- `/drain` and `/auto` never rebase (`.claude/skills/drain/SKILL.md` §3).
- An agent rebases only on a maintainer's "rebase <id>" (`CLAUDE.md`, "How work flows").

In one afternoon, five deliveries (§120, §110, §122 and earlier §114, §121) left §93, §111, §112 and §113 behind. §110 alone needed two rebases at the owner's request. Most of those updates were mechanical: `git merge-tree` showed no conflict. The rebases that did conflict needed judgement (§110: two skill-file hunks against §121).

A rebase also has costs a merge doesn't:
- It rewrites every commit hash. `review.md`'s `reviewed-commit` and `konmari.md`'s listed commits then stop matching, and `npm run deliver` refuses: "rebased since the review: a new round is needed" (`scripts/deliver-lib.mjs:141`).
- Once §112 pushes intent branches, a rebased branch reaches origin only by force-push, which nothing in this project does.
- Each rebase needs a backup branch (`backup/<id>-pre-rebase*`) that only the owner may delete.

## Outcome

- **The coordinator merges `main` into the branch, without being asked, when all of these hold:**
  - `git merge-tree --write-tree main <branch>` reports no conflict;
  - the intent is held by this computer (`holder:` is `npm run whoami`'s person, or empty);
  - no implementer, KonMari or live-check agent is working in the worktree, and no session the coordinator did not start holds it;
  - the branch has no commit on `origin/<branch>` that is missing locally (once §112 pushes branches).

  The merge is a merge, never a rebase. It writes one merge commit `§<id>: update from main (<main's short hash>)` with the session's trailers, and no commit hash before it changes.
- **`npm run verify` runs on the updated branch right after.**
  - Green: the run goes on. If the branch is pushed (§112), the coordinator pushes it with `npm run push-branch -- <id>`, which needs no force.
  - Red: the coordinator removes its own merge commit with a reset, back to the tip it had before (allowed because the commit is its own, unpushed and minutes old). It stops with `auto_stopped: update from main red`, naming the failure.
- **When it happens:** at fixed points in an `/auto` or `/drain` run:
  - before a review round starts;
  - before the live check;
  - before the ship dry-run;
  - after any delivery that leaves an open branch behind.

  It never happens while an agent works in the worktree.
- **What still waits for a maintainer:** a conflict, a branch another person holds, or a branch the other computer has pushed to. The inbox item for these stays `rebase <id>` (or becomes "update <id> by hand").
- **Delivery and the review records accept it.**
  - `npm run deliver` accepts, after `reviewed-commit`, a merge commit from `main` that changes no line of the intent's own files beyond what `main` brought. Spec to decide how this is checked; see the questions.
  - `check:intent` and the scan count such merges apart from rework.
- **Every update is visible:**
  - one line in the run's report;
  - the merge commit's subject;
  - `npm run sessions` shows the branch as `0 behind` afterwards.

## Constraints

- It amends `CLAUDE.md` ("How work flows", "Parallel sessions"), `intents/README.md` ("Who edits what"), `REVIEW-POLICY.md` ("Merging"), `sdlc.md`, the `/auto`, `/drain`, `/deliver` and `/spawn` skills, `scripts/deliver-lib.mjs`, `scripts/inbox-lib.mjs`, `scripts/stops-lib.mjs`, and probably the orchestrator's "behind" display. Most of it is Reviewed tier.
- No force-push, ever. A rebase stays a maintainer's request.
- The merge commit carries the session's attribution trailers, like every agent commit.
- A subagent never runs the update. Only the coordinator does, between steps.
- The rule closes its own loophole: the coordinator merges only `main` into the branch, never another branch, and never resolves a conflict.

## Type-specific questions

### Feature
- **Users:** the maintainers (eric on old-lenovo and new-lenovo), through `/auto` and `/drain`.
- **Rulebook basis:** none, digital-only. This is the development process, not the game.
- **Known simplification removed:** none.
- **Open design questions for the spec:**
  1. **How `deliver` recognises an accepted update merge after `reviewed-commit`.** Options:
     - (a) a merge commit whose second parent is on `main` and whose tree equals `merge-tree`'s clean result;
     - (b) any merge from `main` whose diff against its first parent touches only files `main` changed since the merge base;
     - (c) a new review round after every update.

     (c) is the simplest but costs a round each time `main` moves.
  2. **Should a review that is already attest stay valid across an update,** or does the update need a light re-check? For example, `verify` plus the mutants the review killed on files `main` also changed.
  3. **Merge or rebase for a branch nobody has pushed.** Before §112 no branch is pushed, so a rebase would need no force. Is merge still the only form, so there is one rule?
  4. **Does it also run for an intent outside any `/auto` or `/drain` run,** for example in `npm run sessions` or the orchestrator? Or only inside a run the maintainer started?
  5. **What a red `verify` after an update means for the intent.** A stop for the maintainer, or a rework round for the implementer, since `main`'s change broke the branch's code?

## Assumptions I made

- `blocked_by` §112: the push of an updated branch, and the check for commits that exist only on origin, use §112's `push-branch` and its origin reading. Without §112 nothing is pushed, and the rule simply skips the push.
- §113 (delivery with a moving `main`) handles `main` moving during a delivery. This intent handles open branches falling behind between deliveries. They touch `deliver` in different steps, so §113 is a link, not a blocker.
- The backup branches `backup/110-pre-rebase*`, `backup/117-pre-rebase` and `backup/119-pre-rebase` stay as they are. This intent creates no backup branch, because a merge rewrites nothing.
