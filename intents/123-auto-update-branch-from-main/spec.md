<!-- generated-by: heraklios/spec@0.1.0 -->
# §123 spec — The coordinator brings a clean, locally held intent branch up to date with main by merging main into it

Accepted intent: [intent.md](intent.md)

Written against `main` at `d002ecf`. §110, §115 and §122 are merged there.
§112 (pushed intent branches), §113 (delivery with a moving `main`) and §116
(autonomy levels) are accepted, with specs, and not merged. This spec is written
against their accepted specs, not their code.

"A maintainer" is any person in `maintainers.yml` (§110). Every record this spec
adds names a person as `<handle>@<computer>` from `npm run whoami`.

The behaviours below are written as if every recommendation under "Open
questions" is taken. A behaviour that depends on one is marked *(Q<n>)*.

## Sources that apply

| Source | What it settles |
| --- | --- |
| intent §123 "Outcome", "Constraints" | the four conditions; "The merge is a merge, never a rebase"; "`npm run verify` runs on the updated branch right after"; the four points; "No force-push, ever. A rebase stays a maintainer's request."; "A subagent never runs the update. Only the coordinator does, between steps."; "the coordinator merges only `main` into the branch, never another branch, and never resolves a conflict" |
| `scripts/deliver-lib.mjs:107-117` `commitAccepted` | "A merge commit (`merge: true`) is never accepted: its file list would hide what it brings in." |
| `scripts/deliver-lib.mjs:138-143` `checkPreconditions` | "reviewed-commit … is not an ancestor of the branch (rebased since the review: a new round is needed)." |
| `scripts/deliver.mjs:175-184` `commitsAfter` | `git log --reverse --format=%H %P ${rc}..${branch}`; "if (parents.length > 1) return { hash, files: [], merge: true };" (without `--first-parent`, so a merge of `main` would also list every `main` commit it brings) |
| `scripts/deliver.mjs:371-379` `priorMergeHint` | finds an earlier `Merge §<id>:` of the branch on `main` |
| `REVIEW-POLICY.md` → "Merging" rule 1 | "its `reviewed-commit` is an ancestor of the branch … so a rebase since the review means a new round; and every commit after it touches only that intent's `review.md`, `metadata.yml`, `konmari.md` or a file under its own `live-check/` folder … A merge commit, or any other commit, still blocks" |
| `REVIEW-POLICY.md` → "Merging", first paragraph | "An agent merges into `main`, pushes, deletes a branch or removes a worktree **only when a maintainer explicitly asks for that action in the current conversation**" |
| `CLAUDE.md` → "Parallel sessions" | "**Only the coordinator** runs `/spawn`, `/sessions`, `/review` and `/auto`, and sends "main moved, rebase" notices." |
| `.claude/skills/drain/SKILL.md:34-36, 112-116` | "every `/deliver`, merge, push, branch deletion, worktree removal and rebase of an intent branch" stays the maintainers'; "An open branch now behind `main` shows in the inbox as `rebase <id>`, for a maintainer to ask for: the drain never rebases. A branch with no commits beyond `main`'s old tip (a fresh spawn) is re-spawned from the new `main` instead" |
| `.claude/skills/auto/SKILL.md` §5, §5a, §7, §8, §10 | the round start (5.2), KonMari before the live check (5a), the live check (7), the dry run (8); brief rule "never merge, push, rebase or delete a branch or worktree" |
| `.claude/skills/konmari/SKILL.md` §2, §4 | a later run's diff is "`base...HEAD`"; the reviewer reads "`git log base..HEAD`, `git diff base..HEAD`" |
| `scripts/inbox-lib.mjs:41-42, 132-136` | `case 'behind': return \`rebase ${id}\`;`; an item `behind main by <n>` per open branch with `behind > 0` |
| `scripts/stops-lib.mjs:35-44, 54-65` | the `RED` list; "A reason no list knows is `red` too" |
| `scripts/drain-lib.mjs:70-81` `canMove` | a `ready` intent moves again once `main`'s tip differs from its dry run's |
| `scripts/sessions.mjs:33-36` | ahead/behind is `rev-list --left-right --count main...<branch>` |
| `scripts/check-intent.mjs:77` | `git merge-base <base> <branch>`: the branch's change is measured from its merge base |
| §112 spec B1, B3, B8, B17 | `npm run push-branch -- <id>` is the only push of an intent branch; the coordinator pushes after every commit it makes on the branch; `behind origin <n>` when the other computer moved it; delivery stops when `origin/<b>` has commits the local branch lacks |
| §113 spec B4, B14 | deliver merges a behind branch "as it is, with `--no-ff` … the review stays valid because `reviewed-commit` stays an ancestor"; "Behind main, reviewed (deliver merges it as is; do not rebase)" |
| §116 spec B5, B15, G1 | every stop but `blocker`/`spec-gate` lowers the level; a later auto-delivery is re-checked against the new `main`; an undo writes `auto_stopped: undone, rebase needed` and "a maintainer's "rebase <id>" replays the branch onto `main`" |

