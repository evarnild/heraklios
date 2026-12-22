<!-- generated-by: heraklios/spec@0.2.0 -->
# §135 spec — A fix that changes or removes an existing test says why, and the review checks it

Accepted intent: [intent.md](intent.md)

Written against `main` at `45fd1175`. §116 (in review) also changes
`scripts/check-intent.mjs` and `scripts/intent-check-lib.mjs`; §129 (planned)
changes the review passes and `/review`. The behaviours are written as if every
recommendation below is taken; a line that depends on one is marked *(Q<n>)*.

An **existing test** is one in a `*.test.ts`, `*.test.mjs` or `e2e/*.spec.ts`
file at the commit where the branch left `main`. An **expectation** is an
`expect(…)` statement, with everything chained to it.

## Decisions

What you decide: Nothing open: Q1-Q3 are answered below.

### Open questions

**Q1. Which types of intent does it cover?** (B1)
a) fixes only · b) fixes and refactors · c) every type
Recommend a: refactors are already sent to the review when a test loses lines, and a feature changes old expectations on purpose. → taken: a

**Q2. Where does the implementer write the reason?** (B5)
a) a line in the plan's `## Progress` · b) the commit message
Recommend a: a fix always has a plan, the reviewer reads that section, and a script finds the line in one place. → taken: a

**Q3. What if a reason is missing?** (B6)
a) `check:intent` fails until it is written · b) it answers `ROUTE`, and the review decides
Recommend a: the implementer runs the check before the review, so the reason is there from the start, and one line is enough to pass. → taken: a

### Weak points

- **Changed test data is not seen.** If an expectation stays the same and the
  numbers it reads come from a changed constant, helper or fixture, the test is
  not listed. The output says so. In §89 the changed lines were of that kind.
- **A reason can be hollow.** The script checks that it exists; only the review
  judges it.
- The trial below used the delivered branches as they ended. It does not show
  how often an implementer will have to write a reason during the work.

### Answers and amendments

- 2026-12-22T15:39Z eric@new-lenovo: "134 135 all recommended, spec accepted 134 135" — Q1 a, Q2 a, Q3 a.

## Sources that apply

| Source | What it settles |
| --- | --- |
| `docs/sdlc-grid.md` → "What each level means here", Test at L2 | "test files protected during fixes" |
| `REVIEW-POLICY.md` → pass 2 and pass 4 | "`npm run check:intent` — paste its output"; "**Tests prove the rule, not only pass.**" |
| `scripts/intent-check-lib.mjs` `checkShape` | today's rules: a fix with no test change and a refactor whose tests lost lines are `ROUTE`; a fix that loses expectations is not mentioned |
| `scripts/unity-dtos-lib.mjs` | the kit already reads source structure with the `typescript` package |
| Trial on the 22 delivered fixes, 2026-12-22 | comparing by structure lists 18 changes in 8 fixes, at most 5 in one, where counting lines gave 9 fixes; 2.7 s for all 22 |

## Behaviour

**What is listed**

- **B1** *(Q1)* On a branch of type fix, `npm run check:intent` compares every
  existing test with the branch's version and lists each one that:
  - lost or changed an expectation (a changed one counts as lost);
  - was removed, with its file or alone;
  - was renamed and kept its expectations;
  - is now skipped, or marked as expected to fail;
  - has a longer time limit of its own.
- **B2** Not listed: a new test, an added expectation, moved or reformatted
  lines, comments, changed set-up code, and a test moved to another file with the
  same name and expectations. A test that the branch added and then changed is
  new, so it is not listed either.
- **B3** An expectation in a helper outside any test is listed under its file. A
  test file that cannot be read as code is listed as "not compared".
- **B4** Each entry shows the file, the full test name (its `describe` titles
  included), what happened, and the first expectation lost. After the list, one
  line says that changed test data and fixtures are not looked at.

**The reason**

