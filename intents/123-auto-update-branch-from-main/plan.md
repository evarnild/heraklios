<!-- generated-by: heraklios/build-plan@0.2.0 -->
# §123 plan — The coordinator brings a clean, locally held intent branch up to date with main by merging main into it

Intent: [intent.md](intent.md) · Spec: [spec.md](spec.md) (feature only)

Approved before any code exists. If the plan turns out wrong mid-execution,
stop, fix the plan, and re-approve — don't push through.

## Spec gaps

**Settled 2026-12-21 (eric@new-lenovo: "123 G1 b G2 a"):** G1 (b) and G2 (a), both now in `spec.md` (B14, Non-functional → Speed). The *(G1)* and *(G2)* lines below stand as written.

`/build-plan` step 3 found two points that the spec leaves open or
contradicts. They are not decided here. Every subtask and test that depends
on one is marked *(G1)* or *(G2)* and is written as if the recommendation
is taken, the way the spec marks its Q's. If a maintainer picks another
option, those lines change before the build starts.

**G1 — §113 B3 rewrites the `main` commit that B14 needs to find.**
B2 merges "the local `main` of this clone, never `origin/main`". Local `main`
often has unpushed commits. §112 B3 says: "A commit on `main` before the
branch exists … is not pushed by this spec: it travels … with §113's
delivery." When the other computer has delivered, §113 B3 runs
`git rebase origin/main` on those commits ("Diverged: carry the local commits
over"). They get new hashes, and the update merge's second parent `P2` is no
longer an ancestor of `main`. B14's "`P2` is an ancestor of the `main` being
delivered to" then blocks the delivery as `unreviewed-changes`. The only way
out is a rebase and a new review round, which is the cost §123 removes. It
fails safe, but with two computers it would happen often.
- (a) Keep B14 as written and record it under Weak points.
- (b) B14 also accepts `M` when every commit in `main..P2` is a non-merge
  commit with a patch-equivalent in `main` (`git cherry main P2` prints no
  `+` line). Duplicate copies of those commits then sit in history; the tree
  is exact.
- (c) `update-branch` merges `git merge-base main origin/main` (the pushed part
  of `main`) when `origin/main` exists. This changes B2, and the branch can
  stay behind local `main`, so "`0 behind`" fails.
- (d) Skip (`skipped: main has unpushed commits`) while local `main` is ahead
  of `origin/main`. Here that is almost always.
**Recommend (b).** It is exact (patch-id equality, the same rule `git cherry`
uses for rebased commits), it leaves B2 and §113 B3 untouched, and it costs one
`git cherry` per update merge at delivery.

**G2 — the orchestrator's 3 s poll runs the inbox, and B19 puts a merge check in the inbox.**
The spec, under Speed: "`--check` … run by `npm run inbox`, never by the 3 s
orchestrator poll." But the poll (`tools/orchestrator/public/app.js:5`
`POLL_MS = 3000`, `:304`) calls `loadState`, which runs `inbox.mjs --json`
(`tools/orchestrator/state.mjs:82`). That calls `loadInbox`, where B19 runs the
check.
- (a) `state.mjs` passes `--no-merge-check`. `loadInbox` then runs B2.1-B2.6
  (cheap ref reads) and skips B2.7, and reads an unchecked branch as "would
  update". The panel differs from `npm run inbox` only for an uncovered branch
  that conflicts: it shows `update <id>`, not `rebase <id>`. A covered branch's
  run still stops on the conflict at a B10 point, and that stop is in both lists.
- (b) Run the full check in the poll too, and drop the Speed line: one
  `merge-tree` per behind branch every 3 s, with loose tree objects each time.
- (c) A cache in the git common dir keyed by (branch tip, `main` tip,
  `origin/<b>` tip). A read path then writes.
**Recommend (a).**

## Goal

Every condition below must hold for the coordinator to bring an open intent
branch up to date with `main`, without a maintainer's words. It is a
merge, never a rebase:
- the branch is clean;
- it is held here;
- no agent or foreign session is in its worktree;
- origin has nothing newer;
- `git merge-tree` reports no conflict.

The update happens at three fixed points of an `/auto` or `/drain` run:
before a review round, before the live check and before the ship dry-run.
It also happens on a maintainer's "update <id>".

`npm run update-branch -- <id>` makes one merge commit,
`§<id>: update from main (<hash>)`. It commits only after `npm run verify` is
green on the uncommitted merge. On a red it aborts, so nothing is reset and
nothing red is left. No earlier hash changes, so the review stays valid:
`npm run deliver` accepts a merge whose tree is exactly git's clean merge of
its parents and whose second parent comes from `main`, and it does not list
`main`'s commits as the branch's own.

What still needs a person (a conflict, a branch held elsewhere, an origin that
moved) stays in the inbox. A conflict becomes its own stop,
`update from main conflict`. The scan and `check:intent` count updates apart.

## Risks

- **Fall-through (the drift-machine class).** `updateDecision` checks B2.1 to
  B2.7 in order and returns the first failure. A missing `return` would report
  a later reason, or "would update". In every test case for one reason, all
  later checks fail too, so a fall-through gives the wrong reason and fails
  the test.
- **Tests that pass whatever the code does.**
  - The AC4 source scan is also run against a planted string
    (`git(wt, 'reset', …)`), which it must catch. It matches quoted
    arguments only, so the header comment ("never runs `git reset`") does not
    trip it, and a real call cannot hide from it.
  - The B14 tests include a merge of `main` with one hand-edited line (it fails
    if the tree check goes) and a merge of a branch that is not in `main` (it
    fails if the ancestor check goes).
  - The red test asserts the tip hash, `git diff --cached` empty,
    `git status --porcelain` empty and no `MERGE_HEAD`, never the report text
    alone.
