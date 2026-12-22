<!-- generated-by: heraklios/spec@0.2.0 -->
# §132 spec — A command that shows how much of the code the unit tests run, by area

Accepted intent: [intent.md](intent.md)

Written against `main` at `b071285c`. §116, §126, §127 and §128 are being built or
reviewed, and §129, §130 and §131 are planned; those that add a command also
touch `package.json`'s script list and the command list in `CLAUDE.md`.
The behaviours are written as if every recommendation below is taken; a line
that depends on one is marked *(Q<n>)*.

"Coverage" here means the share of lines, and of branches, that ran at least
once during the unit tests (`npm test`). **Watched areas** are `src/engine`,
`src/data` and `server`.

## Decisions

What you decide: Nothing open: Q1-Q3 are answered below.

### Open questions

**Q1. Where are earlier figures kept?** (B5, B6)
a) a small committed file, one entry per recording, written only on request · b) the same file with the latest figures only · c) a table in `docs/sdlc-grid.md`, copied by hand
Recommend a: the trend stays readable in one place, and a command can compare with it. → taken: a

**Q2. What happens when a watched area drops?** (B7)
a) the command marks a drop of 1 point or more and still succeeds · b) it marks the drop and fails · c) `check:intent` fails a branch that drops
Recommend a: the engine is at 98%, reviews already break lines to test the tests, and a hard floor invites tests written for the number. → taken: a

**Q3. Who runs it, and when?** (B10)
a) anyone by hand, and `/grid` records it each time it runs · b) by hand only · c) `/review`, on every round
Recommend a: something regular has to record it, or there is no trend; every round would add another full test run to each review. → taken: a

### Weak points

- **The time of a full run with coverage is not measured.** The game's own
  tests took 64 s in three parallel parts on 2026-12-22; the whole suite takes
  about 3 to 3.5 minutes without coverage. The plan measures it first.
- **Counting started programs (B4) was tried on two test files only.** It went
  from 1 to 22 script files with figures, in about the same time. A script that
  a test copies elsewhere before it starts it may still not be counted.
- **With Q3 a, the record is only as regular as `/grid`**, whose own document
  still quotes 637 tests. In between, someone has to run the command.
- Covered means the line ran, not that a test would notice a defect in it.
  The review's mutants answer that; this command does not.

### Answers and amendments

- 2026-12-22T15:18Z eric@new-lenovo: "132 all recommended, spec accepted 132" — Q1 a, Q2 a, Q3 a.

## Sources that apply

| Source | What it settles |
| --- | --- |
| `docs/architecture.md` rule 14 | "A new dependency needs a reason, is pinned and goes in the plan." |
| `docs/runbook.md` | "**Machine load: one heavy command at a time.**" This command is one |
| `CLAUDE.md` → "Architecture" | "engine/data are pure and fully unit-tested; scenes/ui are Phaser/DOM presentation and are not": why only some areas are watched |
| `scripts/size-budget.mjs` | the pattern followed: prints by default, writes its committed file only with `--write`, refuses any other argument |
| `.claude/skills/grid/SKILL.md` → "3. Outcome beside progress" | where `/grid` copies measures from |
| vitest 5.0.3, coverage option `autoAttachSubprocess` | programs that a test starts can be counted (tried, see Weak points) |

## Behaviour

**Running it**

- **B1** `npm run coverage` runs the whole unit suite once, with coverage, and
  prints one row per area: `src/engine`, `src/data`, `server`, `src/ui`,
  `src/map-editor`, `src/scenes`, `scripts`, `tools`. A row has the number of
  files, line coverage and branch coverage, to one decimal, the watched areas
  first and marked. It prints **no single total**, because it would hide a drop
  in the engine.
- **B2** Every source file of an area counts, including one that no test loads
  (0%). Test files, `*.d.ts` and `scripts/test-support/` do not. A source file
  under `src/` in none of the listed areas is shown in a row `other`, never
  dropped in silence.
- **B3** Under the table it names the five watched files with the most lines
  not run: path, line and branch coverage, and the number of lines not run.
- **B4** Programs started by a test (the `scripts/` commands) are counted. The
  output ends with what is not: `npm run e2e`, live checks and Python tools,
  and that `src/scenes` and `src/ui` are mainly checked that way.

**Comparing over time**

