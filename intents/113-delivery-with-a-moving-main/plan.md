<!-- generated-by: heraklios/build-plan@0.2.0 -->
# §113 plan — Delivery copes with main moving on the other computer, and the shared counts stay right

Intent: [intent.md](intent.md) · Spec: [spec.md](spec.md)

Approved before any code exists. If the plan turns out wrong mid-execution,
stop, fix the plan, and re-approve — don't push through.

Re-read on `main` at `2c7c4e5`. Built after §110 (`blocked_by: 110`), and
written as if §110's plan (`intents/110-two-people-two-computers/plan.md`,
approved at `2c7c4e5`) were merged: `npm run whoami`, the
`YYYY-MM-DDTHH:MMZ <handle>@<computer>` stamp, `delivered: <stamp>` after
`merged:`, the bookkeeping subject `§<id>: merged (<hash>); status done;
delivered by <who>` (§110 plan, subtask 3), and §110's rule that
`scripts/deliver.mjs` does not grow.

## Spec gaps

One. The design is not affected, and every subtask can be built without an
answer except one line in subtask 2. It still needs the owner's answer
before `plan_approved`, because `/build-plan` step 3 does not decide it here.

- **G1: a fast-forward that brings a dependency change.** B2 (fast-forward),
  B3 (carry local commits) and B11 (merge `origin/main`) can bring in a
  `package.json` dependency change or a new `package-lock.json` from the
  other computer. The main checkout's `node_modules` is then stale, and the
  `npm run verify` that follows the merge goes red for that reason alone.
  B7 says a red verify after the merge is "reported, nothing undone, pushed or
  removed", so the merge is already on `main` when this shows. The spec does
  not say what deliver does when the range it brought in changes
  `package-lock.json`. The owner's options:
  - (a) after B2/B3, when `package-lock.json` differs between the old and the
    new `main`, stop at `start` (before any merge) with "package-lock.json
    changed on the other computer: run `npm ci`, then re-run". On B11 (after
    the merge) the same line is added to the verify stop.
  - (b) nothing special: the red verify is reported as today, and the person
    works out that `npm ci` is needed.
  - (c) deliver runs `npm ci` itself after B2/B3. That is a new side effect
    the spec does not mention, and it can take minutes.

  Subtask 2 leaves a marked hook for (a). **Settled: (a)** (owner: "accept all recommendations from 110 112 and 113", 2026-12-20); spec B2
  amended. Subtask 2 builds the stop at the hook, with a two-clone test where
  the other computer's commit changes `package-lock.json`.

## Goal

`npm run deliver` keeps working when the other computer delivered first. It
fetches, and then: it fast-forwards a behind `main`; it carries never-pushed
local commits over a moved `origin/main`, using the same helper as §111's
`npm run claim`; it merges a behind intent branch as reviewed and never
rebases it; it settles the one conflict that is pure bookkeeping (the lint cap
and the size baseline); it re-checks the merged tree against the merged
values; it lowers any slack left in the cap or the baseline; it records the
sampling slot in delivery order; and when it loses a push race it merges the
new `origin/main`, re-checks, and pushes again, never forced. Anything else
stops with the exact commands. `npm run sessions` and the orchestrator show
when `origin/main` has moved and who delivered. `sdlc:scan --sample-due`
counts both computers' reviews. `check:intent` refuses a raised cap and routes
edits to `OVERVIEW.md` or the grid, which are edited on an up-to-date `main`
only.

## Risks

- **The lint cap (`package.json:12`, `eslint . --max-warnings 17`).** Never
  raise it. All new code is `.mjs` under `scripts/` and `tools/` and must add
  no warning: file ≤500 lines, function ≤80, complexity ≤20, ≤7 params, nesting
  ≤4 (`eslint.config.js:78-79`). `console` is allowed in `scripts/` only.
  The push-retry loop and the conflict handler are the most likely places to
  pass complexity 20, so each step is its own function. If a subtask removes a
  warning, it lowers the cap in the same commit. B8 now lowers the cap
  automatically at delivery: the tests never point it at the real
  `package.json`. Every B8 test runs in a throwaway repository, and the pure
  `withLintCap` is tested on strings.
- **`scripts/deliver.mjs` size budget.** It is not in
  `scripts/size-baseline.json:1-7`, so it may never pass 500 lines
  (`scripts/size-budget-lib.mjs:8`, rule 2 at `:91-94`). It has 471 lines at
  `2c7c4e5`, 499 on §109's branch, and §110 adds nothing net. **Rule: §113
  adds nothing net to `deliver.mjs`.** Subtask 1 first moves about 33 lines out
  (`Stop`, `gitOk`, `errText`, `withMessageFile`, `commitPaths`), and every new
  step is a single call into `main-sync.mjs`. The Progress entry records
  `countLines` before and after each subtask. The new files stay well under
  500: `main-sync.mjs` about 300 lines, `main-sync-lib.mjs` about 250. If
  either nears 450, split the B6 resolver into `shared-counts-lib.mjs`.
  Do not add a `budget:` line.
- **`intent-check-lib.mjs` has no room.** It is 428 lines, and §110 adds up to
  60. B17/B18 therefore live in `main-sync-lib.mjs` and are called from
  `check-intent.mjs` (178 lines), the way the size budget already is
  (`scripts/check-intent.mjs:162-166`). `intent-check-lib.mjs` is not touched.
- **The ratchet writing to `main` (B8).** A wrong parse of the eslint summary
  could lower the cap below the real count. The next `verify` would then fail
  on every branch. Guards: only the exact stylish summary
  (`✖ N problems (E errors, W warnings)`) counts. A green lint with no summary
  counts as 0 only when npm's `> eslint . --max-warnings` echo line is in the
  output. Anything else is "unreadable", and the cap is left alone. The value
  only ever goes down (`Math.min`). The cap is lowered to W, the count that the
  verify just measured on the same tree, so the next verify stays green.
- **Rebasing in the main checkout (B3).** `git rebase origin/main` rewrites only
  `origin/main..main`, which by definition was never pushed to `origin/main`. It
  must never run when that range holds a merge commit: a merge commit is a
  delivery, or B11's merge of `origin/main`. It never uses `--autostash`,
  because that would stash another session's files. A conflict is
  `git rebase --abort`, and the stop text names the files. The test checks that
  every commit `origin/main` had before is an ancestor of the final `main`.
- **The public repository.** `main` on GitHub is public, and every push is
  `git push origin main` (no `--force`, no `--force-with-lease`, no `+`
  refspec). A source-scan test asserts that no such string appears in
  `deliver.mjs` or `main-sync.mjs`. The new commit messages carry only
  `§<id>` and `<handle>@<computer>`: no email and no path. Tests use a bare
  `origin.git` in the OS temp dir and never the network. `GIT_ENV` already
  strips every inherited `GIT_*` variable (`scripts/deliver.test.mjs:14-21`).
