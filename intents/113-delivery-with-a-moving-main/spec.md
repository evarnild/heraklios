<!-- generated-by: heraklios/spec@0.1.0 -->
# §113 spec — Delivery copes with main moving on the other computer, and the shared counts stay right

Accepted intent: [intent.md](intent.md)

Written against `main` at `69c04b1`.

**Decided with the owner (2026-12-19, "all recommended, public work in progress is fine"):** 7. Deliver never rebases an intent branch; a behind branch is merged as reviewed (B4). 8. A review does not survive a rebase; a rebase means a new round (B4, B14). 9. A push that lost the race merges `origin/main`, re-verifies and pushes again, up to 3 tries, never forced (B11).

**Binding from §110 (accepted spec):** the first use is one person on two
computers; a record names `<handle>@<computer>` with a UTC stamp
(`YYYY-MM-DDTHH:MMZ <handle>@<computer>`, §110 B4); delivery writes
`delivered: <stamp>` after `merged:` (§110 B6); `holder:` lives on `main`
(§110 B9). §111 (ids claimed by pushing record commits to `main`, `npm run
claim`) and §112 (intent branches pushed while in progress, remote branch deleted
on delivery, reading remote branches) are specced in parallel; nothing here
pushes a branch, reads a remote intent branch or claims an id.

## Sources that apply

| Source | What it settles |
| --- | --- |
| `scripts/deliver.mjs:137-141` | "`--dry-run does not fetch` … `if (!dryRun) gitOk(root, 'fetch', '-q', 'origin');`" then stops with "origin/main has commits that main lacks, so the push would be rejected. Bring main up to date with origin first, then re-run." |
| `scripts/deliver.mjs:293-301` | `git push origin main`; on rejection: "never forced; fetch, look at origin/main, then re-run." |
| `scripts/deliver.mjs:230-249` | the merge is `git merge --no-ff <branch>`, aborted on failure; then `npm run verify` on `main`: "failed on main AFTER the merge. Nothing was undone, pushed or removed; undoing a merge is the owner's call." |
| `scripts/deliver.mjs` header | "It never forces, resets, deletes with -D, stages anything but the files a step wrote, or stops a process." 471 lines at `69c04b1` (limit 500; §110 adds to it first). |
| `scripts/deliver-lib.mjs:128-157` `checkPreconditions` | rule 1: "`reviewed-commit … is not an ancestor of the branch (rebased since the review: a new round is needed)`"; commits after it may touch only `review.md`, `metadata.yml`, `konmari.md` or konmari-listed commits |
| `REVIEW-POLICY.md` → "Merging" rule 1 | "its `reviewed-commit` is an ancestor of the branch (`git merge-base --is-ancestor`), so a rebase since the review means a new round" |
| `scripts/session-lib.mjs:310-313` (spawned brief) | "do not rebase other branches." / "If you are told `main` moved, rebase this branch on it and re-run `npm run verify`." |
| `.claude/skills/auto/SKILL.md:348` | `/auto` must "never merge, push, rebase or delete a branch or worktree" |
| `scripts/sessions.mjs:31-35, 62-66` | ahead/behind counted against local `main` only: `rev-list --left-right --count main...<branch>`; the line "Behind main (rebase before review): §<id> (-N)" |
| `.claude/skills/sessions/SKILL.md` "Behind main" | the notice text "main moved (§<merged id> merged). Rebase `<branch>` on main and re-run `npm run verify`." |
| `scripts/session-lib.mjs:249-268` `sessionsData` | `sessions --json` is an array of rows (the orchestrator's input, §52 B3) |
| `scripts/scan-lib.mjs:122-146` `sampleDue` | "Counts the `attest` and `escalate` reviews already recorded for that run kind"; `SAMPLE_EVERY = { auto: 3, manual: 5 }`; `scripts/sdlc-scan.mjs:41-63` reads `intents/*/review.md` from the working tree only |
| `REVIEW-POLICY.md` → "Sampling" | the sampled full read happens **after merge**; `sample-result:` is written "in that intent's `review.md` on `main`" |
| `package.json:12` | `"lint": "eslint . --max-warnings 17"`; `CLAUDE.md`: "if you remove warnings, lower the cap in the same commit … Never raise it." Nothing in `check:intent` enforces either. |
| `scripts/size-budget-lib.mjs:74-125` `checkBudget` | rules 1-5; `scripts/check-intent.mjs:75, 123-130` measures the **branch** against its own baseline and the merge base's, never the merge result |
| `OVERVIEW.md` header | "A short orientation, edited rarely and by the owner"; last changed `c73bb12` (2026-10-23). `docs/sdlc-grid.md` is written by `/grid` (§5 "Update `docs/sdlc-grid.md` in place"), last `26946cb` |
| §111 spec B6 step 3 | unpushed record commits (only `intents/`) are rebased onto `origin/main` by `npm run claim`; "Anything outside `intents/` makes it refuse … (that is code on `main`, §113's business)" |
| §112 intent, Constraints | "`main` is still pushed only by `npm run deliver` (and §111's claim)." |

## Behaviour

**Bringing `main` up to date (start of a delivery)**

- **B1 — Fetch, then look.** A delivery (not `--dry-run`) runs `git fetch -q
  origin` first, as today, and then classifies local `main` against
  `origin/main` as one of: *same*, *ahead* (local commits only), *behind*
  (origin only), *diverged* (both). A failed fetch stops the run at `start`
  with git's message (today it is ignored).
- **B2 — Behind: fast-forward.** When `main` is behind, deliver runs `git merge
  --ff-only origin/main` in the main checkout and reports
  `fast-forwarded main <old>..<new> (§<ids> delivered on the other computer)`,
  the ids read from the `Merge §<id>:` subjects in the range and, when present,
  the §110 `delivered:` stamp. If git refuses (a dirty file would be
  overwritten) it stops at `start`, naming the files and the command to re-run.
  When `package-lock.json` differs between the old and the new `main` (after B2
  or B3), deliver stops at `start`, before any merge, with "package-lock.json
  changed on the other computer: run `npm ci`, then re-run"; on B11 (after the
  merge) the same line is added to the verify stop. Deliver never runs `npm ci`
  itself (amended, G1 (a), owner: "accept all recommendations from 110 112 and 113", 2026-12-20).