- **Stale line citations.** Everything below was read at `0c0d348` (`main`) and
  at `e2dbaca` (§112's branch). §112 must merge first (`blocked_by`), and §113
  or §116 may land first. Before editing, re-read every `deliver.mjs`,
  `deliver-lib.mjs`, `stops-lib.mjs`, `inbox-lib.mjs` and `scan-lib.mjs`
  citation, and record the new lines in Progress.
- **The lint cap.** `package.json:14` is `eslint . --max-warnings 17`. Never
  raise it. New code adds no warning (`eslint.config.js:78-80`: 500 lines per
  file, 80 per function, complexity 20). `updateDecision` would pass
  complexity 20 as an `if` chain, so it is a table of
  `[reason, failsWhen(facts)]` walked in order. `console` stays in
  `scripts/` CLIs only. `update-branch-io.mjs` returns data, and
  `update-branch.mjs` prints.
- **`deliver.mjs` size.** It has 468 lines on `main` and 406 on §112's branch.
  It is not in `scripts/size-baseline.json`, so it may never pass 500
  (`size-budget-lib.mjs:8`). Rule: §123 adds at most 10 lines net to it.
  Everything else goes in `deliver-lib.mjs` (pure) and `update-branch-io.mjs`.
  Progress records `countLines` before and after.
- **B9 relies on git writing our subject to `MERGE_MSG`.** It does when the
  merge starts as `git merge --no-ff --no-commit -F <file> main`. A test
  asserts this on the installed git, so a git that behaves otherwise fails the
  suite rather than leaving a merge in progress that nothing recognises.
- **`npm ci` on Windows** fails while something holds `node_modules`, such as
  a dev server. Then B4's `npm ci` fails, the merge is aborted, and the second
  `npm ci` after the abort may fail too. The `red` result reports both. The
  script never deletes `node_modules`.
- **`reviewed-commit` not on the first-parent line.** `--first-parent rc..b`
  assumes `rc` is one of the branch's own commits. If it is reachable only
  through a second parent, the walk lists the branch's whole first-parent
  history, so delivery blocks (fail safe). A test covers it.
- **Auto mode's check** may deny an agent's `git merge` on a branch. The script
  is one named command, the policy text names it (B21), and AC11 checks it in
  a real coordinator session.
- **§112's interfaces may change before it merges.** `describeBranch`,
  `intentRefs`, `verdictFor` and `push-branch` are read at `e2dbaca`.
  Subtask 0 re-reads them on `main`.
- **G1 and G2** above.

## Verified against the codebase

Re-read on `main` at `0c0d348`, and on §112's branch
`feat/112-pushed-intent-branches` at `e2dbaca` where marked. `git --version`
here is `2.47.0.windows.1`. `merge-tree --write-tree` needs at least 2.38.

**Delivery**
- `scripts/deliver.mjs` — 468 lines. `:13-14` "It never forces, resets, deletes with -D …". `:16-17` the `HERAKLIOS_SHIP_VERIFY` seam. `:66-76` `withMessageFile` ("messages go by -F, never by stdin").
- `scripts/deliver.mjs:175-184` — `commitsAfter`: `git log --reverse --format=%H %P ${rc}..${branch}`; `:180` `if (parents.length > 1) return { hash, files: [], merge: true };`.
- `scripts/deliver.mjs:186-192` — `preconditionInputs` (`:190` `commits`). `:200-206` — `evaluatePreconditions` returns `{ result, checkIntent }`, not the commits.
- `scripts/deliver.mjs:234-240` — `runVerify`, the last 25 lines on a red (`:238`).
- `scripts/deliver.mjs:352-369` — `dryRun`; `:367-368` the `ok preconditions` / `WOULD STOP preconditions` lines.
- `scripts/deliver.mjs:371-379` — `priorMergeHint`: `git log main --merges --format=%h --grep=^Merge §${id}:`.
- `scripts/deliver.mjs:381-395` — `beforeMerge`; `:393` `say('done', 'preconditions', …)`.
- `scripts/deliver-lib.mjs:97-117` — `commitAccepted`; `:111` `if (commit.merge) return false;`. `:130-159` — `checkPreconditions`; `:138-143` the ancestor stop "rebased since the review: a new round is needed"; `:144-152` the `unreviewed-changes` message (`:147` `${c.hash.slice(0, 7)} (${c.files.join(', ') || 'no files'})`). `:245-248` — `commitMessage(subject, trailers)`.
- `scripts/deliver-lib.test.mjs:115-118` — "a merge commit is never accepted, even listed". `scripts/deliver.test.mjs:14-21` — `GIT_ENV` strips `GIT_*`; `:771-781` — a `--no-ff` merge of a side branch blocks as `unreviewed-changes` (that branch is not in `main`, so it still blocks under B14).
- §112 at `e2dbaca`: `scripts/deliver.mjs` is 406 lines, and `Stop`, `gitOk`, `errText`, `worktreeOf` and `cleanup` moved to `scripts/deliver-cleanup.mjs:18-39`. `commitsAfter`, `preconditionInputs`, `evaluatePreconditions`, `dryRun` (one line edited, the `remove` extra) and `beforeMerge` stay in `deliver.mjs`, unmoved.

**Inbox, stops, drain, holder, sessions**
- `scripts/inbox-lib.mjs:10-22` — `RANKS` (`behind: 8`). `:41-42` — `case 'behind': return \`rebase ${id}\`;`. `:60` — `KIND_RANK`. `:69-82` — `behindRows`. `:85` — `makeItem`. `:88-99` — `stopItem` (null when the drain moves the intent). `:132-136` — one `behind main by <n>` item for every in-scope, unheld row with `behind > 0`, whether or not the branch has commits of its own.
- `scripts/inbox-io.mjs:46` — `loadInbox`. `:53-56` — `behind` from `rev-list --count <branch>..main`. `:65` — `inboxItems(…, { behind, reviewLinks, sessions: sessionRows(root), me })`.
- `scripts/stops-lib.mjs:35-44` — `RED`. `:54-65` — `stopKind`, with `:64` `return 'red'` for an unknown reason. `:68-70` — `isKnownStop`. §112 at `e2dbaca` adds `'branch push rejected'` and `'branch push refused'` to `RED`.
- `scripts/stops-lib.test.mjs:34-42` — every `auto_stopped: …` reason in `.claude/skills/auto/SKILL.md` must satisfy `isKnownStop`.
- `scripts/drain-lib.mjs:25-28` — `inScope`. `:35` — `heldByOther`. `:70-81` — `canMove`; `:79` moves only kinds `none`, `blocker`, `ready` (once per tip) or a stop whose gate is recorded.
- `scripts/holder-lib.mjs:16-25` — `holderVerdict` (`free`, `mine`, `other`).
- `scripts/session-lib.mjs:21` — `branchFor`. `:81-88` — `EVENT_STATE` (`working`, `idle`, `needs you`, …). `:128-132` — `sessionState`. `:310` — "**Do not merge into `main`**". `:313` — "If you are told `main` moved, rebase this branch on it". `scripts/session-io.mjs:12-14` — `git(cwd, …args)`. `:22-25` — `readEvents`. `:60-85` — `readIntentMetadataFromBranch`.
- `scripts/sessions.mjs:33-37` — ahead/behind by `rev-list --left-right --count main...<branch>`. `:64-68` — "Behind main (rebase before review)" (§113 B14 rewrites this line).
- `scripts/spawn-intent.mjs:76-80` — `npm ci --no-audit --no-fund` in the worktree.
- §112 at `e2dbaca`: `scripts/branch-copy-io.mjs:61` `intentRefs`, `:119-142` `describeBranch` (returns `holder` per B9, and `pick.note` of `'behind origin <n>'`, `'diverged'` or `'unpushed <n>'`), `:216` `verdictFor`. `scripts/branch-copy-lib.mjs:23-33` — `pickCopy`. `scripts/push-branch.mjs` is `npm run push-branch -- <id>`, which never fetches and never forces.

**Scan and check:intent**
- `scripts/sdlc-scan.mjs:78-84` — the outcome log is `git log --first-parent main --since=…`, so an update merge, which reaches `main` only through a second parent, is never a counted change. `:86-87` — `changes`. `:173-174` — the Outcome print.
- `scripts/scan-lib.mjs` — 210 lines, pure, with `isCommit` injected.
- `scripts/check-intent.mjs` — 186 lines. `:77` — `mergeBase = git merge-base <base> <branch>`. `:169` — `checkChange(...)`. `:184-186` — `formatResult`, then the exit code.
- `scripts/intent-check-lib.mjs` — 463 lines (no room, §113 Risks). `:445-450` — `formatResult` prints each note as `  note:  <n>`.

**Size, lint, orchestrator**
- `scripts/size-budget-lib.mjs:8` — `LIMIT = 500`. `:30-38` — `isBudgeted` (tests are excluded). `scripts/size-baseline.json` — five `src/` entries, nothing under `scripts/`.
- `eslint.config.js:78-80` — `max-lines` 500, `max-lines-per-function` 80, `complexity` 20.
- `tools/orchestrator/state.mjs:82` — `runJson(runner, scriptCall(root, 'inbox.mjs', ['--json']), …)` on every `/api/state`. `tools/orchestrator/public/app.js:5,304` — the 3 s poll.
- `tools/orchestrator/orchestrator-lib.mjs:217` — the implementer launch: "Never push, merge, rebase or record a gate." `:239-259` — `autoLaunch`: an unknown stop falls to "Click only if you have cleared that cause", so `update from main conflict` and `update from main red` need no change there.

**Skills and policy**
- `.claude/skills/auto/SKILL.md:30` — "`/deliver` and every merge, push, branch deletion and worktree removal" (§112 adds its push-branch exception). `:105-118` — the resume table. `:189-196` — 5.1 the cap, 5.2 the round-start commit. `:231-260` — 5a KonMari. `:296-303` — the live check. `:319-338` — step 8. `:360-365` — "Put these in the brief of each agent you launch, and keep them yourself: … never merge, push, rebase …".
- `.claude/skills/drain/SKILL.md:34-36` — "every `/deliver`, merge, push, branch deletion, worktree removal and rebase of an intent branch". `:84-88` — heavy steps one at a time. `:112-116` — "the drain never rebases".
- `.claude/skills/konmari/SKILL.md:42` — "`git diff main...HEAD`, or `base...HEAD` for a later run". `:67-68` — "`git log base..HEAD`, `git diff base..HEAD`". `:111` — its safety rule.
- `.claude/skills/deliver/SKILL.md:66-70` — the report relay. `.claude/skills/spawn/SKILL.md:48-54` — the implementer brief.
- `REVIEW-POLICY.md:212-217` — "An agent merges into `main` … only when a maintainer explicitly asks". `:226-241` — rule 1 and the KonMari exception, ending "A merge commit, or any other commit, still blocks".
- `intents/README.md:165-178` — the `/auto <id>` bullet; `:178` the `/drain` sentence. `:221-226` — the implementer and the spawned session.
- `CLAUDE.md:98` — the `/drain` sentence. `:105-108` — "Merges into `main` are local". `:183-186` — "sends "main moved, rebase" notices". `:206` — "more sessions mostly add rebases". `sdlc.md:139` — the `/drain` sentence; `:185` — sessions shows ahead/behind.
- `scripts/gate-forms-docs.test.mjs:51-61` — "What does not count", word for word. `:68-78` — the `/drain` sentence is identical in four files, so §123 adds its own sentence after it and never edits it.

## Where this goes

- **Modules touched:**
  - `scripts/deliver.mjs` (+≤10 net) and `scripts/deliver-lib.mjs`;
  - `scripts/stops-lib.mjs`, `scripts/inbox-lib.mjs`, `scripts/inbox-io.mjs` and `scripts/inbox.mjs` (the `--no-merge-check` flag, *(G2)*);
  - `tools/orchestrator/state.mjs` (*(G2)*, one argument);
  - `scripts/scan-lib.mjs`, `scripts/sdlc-scan.mjs` and `scripts/check-intent.mjs`;
  - `package.json` (one script line);
  - the tests beside each;
  - the docs of B21: `CLAUDE.md`, `intents/README.md`, `REVIEW-POLICY.md`, `sdlc.md`, and the `/auto`, `/drain`, `/deliver`, `/spawn` and `/konmari` skills.
  - Not touched: `intent-check-lib.mjs` (no room), the agent files, `roleLaunch`, `sessionBrief` and `drain-lib.mjs` (its `canMove` already refuses the new stops; only tests are added).
- **New modules:**
  - `scripts/update-branch-lib.mjs` — the update's pure decisions: which result a set of git facts gives, the exit code, the commit message, the update-subject pattern and count, and whether a merge commit is a clean update.
  - `scripts/update-branch-io.mjs` — reads one intent's git facts and performs the merge, `npm ci`, verify, then commit or abort. It also exports `updateCheck` (read-only, for the inbox) and `cleanUpdateMerge` (B14's git half, for `deliver`).
  - `scripts/update-branch.mjs` — the `npm run update-branch` CLI. It parses arguments, calls the io module and prints the one-line result with its exit code.
  - `scripts/test-support/sandbox-git.mjs` — a test git runner bound to one temp dir, which refuses any cwd outside it.
  - Tests: `scripts/update-branch-lib.test.mjs`, `scripts/update-branch.test.mjs`, `scripts/update-rules-docs.test.mjs` and `scripts/test-support/sandbox-git.test.mjs`.