- **Existing tests change meaning.** `deliver.test.mjs:435-448` ("stops when
  origin/main has commits main lacks") now becomes a fast-forward and is
  rewritten as AC2(a). `:567-588` ("resumes a push that was rejected") breaks
  the push by pointing `origin` at a missing path. Under B1 the fetch then fails
  at `start`, before the push, so the test changes to breaking only the push
  URL (`git remote set-url --push`). `:458-470` (dry run does not fetch) gains
  B12's line.
- **Tests that pass whatever the code does.** Every two-clone test asserts on
  `origin`'s refs and on commit ancestry, not on the report text alone. The
  "not rebased" check compares the branch tip hash before and after. The B6
  test also fails if the resolver takes the lower cap: verify is seeded to
  report a count between the two caps. The B9 test also asserts
  `sampled: no` on a second-place delivery, so a resolver that always writes
  `yes` fails.
- **Stale citations.** Every `path:line` below was read at `2c7c4e5`. §109
  (in review) and §110 both edit `deliver.mjs` and `deliver-lib.mjs`. The
  implementer re-reads both after rebasing onto them, and before editing.
- **Conflicts with §109 and §111.** §109 edits `cleanup` and `dryRun` in
  `deliver.mjs`. B12 edits `dryRun`'s first line (`:360`). §111 creates or uses
  the same `main-sync` helper ("Before building" item 2).
- **Agent safety.** B2, B3 and B11 make `deliver` move `main` on its own:
  fast-forward, rebase of local commits, merge of `origin/main`. That stays
  inside the owner's delivery request. `REVIEW-POLICY.md` → "Merging" must
  say so (B19), and it adds no new way to push. `/auto` still only runs
  `--dry-run`, which fetches nothing and changes nothing (B12).
  `.claude/skills/auto/SKILL.md:348` ("never merge, push, rebase …") is
  unchanged. `/review`'s new `git fetch -q origin` (B10) is a fetch only. An
  implementer blocked by the permission check on `.claude/skills/*` or
  `CLAUDE.md` reports it and does not work around it.
- **`check:intent` on this branch ROUTEs.** B17 has `OVERVIEW.md`'s header say
  "edited on main only", and this branch's own `check:intent` ROUTEs a change
  to `OVERVIEW.md`. `review.md` states the reason ("§113 B17's own header
  line"). The delivery itself runs `main`'s `check:intent`, which has no B17
  rule yet, so it passes.

## Verified against the codebase

Re-read on `main` at `2c7c4e5`.

**Delivery**
- `scripts/deliver.mjs` — 471 physical lines. Not in `scripts/size-baseline.json`.
- `scripts/deliver.mjs:41-46` — `class Stop extends Error { constructor(step, message) … }`.
- `scripts/deliver.mjs:64-71` — `gitOk`; `:76` — `errText`; `:79-88` — `withMessageFile` ("messages go by -F, never by stdin: the §35 slip"); `:91-95` — `commitPaths` (pathspec commit).
- `scripts/deliver.mjs:129-142` — `checkStart`. `:137-138` — "`--dry-run does not fetch` … `if (!dryRun) gitOk(root, 'fetch', '-q', 'origin');`" (a failed fetch is ignored). `:139-141` — the stop "origin/main has commits that main lacks …".
- `scripts/deliver.mjs:152-167` — `readState`. `pushed: bookkept && originMain !== null && originMain === git(root, 'rev-parse', 'main')`.
- `scripts/deliver.mjs:230-241` — `mergeBranch`: `git merge --no-ff <branch> -F <file>`. On failure it runs `gitOk(root, 'merge', '--abort')` and `Stop('merge', 'git merge failed (main left at …)')`.
- `scripts/deliver.mjs:243-249` — `runVerify` (`HERAKLIOS_SHIP_VERIFY` seam, `:244`). It returns only a sentence, not the output. The red stop text is at `:248`.
- `scripts/deliver.mjs:272-291` — `bookkeeping`: `edits = [bookkeepMetadata(…)]` (`:277`), written all or nothing and restored on failure (`:286-289`). The subject is at `:283` (§110 changes it).
- `scripts/deliver.mjs:293-301` — `push`: `git push origin main`, and on rejection "never forced; fetch, look at origin/main, then re-run."
- `scripts/deliver.mjs:359-360` — `dryRun`'s first line: `say('note', 'fetch', 'a dry run does not fetch: origin/main is as last fetched')`.
- `scripts/deliver.mjs:400-411` — `afterMerge`: verify, bookkeeping, push. `:409` skips the push when `state.pushed`.
- `scripts/deliver.mjs:439-440` — `locate` then `checkStart` (the sync goes in `checkStart`, before `readState`).
- `scripts/deliver-lib.mjs:174-185` — `setKeys` (whole-line replace, keeps line endings, throws on an absent key). `:207-215` — `commitMessage(subject, trailers)` and `mergeMessage`.
- `scripts/deliver.test.mjs:14-23` — `GIT_ENV` (strips `GIT_*`), `VERIFY_OK`/`VERIFY_RED`. `:98-110` — the sandbox: a bare `origin.git` and one `repo`. `:69-96` — `makeIntent`. `:435-448`, `:458-470`, `:551-565` (conflict), `:567-588` (push resume) — the tests whose meaning changes.
- `git show adjust/109-deliver-removes-live-check-evidence:scripts/deliver.mjs | wc -l` → 499. §109 adds `evidenceFolders`/`removeEvidence` and edits `dryRun`'s loop.

**Shared helpers and §111**
- `scripts/session-io.mjs:12-14` — `git(cwd, ...args)`, the shared git runner (113 lines in all).
- `intents/111-intent-ids-claimed-on-main/spec.md:60-73` — B6: `claim` fetches, checks that every commit in `origin/main..main` touches only `intents/`, and "if `origin/main` moved, rebases those unpushed record commits onto it (`git rebase origin/main` …)". It pushes with `git push origin main`. There is no §111 `plan.md` at `2c7c4e5`.

**Sampling**
- `scripts/scan-lib.mjs:122` — `SAMPLE_EVERY = { auto: 3, manual: 5 }`. `:136-148` — `sampleDue({ reviews, run, excludeId })`. `:156-173` — `parseReviewFields` (`sampled`, `run`, `diffRead`). `:195-206` — `sampleDueCommand(args, intents)`.
- `scripts/sdlc-scan.mjs:43-64` — reads `intents/*/review.md` from the working tree only. `:66-71` — the `--sample-due` exit.
- `REVIEW-POLICY.md:62-76` — Sampling: "gets a full diff read by you after merge … Mark it `sampled: yes` in its `review.md`". `:77-82` — `sample-result:` is written "in that intent's `review.md` on `main`".
- `.claude/skills/review/SKILL.md:132-136` — `sampled:` comes from `npm run sdlc:scan -- --sample-due <run> --exclude <id>`.

**Size budget and the cap**
- `scripts/size-budget-lib.mjs:8` — `LIMIT = 500`. `:84-126` — `checkBudget`: rules 1 and 2 at `:88-98`, rule 5 at `:100-107`, rules 3 and 4 only with a `baseBaseline`. `:153-169` — `parseCatFileBatch`.
- `scripts/check-intent.mjs:75` — `mergeBase`. `:96` — `BASELINE`. `:105-121` — `measureBudgeted`; its branch case (`:114-120`) reads a ref with `ls-tree` and `cat-file --batch`. `:122-134` — `checkSizeBudget`. `:161-166` — the result, then the budget's errors and routes appended.
- `scripts/size-baseline.json:1-7` — five entries, `src/scenes/BoardScene.ts: 2826` among them.
- `package.json:12` — `"lint": "eslint . --max-warnings 17"`. `:26` — `"verify": "npm run build && npm run lint && npm test"`.
- `CLAUDE.md:56-61` — "if you remove warnings, lower the cap in the same commit … Never raise it."
- `eslint.config.js:78-79` — `max-lines` 500, `max-lines-per-function` 80. `:146-147` — off for tests.

**Sessions and the orchestrator**
- `scripts/sessions.mjs:31-35` — `aheadBehind` against local `main` (`rev-list --left-right --count main...<branch>`). `:60-66` — `printTable` and the line "Behind main (rebase before review): …". `:78-80` — rows from `git worktree list`, which always includes the main checkout's own row (branch `main`, no id); `--json` prints `sessionsData`.
- `scripts/session-lib.mjs:249-268` — `sessionsData(rows, now)`: an array, the shape §52 reads. `:310` — "do not rebase other branches." `:313` — "If you are told `main` moved, rebase this branch on it and re-run `npm run verify`."
- `.claude/skills/sessions/SKILL.md:34-38` — step 3 "Behind main" and the notice text.
- `tools/orchestrator/state.mjs:75-101` — `loadState`: `runJson(…'sessions.mjs', ['--json'] …)` (`:79`), returns `{ root, intents, worktrees, problems }` (`:100`).
- `tools/orchestrator/public/app.js:155-165` — the worktree table, `±main` from `w.ahead`/`w.behind`.
- `tools/orchestrator/server.test.mjs:75` — the fake runner answers `sessions.mjs` with a JSON array. `:211` — it asserts exactly the two script calls (queue and sessions), so the summary must ride in that one call.

**Docs and skills**
- `REVIEW-POLICY.md:195-234` — "Merging". Rule 1 is at `:211-224`, and the bookkeeping sentence at `:231-233`.
- `.claude/skills/deliver/SKILL.md:53-62` — "Relay the report".
- `.claude/skills/grid/SKILL.md:68-70` — step 5 "Update `docs/sdlc-grid.md` in place".
- `OVERVIEW.md:3` — "A short orientation, edited rarely and by the owner."
- `.claude/skills/auto/SKILL.md:348` — "never merge, push, rebase or delete a branch or worktree" (unchanged).

## Where this goes

- **Modules touched:** `scripts/deliver.mjs` (no net growth), `scripts/deliver-lib.mjs`, `scripts/session-io.mjs`, `scripts/sessions.mjs`, `scripts/session-lib.mjs`, `scripts/scan-lib.mjs`, `scripts/sdlc-scan.mjs`, `scripts/check-intent.mjs`, `tools/orchestrator/state.mjs`, `tools/orchestrator/public/app.js`, the tests beside each, and the docs in subtask 9.
- **New modules:**
  - `scripts/main-sync-lib.mjs`: pure. It classifies `main` against `origin/main` and plans what to do. It decides which unpushed commits may be carried over, and why not. It reads `§<id>` and `delivered by <who>` from commit subjects. It resolves the shared-count conflict (B6). It parses and sets the `--max-warnings` number. It holds the B17/B18 branch checks and the stop and report texts.
  - `scripts/main-sync.mjs`: the git half. It fetches, fast-forwards, carries local commits (`rebaseOntoOrigin`, the helper §111 also calls), explains or resolves a merge conflict, measures a ref's budgeted files and checks rules 1 and 2 on it (B7), computes the B8/B9 edits, pushes with retry (B11), and reports staleness (B12).
- **Why there:** this is development-kit tooling, layer 4 in `docs/architecture.md`. The logic is in a pure `*-lib.mjs` file with tests, and git sits in a thin `*.mjs` (principle 15), the same split `deliver`/`deliver-lib` uses. The spec names the pair (AC13). `deliver.mjs` cannot grow, and `intent-check-lib.mjs` has no room left (Risks). The moved helpers (`gitOk`, `errText`, `withMessageFile`, `commitPaths`) go to `session-io.mjs`, the existing shared git module, because `deliver.mjs`, `main-sync.mjs` and §111's `claim.mjs` all need them (principle 6, one home). `Stop` goes to `deliver-lib.mjs` because it is pure. The ratchet and `sampled:` edits are text edits on files `deliver` already books, so they go in `deliver-lib.mjs` beside `markMerged` (spec Non-functional). `check-intent.mjs`'s branch measuring moves into `main-sync.mjs`'s `measureRef`, so B7 and `check:intent` measure the same way.
- **Budget lines:** none.

## Subtasks

Each one is committed with `npm run verify` green. Tests come first in every
subtask: write the failing test and commit it with the code that turns it
green, or commit the red test alone as `§113: failing test for …`. The
two-clone sandbox is a new `describe` block in `deliver.test.mjs` with its own
`beforeAll`. It has a bare `origin.git`, clone **A** (`repo`, computer
`old-lenovo`) and clone **B** (`other`, computer `new-lenovo`), each with
§110's `maintainers.yml` and `git config heraklios.computer`. `makeIntent`
takes the clone as a parameter. Everything runs in the OS temp dir.

1. **Move the shared helpers out of `deliver.mjs` (refactor, no behaviour).**
   Move `Stop` to `deliver-lib.mjs`, and move `gitOk`, `errText`,
   `withMessageFile` and `commitPaths` to `session-io.mjs`, exported. If §111
   has already moved them, import them from where §111 put them. The existing
   `deliver.test.mjs` stays green, unchanged. Record `countLines(deliver.mjs)`
   (expected about −30). Commit: `§113: deliver's git helpers move to session-io`.
2. **Bring `main` up to date at start (B1, B2, B3; AC1, AC2a, AC3).** Write
   `main-sync-lib.test.mjs` first:
   - `classifyMain({ahead, behind})` returns `same`, `ahead`, `behind` or
     `diverged`;
   - `deliverSyncPlan({ classification, localCommits, id })` returns `none`, `ff`,
     `carry`, `resume` or `stop`, with its text (deliver's own decision; it
     calls §111's `syncPlan`);
   - §111's `syncPlan(kind, commits, accept)` gives the commits that may not be
     carried, and why;
   - `deliveriesIn(subjects)` returns `[{id, who|null}]`, read from
     `Merge §<id>:` and `delivered by <who>` subjects.
   Then `main-sync.mjs`:
   - `fetchOrigin(root)`: a failure throws `Stop('start', <git's message>)`;
   - `syncMain(root, {id, dryRun})`, which returns report lines and does B2
     (`git merge --ff-only origin/main`) or B3;
   - `rebaseOntoOrigin`, which runs `git rebase origin/main`
     and, on a conflict, `git rebase --abort` and a stop that names the files
     and the commands.
   `accept` (§111's name for the filter) is a predicate over `{hash, files, merge}`. §113 passes "not a
   merge". §111 passes "not a merge and only `intents/`". When local merge
   commits belong to this same `<id>` (its `Merge §<id>:` or B11's
   `Merge origin/main into main (§<id> delivery …)`), the plan is `resume`.
   Nothing is carried, and the push step's B11 brings `main` up to date
   (Assumptions). A merge commit of another id stops with
   `npm run deliver -- <that id>`. `checkStart` (`deliver.mjs:137-141`) becomes
   one call. The G1 hook is a marked `// G1:` call site in `syncMain`, filled
   only by the owner's answer. Two-clone tests: AC2(a), AC3 (a local record
   commit is carried; a local merge commit of another id stops), a failed fetch
   stops at `start`, and the rewritten `:435` test. Commit:
   `§113: deliver brings main up to date with origin first`.
3. **Merge conflicts (B5, B6; AC4, AC5).** Write the `main-sync-lib.test.mjs`
   resolver cases first.
   - `resolveSharedCounts({ path, base, ours, theirs })` returns
     `{ text, line } | null`. For `package.json`, the JSON is parsed with
     `scripts.lint`'s number masked, so any other difference returns null; the
     result is the higher cap. For `size-baseline.json`, each entry takes the
     higher ceiling. An entry deleted on one side and unchanged on the other is
     deleted. One deleted and one changed keeps the changed value (Assumptions).
     The output keeps the input's line endings and 2-space JSON format.
   - Then `main-sync.mjs` `onMergeConflict(root, { into, from, message })`.
     It reads `git diff --name-only --diff-filter=U` and the stage texts
     `:1:`, `:2:` and `:3:`. When every conflicted path resolves, it writes
     them, runs `git add` on exactly those paths, and commits with the message
     plus the `Resolved the shared counts: …` line before the trailers.
     Otherwise it runs `git merge --abort` and throws B5's stop: the paths, the
     `§<id>`s from `git log --format=%s <merge-base>..main -- <paths>`, and the
     worktree commands ending in `/review <branch>`.
   - `mergeBranch`'s catch (`deliver.mjs:236-239`) calls it.
   - Two-clone tests: AC4 (`main` at its pre-merge commit, no `MERGE_HEAD`),
     and AC5 (two branches lowering the cap to 15 and 16 deliver back to back;
     verify reports 14 warnings; the final cap is 14).
   - The existing `:551` test keeps passing, with the richer text.
   Commit: `§113: deliver settles the shared-count conflict and explains any other`.
4. **After the merge: budget, ratchet, sampling (B7, B8, B9; AC6, AC7, AC8
   deliver halves).** Write the `deliver-lib.test.mjs` cases first:
   - `warningCount(output)` returns a number or `'unreadable'`;
   - `ratchetEdits({ pkgText, baselineText, measured, warnings })` returns
     `{ pkg?, baseline?, lines[] }` and never raises a value;
   - `setSampled(reviewText, yes)` changes only the `sampled:` line.
   Then:
   - `runVerify` returns `{ text, output }`.
   - `main-sync.mjs` gets `measureRef(cwd, ref)`, moved from
     `check-intent.mjs:114-120`; `check-intent` imports it.
   - `main-sync.mjs` gets `checkMergedBudget(root)`: rules 1 and 2 on `main`
     against `main:scripts/size-baseline.json`, and nothing when the file is
     absent. A failure is `Stop('verify', …)`.
   - `main-sync.mjs` gets `sharedCountEdits(root, loc, output)`, which returns
     `{rel, file, before, after}` edits (`package.json`,
     `scripts/size-baseline.json`, the intent's `review.md`) and report lines.
     It computes `sampleDue` over the `review.md` files on `main`, read with
     `git show`, leaving out this id.
   - `bookkeeping` (`deliver.mjs:277`) appends those edits to `edits`, so the
     file stays all or nothing.
   - Two-clone tests: AC6 (two branches insert 150 lines in different places
     of a 300-line `scripts/big.mjs`, so the merge is clean at 600 and the
     second delivery stops at `verify` with rule 2's text, nothing pushed);
     AC7 (the bookkeeping commit holds exactly `metadata.yml`, `review.md` and
     `package.json`, the cap 17 → 15, and a baseline entry lowered); AC8 (B
     delivers two `run: auto` intents, A delivers a third that gets
     `sampled: yes`, then a fourth that keeps `sampled: no`).
   Commit: `§113: delivery re-checks the merged tree and records the shared counts`.
5. **The push race and the dry run (B11, B12; AC2b, AC9).** Write the
   `main-sync-lib.test.mjs` cases first:
   - `pushOutcome({ ok, originContainsMain })` returns `pushed`, `race` or
     `stop`. A rejected push counts as a race only when, after a fetch,
     `origin/main` is not an ancestor of `main`. No stderr is parsed.
   - `stalenessLine({ ageSeconds, ahead, behind, plan, branchBehind })`.
   Then `main-sync.mjs` `pushMain(root, { id, stamp, trailers, recheck })`,
   with at most 3 tries. Each race runs, in order:
   - `git fetch`;
   - `git merge --no-ff origin/main -F <msg>`, where the message is
     `Merge origin/main into main (§<id> delivery, <stamp>)`, and a conflict
     goes to `onMergeConflict`;
   - `recheck()`, which runs verify, `checkMergedBudget` and
     `sharedCountEdits`, and makes the
     `§<id>: shared counts re-checked after origin/main moved` commit only when
     something changed;
   - the push again.

   The push arguments are one constant, `['push', 'origin', 'main']`.
   `deliver.mjs`'s `push` (`:293-301`) is replaced by the import. `dryRun`'s
   first line (`:360`) becomes `stalenessLine`, with the age read from the
   modification time of `git rev-parse --git-path FETCH_HEAD`. Tests:
   - AC2(b): B's push runs inside A's first verify, through a verify seam
     guarded by a marker file. Every commit `origin` had before is an
     ancestor of the final `main`.
   - The source scan: no `--force`, `--force-with-lease` or `'+` in
     `deliver.mjs`/`main-sync.mjs`.
   - A third-try stop at `push` that a re-run resumes.
   - AC9: a dry run after B's push leaves `refs/remotes/origin/main`
     unchanged and prints `main is +A/-B`.
   - The rewritten `:567` test (push URL only).

   Commit: `§113: a lost push race merges origin/main, re-checks and retries`.
6. **`sdlc:scan --sample-due` counts both mains (B10; AC8 scan half).** Write
   the `scan-lib.test.mjs` cases for `unionReviews(local, remote)` first. It
   unions by id, and the working tree's copy wins a duplicate (Assumptions).
   Then `sdlc-scan.mjs` reads `origin/main:intents/*/review.md` (`ls-tree`
   plus `cat-file --batch`) when the ref exists, for `--sample-due` only, and
   `sampleDueCommand` takes the union. The output adds
   `(counted with origin/main as last fetched)`. Commit:
   `§113: sample-due counts the reviews on origin/main too`.
7. **Sessions and the orchestrator (B13, B14, B15, B16; AC10, AC11).** Write
   the `session-lib.test.mjs` cases first:
   - `originMovedLine({ ahead, deliveries, ageSeconds })`, with `who` omitted
     when unknown;
   - `behindLines(rows)`, split by `row.reviewed`;
   - `sessionsData` carries `originMain` on the `main` row only (null on the
     others) and stays an array.
   Then `sessions.mjs`:
   - `--fetch` (on failure, one stderr line and the table still prints);
   - the behind count is taken against `origin/main` when
     `merge-base --is-ancestor main origin/main` holds and the two differ,
     else against `main`;
   - `reviewed` per row is the verdict of the committed
     `git show <branch>:<dir>/review.md` (attest or escalate);
   - the moved line prints above the table.
   `state.mjs` adds `originMain` to the state, taken from the `main` row.
   `app.js` shows the line above the worktree table. Orchestrator tests: the
   state carries `originMain` from a fake sessions array, and
   `server.test.mjs:211` still sees exactly two calls. A test asserts that
   `sessions.mjs` without `--fetch` never runs `fetch`: it runs the CLI in the
   two-clone sandbox and checks that `refs/remotes/origin/main` is unchanged
   after B pushes. Commit:
   `§113: sessions and the orchestrator show origin/main moving`.
8. **`check:intent`: the cap and the shared hand-edited files (B17, B18;
   AC12).** Write the `main-sync-lib.test.mjs` cases first for
   `sharedFilesCheck({ diff, capBranch, capBase })`, which returns
   `{ errors, routes }`:
   - a raised cap is an error, quoting "never raise it";
   - a lowered or equal cap passes;
   - an unreadable cap on either side gives nothing (a branch that predates
     the cap);
   - a diff that touches `OVERVIEW.md` or `docs/sdlc-grid.md` is a route,
     "edited on main only, §113 B17".
   `check-intent.mjs` reads `package.json` at the branch (or the working
   tree) and at `mergeBase`, calls the check after `:161`, and appends to
   `result` the way the budget does. Commit:
   `§113: check:intent refuses a raised cap and routes OVERVIEW/grid edits`.
9. **Docs and skills (B17, B19; AC12 skill half, AC13).**
   - `REVIEW-POLICY.md` → "Merging": the fetch; bringing `main` up to date
     (ff, carry, stop on a local merge); a behind branch merged as reviewed;
     a conflict means stop and rebase in the worktree, then a new round; the
     shared-count resolution; the post-merge budget; the ratchet; `sampled:`
     in delivery order; the push retry; that the delivery request covers
     these moves of `main` and nothing wider.
   - "Sampling" (`:62-76`): delivery records the slot.
   - `CLAUDE.md:56-61`: delivery lowers a cap left above the count.
   - `session-lib.mjs:313`, the spawned brief: "rebase only before the
     review; a reviewed branch is merged as it is".
   - `.claude/skills/deliver/SKILL.md` "Relay the report": the B2, B3, B6,
     B8, B9 and B11 lines.
   - `.claude/skills/sessions/SKILL.md:34-38`: the split and the notice with
     `<who>`.
   - `.claude/skills/review/SKILL.md:132`: `git fetch -q origin` first.
   - `.claude/skills/grid/SKILL.md` step 5: fetch, stop if `main` is behind,
     edit on `main` only.
   - `OVERVIEW.md:3`: the header adds "on an up-to-date `main` only (§113
     B17)".
   Commit: `§113: docs describe delivery with a moving main`.
10. **Close.** Run `npm run verify`, `npm run lint` (≤17 warnings, or lower
    the cap in this commit) and `npm run check:intent`, which is expected to
    ROUTE on `OVERVIEW.md` (Risks). Write the Progress entry with the line
    counts of `deliver.mjs`, `main-sync.mjs`, `main-sync-lib.mjs`,
    `deliver-lib.mjs` and `session-lib.mjs`. Set `status: in-review`. Commit:
    `§113: in review`.

## Tests

Each line names the test that fails if the behaviour is mutated. Unless a
line says otherwise, the `deliver.test.mjs` cases run in the two-clone
sandbox.

| Spec | Test (file → case) | Mutation it catches |
| --- | --- | --- |
| B1, AC1 | `main-sync-lib.test.mjs` → `classifyMain` for (0,0), (2,0), (0,3), (2,3) | swapping ahead and behind; diverged read as behind |
| B1 | `deliver.test.mjs` → `origin` pointed at a missing path stops at `start` with git's message, and `main` is unchanged | the fetch failure ignored, as today |
| B2, AC2a | `deliver.test.mjs` → A is behind after B's delivery of §X. A delivers §Y: `main` is fast-forwarded (the report names §X and `eric@new-lenovo`), §Y's branch tip hash is unchanged, and `origin` holds both merges | a rebase of the branch; no fast-forward; `who` not read |
| B2 | `deliver.test.mjs` → a dirty tracked file that the fast-forward would overwrite stops at `start` naming it, and `main` is unchanged | a forced checkout |
| B3, AC1, AC3 | `main-sync-lib.test.mjs` → `deliverSyncPlan`: a local non-merge commit gives `carry`, a local merge of another id gives `stop` naming `npm run deliver -- <that id>`, and a local merge of this id gives `resume`. `deliver.test.mjs` → a local record commit ends up on top of `origin/main` and the delivery completes. A local merge commit of §Z stops at `start` | carrying a merge commit; stopping on a resume |
| B3 | `deliver.test.mjs` → a carry that conflicts is aborted: `main` is at its old hash, there is no `.git/rebase-merge`, and the stop names the file | a half-done rebase left behind |
| B3 (§111) | `main-sync-lib.test.mjs` → `syncPlan` with §111's `intents/`-only predicate refuses a `src/x.ts` commit | the predicate ignored |
| B4 | covered by AC2(a): the tip hash is unchanged, the merge has `--no-ff` with two parents, and the report says `-N behind` | the report or the merge mode changed |
| B5, AC4 | `deliver.test.mjs` → a conflict on `docs/c.md`: no `MERGE_HEAD`, `main` at its pre-merge hash, and the stop text holds `docs/c.md`, `§X` and `git rebase origin/main` … `/review` | the abort skipped; the commands missing |
| B6, AC5 | `main-sync-lib.test.mjs` → caps 15 and 16 over a base of 17 give 16, and the "lower" mutant fails. Baseline entries take the higher ceiling. Deleted and unchanged means deleted. Any other `package.json` difference gives null. CRLF is kept. `deliver.test.mjs` → two cap-lowering branches deliver back to back without a stop, and the commit message has the `Resolved the shared counts` line | taking the lower; resolving a real conflict |
| B7, AC6 | `deliver.test.mjs` → the second delivery stops at `verify` with rule 2's text. `origin` is unchanged, and the bookkeeping is not made | only the branch measured; the stop placed after the push |
| B8, AC7 | `deliver-lib.test.mjs` → `warningCount` reads the stylish summary as W, a green lint with the echo line as 0, and the echo line missing as `'unreadable'`. `ratchetEdits` lowers 17 to 15, never raises (warnings 20 leaves 17), lowers a ceiling to the measured length, and removes an entry at or under 500 or gone. `deliver.test.mjs` → the bookkeeping commit's file list is exactly the expected set | the cap raised; the edit outside the bookkeeping commit |
| B9, AC8 | `deliver-lib.test.mjs` → `setSampled` changes one line, byte for byte. `deliver.test.mjs` → the third auto delivery gets `sampled: yes`, the fourth `sampled: no`, and the report line names the nth | always yes; counting the intent itself |
| B10, AC8 | `scan-lib.test.mjs` → `unionReviews` has no duplicate by id, and remote-only reviews are counted. `sampleDueCommand` with the union counts 3 | the remote set ignored |
| B11, AC2b | `deliver.test.mjs` → after the race, `origin`'s earlier commits are ancestors of `main`, the merge subject is `Merge origin/main into main (§Y delivery, …)`, and `origin` ends at `main`. The source scan finds no force string. Three lost races stop at `push`, and the re-run pushes | a rebase or reset of the delivery commits; an endless retry |
| B12, AC9 | `deliver.test.mjs` → after B pushes, `--dry-run` leaves `refs/remotes/origin/main` unchanged and prints `main is +0/-1` and the age | a fetch on a dry run |
| B13, AC10 | `session-lib.test.mjs` → `originMovedLine` with ids and `who`, and without `who` | `who` invented when absent |
| B14, AC10 | `session-lib.test.mjs` → `behindLines` puts an attest row in "reviewed … do not rebase" and an unreviewed row in "rebase before review" | a single line kept |
| B15, AC10 | `deliver.test.mjs`'s sandbox → `sessions` without `--fetch` leaves the remote-tracking ref unchanged, and with `--fetch` it updates it | a fetch by default |
| B16, AC11 | `session-lib.test.mjs` → `sessionsData` is an array, with `originMain` on the `main` row only. Orchestrator state test → `state.originMain` comes from that row. `server.test.mjs:211` is unchanged | the §52 shape broken; a third script call |
| B17, B18, AC12 | `main-sync-lib.test.mjs` → `sharedFilesCheck`: raised is an error, lowered or equal passes, and `OVERVIEW.md`/`docs/sdlc-grid.md` route | the compare reversed; the route missing |
| B19, AC13 | review reads the docs. The Progress entry has the line counts, and `check:intent` budgets `deliver.mjs` at ≤500 | — |

## Validation

- `npm run verify` green after every subtask, and `npm run lint` at ≤17
  warnings.
- `npm run check:intent`: ROUTE, for B17's own `OVERVIEW.md` header line,
  with the reason recorded in `review.md`. Otherwise PASS. The size budget is
  part of it: `deliver.mjs` ≤500 (expected about 470 after §109 and
  subtask 1), and no new file over 500.
- `npm run e2e`: not needed. No path under `src/scenes`, `src/ui`,
  `src/main.ts` or `e2e/` changes.
- **The live check.** Rule 1 does not apply (`tools/orchestrator/**` is not
  in its list), and neither does rule 2 (`.claude/settings.json` is not
  touched). Rule 3 likely applies to one item: the orchestrator page's line
  (AC11), which is untested glue. The two-clone tests cover everything else
  headlessly. Suggested steps, in a disposable clone pair whose push URL to
  GitHub is `DISABLED` (`REVIEW-POLICY.md` → "Live checks"):
  1. `agent`: the second clone delivers a test intent to the local bare
     origin. In the first clone, `npm run sessions -- --fetch` prints the
     `origin/main moved: +N (§<id> delivered by <who>)` line.
  2. `agent, owner judges`: `npm run orchestrator -- --port <free>` in the
     first clone shows the same line above the worktree list.

  No step launches a Claude session.

## Assumptions I made

- **Resume on this id's own local merge (B3 against B11).** B3 stops on a
  local merge commit and points at `npm run deliver -- <that id>`. B11 says a
  re-run "resumes from the push step". When the local merge commits are this
  intent's own delivery (its `Merge §<id>:` or B11's
  `Merge origin/main into main (§<id> delivery …)`), the run skips B3 and
  B11's merge of `origin/main` brings `main` up to date at the push step. Only
  another id's merge commit stops. This is the reading that keeps both
  sentences true. Look at it first.
- **B6: one side deleted, the other changed** keeps the changed value (it is
  "the higher"), and B8 removes it if the merged file is at or under 500 or
  gone. The spec names only "deleted and unchanged".
- **B10: a review on both sides** counts once. The working tree's copy is the
  one read, which is the same review after a fast-forward.
- **B16: one field per row.** `originMain` sits on the main checkout's own
  row, which `git worktree list` always includes, and is null on every other
  row. The array shape and the orchestrator's single `sessions --json` call
  stay as they are (`server.test.mjs:211`).
- **B13's `who`** is read from §110's bookkeeping subject
  (`… delivered by <who>`), not from `metadata.yml`. Several deliveries can
  name several people.
- **AC12's tests live in `main-sync-lib.test.mjs`**, not
  `intent-check-lib.test.mjs`, because the check lives in `main-sync-lib.mjs`
  and `intent-check-lib.mjs` has no room after §110 (Risks). The behaviour is
  what AC12 states.
- **A push race is detected from git state**, not from git's message: a
  rejected push followed by a fetch that shows `origin/main` not contained in
  `main`. Any other rejection (authentication, network) stops at `push` as
  today.
- **The warning count needs npm's echo line** (`> eslint . --max-warnings`) to
  read "no summary" as 0, so a replaced verify command reads as
  "unreadable" (B8's fallback).
- **The `measureRef` move** puts `check-intent.mjs`'s branch measuring in
  `main-sync.mjs`, so both measure alike. `check-intent`'s working-tree branch
  (`:106-113`) stays where it is.
- **G1's hook** is a marked call site only. It does nothing until the owner
  answers.

## Before building (for the coordinator)

1. **Answer G1 with the owner** ((a), (b) or (c)). Record `plan_approved` only
   after that answer: `/auto` stops here with `plan found the spec incomplete`.
2. **The shared helper with §111.** `rebaseOntoOrigin` in
   `scripts/main-sync.mjs`, with `classifyMain` and `syncPlan(kind, commits, accept)`
   in `scripts/main-sync-lib.mjs`, and the moved `gitOk`/`errText`/
   `withMessageFile`/`commitPaths` in `scripts/session-io.mjs`, are created by
   **whichever of §111 and §113 is built first**. The second imports them and
   never copies them. Check §111's plan when it appears, and align its names
   to these (or this plan's to its, whichever is approved first). **Aligned
   (2026-12-20):** §111's plan was approved first, so this plan uses its names:
   `classifyMain`, `syncPlan(kind, commits, accept)` in `main-sync-lib.mjs`, and
   `fetchOrigin`, `unpushedCommits`, `rebaseOntoOrigin` in `main-sync.mjs`. If they
   differ, amend the second plan before spawning it.
3. **Order: §109, then §110, then §113.** §113 is `blocked_by: 110`. §109 is
   in review and edits `deliver.mjs`'s `dryRun` and `cleanup`. Delivering it
   first means §113 is built on the final `deliver.mjs`. The implementer
   re-reads every `deliver.mjs`/`deliver-lib.mjs` citation after rebasing.
4. **Each clone needs §110's setup** (`git config heraklios.computer`)
   before §113's deliver runs there. That is already §110's "Before building"
   item 5.
5. **Heavy tests.** The two-clone `deliver.test.mjs` blocks add several
   throwaway repositories. Run them serially with other e2e or mutation work
   (CLAUDE.md, staggering).

## Amendments

- Review round 1, F1 → a and F3 → a (eric@new-lenovo, 2026-12-21: "113 F1 a F3 a"). F1: `afterMerge` re-runs the re-check (`runVerify` with the budget, `sharedCountEdits`, the `LOCK_CHANGED` line on red) on every bookkept-but-unpushed run before `pushWithRetry`, with a two-clone test (race, red re-check, re-run still red: stops at `verify`, `origin/main` unchanged). F3: spec B15 now follows §112; §113 is blocked by §112 and, once §112 is merged, is rebased onto `main` (on the owner's request) to drop its `--fetch` and use §112's helper homes.

## Progress

<!-- The implementer appends here, one entry per phase: date, commits, what
shipped, test counts, anything that diverged from the plan. Nothing above
this line is the implementer's to edit. -->

### 2026-12-21 — all subtasks (one implementer pass), built on `main` at `00a239c`

Commits: `ffd1769` (1: helpers move), the WIP and two-clone test commits for
2 to 5, the sessions/scan/check:intent commit (6 to 8), the docs commit (9),
then this entry (10). `git log feat/113-delivery-with-a-moving-main` has them
all, each `§113: …`.

- **1. Helpers.** `Stop` is in `deliver-lib.mjs`; `gitOk`, `errText`,
  `withMessageFile`, `commitPaths` are in `session-io.mjs`. `deliver.test.mjs`
  stayed green. `deliver.mjs` 468 -> 432.
- **2. Up to date at start (B1 to B3, G1 (a)).** `main-sync-lib.mjs` and
  `main-sync.mjs` are new on this branch: they carry §111's names verbatim
  (`classifyMain`, `syncPlan(kind, commits, accept)`, `PUSH_ARGS`,
  `assertSafePush`, `pushRejection`, `fetchOrigin`, `aheadBehind`,
  `unpushedCommits`, `rebaseOntoOrigin`, `pushMain`) so the merge with §111 is
  a resolve-by-keeping-both of two files, not a rename. On top: `deliveriesIn`,
  `deliverSyncPlan` (none/ff/carry/resume/stop), `syncMain`, `LOCK_CHANGED`
  (the G1 (a) stop at `start`, after a fast-forward or a carry, before any
  merge, and appended to a red verify after B11's merge). Tests:
  `main-sync-lib.test.mjs` (29), `deliver-sync.test.mjs` cases "a failed fetch
  stops at start", "fast-forwards a behind main … (AC2a)", "stops at start,
  naming the file, when the fast-forward would overwrite a dirty one", "G1 (a)",
  "carries a local record commit (AC3)", "stops at start on a local merge commit
  of another delivery", "aborts a carry that conflicts".
- **3. Conflicts (B5, B6).** `resolveSharedCounts`, `conflictStop`, `idsIn`,
  `onMergeConflict` (completes the merge with the `Resolved the shared counts:`
  note, else `git merge --abort` and the stop). Tests: resolver cases in
  `main-sync-lib.test.mjs`; "a real conflict aborts … (AC4)" and "two
  branches that lower the cap deliver back to back (AC5)" in
  `deliver-sync.test.mjs`. The existing conflict test stayed green.
- **4. After the merge (B7, B8, B9).** `warningCount`, `ratchetEdits`,
  `setSampled` in `deliver-lib.mjs`; `runVerify` (now returning
  `{text, output}`, and running `checkMergedBudget`), `measureRef`,
  `sharedCountEdits`, `commitEdits` in `main-sync.mjs`; `check-intent.mjs`
  uses `measureRef`. Tests: `deliver-lib.test.mjs` (+13), "stops at verify,
  nothing pushed … passes 500 (AC6)", "the bookkeeping commit holds exactly
  metadata.yml, the lowered cap and the lowered baseline (AC7)", "never raises
  the cap and leaves it alone", the AC8 sampling case.
- **5. Push race and dry run (B11, B12).** `pushWithRetry` (3 pushes, a merge
  of `origin/main` and a re-check between), `pushOutcome`, `stalenessLine`.
  Tests: "a lost push race … (AC2b)", "three lost races stop at push, and a
  re-run resumes", "a conflict while merging origin/main is aborted", "--dry-run
  fetches nothing … (AC9)", and the source scan (no force string). The two
  existing tests the plan named were rewritten: the `origin/main has commits
  main lacks` stop became a fast-forward case, and "resumes a push that was
  rejected" breaks only the push URL.
- **6. Sample-due (B10).** `unionReviews`, `sampleDueCommand(args, intents,
  remoteReviews)`, `reviewsOnRef` in `main-sync.mjs`, read in `sdlc-scan.mjs`
  for `--sample-due` only. Tests in `scan-lib.test.mjs` (+2).
- **7. Sessions and the orchestrator (B13 to B16).** `originMovedLine`,
  `behindLines`, `sessionsData` gains `reviewed` and `originMain` (main row
  only); `sessions.mjs` gains `--fetch` and `reviewed`, counts behind against
  `origin/main` when it contains `main`; `state.mjs` carries `originMain` and
  `originMainLine` (worded by the same `originMovedLine`), `app.js` shows it
  above the worktree table. Tests: `session-lib.test.mjs`, `server.test.mjs`
  (still three script calls: queue, sessions, inbox), and two sessions cases
  in `deliver-sync.test.mjs` (no `--fetch` leaves the tracking ref alone).
- **8. check:intent (B17, B18).** `sharedFilesCheck` in `main-sync-lib.mjs`,
  called from `check-intent.mjs`; `intent-check-lib.mjs` untouched. Tests in
  `main-sync-lib.test.mjs` and "check:intent fails a branch that raises the
  lint cap" (delivery stops at the preconditions).
- **9. Docs.** `REVIEW-POLICY.md` Merging and Sampling, `CLAUDE.md` lint
  paragraph, the spawned brief (`session-lib.mjs`), the deliver, sessions,
  review and grid skills, and `README.md` (the two-people paragraph). Docs
  tests in `main-sync-lib.test.mjs`.
- **10. Close.** Lint cap unchanged at 17 (no warning added or removed).
  Line counts: `deliver.mjs` 409, `main-sync.mjs` 356, `main-sync-lib.mjs`
  286, `deliver-lib.mjs` 345, `session-lib.mjs` 338, `check-intent.mjs` 190;
  no new file nears 500. Mutation spot checks (restored by copy) on the
  higher-cap and higher-ceiling choice, `pushOutcome`, the resume test, the
  cap-raise check, the ratchet comparisons and the echo-line rule: all
  killed.

Divergences from the plan:

- **`OVERVIEW.md:3` was not edited** (subtask 9): the implementer rules keep
  that file human-owned. B17's header line is still to add by the owner; the
  branch's `check:intent` therefore does not ROUTE on it.
- **The two-clone tests are a new file, `scripts/deliver-sync.test.mjs`**, not
  a block in `deliver.test.mjs` (that file is 789 lines already). Its helpers
  refuse any working directory outside their temp sandbox. `deliver.test.mjs`
  reviews gained `diff-read: needed - sandbox` so its many manual reviews do
  not hit the B9 counter in unrelated assertions.
- **`fetchOrigin` is §111's** (`{ok, reason}`, last stderr line); `syncMain`
  runs its own `git fetch` so a stop at `start` shows git's whole message.
- **`pushOutcome` takes `originInMain`** (origin/main is an ancestor of main:
  `stop`), a clearer name than the plan's `originContainsMain`.
- **`dryRun`'s first line** moved into `syncMain`'s dry-run note (keeps the
  words "does not fetch"), rather than an edit inside `dryRun`.
- **Meeting §111 and §112.** §111's `main-sync-lib.mjs`, `main-sync.mjs` and
  `main-sync-lib.test.mjs` also exist on its branch: the second to merge gets
  an add/add conflict on those three files; keep both sets (this branch is a
  superset in the first two, and `pushMain(root)` is the same function). §112
  moves deliver's remove step to `deliver-cleanup.mjs`: the conflict is in
  `cleanup`/the imports of `deliver.mjs`, which this branch does not edit
  there. `deliver.test.mjs` is touched at the four places named in the plan.
- **Not run:** the live check of the orchestrator line (AC11's manual look);
  `npm run e2e` (no path changed that it covers).

### Rework after review round 1 (2026-12-22)

Counts correcting the entry above (F5), taken at the rework commit:
`main-sync-lib.test.mjs` has 32 cases (the entry said 29, taken earlier);
`deliver-lib.test.mjs` gained 11 cases against `main` (the entry said +13);
`deliver-sync.test.mjs` has 28 cases (22 before the rework, 6 added).

- **F1 (a).** `main-sync.mjs` gained `recheckMain` (verify, the size budget,
  `sharedCountEdits`, the `shared counts re-checked` commit, and the
  `LOCK_CHANGED` line on a red verify) and `recheckBeforeResume`; the push
  merge now calls `recheckMain` too. `afterMerge` in `deliver.mjs` runs
  `recheckBeforeResume` for a bookkept, unpushed `main` before `pushWithRetry`,
  so B7 holds before every push. The lock line on a resumed red compares
  `package-lock.json` at the merge-base of `origin/main` and the branch tip
  with `main`. Test: "a resumed push re-checks first" (race, red second verify,
  re-run still red: stops at `verify`, `origin/main` unchanged, then green
  re-run pushes). Deleting the `recheckBeforeResume` call fails it.
- **F2.** Tests in `deliver-sync.test.mjs`. M7: "three lost races" counts
  exactly two `Merge origin/main into main (§411` commits. M16: "a carry stops
  at start with the npm ci line". M17: "a conflict on the cap AND another file
  aborts". M18: "a race whose pushed commit changes package-lock.json and a
  red re-verify". M24: "a race that lowers the cap elsewhere is re-checked"
  (the re-check commit holds only `package.json`). Each mutant re-run against
  its test alone, all six (with F1's) failed, files restored by copy, `git
  status` clean. The race verify script gained `RACE_FILE`, `RACE_TEXT`,
  `RACE_RED`.
- **F3.** Done in the merge; README and the skills say nothing of a sessions
  `--fetch` flag (grep).
- **F4.** `deliver-lib.mjs` imports `LIMIT`. **F5.** The counts above.
- **F6.** One clause in each of the two `REVIEW-POLICY.md` §113 bullets
  (carry's lock stop; red verify after the merge, resumed re-check) and in the
  deliver skill. **F7.** The sessions skill says "attest or escalate review";
  the grid skill says "`origin/main` has commits `main` lacks" (and its docs
  test).
- **F8.** `--no-autostash` on the fast-forward and the rebase,
  `--no-update-refs` on the rebase. **F9.** `beforeAll(…, 60_000)`.
  **F10.** `deliver.test.mjs` already guards its cwd (`assertInTemp`, from the
  merge of `main`); a review.md without `sampled:` is nothing to change
  (`sharedCountEdits`), test "a review.md with no sampled: line".

### Rework after review round 2 (2026-12-22)

Commit `90f3ec5` (code, tests, skills) and this entry. Findings F11-F16.

- **F11.** `scripts/sessions.mjs`: `const base = behindBase(root)` now comes
  after `fetchOrigin` (beside `mainIsBehindOrigin`). The explicit
  `git fetch` in "counts a branch behind against origin/main…" is deleted, so
  that case depends on sessions' own fetch. Mutant (base taken before the
  fetch), full suite: 1 failed, that case; restored by copy.
- **F12.** "a resumed push re-checks first" asserts neither the first nor the
  re-run prints `package-lock.json changed on the other computer`; new case
  "a resumed push that is still red names the npm ci line…" (race commit
  changes `package-lock.json`, re-check red, re-run red, line expected).
  R1 (resumed lock base → `null`): 1 failed, the new case. R2 (lock condition
  → `true`): 2 failed, "a resumed push re-checks first" and the F13 case below.
- **F13.** Done, no behaviour beyond the hint: `recheckBeforeResume` takes this
  delivery's bookkeeping commit (`git log -1 --grep=^§<id>: merged (` on
  `HEAD`) as the lock base, the same tree `mergeOriginAndRecheck` uses as
  `before`; not found means no base and the `npm ci` line is left out (the old
  base was `merge-base origin/main <branch>`, which over-reported and needed
  the branch). New case "a resumed red re-check does not blame the other
  computer for the intent's own package-lock.json change" (the intent changes
  the lock, no race on it: line absent). `ctx.branch` is no longer read by the
  resume but is still set.
- **F14.** New describe "sdlc:scan --sample-due counts the reviews on
  origin/main as last fetched (B10)": clone b delivers two auto reviews, clone
  a fetches without merging, the nth rises by two against a's own earlier read
  and `sampled:` follows `nth % 3`. (An absolute `sampled: yes` would depend on
  the earlier cases' deliveries, so the case compares the nth.) M21
  (`origin/main` read → `null`): 1 failed, that case.
- **F15.** An `afterEach` puts the shared clones back after every case, passed
  or failed (origin url, race marker, `reset` of both clones, cap at 17); the
  inline restoring lines (README checkout, three `the cap back at 17`
  commits) are removed. The `set-url` try/finally stays.
- **F16.** The deliver skill says a conflict is resolved when it is only the
  shared counts (B6), else aborted with the paths and the commands to run in
  the main checkout, relayed; the grid skill gives `git merge --ff-only
  origin/main` for a behind `main` only, and for a diverged one the next
  delivery (B3) or `git rebase origin/main` of the unpushed commits.

Mutants ran one at a time on the full `npx vitest run`, files backed up and
restored by copy, `git status --short` clean after each. Counts: 165 files,
2540 passed, 2 skipped (was 2537; +3 cases), lint 17 (cap 17).
`npm run verify` exit 0; `npm run check:intent` FAIL on the owed live check
only (28 files, 2171 lines).

- 2026-12-22: review r3 F3 fixed by hand (): /grid SKILL.md (0.1.2 -> 0.1.3) now says a diverged main is carried by the next delivery (B3), and a merge commit in origin/main..main is first finished with npm run deliver -- <id>; the raw git rebase advice is dropped; main-sync-lib.test.mjs asserts it. verify green: 165 files, 2540 tests passed (2 skipped).

- 2026-12-22: review r3 O1-O3 fixed by hand (f3d0fce): /grid SKILL.md section 5 words a merge commit in origin/main..main as normally an unfinished delivery (deliver -- <id>, else git log first, never rebase it), and brings back git rebase origin/main only when every commit there is non-merge; the test pins all clauses (mutant deleting the warning fails it). verify green: 165 files, 2540 tests (2 skipped), 17 lint warnings.
