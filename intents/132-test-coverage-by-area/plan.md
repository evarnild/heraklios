<!-- generated-by: heraklios/build-plan@0.3.0 -->
# §132 plan — A command that shows how much of the code the unit tests run, by area

Intent: [intent.md](intent.md) · Spec: [spec.md](spec.md)

Approved before any code exists. If the plan turns out wrong mid-execution,
stop, fix the plan, and re-approve — don't push through.

## Decisions

What you decide: Nothing open: approve or say what to change.

### Gaps

None.

### Weak points

- **The time and memory of a full run with coverage are unknown until subtask
  5.** The whole suite takes about 3 to 3.5 minutes without coverage. If the
  full run fails for memory or time limits, the implementer or the coordinator
  stops and reports it; nobody lowers what is measured to make it pass.
- `/grid` is a skill, so its new step is an instruction that a docs test can
  only check for its wording.
- The first entry of the history is not made by this intent. Until someone runs
  `npm run coverage -- --write` on `main`, the command says there is nothing to
  compare with.

### Answers and amendments

- **A1** (2026-12-23T12:09Z, eric@new-lenovo: "132 a"): `docs/sdlc-grid.md` is not
  changed on this branch, because it is edited on `main` only (§113 B17). The
  grid skill says that the first `/grid` that records coverage adds the
  `### Coverage (from npm run coverage)` table under Measures. Changes subtask
  4 and its docs test, and takes the file off "Modules touched".

## Goal

`npm run coverage` shows, per area, how much of the code the unit tests run,
and how the engine, rule data and server figures moved since the last recorded
entry, without touching `npm test` or `npm run verify`.

## Risks

- **Comparing decimals.** `98.3 - 97.3` is `0.9999…` in floating point, so a
  drop of exactly 1.0 point would not be marked. Figures are stored to one
  decimal and compared as whole tenths.
- **Averaging percentages.** An area's figure is covered lines over all lines,
  never the mean of its files' percentages. A test uses two files of very
  different sizes, where the two answers differ.
- **Windows paths.** The report's keys are absolute with backslashes. They are
  made relative to the root and turned to `/` before the area is chosen.
- **The history file blocks its own second write.** It lives under `scripts/`,
  which the uncommitted-changes check covers (B5). It is the one path left out
  of that check, or recording the same commit twice would be refused.
- **A stale report.** Each run writes to a new temporary folder and removes it
  at the end, also after a failure, so an old report cannot be read (B8).
- **Tests that pass whatever the code does.** The runner is passed in, so the
  tests can assert that it was *not* called, not only that an error was printed.
- **Overlap.** §116 changes the grid skill and `package.json`; §128 changes
  `package.json` and `docs/runbook.md`. All are small additions. The grid skill
  takes the version after the one on `main` when this branch is updated.
- **The lint cap** stays at 17; no file comes near 500 lines.

## Verified against the codebase

Re-read on `main` at `5582e7d5`. The vitest behaviours were tried in a throwaway
clone of `main` with `@vitest/coverage-v8` 5.0.3.

- `package.json:18` — `"size:baseline": "node scripts/size-budget.mjs"`, the entry the new command sits beside (S3)
- `package.json:32` — `"verify": "npm run build && npm run lint && npm test"`, not to change (S3)
- `package.json:47` — `"vitest": "5.0.3"`, pinned exactly; the new package takes the same version (S1)
- `vitest.config.ts:13` — the `include` list of all unit tests; no coverage setting in the file, and none is added (S3)
- `scripts/size-budget.mjs:16-18, 34` — refuses an unknown argument, writes only with `--write` (S3)
- `scripts/size-budget-lib.mjs` `isBudgeted` — only `*.ts`, `*.mjs` and `*.js`: the JSON history is not budgeted (S2)
- `scripts/test-support/sandbox-git.mjs:16` — `sandboxGit(root)`, git bound to a temporary folder (S3)
- `.claude/skills/grid/SKILL.md:6, 19` — version 0.1.3, in two places (S4)
- `.claude/skills/grid/SKILL.md:22-30` — step 1's command block; `:55-61` — step 3, where measures are copied (S4)
- `docs/sdlc-grid.md:59-79` — the Measures tables (S4)
- `docs/runbook.md:283` — "**Machine load: one heavy command at a time.**" (S4)
- `CLAUDE.md:28` — the `size:baseline` line of the command list (S4)
- vitest: `--coverage.autoAttachSubprocess=true` counts programs a test starts: two test files gave figures for 22 scripts instead of 1 (S3)
- vitest: `--coverage.reportsDirectory` accepts a folder outside the repository, and the `json-summary` report lists files no test loads, at 0% (S3)
- vitest: after a failing test it exits 1 and leaves no `coverage-summary.json` (S3)