- **Why there:**
  - This is development-kit tooling, layer 4 of `docs/architecture.md` (principle 4).
  - Decisions are pure and tested; git sits in a thin module (principle 15), the split `deliver`/`deliver-lib` and `push-branch`/`push-branch-lib` already use.
  - The spec names `update-branch.mjs` for B14's git half. A CLI file runs `main()` when imported, so the exported helpers go in `update-branch-io.mjs`, as `inbox-io.mjs` and `branch-copy-io.mjs` do, and the CLI stays thin (Assumptions).
  - The update-subject pattern has one home, `update-branch-lib.mjs`, which the scan and `check:intent` import (principle 6).
  - `deliver.mjs` and `intent-check-lib.mjs` have no room (principles 12, 13), so they gain only calls.
- **Budget lines:** none.

**Where §123 meets §112, §113 and §116 in `deliver.mjs` and the shared libs**
- **§112** is a hard prerequisite (already `blocked_by: 112`). §123 calls `describeBranch`, `intentRefs` and `verdictFor` (B2.1, B2.4) and `push-branch` (B8). §112's move of the remove step into `deliver-cleanup.mjs` takes none of the functions §123 edits. The `dryRun` loop line §112 changes is not the line §123 adds.
- **§113** (link):
  - It plans to move `gitOk`, `errText`, `withMessageFile` and `commitPaths` into `session-io.mjs` and `Stop` into `deliver-lib.mjs`, which differs from §112's `deliver-cleanup.mjs`; that is theirs to settle.
  - It adds the sync in `checkStart`, edits `dryRun`'s first line and adds "nothing net" to `deliver.mjs`.
  - §123's edits sit in `commitsAfter`, `evaluatePreconditions`, `dryRun`'s preconditions lines and `beforeMerge`'s `hold` line, so they don't overlap.
  - Its B4 (deliver merges a behind branch as reviewed) is what B16 builds on. Its B3 rebase is G1.
  - It also edits `scan-lib.mjs` and `sdlc-scan.mjs` (`unionReviews`) and `check-intent.mjs` (`measureRef`), on other lines. Its B14 rewrites `sessions.mjs:64-68`, which §123 leaves alone.