- **B5** *(Q2)* Each entry needs a line in `plan.md` under `## Progress`:
  `test-change: <file> > <test name>: <why>`. The check prints the start of each
  missing line, ready to copy. One line covers everything listed for that test.
- **B6** *(Q3)* With a reason missing or empty, `check:intent` answers `FAIL` and
  names the test. With all present, the list and its reasons are printed as
  notes, and the result is what it would have been without them. A reason for a
  test that is no longer listed is a note, never a failure.

**In the kit**

- **B7** The implementer's instructions say: change an existing expectation only
  when it described the defect or can no longer hold, and write the line in the
  same commit. A test is never loosened to get a green run.
- **B8** Review pass 4 goes through the list: for each entry the report says
  "agrees" or gives a finding. A reason that does not hold is "Needs rework:". The
  mutants of the round include one that the old expectation would have caught.
- **B9** The KonMari step "changes no test assertion" as today; the same list,
  taken after it, shows if it did.
- **B10** The rule applies to a plan stamped with the `/build-plan` version that
  brings it, or a later one. Fixes already planned are checked as today, so none
  is blocked by this delivery.

## Interpretations

None: kit tooling, no rulebook passage.

## Acceptance criteria

- **AC1 (B1)** — unit tests on pairs of short test files: each of the five cases
  is listed once with the right words; a changed value inside an expectation,
  `toBe` turned into `toBeDefined`, and a removed `.not` all count as lost.
- **AC2 (B2)** — unit tests: none of the cases of B2 is listed; two tests with the
  same name in one file, and tests made with `.each`, are told apart or compared
  together, never lost.
- **AC3 (B3, B4)** — unit tests: a helper's expectation, a deleted file, and a file
  with a syntax error; the closing line about test data is there.
- **AC4 (B5, B6)** — unit tests: missing, empty, present and left-over reasons
  give `FAIL`, `FAIL`, no change and a note; the printed line, with a reason
  added, passes.
- **AC5 (B1, B6)** — `check-intent.test.mjs`, in a temporary repository: a fix
  that weakens a test fails and passes once the line is written; the same change
  on a feature and on a refactor gives today's result; a change to the same test
  that arrives from `main` by an update is not listed.
- **AC6 (B10)** — unit test: the older stamp skips the rule, the new one and a
  later one apply it, and a missing stamp skips it with a note.
- **AC7** — the trial again with the finished code: on the merges of §90, §107 and
  §119 it lists 5, 5 and 2 entries, or the review report explains the
  difference.
- **AC8 (B7, B8)** — a docs test: the implementer's instructions for Claude and
  for Codex, the plan template and `REVIEW-POLICY.md` pass 4 name
  `test-change:`.

## Non-functional

- **Git safety:** it reads two versions of the changed test files from git and
  writes nothing. Tests use a temporary repository.
- **Records others read:** a new line form in `plan.md` → `## Progress`, read by
  `check:intent` only. The exit codes keep their meaning.
- **Size and lint:** the comparison is a new pure file, given the two texts.
  `intent-check-lib.mjs` gets only its result and stays free of git and files.
  The warning cap stays at 17.
- **Speed:** the `typescript` package is loaded only for a fix whose existing test
  files changed. No new dependency: the project has it already.
- **Same words in several files:** the `test-change:` form, in the plan template,
  the implementer's two files and the policy; AC8 holds them together.
- **Skill versions:** `/build-plan` moves up one minor version, for the template
  and for B10; `/review` if its text changes. Tier: Reviewed.

## Out of scope

- Judging whether a test is good, or watching fixtures and test data.
- Any lock on test files, and refactors and features *(Q1)*.
- Checking delivered intents again.

## Assumptions I made

- **Intent question 4 is settled, not asked:** structure, not lines. It is
  shorter and more exact in the trial, and fast enough.
- A renamed test needs a reason, as the intent says, though the trial found none
  that kept its expectations.
- An expectation that is moved from one test to another counts as lost in the
  first: it may now run under other conditions.