## Where this goes

- **Modules touched:** `package.json`, `package-lock.json`, `CLAUDE.md`,
  `docs/runbook.md`, `.claude/skills/grid/SKILL.md`, `docs/sdlc-grid.md`.
- **New modules:**
  - `scripts/coverage-lib.mjs`: turns a coverage summary into rows per area,
    compares them with a recorded entry and formats the text. Pure.
  - `scripts/coverage.mjs`: runs vitest with coverage, reads the report, prints,
    and writes the history on request. It exports `runCoverage(deps)`, with the
    runner, git, file access, clock and output passed in; only the direct call
    at the foot of the file uses the real ones.
  - Tests: `scripts/coverage-lib.test.mjs`, `scripts/coverage.test.mjs`,
    `scripts/coverage-docs.test.mjs`.
  - `scripts/coverage-history.json` appears at the first recording, not here.
- **Why there:** kit tooling beside `size-budget`, split the same way: logic in
  a `-lib` file that is tested without running anything (rule 15).
- **New dependency** (rule 14): `@vitest/coverage-v8`, development only, pinned
  to `5.0.3`. Reason: it is vitest's own reader of V8's coverage; without it
  vitest measures nothing. Nothing from it reaches the game's build.
- **Budget lines:** none.

## Subtasks

0. **Re-read.** On the branch's base, re-read every entry under "Verified
   against the codebase". Note a moved line in `## Progress`; a changed meaning
   stops (`spec or plan amendment needed`).
1. **The package.** `npm install --save-dev --save-exact
   @vitest/coverage-v8@<the version of vitest in package.json>`. The lock file
   changes by that package and its own dependencies only; `vitest` does not
   move.
2. **`coverage-lib.mjs`** and its tests (B1, B2, B3, B5, B6, B7):
   - `AREAS`, in printing order, watched first: `src/engine`, `src/data`,
     `server`, `src/ui`, `src/map-editor`, `src/scenes`, `scripts`, `tools`;
     `other` only when a file falls in it (`src/main.ts` does today);
   - `areaRows(summary, root)`: files, lines and branches per area, as covered
     and total counts and a figure to one decimal; an area with nothing to count
     shows `-`, not 0 or 100;
   - `leastRun(summary, root)`: the five watched files with the most lines not
     run, ties in path order, files with none left out;
   - `compare(rows, entry)`: changes in tenths of a point, `new` for a missing
     area, `DOWN` for a watched area down by `DROP_TENTHS = 10` or more in lines
     or branches;
   - `withEntry(history, entry)`: replaces the entry of the same commit, else
     adds it at the end;
   - `formatReport(...)`: the table, the comparison line, the five files and the
     closing note of what is not counted (B4). No total.
3. **`coverage.mjs`**, the `coverage` line in `package.json`, and its tests (B1,
   B4, B5, B8, B9):
   - arguments first: anything but `--write` is refused with exit 1;
   - with `--write`, `git status --porcelain` over `src server scripts tools e2e
     vitest.config.ts package.json package-lock.json`, leaving out
     `scripts/coverage-history.json`; any line refuses, and names the paths;
   - a new temporary folder, then one `vitest run` through `process.execPath`
     and vitest's own entry file, with coverage set by arguments only: provider
     `v8`, `autoAttachSubprocess`, the four source folders included, tests,
     `*.d.ts` and `scripts/test-support/` excluded, reporter `json-summary`;
     vitest's own output is shown as it comes;
   - non-zero exit or no report: say so, exit non-zero, print no table, write
     nothing; the temporary folder is removed in every case;
   - else read the history (absent is fine; unreadable is an error, never
     overwritten), print, and with `--write` save the entry and say that it is
     not committed.