- **§116** (link):
  - It shrinks `deliver.mjs` and moves cleanup to `deliver-cleanup.mjs`.
  - It edits `stops-lib.mjs`, `drain-lib.mjs` and `inbox-lib.mjs` (fractional ranks) and `scan-lib.mjs`. §123's `CONFLICT` list and its `'update from main red'` entry must also be stops that lower the level (§116 B5); whichever lands second adds them to §116's lowering test.
- **Size check:**
  - `deliver.mjs`: 468 + ≤10 on `main`, ≈416 on §112.
  - `deliver-lib.mjs`: 279 + 26 (§112) + ≈20.
  - `inbox-lib.mjs`: 153 + ≈30. `stops-lib.mjs`: 90 + ≈8. `scan-lib.mjs`: 210 + ≈15. `check-intent.mjs`: 186 + ≈6.
  - New files: under 250 each.

## Subtasks

Each one is committable with `npm run verify` green. Commit subjects start
with `§123:`.

0. **Before building.** §112 is merged on `main` (`blocked_by`). The worktree is spawned from that `main`. Re-read every citation above on the new `main`, including `branch-copy-io.mjs` and `push-branch.mjs` as merged, plus §113's and §116's code if either has landed, and record the line changes in Progress. Check `git --version` is 2.38 or later. Confirm G1 and G2 are settled in `spec.md` (or in this section) by a maintainer.

1. **The sandbox git runner.** `scripts/test-support/sandbox-git.mjs` exports `sandboxGit(root)`. It returns `git(cwd, ...args)`, which throws unless `path.relative(root, resolve(cwd))` is neither empty-escaping (`..`) nor absolute, and always runs with a `GIT_ENV` stripped of `GIT_*` (as `deliver.test.mjs:14-21`). `sandbox-git.test.mjs` shows it refuses `process.cwd()` (this repository) and a sibling temp dir, and runs inside its own temp dir. Every new test below uses it, and `deliver.test.mjs`'s `git` helper gains the same guard. Its cwds are all under `sandbox` already.

2. **`update-branch-lib.mjs`, tests first (AC1).**
   - `parseUpdateArgs(argv)`: `<id>`, `--check`, `--trailer` (repeatable), `--run "<who> <words>"` and `--no-merge-check` *(G2, inbox only)*; anything else throws.
   - `gitVersionOk(text)`: true for 2.38 and later; `git version 2.47.0.windows.1` parses.
   - `UPDATE_REASONS`: the ordered table for B2.1 to B2.6 (whoami failed, holder elsewhere, no worktree, wrong branch, uncommitted change, operation in progress, session holds it, origin ahead, diverged, not behind, no own commits, prior `Merge §<id>:`).
   - `updateDecision(facts)` walks the table and returns the first failure: `{ result: 'skipped', reason }`, or `up to date` for "not behind". Then the merge-tree facts give `conflict` (paths) or `would update`. A `leftoverUpdate` fact (B9) is not a skip; the decision says `restart`.
   - `exitCode(result)`, per B7: `updated`, `up to date` and `skipped` are 0; `conflict` and `not clean` are 4; `red` is 5; `refused` is 1. `--check` maps `would update` to 0 and `would conflict` to 4.
   - `updateMessage({ id, mainShort, run, trailers })`: subject `§<id>: update from main (<short>)`, then `Run: <who> "<words>"` when `run` is given, then the trailers via `deliver-lib`'s `commitMessage`.
   - `updateSubjectRe(id?)`, and `countUpdateMerges(subjects, id?)`, returning `{ total, byId }`.
   - `parseMergeTree(stdout, code)`: the tree OID and the conflicted paths of `merge-tree --write-tree --name-only --no-messages`. Exit 0 is clean, 1 is a conflict, anything else throws.
   - `mergeVerdict({ parents, p2InMain, p2Equivalent, conflict, treeEqual })` returns `{ clean: true, p2 }` or `{ clean: false, why }`. The `why` is one of: `3 parents`, `second parent <h> is not in main`, `its parents conflict`, or `its tree is not git's merge of its parents`. `p2Equivalent` is *(G1)*: the `git cherry` case.
   - `conflictReport(paths, commits)`: the B11 lines, naming each `main` commit since the merge base that touched those paths, with its `§<id>`.

3. **`update-branch-io.mjs`, `update-branch.mjs` and `package.json` (AC2, AC3, AC4, AC6).**
   - `readFacts(root, id)`:
     - whoami (`maintainers-io`);
     - `describeBranch` and `verdictFor` (§112), for the holder and `pick.note`;
     - the worktree from `git worktree list --porcelain`, with its branch against `branchFor`;
     - `git status --porcelain --untracked-files=no`;
     - the in-progress operation from `git rev-parse --git-path` for `MERGE_HEAD`, `rebase-merge`, `rebase-apply`, `CHERRY_PICK_HEAD` and `REVERT_HEAD`, plus the first line of `MERGE_MSG` for B9;
     - the session state from `readEvents`, `latestEventByWorktree` and `sessionState`, where `working`, `idle` or `needs you` holds it;
     - `rev-list --left-right --count main...<b>`;
     - `priorMergeHint`'s grep, `^Merge §<id>:`;
     - then `git merge-tree --write-tree --name-only --no-messages <b> main`, unless `noMergeCheck`.
   - `updateCheck(root, id, opts)`: `readFacts` plus `updateDecision`, writing nothing.
   - `runUpdate(root, id, opts)`, after B9's restart if needed:
     1. `git merge --no-ff --no-commit -F <msgfile> main` in the worktree, using a temp message file as `deliver.mjs:66-76` does;
     2. `git write-tree` must equal B2.7's tree, else `git merge --abort` and `not clean`;
     3. `npm ci` when `package-lock.json` differs between `HEAD` and the merged tree (seam `HERAKLIOS_UPDATE_NPM_CI`);
     4. verify (seam `HERAKLIOS_UPDATE_VERIFY`, default `npm run verify`, cwd the worktree);
     5. green: `git commit -q -F <msgfile>`, returning `updated <old>..<new> (main <h>, +<n> commits from main)`; red or a failed `npm ci`: `git merge --abort`, `npm ci` again if it ran, and `red` with the last 25 lines.
   - `cleanUpdateMerge(root, hash, parents)` (B14):
     - checks `parents.length === 2`;
     - `merge-base --is-ancestor P2 main`, or *(G1)* `git cherry main P2` with no `+` line and no merge commit in `main..P2`;
     - `merge-tree --write-tree P1 P2` exit 0, and its tree equal to `git rev-parse M^{tree}`;
     - returns `mergeVerdict(…)`.
   - The only `git merge` calls in these files are the literal `main` and `--abort`. No `reset`, `rebase`, `push`, `branch -D`, `--force` or `+refs`.
   - `update-branch.mjs` refuses (exit 1) when run from a worktree, when the main checkout is not on `main`, when there is no such intent, or when git is older than 2.38. It prints one result line, plus the B11 or red detail lines.
   - Add `"update-branch": "node scripts/update-branch.mjs"` to `package.json`.