- **B3 — Diverged: carry the local commits over, without rewriting anything pushed.**
  When `main` is diverged, deliver brings the unpushed local commits on top of
  `origin/main` the way §111 B6 step 3 does for record commits (one shared helper,
  `git rebase origin/main` of commits that were never pushed), provided every
  commit in `origin/main..main` is a non-merge commit. If any is a merge commit (a
  delivery whose push failed, B11), it stops at `start` and points at
  `npm run deliver -- <that id>` to finish that delivery first. A rebase conflict
  is aborted (`git rebase --abort`, `main` as it was) and stops with the files and
  the exact commands. Nothing on `origin/main` is ever rewritten; nothing is ever
  reset.
- **B4 — The intent branch is never rebased by deliver.** A branch behind the
  (now up-to-date) `main` is merged as it is, with `--no-ff`, exactly as today:
  git merges a behind branch without a rebase, and the review stays valid
  because `reviewed-commit` stays an ancestor (rule 1 unchanged). The report says
  `merging <branch> as reviewed (-N behind main; verify runs on the result)`.
- **B5 — A conflicting merge stops with the exact commands.** When `git merge
  --no-ff` conflicts (on a path other than B6's), deliver aborts the merge as
  today and stops at `merge` with: the conflicting paths, the commits on `main`
  that touched them since the branch's merge base (`§<id>` from their subjects),
  and the commands, run in the intent's worktree:
  `git fetch origin && git rebase origin/main`, resolve, `npm run verify`, commit,
  then `/review <branch>` (a new round: the resolution is unreviewed).
- **B6 — The one conflict deliver resolves itself: the shared counts.** When the
  only conflicted paths are `package.json` and/or `scripts/size-baseline.json`,
  and in `package.json` the two sides differ from the base only in the number in
  `scripts.lint`'s `--max-warnings` (parsed as JSON, every other key equal),
  deliver resolves them: the cap takes the **higher** of the two sides' numbers,
  and each baseline entry the higher of the two sides' ceilings (an entry deleted on
  one side and unchanged on the other is deleted). It stages exactly those files,
  completes the merge commit with the usual message plus a line `Resolved the
  shared counts: lint cap <a>|<b> -> <c>; size-baseline <path> <a>|<b> -> <c>`, and
  B8 then lowers them to what the merged tree measures. Any other conflict is B5.