4. **The kit's texts** (B10, B11) and `coverage-docs.test.mjs`:
   - the grid skill: the command in step 1's block, with "a heavy command: run
     it alone" and that its history file is committed with the grid; the watched
     figures with date and commit in step 3; the next version in both places;
   - `docs/sdlc-grid.md`: a small empty `### Coverage (from npm run coverage)`
     table under Measures, filled by the next `/grid`;
   - `CLAUDE.md`'s command list, and a short runbook section: what it measures,
     what it does not, that it is heavy and separate from `verify`.
5. **The real run** (AC6, AC7), a heavy step for the coordinator, alone on the
   machine: `npm run coverage` in the worktree, its time and figures noted in
   the review report, then `git status --short`, then `npm run verify`. The
   implementer runs single test files only and sets `status: in-review` after
   subtask 4.

## Tests

`coverage-lib.test.mjs`, on made-up summaries:
- a file of 10 lines at 100% and one of 90 at 0% give 10.0, not 50.0 (kills
  averaging);
- the same file under a Windows and a POSIX root lands in the same area; a file
  in `src/` outside the areas is in `other`; no text contains a total;
- `leastRun`: order, ties, at most five, and an unwatched file with more lines
  not run never appears;
- `compare`: down 0.9 is not marked; exactly 1.0 is, with figures that fail in
  floating point (98.3 to 97.3); a drop in branches alone is marked; the same
  drop in `src/ui` is shown but not marked; a rise is shown with `+`; no entry;
  a missing area;
- `withEntry`: a new commit is added, the same commit replaced, others
  unchanged and in order.

`coverage.test.mjs`, with a stub runner that records its calls:
- an unknown argument: exit 1, runner not called;
- `--write` with an uncommitted source file, in a `sandboxGit` repository: exit
  1, the path named, runner not called; with only the history file changed: it
  runs;
- a failing runner that leaves a full report behind: exit non-zero, no table,
  history untouched; a passing runner with no report: the same;
- without `--write` nothing is written; with it, the entry holds the commit and
  the date passed in;
- an unreadable history is an error and stays as it was;
- the temporary folder is gone after success and after failure;
- the arguments given to vitest hold `autoAttachSubprocess` and the four
  folders.

`coverage-docs.test.mjs`: the grid skill, `CLAUDE.md` and the runbook name `npm
run coverage`; the review skill does not; `package.json` has the `coverage`
script, `verify` unchanged, and `@vitest/coverage-v8` at exactly vitest's
version. Each check has a counter-case that fails.

## Validation

- `npm run verify` green, lint at 17 warnings or fewer
- `npm run check:intent` PASS (or ROUTE with a reason recorded in review.md)
- Subtask 5's real run: `scripts/push-branch.mjs` has figures (AC6); engine,
  data and server within 1 point of the intent's table, or explained (AC7);
  `git status --short` clean
- `npm run e2e`: not called for by the paths
- Live check: not owed — no path of the live-check rule is touched, and the
  coordinator runs the real command in subtask 5. Tier Reviewed, because of
  `.claude/skills/grid/SKILL.md`.

## Assumptions I made

- One run of the whole suite, not several parallel parts: vitest already
  spreads it over workers, and parts would need merging for little gain.
- Recording is refused on uncommitted changes, but a plain run is not: looking
  at figures while working is useful.
- The history file is committed by whoever records it; `/grid` commits it with
  the grid. The command never commits.

## Progress

<!-- The implementer appends here, one entry per phase: date, commits, what
shipped, test counts, anything that diverged from the plan. Nothing above
this line is the implementer's to edit. -->