4. **`deliver` accepts a clean update merge (AC5).** These are the only edits to `deliver.mjs`:
   - `commitsAfter`: `git log --first-parent --reverse …`, and a merge becomes `{ hash, files: [], merge: true, ...cleanUpdateMerge(root, hash, parents) }`. This adds one import line.
   - `evaluatePreconditions` also returns `input.commits`.
   - `dryRun` and `beforeMerge` print `acceptedUpdateLines(commits)` as `note update …`.

   In `deliver-lib.mjs`:
   - `commitAccepted` uses `if (commit.merge) return commit.clean === true;`.
   - The stray formatter writes a blocked merge as `<hash> merge (not a clean merge of main: <why>)`.
   - The new `acceptedUpdateLines(commits)` gives `accepted after reviewed-commit: <hash> update from main (clean merge of <p2>)`.

   Update `deliver-lib.test.mjs:115-118` to "a merge not marked clean is never accepted, even listed". Progress records `countLines(deliver.mjs)`.

5. **Stops and the inbox (AC8, *(G2)*).**
   - `stops-lib.mjs`:
     - `'update from main red'` joins `RED`;
     - a new `CONFLICT = ['update from main conflict']` gives `stopKind` the value `'conflict'` (checked before the `red` fallback);
     - `isKnownStop` includes `CONFLICT`.
   - `inbox-lib.mjs`:
     - `answerWords('conflict')` is `rebase <id>, then /drain`, and `KIND_RANK.conflict` is `'unblock'`;
     - the `behind` loop reads each row's `update` (from `updateCheck`) and gives: no item for `up to date` or `no own commits`; no item for `would update` when the intent has no stop item of its own (`stopItem` is null), it is not held by another person, and its run is authorised; otherwise `update <id>` (kind `update`, stop `behind main by <n>`, plus `; <reason>` for a skip not listed below); `rebase <id>` (kind `rebase`, stop `behind main by <n>; conflict in <paths>`) for a conflict; and `update §<id> by hand: <reason>` (kind `update-by-hand`) for origin ahead, diverged, an operation in progress and a prior merge on `main`;
     - a `held` intent stays the `held` item only;
     - when an intent's stop already starts with `update from main`, no second item is made for it;
     - `RANKS` gains `update`, `rebase` and `update-by-hand` at the `behind` rank. The numbers in `inbox-lib.test.mjs` are unchanged.
   - `inbox-io.mjs`: `loadInbox(root, { noMergeCheck })` attaches `updateCheck(root, id, { noMergeCheck })` to each behind row with `behind > 0`. `inbox.mjs` passes `--no-merge-check` through, and `state.mjs:82` passes it *(G2)*.
   - `drain-lib.mjs` is not edited.

6. **Counted apart (AC7).**
   - `scan-lib.mjs` gains `updateMergeCounts(subjects)`, a re-export through `countUpdateMerges`, plus a pure `outcomeChanges(log)` moved out of `sdlc-scan.mjs:86-87` so "never a counted change" is unit-testable.
   - `sdlc-scan.mjs` reads `git log main --merges --since=<since> --format=%s`, prints `Branch updates from main: <n>` with the per-id counts under Outcome, and puts `branchUpdates` in `--json`.
   - `check-intent.mjs` counts `git log --first-parent --merges --format=%s <mergeBase>..<branch|HEAD>` with `countUpdateMerges(…, id)` and pushes `updates from main: <n>` onto `result.notes` when a branch is parsed. It is never an error or a route.

7. **Policy and skills (B10, B11, B13, B17, B20, B21; AC6, AC9, AC10).**
   - **One new sentence** goes after the `/drain` sentence (never inside it) in `intents/README.md` ("Who edits what"), `CLAUDE.md` ("How work flows"), `sdlc.md` and `.claude/skills/drain/SKILL.md` ("Read before approving"), identical in all four. Proposed wording: "The same `/auto <id>` or `/drain` message is also the request to run `npm run update-branch -- <id>` at `/auto`'s three update points, for that intent and that run; a maintainer's "update <id>" asks for it once, outside a run; a rebase, a conflict resolution and any other merge stay a maintainer's."
   - **`REVIEW-POLICY.md`:**
     - "Merging", first paragraph: merging `main` into an intent branch through `update-branch` is not a merge into `main`.
     - Rule 1: commits are read with `--first-parent`, and the update-merge exception is worded like the KonMari one, *(G1)* clause included. Its last sentence becomes "Any other merge commit, or any other commit, still blocks".
   - **`CLAUDE.md`:** `:183-186` becomes "brings clean branches up to date (`npm run update-branch`) and sends a rebase notice only for a conflict". `:206`: "more sessions mostly add updates from `main`".
   - **`/auto`:**
     - `:30` gains the update exception.
     - Step 5 gets item 1a, "Update from `main`", between the cap and the round-start commit.
     - Step 7 runs the update after 5a and before `/live-check`; step 8 runs it first.
     - Each says: run it only with no agent you launched in the worktree; after `updated`, `npm run push-branch -- <id>`; the update merge commit never carries `auto_stopped` or any other edit, so the next commit of that step clears it; `conflict` or `not clean` stops with `update from main conflict`; `red` stops with `update from main red`.
     - The resume table gains two rows: `update from main red` redoes the update at the point the run had reached (no `review.md` for round `auto_round`, or one saying `rework`, is point 1; `attest`/`escalate` with `live-check: owed` and no result is point 2; otherwise point 3); `update from main conflict`, after the maintainer's rebase, follows REVIEW-POLICY rule 1 (a rebase past a review is a new round).
     - Step 10's "and kept by you" gains "except `npm run update-branch` at steps 5, 7 and 8"; the brief list is unchanged.
     - Step 11 or the report: the run's report line `§<id> update from main: <result>`.
   - **`/drain`:** `:34-36` says "merge into `main`" and keeps "rebase". `:84-88` lists the update as a heavy step. `:112-116`: "an open branch behind `main` is brought up to date at its run's next update point; the drain never rebases; a conflict shows as `rebase <id>`".
   - **`/deliver`:** the relay explains B15's two lines.
   - **`/spawn`:** the implementer brief says the coordinator may merge `main` into the branch between steps, never while the implementer works.
   - **`/konmari`:** `:42` and `:67-68` become "`git log -p --first-parent --no-merges base..HEAD`" for a later run. The first run keeps `main...HEAD`.
   - **`scripts/update-rules-docs.test.mjs`:** the new sentence is identical in the four files; every B21 file names `update-branch`; no B21 file says the coordinator or the drain rebases; each of `.claude/agents/*.md`, `.codex/agents/*.toml`, `orchestrator-lib.mjs:217` and `session-lib.mjs:310` keeps its current refusal phrase and does not name `update-branch`; `/konmari` names the first-parent log; `/auto` names `update-branch` in steps 5, 7 and 8.