**After the merge**

- **B7 — Re-checked against the new values.** After the merge, `npm run verify`
  runs on `main` as today (so lint runs against the merged cap). Then deliver runs
  the size budget's rules 1 and 2 (`checkBudget`) on `main`'s merged tree against
  `main`'s merged `scripts/size-baseline.json`. A rule 1 or 2 failure stops at
  `verify` exactly like a red verify: reported, nothing undone, pushed or removed.
- **B8 — The ratchet at delivery: slack never survives a merge.** Before the
  bookkeeping commit, deliver computes:
  - the lint warning count, read from the eslint summary line in the verify
    output (`✖ N problems (0 errors, W warnings)`; no summary line on a green
    lint means W = 0);
  - every baseline entry whose file now measures under its ceiling (rule 5), or
    is at or under 500 lines, or is gone.
  If W is below the cap, the cap is lowered to W; each such baseline entry is
  lowered to the measured length or removed. Both only ever go **down**. The
  changed `package.json` and `scripts/size-baseline.json` join the bookkeeping
  commit (all or nothing, as today), and the report lists each change
  (`lint cap 17 -> 15`, `size-baseline src/scenes/BoardScene.ts 2826 -> 2810`).
  If the verify output cannot be read (a replaced verify command, a changed eslint
  format), the cap is left alone and the report says so.
- **B9 — The sampling slot is the delivery order.** Before the bookkeeping commit,
  deliver recomputes `sampleDue` for the intent's run kind over the `review.md`
  files on the merged `main`, excluding this intent, and compares it with the
  `sampled:` line of the intent's `review.md`. When they differ, the bookkeeping
  commit sets that line to the delivery-time value and the report says
  `sampled: no -> yes (nth approved auto change = 3, counted on main at delivery)`;
  a `sampled: yes` is the post-merge full read due, as `REVIEW-POLICY.md` →
  "Sampling" says. Only `sampled:` changes; `sample-result:`, the verdict and
  every other line stay.
- **B10 — `sdlc:scan --sample-due` counts both mains.** Before delivery (in
  `/review`), `npm run sdlc:scan -- --sample-due <run>` counts the union, by
  intent id, of the reviews on the working tree's `intents/` and on
  `origin/main` as last fetched, so a review on either computer sees the other's
  delivered reviews once fetched. `/review` runs `git fetch -q origin` before it
  (a fetch only, never a push). Its answer is provisional; B9's is the record.

**Pushing**

- **B11 — A rejected push: merge the new `origin/main`, re-check, retry.** When
  `git push origin main` is rejected as non-fast-forward, deliver fetches and
  merges `origin/main` into `main` with `git merge --no-ff origin/main` and the
  message `Merge origin/main into main (§<id> delivery, <stamp>)` (§110 stamp).
  Then it runs B7 (verify and the budget), B8 and B9 again on the result, makes a
  second record commit only if B8 or B9 changed anything (`§<id>: shared counts
  re-checked after origin/main moved`), and pushes again. At most three tries; then
  it stops at `push`, and a re-run resumes from the push step. A conflict while
  merging `origin/main` is B6 for the shared counts, else aborted and stopped with
  the paths and the commands. Never `--force`, `--force-with-lease` or a `+`
  refspec; `main`'s already-made merge and bookkeeping commits are never rewritten.
