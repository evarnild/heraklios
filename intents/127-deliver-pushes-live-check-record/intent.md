<!-- generated-by: heraklios/intent@0.1.8 -->
# §127 — A delivery that records the live check finishes its cleanup without a second run

**Type:** fix
**Originator:** the coordinator, delivering §113, §123 and §111 on 2026-12-22
**Source:** the three `npm run deliver` reports of 2026-12-22 (§113 at fcd033a, §123 at 5a4232a7, §111 at d80555c9)

## Problem

`npm run deliver -- <id> --live-checked "<words>"` stops at its last step,
`remove`, every time it records the live check itself:

```
STOPPED  remove        git branch -d feat/<id>-… refused: warning: not deleting branch
         'feat/<id>-…' that is not yet merged to 'refs/remotes/origin/feat/<id>-…',
         even though it is merged to HEAD
hint: If you are sure you want to delete it, run 'git branch -D …'
```

The live-check step commits `§<id>: live check recorded (on <who>'s word)` on
the intent branch (`scripts/deliver.mjs` `recordLiveCheck`), and nothing pushes
that commit. The branch has an upstream since §112 (`push-branch` sets it), so
`git branch -d` in `scripts/deliver-cleanup.mjs` `cleanup` refuses: the branch
is merged into `main` but not into `origin/<b>`. By then the merge, verify,
bookkeeping and the push of `main` are done; only the worktree, the local and
remote branch and the evidence folders are left.

The way through today is `npm run push-branch -- <id>`, then `npm run deliver --
<id>` again, which resumes and finishes. That needs a second request or a
coordinator who knows it, and the stop's own hint names `git branch -D`, which
the rules forbid.

## Outcome

- A delivery with `--live-checked` on a pushed intent branch ends with the
  `remove` step done (worktree, local branch, `origin/<b>`, evidence folders)
  in one run, and nothing is ever force-deleted or force-pushed.
- When `remove` cannot delete the branch for another reason, its stop names a
  safe next command (never `git branch -D`), and a test pins both cases.

## Constraints

- Kit tooling, no game rule. §112's push rule holds: an intent branch is pushed
  only through `push-branch`'s path (never forced, never `main`, never another
  branch); `deliver` already pushes `main` and deletes `origin/<b>` (§112 B17).
- No `git branch -D`, `--force`, reset or rewritten history.
- `origin not reached` must not turn into a stop that leaves `main` pushed and
  the branch half removed worse than today.
- A branch with no upstream (never pushed, cut before §112) keeps working.

## Type-specific questions

### Fix
- **What broke:** `remove` stops after a `--live-checked` delivery because the
  live-check commit is on the local branch and not on `origin/<b>`.
- **Since when:** §112 (branches pushed while in progress, with an upstream),
  meeting `deliver`'s live-check step from §104/§110.
- **Impact:** every delivery that records its live check stops once; no game,
  save or `main` is affected, only the cleanup waits.
- **Reproduction:** a sandbox repo with a bare origin; an intent branch pushed
  by `push-branch`, reviewed, live check owed; `npm run deliver -- <id>
  --live-checked "ok"` stops at `remove` as above.
- **The test that will fail first:** a `deliver` test in a sandbox with a bare
  origin (beside `deliver-sync.test.mjs`): a pushed, reviewed branch delivered
  with `--live-checked` reports `remove` done, `origin/<b>` deleted, no stop.

## Assumptions I made

- The fix pushes the live-check commit to `origin/<b>` (through `push-branch`'s
  code) before `branch -d`, or deletes `origin/<b>` first; the plan chooses.
- `follows_up: 112`: its upstream made `git branch -d` compare with `origin/<b>`.
- `found:` is the §113 delivery, 2026-12-22.
