<!-- generated-by: heraklios/intent@0.1.7 -->
# §126 — The behind and conflict advice agrees everywhere, and never asks for a rebase a push cannot follow

**Type:** fix
**Originator:** §113's live check (r3), then §123's review round 4 (by hand), F1; the owner chose a follow-up intent ("123 F1 b")
**Source:** `intents/123-auto-update-branch-from-main/review.md` → round 4, F1; `intents/113-delivery-with-a-moving-main/live-check/result.md`

## Problem

When `main` moves past an open intent branch, the tools tell the owner and the
coordinator different things about the same branch:

- a clean branch with no review yet: `npm run inbox` says `update <id>` (a
  merge, §123), while `npm run sessions` prints `Behind main (rebase before
  review)` and the `/sessions` skill (step 3) tells the coordinator to send a
  rebase notice, against `CLAUDE.md`'s "brings clean branches up to date
  (`npm run update-branch`) and sends a rebase notice only for a conflict";
- a reviewed branch that conflicts with `main`: the inbox says `rebase <id>`,
  while sessions says "deliver merges it as is; do not rebase", and delivery
  would in fact stop at `merge`;
- §113's `conflictStop` (`scripts/main-sync-lib.mjs`), the inbox's conflict
  words and the spawned brief (`scripts/session-lib.mjs`) advise
  `git rebase origin/main` in the worktree, but a rebased branch can no longer
  be pushed: `npm run push-branch` never forces (§112) and reports `rejected`.

The owner's practice since §123 is to merge `main` into a branch that
conflicts, resolve there and run a new review round.

## Outcome

- For each case (behind and clean, unreviewed or reviewed; behind and
  conflicting, unreviewed or reviewed), `npm run sessions`, `npm run inbox`,
  the `/sessions` skill, §113's delivery stop and the spawned brief name the
  same next action, and a test pins each pair.
- No tool advises a rebase of an intent branch that is already on `origin`;
  the conflict route they name ends in a branch `npm run push-branch` accepts.

## Constraints

- Kit tooling, no game rule. Never a force-push, a reset or a rebase run by an
  agent; rebases and merges of intent branches stay the owner's request.
- §123's `update-branch` behaviour (clean merge, B14's exact check at delivery)
  is unchanged; only the advice text and which advice each case gets.
- Sentences kept identical across `CLAUDE.md`, `REVIEW-POLICY.md`,
  `intents/README.md` and the skills stay identical (their tests).
- Blocked by §123: the inbox's `update <id>` and conflict words are on its
  branch, not yet on `main`.

## Type-specific questions

### Fix
- **What broke:** the advice for a behind branch differs between `sessions`,
  `inbox`, `/sessions`, §113's conflict stop and the spawned brief; the rebase
  advice ends in a branch `push-branch` refuses.
- **Since when:** §113 (the delivery stop's rebase advice and the sessions
  view's "do not rebase" line) and §112 (no forced push), with §123's inbox
  words added on top; the `/sessions` text predates §123.
- **Impact:** the owner or a coordinator may rebase a pushed branch, then
  cannot push it; no game or save is touched.
- **Reproduction:** a sandbox repo with a bare origin; intent A behind `main`
  and clean, no review; intent B reviewed and conflicting with `main`; compare
  `npm run sessions` and `npm run inbox` for each, and follow `conflictStop`'s
  advice for B, then `npm run push-branch -- B`.
- **The test that will fail first:** a table test over the four cases that
  asserts `session-lib`'s behind line and `inbox-lib`'s item name the same
  action, and that no advice for a pushed branch contains `git rebase`.

## Assumptions I made

- The conflict route to name everywhere is "merge `main` in the worktree,
  resolve, new review round" (the owner's practice); the spec of the fix
  (its plan) confirms it.
- `follows_up: 113`, since the contradicting lines came with §113; §123's
  inbox words are part of the same text.
- `found:` is today (the date of §123's round 4), though §113's live check saw
  one of the cases first.