- **B12 — The dry run says how stale it is.** `--dry-run` still fetches nothing;
  it reports `origin/main as last fetched <age> ago: main is +A/-B` (age from
  `.git/FETCH_HEAD`'s time), what B2/B3 would do, and whether the branch is
  behind (`would merge as reviewed, -N behind`). `/auto`'s "ship dry-run blocked"
  stop is unchanged: a stale fetch is a note, not a block.

**Seeing it**

- **B13 — `npm run sessions` shows the other computer's deliveries.** Above the
  table, when `origin/main` (as last fetched) has commits `main` lacks:
  `origin/main moved: +N (§<ids> delivered by <who>), fetched <age> ago —
  npm run deliver brings main up to date, or git merge --ff-only origin/main`.
  `<who>` is the §110 `delivered:` stamp's `<handle>@<computer>` when the
  bookkeeping commit carries one, else omitted. Each row's behind count is taken
  against the newer of `main` and `origin/main` (`origin/main` when it contains
  `main`).
- **B14 — The rebase notice splits on review state.** The "Behind" line becomes
  two: `Behind main (rebase before review): …` for rows with no committed review
  whose verdict is `attest` or `escalate`, and `Behind main, reviewed (deliver
  merges it as is; do not rebase): …` for the rest. The `/sessions` skill sends
  the rebase notice only for the first kind, naming the delivering computer when
  known: *"main moved (§<id> delivered by <who>). Rebase `<branch>` on main and
  re-run `npm run verify`."*
- **B15 — sessions fetches as §112 has it** (*amended, review F3 a*). `npm run
  sessions` fetches first, through §112's fetch, and `--no-fetch` (the
  orchestrator's poll) skips it; a failure is one stderr line, the table still
  prints. §113 adds no `--fetch` flag of its own and uses §112's homes for the
  shared helpers (`Stop`, `gitOk`, `errText`, the fetch).
- **B16 — The orchestrator shows it.** The page shows B13's line above its
  worktree list and each row's behind count from B13, from `sessions --json`.
  The JSON's top level stays the array §52 reads; the plan picks how the
  `origin/main` summary is carried without breaking that shape (a field per row,
  or a separate `--json` mode).

**The shared hand-edited files**

- **B17 — `OVERVIEW.md` and the grid are edited on an up-to-date `main` only.**
  Neither is generated (the grid's levels and `OVERVIEW.md`'s snapshot are
  judgement). They are edited on `main`, never on an intent branch, right after
  a fetch that leaves `main` not behind `origin/main`: `/grid` step 5 and
  `OVERVIEW.md`'s header say so, and `/grid` stops if `main` is behind after its
  fetch. Their commits reach `origin` with the next delivery (deliver pushes all
  of `main`), and B3/B11 carry them across a moved `main`; a real conflict in them
  stops with B5's commands. `check:intent` ROUTEs a branch that changes either
  file ("edited on main only, §113 B17").
- **B18 — The lint cap can only go down on a branch.** `check:intent` FAILs a
  branch whose `package.json` `--max-warnings` is higher than at its merge base
  ("never raise it", `CLAUDE.md`). The size baseline keeps §61's rule: up only
  with a plan's `budget:` line, checked as today.

**Docs**

- **B19 —** `REVIEW-POLICY.md` → "Merging" describes B1-B11 (fetch, bringing
  `main` up to date, a behind branch merged as reviewed, the shared-count
  resolution and ratchet, the push retry); `CLAUDE.md`'s lint paragraph adds that
  delivery lowers a cap left above the count; the spawned brief
  (`session-lib.mjs:313`) says to rebase only before review; `/deliver`'s skill
  relays B2/B3/B6/B8/B9/B11 lines.

## Interpretations

- **"When the intent branch is behind, either rebases it itself or stops with the
  exact commands."** Read: deliver does not need a rebase to merge a behind
  branch, so it never rebases one (B4); it stops with the exact commands only when
  the merge conflicts (B5), where a rebase and a new review round are needed
  anyway. It does rebase **local, never-pushed record commits on `main`** (B3),
  the same move §111 makes for claims, because that rewrites nothing anyone else
  has.
- **"Whether a review stays valid after a rebase."** Rule 1 stays: a rebase since
  the review is a new round. B4 makes rebasing a reviewed branch unnecessary, and
  B14 stops the notice that would ask for one.
- **"A rewritten `main`."** Read as any change to a commit already on
  `origin/main`, or to a local merge or bookkeeping commit of a delivery. Rebasing
  local-only record commits (B3) is not; merging `origin/main` into `main` after a
  rejected push (B11) adds a commit and rewrites none.
- **"The lint cap and size baseline can only go down."** On a branch: the cap
  never rises (B18), the baseline rises only with a `budget:` line (§61, as today).
  At delivery: both are lowered to the measured values (B8). The higher-side
  resolution in B6 is never above what either reviewed side allowed.
- **"Re-checks against the new values."** Read as checking the merged tree, not
  the branch: verify (lint with the merged cap) and the size budget rules 1-2 on
  `main` after the merge (B7). `check:intent` keeps checking the branch.
- **"Sampled is computed from the fetched main."** The sampled read happens after
  merge, so the order of deliveries on `main` is the one count both computers can
  agree on; the delivery records it (B9). `/review`'s value is a forecast.
- **The eslint summary line** (B8) is the stable `stylish` format; reading it is
  chosen over a second full eslint run, at the cost of B8's "left alone" fallback.

## Acceptance criteria

- **AC1 (B1-B3)** — `scripts/main-sync-lib.test.mjs` (new, pure): the four
  classifications from ahead/behind counts; the plan for each (none, ff, rebase of
  local commits, stop on a local merge commit); the stop text names the command.
- **AC2 (B2, B4, B11)** — `scripts/deliver.test.mjs`, two clones of one bare
  origin (the "other computer" clone delivers first): (a) clone A, behind, delivers
  §X: main is fast-forwarded, §X is merged with the branch behind and not rebased
  (its tip commit hash unchanged), origin ends with both deliveries; (b) clone B
  pushes between A's bookkeeping and push (via the verify test seam): A's push is
  rejected, A merges origin/main, re-verifies and pushes; origin's earlier commits
  are all ancestors of the final `main` (nothing rewritten); no push argument
  contains `--force`, `--force-with-lease` or `+`.
- **AC3 (B3)** — `scripts/deliver.test.mjs`: diverged with a local record commit:
  it is carried onto origin/main and the delivery completes; diverged with a local
  merge commit: stops at `start` naming `npm run deliver -- <id>`.
- **AC4 (B5)** — `scripts/deliver.test.mjs`: a real conflict aborts the merge,
  leaves `main` at its pre-merge commit, and the stop text has the paths, the
  `§<id>` that touched them and the worktree commands ending in `/review`.
- **AC5 (B6)** — `scripts/main-sync-lib.test.mjs`: the resolver takes the higher
  cap and per-entry higher ceiling, deletes as specified, and refuses (returns
  "not resolvable") when any other `package.json` key differs; `deliver.test.mjs`:
  two branches that both lower the cap deliver one after the other without a stop.
- **AC6 (B7)** — `scripts/deliver.test.mjs`: two branches each adding lines to the
  same file under 500 that together pass 500 (each branch green alone): the second
  delivery stops at `verify` with rule 2's message, nothing pushed.
- **AC7 (B8)** — `scripts/deliver-lib.test.mjs`: the warning count from a stylish
  summary, from a green lint without one (0), and "unreadable"; the ratchet edit
  lowers and never raises; `deliver.test.mjs`: the bookkeeping commit carries the
  lowered cap and baseline and nothing else besides metadata.yml and review.md.
- **AC8 (B9, B10)** — `scripts/scan-lib.test.mjs`: the union by id over two review
  sets; `deliver-lib.test.mjs`: the `sampled:` edit changes only that line;
  `deliver.test.mjs`: with two auto reviews already on origin/main, the delivered
  third gets `sampled: yes` in the bookkeeping commit.
- **AC9 (B12)** — `scripts/deliver.test.mjs`: `--dry-run` runs no fetch (the
  remote-tracking ref is unchanged after a push from the other clone) and prints
  the age and +A/-B line.
- **AC10 (B13-B15)** — `scripts/session-lib.test.mjs`: the moved line (ids, `who`
  from a `delivered:` stamp, omitted without one), the two Behind lines split by
  review verdict; `sessions --fetch` is the only mode that fetches (test with an
  injected git runner or the two-clone sandbox).
- **AC11 (B16)** — `tools/orchestrator` tests: the sessions data still parses as
  the §52 array and carries the moved summary; the page line is a manual check
  (the page is untested glue): open the orchestrator with `origin/main` ahead and
  see the line.
- **AC12 (B17, B18)** — `scripts/intent-check-lib.test.mjs`: a branch raising
  `--max-warnings` FAILs, lowering passes; a branch changing `OVERVIEW.md` or
  `docs/sdlc-grid.md` ROUTEs; the `/grid` skill text has the fetch-and-stop step.
- **AC13 (B19)** — the docs say it (review reads the diff); `npm run check:intent`
  passes on the branch, and `scripts/deliver.mjs` stays at or under 500 lines,
  the new git code living in `scripts/main-sync.mjs` (and its pure half in
  `scripts/main-sync-lib.mjs`).

## Non-functional

- **Engine/presentation split, save format, undo boundaries, AI/harness:** not
  touched; this is the development kit (`scripts/`, `tools/orchestrator/`,
  `.claude/skills/`, docs).
- **Live check:** no changed path is in the path rule; the orchestrator line (B16)
  is a manual look, listed under "Not checked" if the review cannot run it.
- **Size:** `scripts/deliver.mjs` is 471 lines at `69c04b1` and §110 adds to it
  first; the fetch/classify/fast-forward/rebase/push-retry code and the shared-count
  resolver go in the new `main-sync` pair, the ratchet and sampled edits in
  `deliver-lib.mjs`.
- **Safety:** every push is `git push origin main`; no reset, no `-D`, no force;
  every git step that can leave a half-state (`merge`, `rebase`) is aborted on
  failure, as the merge is today.

## Out of scope

- Pushing, fetching or deleting intent branches, and reading them on the other
  computer (§112); claiming ids and pushing record commits outside a delivery (§111).
- Naming the delivering person (§110 B6 writes `delivered:`; this spec only reads
  and repeats it).
- Re-validating a review after a rebase (rule 1 unchanged; see questions).
- Undoing a red merge on `main` (still the person's call).
- A periodic background fetch in the orchestrator.

## Assumptions I made

- **B4 over "deliver rebases"**: merging a behind branch is what deliver already
  does correctly; adding a rebase would invalidate the review it is about to rely
  on. (Question 1.)
- **Rule 1 unchanged** (question 2).
- **Push race = merge `origin/main` into `main`** rather than rebasing the local
  delivery commits or stopping (question 3). It leaves an extra merge commit on
  `main` in the rare race.
- **B3 reuses §111's rebase of unpushed record commits** but, unlike §111, also
  carries local non-record commits (a grid or `OVERVIEW.md` edit, B17), since
  deliver is the push of "code on main" §111 leaves to it. If §111's helper lands
  first, deliver calls it with that wider filter; if not, the `main-sync` pair
  holds the helper and §111 may call it. The plan of whichever lands second adapts.
- **Sessions fetch by default, as §112 has it** (B15, *amended F3 a*): the
  orchestrator's poll passes `--no-fetch` and stays offline and fast.
- **B6 takes the higher side** so the merge never fails verify for the cap alone;
  B8 then removes any slack in the same delivery.
- **`OVERVIEW.md` and the grid stay hand-edited** (generated was rejected: their
  content is judgement) with "edit on an up-to-date `main`" as the single-owner
  rule; for one person on two computers a conflict then needs two edits within one
  fetch interval.
- The three-try limit in B11 is arbitrary; the intent's assumption ("deliveries
  are rare") makes one retry the usual case.

## Amendments

- 2026-12-21, eric@new-lenovo: "113 F1 a F3 a" — review round 1, F3: B15 follows §112 (sessions fetches by default, `--no-fetch` skips; §112's helper homes); §113 merges after §112 and rebases onto it. F1: a resumed push re-runs the full re-check (verify, budget, shared counts, the `package-lock.json` line) before every push, as B7 and B11 require.