## Behaviour

**The command**

- **B1 — One command does the update.** `npm run update-branch -- <id>
  [--check] [--trailer "<line>"]...` (`scripts/update-branch.mjs`, the git half;
  `scripts/update-branch-lib.mjs`, the pure decisions) is the only way an agent
  brings an intent branch up to date with `main`. It runs from the main checkout,
  on `main`, and works in the intent's worktree. `--check` decides and reports
  and changes nothing (it may write tree objects through `git merge-tree`, never
  a ref, the index or a file).
- **B2 — When it may merge.** All of these, checked in this order before
  anything is written; the first that fails is the result's reason:
  1. `npm run whoami` succeeds (§110), and the intent's `holder:` (as §112 B9
     reads it) is that person or empty;
  2. the intent has a worktree here, on its own branch (`branchFor`), with no
     uncommitted change to a tracked file and no merge, rebase, cherry-pick or
     revert in progress (B9 handles the one exception);
  3. no session the coordinator did not start holds the worktree (its `npm run
     sessions` row is not `working`, `idle` or `needs you`), and no agent the
     coordinator launched (implementer, reviewer, KonMari, live checker) is
     running in it. The script checks the first; the coordinator, which alone
     knows its agents, checks the second before it calls the script;
  4. `origin/<b>` (as last fetched) has no commit the local branch lacks (§112
     B8's `behind origin` and `diverged` both fail this);
  5. the branch is behind `main` (`main` has commits it lacks) and has commits
     of its own that `main` lacks;
  6. `main` carries no `Merge §<id>:` commit (an earlier tip of this branch was
     delivered, then perhaps undone by §116 G1: merging `main` would bring the
     revert into the branch and delete its own work);
  7. `git merge-tree --write-tree <branch> main` exits 0 (no conflict); its
     tree is kept for B3.
  The merged side is always the local `main` of this clone, never `origin/main`,
  another branch or a commit named on the command line.
- **B3 — The merge.** In the worktree: `git merge --no-ff --no-commit main`;
  then `git write-tree` must equal B2.7's tree (a merge driver, `rerere` or a
  hook that changed the result is not clean: abort, result `not clean`). The
  merge is a merge, never a rebase. Nothing before it is rewritten: every commit
  hash on the branch stays (`reviewed-commit`, the hashes `konmari.md` lists,
  §112's pushed tip).
- **B4 — Dependencies** *(Q6)*. When `package-lock.json` differs between the
  branch's tip and the merged tree, the script runs `npm ci` in the worktree
  before verify, and again after an abort (B6), so `node_modules` always matches
  the tree that is checked out. A failed `npm ci` aborts the merge and is a red
  (B6).
- **B5 — Verify, then commit.** `npm run verify` runs in the worktree on the
  uncommitted merge (test seam `HERAKLIOS_UPDATE_VERIFY`, as deliver's
  `HERAKLIOS_SHIP_VERIFY`). Green: it commits the merge with the message from a
  file (never stdin), subject `§<id>: update from main (<main's short hash>)`,
  a body line `Run: <who> "<the maintainer's message>"` when the coordinator
  passes `--run "<who> <words>"`, then the session's attribution trailers
  (`--trailer`, as `npm run deliver` takes them). Result `updated <old>..<new>
  (main <hash>, +<n> commits from main)`.
- **B6 — Red: abort, never reset** *(Q5)*. A red verify (or a failed `npm ci`)
  runs `git merge --abort`, leaving the branch tip, the index and the files as
  before the update, and the result is `red`, with the last 25 lines of the
  output. Nothing was committed, so nothing is reset, reverted or pushed. The
  script never runs `git reset`, `git rebase`, `git push`, `git branch -D` or
  any `--force`.
- **B7 — Results and exit codes.** `updated` (exit 0), `up to date` (exit 0:
  not behind), `skipped: <reason>` (exit 0: B2.1-B2.6 failed; nothing to do or
  not this clone's to do), `conflict: <paths>` (exit 4: B2.7 failed; nothing was
  written), `not clean` (exit 4), `red` (exit 5), `refused: <why>` (exit 1: run
  from a worktree, not on `main`, no such intent). Every result is one line, and
  `--check` prints what the run would end in (`would update`, `would conflict:
  <paths>`, or the skip) without B3-B6.
- **B8 — The branch's push** (§112). After an `updated`, the coordinator runs
  `npm run push-branch -- <id>` as §112 B3 says for every commit it makes on the
  branch. The update itself never pushes. A `rejected` push is §112 B4's stop.
- **B9 — A session that closed mid-update.** If the worktree has a merge in
  progress whose `MERGE_MSG` subject starts with `§<id>: update from main (`,
  it is an update left by a closed session: the script aborts it (B6's abort,
  with `npm ci` if B4 ran) and starts over. Any other merge, rebase or
  operation in progress is B2.2's skip, `in progress: <what>`, for a maintainer.

**When the coordinator runs it**

- **B10 — The four points, inside a run** *(Q4)*. Only the coordinator, only
  inside a `/auto <id>` or `/drain` run started by a maintainer's message in the
  current conversation, and only for an intent that run covers, runs
  `npm run update-branch -- <id>` at these points of `/auto`, with no agent
  working in the worktree:
  1. **before a review round**: in step 5, after the cap (5.1) and before the
     round-start commit (5.2), so the round reviews the updated branch;
  2. **before the live check**: in step 7, after the KonMari step (5a), before
     `/live-check` runs;
  3. **before the ship dry-run**: at the start of step 8;
  4. **after a delivery**: no separate step. A delivery moves `main`; the next
     drain pass moves each covered intent that can move, and each of them
     reaches point 1, 2 or 3 on its way (a `ready for /deliver` intent is
     dry-run again once `main` moves, `canMove`, so point 3 updates it). An
     intent whose run waits on a maintainer is updated when it resumes.
  Each update is a heavy step under `/drain` §2.4 (one heavy step at a time).
- **B11 — What each result does to the run.**
  - `updated`, `up to date`, `skipped`: the run goes on. The run's report has one
    line, `§<id> update from main: <result>`.
  - `conflict` or `not clean` *(Q7)*: the run stops with
    `auto_stopped: update from main conflict` (step 9's commit, which needs no
    merge), and the report names the paths and the commits on `main` that
    touched them since the merge base (`§<id>` from their subjects).
  - `red`: the run stops with `auto_stopped: update from main red`, naming the
    failure (the intent's wording).
- **B12 — A maintainer's "update <id>"** *(Q4)*. Outside a run, a maintainer's
  explicit words naming the update and the intent ("update 93", "update 93 and
  111") are the request for `npm run update-branch -- <id>` for each id named, in
  that conversation, once. A result other than `updated` is reported, never
  retried by hand. Nothing else runs it: not `npm run sessions`, `npm run
  inbox`, `npm run queue`, the orchestrator (which calls none of them with a
  side effect) or a hook.
- **B13 — Never during an agent's work, never by a subagent.** No implementer,
  reviewer, KonMari or live-checker brief allows `update-branch`, and their rule
  "never merge, push, rebase or delete a branch or worktree" stays as it is (with
  §112's push exception for the implementer). The coordinator never resolves a
  conflict, never merges another branch into an intent branch, and never runs
  `git merge` on an intent branch except through B1.

**Delivery and the records accept it**

- **B14 — `deliver` accepts a clean update merge** *(Q1)*. In REVIEW-POLICY rule
  1, the commits after `reviewed-commit` are read along the branch's first-parent
  line (`git log --first-parent <rc>..<branch>`), so the commits an update merge
  brings from `main` are not listed as the branch's own. A merge commit `M` on
  that line, with parents `P1` (the branch's earlier tip) and `P2`, is accepted
  when all hold, and blocks otherwise:
  - it has exactly two parents;
  - `P2` is an ancestor of the `main` being delivered to (`merge-base
    --is-ancestor P2 main`), or, when it is not (§113 B3 rebased this clone's
    unpushed `main` commits onto `origin/main`, giving them new hashes),
    `git merge-tree --write-tree main P2` exits 0 and its tree is `main`'s tree
    (`P2` brings nothing `main` lacks) *(settled G1 b; amended, review F1 a:
    the exact tree check replaces `git cherry`, which let a commit and its
    revert, or a whitespace-only difference, through)*;
  - `git merge-tree --write-tree P1 P2` exits 0 and its tree is `M`'s tree.
  The subject is not checked (it is a label, not proof). The non-merge commits
  keep today's rule. A rebase since the review still fails the ancestor check.
- **B15 — The dry run and the report say so.** `npm run deliver` (and
  `--dry-run`) prints one line per accepted update merge, `accepted after
  reviewed-commit: <hash> update from main (clean merge of <P2 short>)`, and a
  blocked one as `<hash> merge (not a clean merge of main: <why>)` in the
  `unreviewed-changes` stop.
- **B16 — A review stays valid across a clean update** *(Q2)*. No new round, no
  mutant re-run: the update's own verify (B5) gates the merge commit, and
  `npm run deliver` verifies the merged `main` again. `review.md` is not edited;
  the update shows in B15's line, the run report (B11) and the commit subject.
- **B17 — The diffs that read "since" a commit skip update merges.** A later
  KonMari run's diff and its reviewer's read (`/konmari` §2, §4) are the
  branch's own commits since `base`, `git log -p --first-parent --no-merges
  base..HEAD`, not `git diff base..HEAD` (which would hold `main`'s changes).
  `git diff main...<branch>` (review, `check:intent`) needs no change: after an
  update its merge base is `main`'s tip, so it is still the intent's change.
- **B18 — Counted apart from rework.** `npm run sdlc:scan` counts, per intent and
  in total, the merges on intent branches whose subject is `§<id>: update from
  main (` (from `main`'s history once delivered, as second-parent commits of
  `Merge §<id>:`), under a line `Branch updates from main: <n>`, and never
  counts them as commits, rework or rounds. `check:intent` prints
  `updates from main: <n>` on the branch (information, never a FAIL or ROUTE).

**What still waits on a maintainer**

- **B19 — The inbox.** A `behind` row carries what `update-branch --check`
  decided (`inbox-io.mjs` runs it per behind branch; read-only). The item is:
  - none, when the check would update and the intent is covered by a run that
    will reach a point of B10 (`inScope`, not held by another, not stopped on an
    answer). Otherwise, `update <id>` with stop `behind main by <n>`;
  - `rebase <id>` with stop `behind main by <n>; conflict in <paths>`, for a
    conflict;
  - `update §<id> by hand: <reason>` for a skip that a maintainer must clear
    (origin ahead, a merge in progress, a prior merge on `main`). A branch held
    by another person stays the `held` item; a fresh spawn with no own commits
    stays the drain's re-spawn (no item, as today).
- **B20 — The stops.** `stops-lib.mjs` adds `update from main red` to `RED`
  (inbox words `say the cause is cleared, then /drain`; the resume redoes the
  update at the same point) and a new list `CONFLICT = ['update from main
  conflict']`, kind `conflict`, inbox words `rebase <id>, then /drain`, rank
  `unblock`. A rebase there is a maintainer's request as today; after it,
  REVIEW-POLICY rule 1 decides whether a new round is due. Under §116 both are
  stops that lower an intent at `deliver` (§116 B5).

**Policy text**

- **B21 — The authorisation, in its places.** `intents/README.md` → "Who edits
  what" adds, under the `/auto <id>` and `/drain` bullets: the message is also
  the request to run B1 at B10's points for that intent and that run, and
  nothing wider; a rebase, a conflict resolution and a push of `main` stay a
  maintainer's. `CLAUDE.md` ("How work flows", "Parallel sessions": the
  coordinator "sends "main moved, rebase" notices" becomes "brings clean branches
  up to date (`npm run update-branch`) and sends a rebase notice only for a
  conflict"), `REVIEW-POLICY.md` → "Merging" (B14's exception in rule 1, worded
  like the KonMari one), `sdlc.md`, and the `/auto` (B10, B11), `/drain` (§0's
  "rebase" exclusion, §3's "the drain never rebases": it merges `main` per B10,
  still never rebases), `/deliver` (B15's lines), `/spawn` (the implementer
  brief says the coordinator may merge `main` into the branch between steps,
  never while it works) and `/konmari` (B17) skills say the same, each in its
  place.

## Interpretations

- **"Changes no line of the intent's own files beyond what `main` brought"**
  (intent, Outcome) is read as B14's tree equality: the merge commit's tree is
  exactly what git's own merge of the two parents produces. That is stronger
  than a file list (it also catches a hand edit inside a file `main` changed)
  and needs no diff reading. With `P2` inside `main`, delivering the updated
  branch produces the same tree as delivering the reviewed tip, except for
  anything `main` itself carries.
- **"`git merge-tree --write-tree main <branch>` reports no conflict"** is read
  as exit 0 of git 2.38+'s `merge-tree --write-tree` (this machine runs 2.47).
  The plan quotes the minimum version and the script refuses an older git.
- **"Removes its own merge commit with a reset"** (intent) is replaced by never
  committing before verify is green (B5, B6): `--no-commit`, verify, then commit
  or `git merge --abort`. The intent's purpose (no red commit left on the
  branch, nothing pushed) holds, and no `reset` enters the kit.
- **"No implementer, KonMari or live-check agent is working in the worktree"** is
  read to include the reviewer: a review reading a tree that changes under it is
  the same hazard.
- **"After any delivery that leaves an open branch behind"** is read as B10.4: the
  drain's next pass reaches the other three points for every intent that can
  move, so a separate post-delivery sweep would only update branches whose runs
  wait on a maintainer, which is B12's request.
- **"`check:intent` and the scan count such merges apart from rework"** is read as
  B18's separate count: nothing counts rework commits today
  (`scripts/sdlc-scan.mjs` reads `main`'s first-parent history), so the
  requirement is that updates never inflate a future rework count, and that
  they are visible.
- **The local `main`, not `origin/main`.** The update prepares the branch for the
  `main` this clone will deliver to; §113 brings that `main` up to date at
  delivery, and a branch updated against a `main` that is itself behind is still
  a clean, accepted merge (B14 checks `P2` against the delivered `main`).

## Acceptance criteria

- **AC1 (B2, B7)** — `scripts/update-branch-lib.test.mjs`: `updateDecision`
  over fact objects returns each skip reason of B2.1-B2.6 in order (holder
  elsewhere, no worktree, wrong branch, dirty, operation in progress, session
  holds it, origin ahead, diverged, not behind, no own commits, prior
  `Merge §<id>:`), `conflict` with paths, and `would update`; the exit code per
  result; the commit message is the B5 subject, `Run:` line and trailers.
- **AC2 (B3, B5, B6, B9)** — `scripts/update-branch.test.mjs`, a throwaway
  repository with a worktree (as `deliver.test.mjs`): a clean update makes one
  merge commit with B5's subject whose first parent is the old tip, every earlier
  hash unchanged and `behind` 0 afterwards; with `HERAKLIOS_UPDATE_VERIFY` failing,
  the tip, index and files are as before and no commit was made; a conflicting
  `main` leaves everything unchanged and exits 4; a left-over update merge is
  aborted and redone; another in-progress merge is a skip; `--check` changes no
  ref and no file.
- **AC3 (B4)** — `scripts/update-branch.test.mjs`: with a test seam for `npm ci`,
  a `package-lock.json` change runs it before verify and again after a red abort;
  no change, no run.
- **AC4 (B6, B13)** — a source test: `scripts/update-branch*.mjs` contain no
  `reset`, `rebase`, `push`, `branch -D`, `--force` or `+refs`, and the only
  `merge` argument is the literal `main`.
- **AC5 (B14, B15)** — `scripts/deliver-lib.test.mjs`: `commitAccepted` accepts a
  merge marked `cleanUpdate` and blocks one not marked; the stop text names B15's
  reason. `scripts/deliver.test.mjs`: a branch updated by `update-branch` after
  its review delivers; a merge of `main` with one hand-edited line blocks; a merge
  of a branch not in `main` blocks; a rebased branch still blocks with today's
  message; `--dry-run` prints B15's accepted line; the main commits an update
  brought are not listed as unreviewed.
- **AC6 (B17)** — `.claude/skills/konmari/SKILL.md` text names the first-parent,
  no-merges log for a later run (docs test, AC10), and
  `scripts/update-branch.test.mjs` shows `git log -p --first-parent --no-merges
  base..HEAD` after an update lists none of `main`'s commits.
- **AC7 (B18)** — `scripts/scan-lib.test.mjs`: update merges are counted apart and
  never in commit or rework counts; `scripts/intent-check-lib.test.mjs`: the
  `updates from main: <n>` line, and the verdict unchanged by an update.
- **AC8 (B19, B20)** — `scripts/inbox-lib.test.mjs`: a clean behind branch of a
  covered, movable intent gives no item; of an intent waiting on an answer,
  `update <id>`; a conflict gives `rebase <id>` with the paths; origin ahead gives
  `update §<id> by hand: …`; held stays `held`. `scripts/stops-lib.test.mjs`:
  `update from main red` is `red`, `update from main conflict` is `conflict`;
  `isKnownStop` knows both; `scripts/drain-lib.test.mjs`: neither stop moves.
- **AC9 (B10, B11, B12)** — the `/auto` and `/drain` skill texts place the call at
  B10's three points with B11's outcomes (docs test, AC10); the run's end-to-end
  is the manual check AC11.
- **AC10 (B13, B21)** — `scripts/gate-forms-docs.test.mjs` (or a sibling): every
  file B21 lists names `update-branch`; none says the coordinator or the drain
  rebases; every agent file and brief (`.claude/agents/*`, `.codex/agents/*`,
  `orchestrator-lib.mjs` `roleLaunch`, `session-lib.mjs` `sessionBrief`) still says
  "never merge" and does not name `update-branch`; "What does not count" is
  unchanged word for word.
- **AC11 (B8, B10, B11)** — manual check, recorded in `review.md`: in a
  coordinator session in auto mode, in a disposable clone, one intent behind a
  moved `main` goes through `/auto <id>` and its update runs at the round start
  without a permission denial, shows `0 behind` in `npm run sessions`, and its
  `push-branch` goes to a local bare origin; a second intent with a conflicting
  `main` stops with `update from main conflict`.

## Non-functional

- **Engine/presentation split, save format, undo boundaries, AI/harness:** not
  touched. This is the development kit (`scripts/`, `.claude/skills/`, policy
  files). `src/` does not change, so no live check is owed by the path rule;
  AC11 is a manual check of the kit.
- **Tier:** Reviewed (`.claude/skills/**`, `REVIEW-POLICY.md`).
- **Size:** `scripts/deliver.mjs` is 468 lines at `d002ecf`, and §112, §113 and
  §116 add to it. B14's git half (the clean-merge test) lives in
  `update-branch.mjs` as an exported helper that `deliver.mjs` calls; the
  decision goes in `deliver-lib.mjs`'s `commitAccepted`. `deliver.mjs` gains only
  the `--first-parent` flag and the call.
- **Speed:** the update is one verify (minutes) per point; `--check` is a
  `merge-tree` per behind branch (well under a second each), run by `npm run
  inbox`, never by the 3 s orchestrator poll: the poll runs `inbox.mjs
  --no-merge-check`, which skips the `merge-tree` and reads an unchecked branch
  as "would update", so only an uncovered branch that conflicts shows
  `update <id>` there instead of `rebase <id>` *(settled G2 a)*.
- **Safety:** no force, no reset, no rebase, no push in the script; the only
  writes are a merge commit on the intent's own branch and, on a red, an abort.

## Out of scope

- Rebasing, by anyone but a maintainer's request; resolving a conflict.
- Updating a branch held by another person, or one the other computer pushed to
  (§112's handover and `behind origin`).
- Updating `main` from `origin/main` (§113).
- An orchestrator button or automatic run of the update; spawned interactive
  sessions (they are held by a session the coordinator did not start, B2.3; the
  `/sessions` notice for them is §113 B14's).
- Re-validating a review after a rebase (rule 1 unchanged).
- Deleting the existing `backup/<id>-pre-rebase*` branches.

## Assumptions I made

- `blocked_by: 112` stays (B2.4, B8 read origin's copy and push through
  `push-branch`). §113 and §116 are links: they change other steps of `deliver`,
  and B14 is written so either order of landing works (the plan of whichever
  lands second adapts the `commitsAfter` call).
- The coordinator alone knows which agents it launched, so B2.3's agent half is a
  skill rule, not a script check; the script checks the sessions half.
- A branch with no commits of its own keeps the drain's re-spawn rule rather than
  a fast-forward (B2.5): one rule for fresh spawns, already written.
- `git merge` and `git merge-tree` use the same merge algorithm (`ort`) in git
  2.47, so a clean `merge-tree` and the worktree merge give the same tree; B3's
  `write-tree` comparison makes it a check, not an assumption.

## Open questions

One round. The behaviours above follow the recommendation of each.

**Answered (2026-12-21, eric@new-lenovo: "123 all recommended, spec accepted 123"):** every recommendation below is taken.

**Q1 — How `deliver` recognises an accepted update merge after `reviewed-commit`.**
(a) a merge whose second parent is in `main` and whose tree equals
`merge-tree`'s clean result of its two parents (B14); (b) any merge from `main`
whose diff against its first parent touches only files `main` changed since the
merge base; (c) a new review round after every update.
**Recommend (a).** It is exact (a hand edit inside a file `main` also changed
passes (b) and fails (a)), it needs no subject or file-list trust, and it costs
one `merge-tree` per merge at delivery. (c) costs a round each time `main` moves,
which is the cost the intent exists to remove.

**Q2 — Does an attest review stay valid across an update?**
(a) yes: the update's verify gates the commit and delivery re-verifies on `main`
(B16); (b) also re-run, before the commit, the review's killed mutants on files
`main` also changed; (c) a new round.
**Recommend (a).** §113 B4 already delivers a behind branch as reviewed and
verifies the merged result; an update only moves that same merge earlier, onto
the branch, where a red stops before `main`. (b) adds a heavy step for a rare
case: a kill that depends on `main`'s unrelated change.

**Q3 — Merge or rebase for a branch nobody has pushed?**
(a) merge always; (b) rebase while unpushed and not yet reviewed, merge after.
**Recommend (a).** One rule. A rebase also rewrites the hashes `konmari.md` and
§112's pushed tip name, needs a backup branch, and after §112 every branch is
pushed at spawn (§112 B15), so (b) would apply only until §112 lands, and this
intent is blocked by §112.

**Q4 — Outside an `/auto` or `/drain` run?**
(a) only at B10's points of a current run, plus a maintainer's explicit
"update <id>" (B12); (b) also automatically from `npm run sessions` or the
orchestrator; (c) also an orchestrator button.
**Recommend (a).** (b) gives a polled read a write; it would merge without any
message in a conversation, which is the standing instruction the policy
excludes. (c) is cheap later, with the interactive terminal intent.

**Q5 — A red verify after an update.**
(a) abort the uncommitted merge and stop, `update from main red` (B6, B11);
(b) keep the merge and send it to the implementer as a rework round, since
`main`'s change broke the branch; (c) abort and go on with the branch behind.
**Recommend (a).** A maintainer decides whether the branch or `main` is at
fault (a red `main` is possible too). (b) spends a round and has the implementer
fix code that came from another intent; (c) leads to the same red on `main` at
delivery, where §113 leaves it "reported, not undone".

**Q6 — When `main` changed `package-lock.json`.** (found while drafting)
(a) `npm ci` in the worktree before verify and again after an abort (B4);
(b) skip, `update §<id> by hand: package-lock changed`.
**Recommend (a).** `npm ci` in a worktree is what `npm run spawn` already does;
skipping would send every open branch to a maintainer whenever a dependency
moves. Its cost: two `npm ci` runs on a red, and the network.

**Q7 — A conflict at a point of B10.** (found while drafting)
(a) stop, `update from main conflict`, at any of the points (B11); (b) stop only
before the dry run, and only note it before a review or live check; (c) never
stop; the inbox shows `rebase <id>`.
**Recommend (a).** Before a review the rebase costs no round, so stopping then
saves one; after a review, going on spends a live check that the rebase's new
round would redo; and at the dry run, `/deliver` would stop at the merge anyway.

## Weak points

- B14 rests on git's merge being deterministic between `git merge` in the
  worktree and `git merge-tree` at delivery, possibly with a newer git. B3's
  `write-tree` check covers the update side; a git upgrade that changed `ort`'s
  result would make deliver block (fail safe), not accept.
- B16 trusts verify plus deliver's verify for semantic interactions with
  `main`; a mutant whose kill depended on code `main` changed is not re-checked
  (Q2).
- B2.3's agent half is a skill rule the coordinator must keep; a coordinator
  that forgets a background agent could merge under it. The script's session
  check does not see launched agents (`CLAUDE.md`: "A launched implementer is
  not a session in `npm run sessions`").
- B17 changes `/konmari`'s diff for a later run; a reviewer used to `git diff
  base..HEAD` reads more than the tidy-up if the skill text is missed.
- B19 runs `update-branch --check` from `npm run inbox`, so the inbox becomes a
  `merge-tree` per behind branch; with many open branches it slows, and it
  writes unreferenced tree objects (garbage collected by git).
- Written against §112, §113 and §116's accepted specs, not their code:
  `push-branch`, §112 B8's origin reading and §113's `deliver` changes may land
  in other shapes, and B2.4, B8 and B14's placement follow them.

## Amendments

- 2026-12-21, eric@new-lenovo: "123 G1 b G2 a" — the plan's two gaps: B14's patch-equivalence case (G1 b) and the poll's `--no-merge-check` (G2 a).
- 2026-12-22, eric@new-lenovo: "123 F1 a F4 a" (answered "yes") — review F1 a: B14's second case is the exact check `git merge-tree --write-tree main P2` equal to `main^{tree}`, not `git cherry` (a commit and its revert, or a whitespace-only difference, passed the patch-id check). Review F4 a: the five skill versions stay bumped.