### 2026-12-23 — subtasks 0 to 3

- **0, re-read.** Moved lines only: `package.json` `verify` 32 -> 33 and is now
  `node scripts/verify-run.mjs` (§128), so "`verify` unchanged" means unchanged
  from `main`; `vitest` 47 -> 49; `CLAUDE.md` 28 -> 30; `docs/runbook.md` 283
  -> 329. `docs/sdlc-grid.md` was refreshed; its Measures section moved. The
  grid skill is still 0.1.3. No changed meaning.
- **1** (26510789). `@vitest/coverage-v8` 5.0.3. npm 11.6.1 also recomputed the
  `peer` flag of about 100 unrelated lock entries; those were put back by hand,
  so the lock diff is 12 new entries and the root line only. `npm ci --dry-run`
  and `npm ls` accept it.
- **2** (d2761c1a). `coverage-lib.mjs`, 27 tests, seen failing first (module
  missing). Divergence: `98.3 - 97.3` is exactly 1 in Node, so the plan's pair
  would not catch a floating-point comparison; the test uses 64.6 to 63.6
  (0.99999999999999).
- **3.** `coverage.mjs`, the `coverage` script, 20 tests, seen failing first
  (module missing).
- **Tried end to end** on `src/engine/hex.test.ts` and
  `scripts/push-branch.test.mjs`, through `runCoverage` with a scratch runner
  that appends the file filter (the command gained no option): 10 s,
  `scripts/push-branch.mjs` 21 of 22 lines, no test, `*.d.ts` or
  `test-support` file listed, temporary folder removed, git clean. The whole
  suite was not run with coverage (subtask 5).

### 2026-12-23 — subtask 4

- The grid skill (0.1.3 -> 0.1.4), an empty Coverage table in
  `docs/sdlc-grid.md`, `CLAUDE.md`'s command list, `docs/runbook.md` section 8,
  and `coverage-docs.test.mjs` (13 tests; 6 seen failing before the texts).
- Divergence: one line in `README.md`'s developer command block, which the
  plan's module list does not name.
- `check:intent`: **ROUTE**, not FAIL: `docs/sdlc-grid.md` is edited on an
  up-to-date `main` only, never on an intent branch (§113 B17). The plan has
  this branch add the table there, so it was kept; the reviewer or the owner
  decides. Dropping it also drops one docs test.
- Tests: `coverage-lib` 27, `coverage` 20, `coverage-docs` 13. Also run, one
  file each: `main-sync-lib` 36, `mutant-rules-docs` 35, `architecture-rules`
  57. `npm run lint` 17 warnings, 0 errors; `tsc --noEmit` clean.
- Mutants by hand, restored by copy, all killed (15): mean of percentages,
  float difference, exclusive threshold, every area marked, no tie order,
  always append, drive-letter case, history file not excluded, a red run's
  report read, temporary folder kept, no `autoAttachSubprocess`, write without
  `--write`, unknown argument accepted, no uncommitted check, unreadable
  history replaced.
- **Not run:** `npm run coverage` over the whole suite (subtask 5, so AC6 and
  AC7 are open), `npm run verify`, the full suite, e2e, Ctrl+C during a run.

### 2026-12-23 — amendment A1

- `docs/sdlc-grid.md` is `main`'s again (`git diff main...HEAD` on it is empty).
  The grid skill (still 0.1.4) says to add the Coverage table when it is not
  there. The docs test on the grid document is gone; the new sentence is pinned,
  seen failing first. `coverage-docs` 12, `main-sync-lib` 36; `tsc` and eslint
  on the test clean. No other text on the branch says the table exists (the
  subtask 4 entry above records what was true then).
- `npm ci --dry-run`: exit 0; its `add` lines are optional binaries of other
  platforms.
- `npm audit --package-lock-only` on `main`'s and on this branch's lock file:
  the same 11 advisory entries (2 critical, 7 high, 1 moderate, 1 low); none
  is `@vitest/coverage-v8` or one of the 12 packages it adds.