8. **Close.** Run `npm run verify` and `npm run check:intent`, and record the `countLines` of every touched script in Progress. Set `status: in-review`, commit, and run `npm run push-branch -- 123`.

## Tests

| Behaviour | Test | Fails if |
| --- | --- | --- |
| B2, B7 (AC1) | `update-branch-lib.test.mjs` → each of the 12 reasons in order, with every later check also failing; `not behind` gives `up to date`; a conflict gives its paths; otherwise `would update`; `exitCode` per result | a check falls through; the order changes; an exit code moves |
| B5 (AC1) | the subject, the `Run:` line only with `--run`, trailers after a blank line, `"` handled as `commitMessage` does | the subject drifts (B18's pattern would miss it) |
| version | `gitVersionOk('git version 2.37.9')` is false, `2.38.0` and `2.47.0.windows.1` are true | the script runs on a git without `--write-tree` |
| B3, B5 (AC2) | `update-branch.test.mjs`, a sandbox with a bare origin and a worktree: a clean update makes one commit with B5's subject; its first parent is the old tip; `merge-base --is-ancestor old new`; every old hash is in `rev-list new`; `rev-list --count b..main` is 0; `git status` is clean | a rebase or squash replaces the merge; the commit has another subject |
| B3 not clean | a `.gitattributes` merge driver in the sandbox that changes the result: `not clean`, exit 4, tip unchanged, no `MERGE_HEAD` | the `write-tree` comparison is dropped |
| B6 (AC2) | `HERAKLIOS_UPDATE_VERIFY` red: exit 5, tip unchanged, `git diff --cached` empty, `status --porcelain` empty, no `MERGE_HEAD`, the last 25 lines in the output | a commit before verify; a reset instead of an abort |
| B2.7 (AC2) | a conflicting `main`: exit 4, `conflict: <paths>`, the B11 lines name the `main` commit, and refs, index and files are unchanged | the merge is started before `merge-tree` |
| B9 (AC2) | after `git merge --no-ff --no-commit -F <B5 msg> main`, `MERGE_MSG`'s first line is the subject. Run with that left over, the script aborts and redoes it, ending `updated`. A left-over merge of another branch gives `skipped: in progress: merge` | git does not write our subject; any merge in progress is aborted |
| B2.3 | a `UserPromptSubmit` event written to the sandbox's `.git/heraklios-sessions.jsonl` for the worktree: `skipped: session holds it` | the session check is missing |
| B2.4 (§112) | origin's copy is one commit ahead: `skipped: origin ahead`; diverged: `skipped: diverged` | `origin/<b>` is ignored |
| `--check` (AC2) | `--check` changes no ref (`for-each-ref` before and after), no index and no file, and prints `would update` / `would conflict` | `--check` writes |
| B4 (AC3) | the `HERAKLIOS_UPDATE_NPM_CI` seam appends to a marker outside the repo: one run when `main` changes `package-lock.json`, two on a red, none with no change | `npm ci` is skipped, or runs always |
| B6, B13 (AC4) | the source scan of `scripts/update-branch*.mjs`: no quoted `reset`, `rebase`, `push`, `-D`, `--force` or `+refs/`; every `'merge'` call's target is `'main'` or `'--abort'`. It also catches a planted `git(wt, 'reset', '--hard')` string | the scan matches nothing |
| B17 (AC6) | after an update, `git log -p --first-parent --no-merges base..HEAD` lists none of `main`'s commits, while `git diff base..HEAD` does (the contrast) | — |
| B14, B15 (AC5) | `deliver-lib.test.mjs`: `commitAccepted` accepts `{merge: true, clean: true}` and blocks `{merge: true}` and `{merge: true, clean: false}`; the stop names `not a clean merge of main: <why>`; `acceptedUpdateLines` prints B15's line | the flag is ignored; every merge is accepted |
| B14 (AC5) | `deliver.test.mjs`: a branch updated by `update-branch` after its review delivers, and `--dry-run` prints the accepted line; `main`'s commits are not in the stop text; a merge of `main` with one hand-edited line blocks (`tree is not git's merge`); a merge of a branch not in `main` blocks (`:771-781` stays green); a rebased branch still gives today's ancestor message; `reviewed-commit` reachable only via a second parent blocks | the tree check, the ancestor check or `--first-parent` goes |
| G1 (b) | `deliver.test.mjs`: the update merged a local `main` with one unpushed commit; that commit is then rebased onto a moved `origin/main` (by hand in the sandbox, as §113 B3 would); delivery accepts because `git cherry` shows it equivalent. A non-equivalent commit blocks | the cherry check accepts anything |
| B18 (AC7) | `scan-lib.test.mjs`: `countUpdateMerges` counts only `§<id>: update from main (` subjects, by id; `outcomeChanges` of a first-parent log never includes them. `intent-check-lib.test.mjs`: `formatResult` with the note keeps PASS and prints `note:  updates from main: 1`. `check-intent.test.mjs`: a branch with one update prints that line and the same verdict as without it | an update is counted as a change; the note changes the verdict |
| B19 (AC8) | `inbox-lib.test.mjs`: a clean, covered, movable intent with `would update` gives no item; one stopped on an answer gives `update <id>`; a conflict gives `rebase <id>` with paths; origin ahead gives `update §<id> by hand: origin ahead`; held stays `held` only; no own commits gives no item; a `update from main conflict` stop gives one item, not two | the coverage test is inverted; items are duplicated |
| G2 | `inbox-io.test.mjs`: with `noMergeCheck`, no `merge-tree` runs (a sandbox where `merge-tree` would report a conflict still yields "would update") | the poll runs the merge check |
| B20 (AC8) | `stops-lib.test.mjs`: `update from main red` is `red`, `update from main conflict` is `conflict`, `isKnownStop` knows both, and `:34-42` passes with the new `/auto` text. `drain-lib.test.mjs`: `canMove` is false for both | the conflict falls to `red` silently; the drain resumes a conflict |
| B10, B11, B13, B21 (AC9, AC10) | `update-rules-docs.test.mjs` as in subtask 7, plus `gate-forms-docs.test.mjs` unchanged and green | a doc says the drain rebases; a brief allows `update-branch`; the `/drain` sentence is edited |
| B8, B10, B11 (AC11) | the manual check below | — |

## Validation

- `npm run verify` green (build, lint at 17 or lower, every test).
- `npm run check:intent` PASS, or ROUTE with a reason recorded in `review.md`.
- `npm run e2e`: not needed. No `src/scenes/**`, `src/ui/**`, `src/main.ts` or `e2e/**` path changes.
- Live check: none is owed by path (no `src/` change; `.claude/settings.json` is not touched).
- **AC11, the manual check, recorded in `review.md`:**
  1. Clone the repository into a temp dir, with a local bare `origin` in that temp dir.
  2. In a coordinator session there, in auto mode, make intent A's branch fall behind a moved `main`.
  3. `/auto A` runs `npm run update-branch -- A` at the round start with no permission denial. `npm run sessions` shows `0 behind`, and `push-branch` reaches the bare origin.
  4. Intent B, with a conflicting `main`, stops with `update from main conflict`, and `npm run inbox` lists `rebase B, then /drain`.
  5. *(G1)*: deliver A after rebasing that clone's unpushed `main` commit onto a moved origin, and it delivers.
- Before handover, record the Progress line counts: `deliver.mjs` ≤ its start +10; every new file under 500.

## Assumptions I made

- **B14's git half lives in `update-branch-io.mjs`,** not `update-branch.mjs` as the spec's Non-functional says. A CLI runs `main()` on import, and the repo's pattern (`inbox-io`, `branch-copy-io`) is an io module beside a thin CLI. The job is the same; only the file differs.
- **`--check` exit codes,** which B7 does not give: `would update` and every skip exit 0; `would conflict` exits 4, like `conflict`.
- **Inbox (B19) for skips the spec does not list** (no worktree, wrong branch, uncommitted change, session holds it): read as B19's "Otherwise": `update <id>`, with the reason in the stop. An intent has a run covering it when `stopItem` gives no item, it is not held by another, and its `auto` column is authorised. That is the spec's parenthesis ("`inScope`, not held by another, not stopped on an answer").
- **`update §<id> by hand: <reason>` is the item's answer** (its `say:` line), on the pattern of `say how to continue §<id> by hand`. The stop is `behind main by <n>; <reason>`.
- **A fresh spawn with no own commits gets no item.** The spec says "no item, as today", but today's code lists every behind branch (`inbox-lib.mjs:132-136`). The spec's wording wins, and the plan changes the code.
- **The scan counts update merges by subject** over `git log main --merges --since=<window>`, the same window as the Outcome section. This equals "second-parent commits of `Merge §<id>:`" because only that intent's branch carries `§<id>: update from main (`. The spec names no window, so it is the scan's.
- **`check:intent` counts** first-parent merges from the merge base to the tip.
- **AC10's "still says never merge"** is read as each file keeping its current refusal phrase ("never merges", "Do not merge into `main`", "Never push, merge, rebase", the reviewer's "no … `merge`"). Not every file has the literal words.
- **The resume point after `update from main red`** is read from the branch's state, since the stop text names no point (subtask 7).
- **The update merge commit holds nothing else,** so B14's tree check holds. Clearing `auto_stopped` waits for that step's next commit.
- **The new authorisation sentence is identical in four files,** tested like §110 F1's `/drain` sentence. The spec asks only that each says "the same", but identical copies cannot drift.
- **Skill `metadata.version` is not bumped,** as §112 did not. *(Amended, review F4 a: the five changed skills are bumped, and the KonMari agent stamps follow to 0.1.2.)*
- **The B11 conflict detail is printed by the script** (lines after the one-line result, as `red` prints its tail). The coordinator copies it into the stop report.

## Amendments

- 2026-12-22, eric@new-lenovo: "123 F1 a F4 a" (answered "yes"):
  - F1 a: G1's case in B14 is `git merge-tree --write-tree main P2` equal to `main^{tree}` (exit 0), replacing `git cherry` and the no-merge clause in `update-branch-io.mjs`, `REVIEW-POLICY.md` rule 1 and `README.md`; tests for the revert case and the whitespace-only case (both block) and the rebased case (accepted). F2 and F3 follow it: the check's command failing blocks.
  - F4 a: the skill version bumps stay; `.claude/agents/heraklios-konmari.md` and `.codex/agents/heraklios-konmari.toml` stamp `heraklios/konmari@0.1.2`.
- 2026-12-22, eric@new-lenovo: "123 f1 a" — review round 2, F1 a: `/auto` §10's brief bullet keeps only "never merge, rebase or delete a branch or worktree (the coordinator may merge `main` into the branch between steps, never while you work; you never do)"; "`npm run update-branch` at steps 5, 7 and 8 is yours alone" moves to a sentence after the list, outside what goes into a brief; `update-rules-docs.test.mjs` asserts §10's brief bullets do not contain `update-branch` (AC10 read as covering §10, as round 1 did for `/spawn`).

## Progress

<!-- The implementer appends here, one entry per phase: date, commits, what
shipped, test counts, anything that diverged from the plan. Nothing above
this line is the implementer's to edit. -->

### Phase 1 (subtasks 0 to 8), 2026-12-22

**Commits:** 7d7f73f sandbox git runner; 4142826 update-branch-lib; e14b4a9 and 5629df3 the script, io module and tests; b02beba deliver accepts a clean update merge; 57af0ca stops and the inbox; d5b7fb2 scan and check:intent; 585096d policy and skills; bbaac9b README; then the lint fix and this entry (see `git log`).

**Shipped:** all of subtasks 1 to 7 as planned. `npm run update-branch -- <id> [--check] [--trailer] [--run] [--no-merge-check]` (merge, `npm ci` on a lock change, verify on the uncommitted merge, commit or abort); `deliver` reads `--first-parent` and accepts a clean update merge (B14 with the G1 b `git cherry` case, B15 lines); `update from main red|conflict` stops; the inbox's `update`, `rebase`, `update-by-hand` items; the orchestrator poll passes `--no-merge-check` (G2 a); the scan's `Branch updates from main`; `check:intent`'s `updates from main: <n>` note; policy and skill text with one identical sentence in four files; README section.

**Subtask 0 (re-read on this base).** git 2.47.0 (needs 2.38). `deliver.mjs` 406 lines before, 413 after (+7). `commitsAfter`, `preconditionInputs`, `evaluatePreconditions`, `dryRun` and `beforeMerge` are where §112 left them (`Stop`, `gitOk`, `errText` are in `deliver-cleanup.mjs`). `describeBranch`, `intentRefs`, `verdictFor` read as in the plan; `pick.note` is `behind origin <n>`, `diverged` or `unpushed <n>`. G1 and G2 are in the spec's amendments.

**Line counts after:** `deliver.mjs` 413, `deliver-lib.mjs` 322, `inbox-lib.mjs` 201, `inbox-io.mjs` 84, `stops-lib.mjs` 100, `scan-lib.mjs` 221, `check-intent.mjs` 193, `sdlc-scan.mjs` 189, `update-branch-io.mjs` 222, `update-branch-lib.mjs` 179, `update-branch.mjs` 41, `test-support/sandbox-git.mjs` 32.

**Tests:** `npm run verify` green: 169 files, 2601 passed and 2 skipped (all new tests are in `update-branch-lib.test.mjs`, `update-branch.test.mjs`, `deliver-update.test.mjs`, `inbox-update.test.mjs`, `update-rules-docs.test.mjs`, `test-support/sandbox-git.test.mjs`, plus additions to the deliver-lib, inbox-lib, stops-lib, drain-lib, scan-lib, check-intent and intent-check-lib tests). Lint 17 warnings (the cap), none new: `answerWords` was pushed to complexity 21 and its fixed-word kinds moved to a table.

**Divergences from the plan:**
- **Skill versions are bumped** (the brief asked for main's version + 1, the plan said not to): auto 0.3.2, drain 0.1.1, deliver 0.1.1, spawn 0.1.2, konmari 0.1.2.
- **`sandboxGit(root)`** is built on `two-clones.mjs`'s `assertInTemp` and `GIT_ENV` and also refuses a cwd outside its own root. `deliver.test.mjs`'s helper already had the temp guard (§112), so it is unchanged.
- **Session states that hold a worktree** are `working`, `idle`, `needs you` and also `started` (a session that began and has not prompted yet), the safe direction.
- **An operation in progress is reported as the operation, not as `dirty`:** a merge stages changes, so the dirty check is read only with no operation (otherwise "another merge in progress" would read as "uncommitted change").
- **Coverage of the inbox rule (B19)** is "authorised, and its stop is none, a blocker, `ready`, or has no stop item", not only "no stop item": a `ready for /deliver` intent has a (delivery) item but its dry run repeats after `main` moves and reaches point 3, so it needs no `update` item.
- **`check:intent` prints `updates from main: <n>` only when n is above 0** (a zero line on every run is noise).
- **The not-clean test** uses an untracked `.gitattributes` in the worktree: git's own merge reads it, and `merge-tree` run from the main checkout does not, which is the one way found to make the two trees differ (the same driver configured in the shared `info/attributes` affects both, so a first attempt did not produce `not clean`).
- **`deliver-update.test.mjs`** is a new file with its own two-clone sandbox for the G1 rebase and reset cases: they rewrite `main`, which would disturb `deliver.test.mjs`'s shared sandbox. In `deliver.test.mjs` one assertion changed (a merge stray now names `not a clean merge of main` and its second parent's hash, so `not.toContain(sideHash)` became that message).
- **Not done:** AC11 (the manual check in a disposable clone, in auto mode) is for the reviewer's record; no live check is owed by path.

### Round 1 rework (2026-12-22)

Commits: `def087c` (F1-F3), `4d6d021` (F4-F9), the `p2BringsNothing` runner seam and its test, and this entry.

- **F1 (a):** `cleanUpdateMerge` (`update-branch-io.mjs`) no longer calls `git cherry`; the new exported `p2BringsNothing(root, p2, exec)` accepts a `P2` that is not in `main` only when `git merge-tree --write-tree main P2` exits 0 and prints `main^{tree}`. `p2Equivalent` is now `p2AddsNothing` (`update-branch-lib.mjs`, same `why` texts). `REVIEW-POLICY.md` rule 1 and `README.md` carry the new wording. Tests in `deliver-update.test.mjs`: the rebased case accepted; "blocks a local commit and its revert, both rebased"; "blocks a P2 that differs from main only in whitespace" (a clean merge with a different tree).
- **F2, F3:** the merge clause and `cherry` are gone; `p2BringsNothing` fails closed on a non-zero exit. Tests in `update-branch.test.mjs`: true (contained), false (extra file), false (conflict, exit 1), false (unknown hash, 128), false (injected runner exiting 128 with `main`'s own tree on stdout).
- **F4 (a):** the two KonMari agent stamps are `heraklios/konmari@0.1.2`.
- **F5:** B10.2's update moved into step 7's "The live check" paragraph; `update-rules-docs.test.mjs` asserts it inside `step(7)` and not in step 5.
- **F6:** `update-branch.test.mjs` "a session that has only started holds it".
- **F7:** the spawn skill's brief sentence no longer names the command (the skill keeps one coordinator-side mention, as its B21 test requires).
- **F8:** `inbox-io.test.mjs`'s `git` helper calls `assertInTemp(repo)`.
- **F9:** done: `conflictReport` prints the id once (test pinned in `update-branch-lib.test.mjs` and `update-branch.test.mjs`). F10: history left alone.
- **Mutants (full suite, restored by copy, `git status` clean after each):** the tree comparison always true: killed (7 failures, among them the revert case, the whitespace case and "is false for a commit that brings a file main lacks"); `merge-tree` exit code ignored: first SURVIVED (the stdout comparison already fails on a conflict or an error), so the runner seam and the injected-128 test were added, then killed ("is false when merge-tree exits non-zero even if it printed main's tree"); `started` dropped from the holding states (M6): killed ("a session that has only started holds it").
- **Counts:** `npm run verify` exit 0, 169 files, 2609 passed, 2 skipped, lint 17 warnings (cap 17). `npm run check:intent` reports FAIL only for the owed live check (`live_checked` not recorded), which is the maintainer's gate.

### Round 2 rework (2026-12-22)

- **F1 a:** `.claude/skills/auto/SKILL.md` §10's brief bullet now reads "never merge, rebase or delete a branch or worktree (the coordinator may merge `main` into the branch between steps, never while you work; you never do)"; the `update-branch` rule is a separate paragraph after the list ("Not for a brief, your own rule: ..."). New test "the list under 'The safety rules in every brief' does not name update-branch" (`update-rules-docs.test.mjs`); mutant (the command put back into the bullet) killed by it, SKILL.md restored by copy.
- **F4:** step 7 now says "a `conflict`, `not clean` or `red` stops the run".
- **F3:** the spawn skill quotes the brief's sentence.
- Versions unchanged. `npm run verify` and `check:intent` as in the final report of this round.
- 2026-12-22, review r3 by hand: F2 fixed (095411a: auto step 8 lists `not clean`; step(7)/step(8) assertions added; mutant dropping it from step 8 failed 1 test, restored by copy). F1 a: merged main (§113, §125) at d5bb20d, conflicts in .claude/skills/deliver/SKILL.md, scripts/check-intent.mjs, scan-lib.mjs, scan-lib.test.mjs, sdlc-scan.mjs, resolved by keeping both sides; 98d983c drops an import the merge left unused. B18 check: dora-lib's DELIVERY_RE is anchored `Merge §<id>:` and UPDATE_RE excludes update merges, so none counts as a delivery or change. verify green: 173 files, 2729 passed, 2 skipped; lint 17 warnings (cap 17); check:intent fails only on the owed live check.
- 2026-12-22, review r4 by hand: F3 (9d81982) dora-lib's UPDATE_RE is now `updateSubjectRe()` imported from update-branch-lib (its comment names the DORA count); mutant `update from mainX` in updateSubjectRe failed 1 dora-lib test, restored by copy. F4 b (23c1a5b) deliver skill step 5 says a dry run judges an update merge against local main as last fetched; skill version 0.1.1 to 0.1.2. Tests run: dora-lib, update-branch-lib, update-rules-docs, push-rules-docs, templates-docs (145 passed); lint 17 warnings, 0 errors. F1 left to its own intent.