- **B5** *(Q1)* `npm run coverage -- --write` also adds an entry to
  `scripts/coverage-history.json`: date (UTC), short commit hash, and line and
  branch coverage per area. A second recording of the same commit replaces its
  entry. It writes nothing else and never commits. It refuses, before it runs
  the tests, when a measured path or a test has uncommitted changes, because
  the figures would carry the wrong commit.
- **B6** *(Q1)* Each run compares with the latest entry: every area shows its
  change in points, and one line names the entry's date and commit. With no
  entry yet it says so and shows none. An area missing from the entry shows
  `new`.
- **B7** *(Q2)* A watched area whose line or branch coverage is down by 1.0
  point or more is marked `DOWN`, with both figures. The command still exits 0.

**When something is wrong**

- **B8** If a test fails, or vitest cannot run, the command exits non-zero,
  prints no table and writes nothing. It never reads a report left by an earlier
  run.
- **B9** An unknown argument is refused before any test runs. Raw reports go
  where git, eslint, vitest and the size budget do not see them. `npm test` and
  `npm run verify` measure no coverage and are unchanged.

**In the kit**

- **B10** *(Q3)* `/grid` runs `npm run coverage -- --write` when it collects
  evidence, and copies the watched areas' figures, with date and commit, into
  the grid's measures and the Test stage's evidence. `/review` does not run it.
- **B11** `CLAUDE.md`'s command list and `docs/runbook.md` describe it as a
  heavy command, separate from `verify`.

## Interpretations

None: kit tooling, no rulebook passage.

## Acceptance criteria

- **AC1 (B1, B2)** — unit test on a made-up report: files land in the right
  area with Windows and POSIX paths, percentages are computed from line counts
  and not averaged per file, a 0% file counts, an unlisted `src/` file is in
  `other`, and no total is printed.
- **AC2 (B3)** — unit test: the five watched files with the most lines not run,
  ties in path order; an unwatched file never appears.
- **AC3 (B5)** — unit test: a new entry is added, the same commit replaces its
  own, older entries are untouched. With uncommitted changes in a throwaway
  repository, `--write` refuses and no test is started.
- **AC4 (B6, B7)** — unit test: changes in points, no entry, an area missing
  from the entry; a drop of 0.9 is not marked, 1.0 is, in lines or in branches;
  a drop in `src/ui` is shown but not marked.
- **AC5 (B8, B9)** — with the test runner replaced by a stub: a failing run
  exits non-zero with no table and no written file, also when an old report is
  present; an unknown argument starts nothing.
- **AC6 (B4)** — a real run shows figures for `scripts/push-branch.mjs`, which
  only a started program can give, and the closing note names what is not
  counted.
- **AC7 (B1, B9)** — a real run on the branch: its engine, data and server
  figures are within 1 point of the intent's table or the report explains why;
  `git status` is clean afterwards; `npm run verify` passes, and its command is
  unchanged.
- **AC8 (B10, B11)** — a docs test: the grid skill, `CLAUDE.md` and the runbook
  name the command, and `/review` does not.

## Non-functional

- **Git safety:** it reads git (commit, uncommitted changes) and writes one
  file, only with `--write`. No commit and no push. Tests use a temporary
  folder.
- **Records others read:** the new `scripts/coverage-history.json`, read by
  this command only.
- **Size and lint:** the summing, comparing and formatting are pure functions
  in a `-lib` file with tests; the command itself stays thin. No file near 500
  lines. The warning cap stays at 17.
- **Dependency:** vitest's V8 coverage package, development only, pinned to the
  exact version of `vitest`. A later vitest update moves both.
- **Skill versions:** `/grid` 0.1.3 → 0.1.4 *(Q3)*. A change to
  `.claude/skills/**` puts the intent on the Reviewed tier.

## Out of scope

- Writing tests to raise a figure; any target or floor.
- Coverage from `npm run e2e` or the Unity shell.
- A chart, a badge or a published report.

## Assumptions I made

- **Intent question 4 is settled, not asked:** started programs are counted,
  since vitest can and the trial worked.
- `tools/` gets its own row beside `scripts/`: it holds the orchestrator, which
  is tested in the same way.
- Function and statement coverage are left out; lines and branches answer the
  question.
- Test-only helpers inside `src/engine` (`sessionTestKit.ts`,
  `driftReference.ts`) count with the engine, as in the first measurement, so
  the figures stay comparable.
- "Five files" and "1.0 point" are starting values, kept as named constants.
