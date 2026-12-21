<!-- generated-by: heraklios/konmari@0.1.1 -->
# §112 KonMari record

outcome: kept
base: 9118f07

## Tidied
- 533daaf — `scripts/branch-copy-lib.mjs`, `scripts/branch-copy-io.mjs`, `tools/orchestrator/fetch-timer.mjs` — the timer's own `FETCH_CAP_MS = 15_000` and fetch argument list removed; it and `fetchOrigin` read `FETCH_TIMEOUT_MS` and the new `FETCH_ARGS` (principle 6)
- 0a34b0d — `scripts/branch-copy-io.mjs` — `worktreeOf`'s hand-written porcelain parser replaced by `session-lib.mjs`'s `parseWorktreeList` (same result)
- 9b25fe6 — `scripts/branch-copy-io.mjs`, `scripts/hold.mjs`, `scripts/spawn-intent.mjs` — the two copies of the `push-branch.mjs` child-process call folded into `runPushBranch`; each caller keeps its own handling of the result
- c28cc6b — `scripts/branch-copy-io.mjs`, `scripts/hold.mjs`, `scripts/spawn-intent.mjs` — the two copies of "no branch: main's holder, then `verdictFor`" folded into `verdictHere`
- d126141 — `scripts/queue-io.mjs`, `scripts/push-branch.mjs`, `scripts/branch-copy-io.mjs` — an IIFE for `me`, `who.ok ? who.who : null` worked out twice, a doubled blank line and `behind: behind` written plainly, like their neighbours

## Looked at and left
- The diverged message in `hold.mjs` and `spawn-intent.mjs`: the wording differs ("nothing was changed" and "nothing was created or changed"), and the review's DIVLATE and M16 mutants sit on spawn's check. Left so the lines stay where they are.
- The "checked out with uncommitted changes" refusal, the same text in hold and spawn: it is one line each, and folding it would put display text into `branch-copy-lib.mjs` for two callers. Left.
- `holderParts` (queue), `pushedColumn` (sessions) and `pickCopy`'s note all classify `{ahead, behind}`, but each gives a different output for a different reader. Not duplicates.
- `deliver-cleanup.mjs`'s `fetch -q --prune origin` and its own `gitOk` (beside `tryGit`): deliver's fetch is not B7's capped, prompt-free one, and §113 rebases onto this file. Not moved.
- `state.mjs`'s `heldReasonFor` flattens the queue groups like `loadState`, but `loadState` also tags each row with its group. Different output.
- `Math.floor(Date.now() / 1000)` as a default in three places: an injectable clock default, each a seam. Left.

## Proposed refactor intents
- `refactor`: one `myself(root)` helper in `maintainers-io.mjs` for the `who.ok ? who.who : null` that `inbox-io.mjs`, `sessions.mjs`, `queue-io.mjs`, `push-branch.mjs` and `spawn-intent.mjs` each work out from `whoami`. This reaches code from before §112, so it is not done here.
