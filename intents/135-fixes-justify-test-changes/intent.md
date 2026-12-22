<!-- generated-by: heraklios/intent@0.1.8 -->
# §135 — A fix that changes or removes an existing test says why, and the review checks it

**Type:** feature
**Originator:** the owner: "draft 2 and 4", from the proposals made after the grid refresh of 2026-12-22
**Source:** `docs/sdlc-grid.md`: Test at L2 asks for "test files protected during fixes"

## Problem

An agent that fixes a defect can also edit the tests that would show its fix is
wrong. When a fix makes an old test fail, either the test described the defect,
or the fix broke something. From outside, a loosened test looks the same in both
cases: the suite is green.

Nothing points this out today. `npm run check:intent` asks for a review when a
**refactor** takes lines out of existing tests. For a **fix** it only checks that
some test changed, so a fix that weakens a test passes that check.

It is common enough to matter. Of the 22 fixes delivered so far, 9 removed or
reworded at least one line holding an expectation or a test's name (§37, §58,
§86, §89, §90, §106, §107, §119, §121), from 1 such line to 10. These may all be
right, and no harm is known. But the change itself does not stand out: a person
who approves from the report has to hope that the reviewer noticed.

## Outcome

- For a fix, `npm run check:intent` lists every existing test that lost or
  changed an expectation, or was removed, renamed, skipped or given a longer
  time limit, by file and test name.
- Each one listed has a reason written by the implementer, and the review says
  whether it agrees. One without a reason is a finding.
- A fix that only adds tests has nothing more to do than today.

## Constraints

- **It never forbids the change.** Correcting a test that described the defect
  is part of many fixes.
- **Existing means on `main`** where the branch started: a test that the fix
  itself adds and then edits does not count.
- **Little noise:** moved lines, formatting and changed set-up code are not
  listed, or are shown apart, so that the list is short enough to read.
- It covers unit tests (`*.test.ts`, `*.test.mjs`) and browser scenarios
  (`e2e/*.spec.ts`).
- `scripts/intent-check-lib.mjs` stays free of git and file access; today it
  gets line counts only, so what it needs beyond that is passed in.
- Older delivered intents are not checked again.
- Out of scope: judging whether a test is good (the mutants do that, and §129
  works on it), and any lock on test files.

## Type-specific questions

### Feature
- **Users:** the implementer, the reviewer, and maintainers who approve from the
  report.
- **Rulebook basis:** kit tooling — no rule.
- **Known simplification it removes:** none.
- **Open design questions:**
  1. Fixes only, or also features and refactors? A feature changes old
     expectations on purpose; a refactor should change none.
  2. Where is the reason written: the plan's `## Progress`, or the commit
     message?
  3. Does a missing reason fail `check:intent`, or ask for the review's
     attention (`ROUTE`), as for refactors today?
  4. How is a changed expectation recognised: by comparing lines, or by reading
     the test files' structure? The second is more exact and costs more.

## Assumptions I made

- It is a feature: a new check with a rule for the reviewer, and choices for the
  spec.
- The count of 9 comes from lines removed between a fix's merge and its parent
  that hold `expect(` or start a test. It includes lines that were only moved, so
  the real number may be lower.
- No blockers. §129 changes the review passes and `/review`; whichever comes
  second adapts its wording.
