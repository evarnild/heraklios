<!-- generated-by: heraklios/konmari@0.1.2 -->
# §127 KonMari record

outcome: nothing to tidy
base: 81a003c3

## Tidied
- none

## Looked at and left
- `scripts/deliver-cleanup.mjs` `aheadOfOrigin` beside `counts()` in `scripts/branch-copy-io.mjs` (round 2's nit): close, but not the same on failure. `counts()` turns a failed `git rev-list` into 0 and 0, which here would read as "nothing to push" and let the merge go on; `aheadOfOrigin` throws and the delivery stops. Swapping it in would change behaviour.
- `aheadOfOrigin`'s two existence checks (`loc.branchExists` and `rev-parse --verify`): each is redundant given the rest (mutants M21 and M22 are equivalent). Dropping one saves half a line and one git call; not worth reopening a reviewed file.
- The literal status `3` in `branchPushVerdict`, where `push-branch-lib.mjs` has `EXIT.unreachable`: `scripts/hold.mjs` also compares with `3`, and the function's comment says what it means. Naming it would only add an import to `deliver-lib.mjs`, which §116 also edits.
- The `stdout` and `stderr` join in `pushBranchIfBehind`: `spawn-intent.mjs` and `hold.mjs` do the same in one line, but trim and print it their own way. Too small to share.
- `runPushBranch`'s comment (`scripts/branch-copy-io.mjs`) says "spawn and hold push through it"; `deliver` now does too. The line is outside this change, so it is only noted.
- `removeBranches` and `branchPushDryNote`: one job each, no dead branch, import or export left behind. ESLint is clean on the five files.
- `scripts/deliver-branch-push.test.mjs` `setup`: it repeats about 20 lines of the setup in `scripts/deliver-update.test.mjs` (a reviewed intent 8 in a worktree of two clones). The two differ in the worktree path, holder, live check and push. See below.

## Proposed refactor intents
- One shared test fixture for "a reviewed intent on its branch and worktree", used by `deliver-branch-push`, `deliver-update` and, where it fits, `deliver-sync` and `deliver`. Do it after §116 merges: its `scripts/test-support/auto-world.mjs` (`makeIntent`) is a third version of the same setup and the likely home.
