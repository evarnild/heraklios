<!-- generated-by: heraklios/build-plan@0.3.0 -->
# §135 plan — A fix that changes or removes an existing test says why, and the review checks it

Spec: [spec.md](spec.md) · Intent: [intent.md](intent.md)

Approved before any code exists. If the plan turns out wrong mid-execution,
stop, fix the plan, and re-approve — don't push through.

## Decisions

What you decide: Nothing open: approve or say what to change.

### Gaps

None.

### Weak points

- **Renaming a `describe` title lists every test under it**, and each needs its
  own line, because the title is part of the test's name. The trial on 22 fixes
  had no such case.
- Tests made with `.each` are compared as one, by their name template: a removed
  row of the table is changed data, and is not listed.
- The rule starts with fixes planned after this is delivered, so its first real
  use comes later than its review.

### Answers and amendments

None.

## Goal

When a fix changes what an existing test expects, `check:intent` names the test and
asks for a one-line reason, and the review judges that reason. A weakened test can
no longer pass unseen.

## Risks

- **A comparison that misses a weakening.** Each case of B1 has its own test, and
  so has each kind of weakening in AC1. The trial's 18 entries are the second
  check.
- **Noise that teaches people to write empty reasons.** B2's cases are tests too.
- **Slower checks for everybody.** `check:intent` is run often. The comparison and
  the `typescript` package load only for a fix whose existing test files changed.
- **Names with colons.** A test name may contain `:` and `>`. The reason line is
  matched against the listed names, not split at the first colon.
- **`intent-check-lib.mjs` is at 482 lines**, near the 500 of the size rule. The new
  logic goes in its own file.

## Verified against the codebase

Re-read on `main` at `3812ad6b`.

- `scripts/check-intent.mjs:81-97` — the changed files from `mergeBase`, for a branch and for the working tree (S3)
- `scripts/check-intent.mjs:173-177` — how the size budget adds its `errors` and `routes` to the result: the pattern to follow (S3)
- `scripts/intent-check-lib.mjs:190-195` — `isTest`, `isE2eSpec`, `countsAsTest`, not exported today (S1)
- `scripts/intent-check-lib.mjs:403-430` — `checkShape`: the rules for refactors and for fixes without a test stay (S3)
- `scripts/intent-check-lib.mjs:464` — `formatResult` prints errors, routes and notes (S3)
- `scripts/unity-dtos-lib.mjs:16` — `import ts from 'typescript'`, already used by a script (S1)
- `scripts/check-intent.test.mjs:41-52` — the sandbox helpers `inSandbox`, `git`, `check` (S3)
- `REVIEW-POLICY.md:333-337` — pass 4, "Tests prove the rule, not only pass" (S4)
- `.claude/agents/heraklios-implementer.md:31-41` and `.codex/agents/heraklios-implementer.toml:7-9` — what the implementer may write under `## Progress` (S4)
- `.claude/skills/build-plan/SKILL.md:6,18` and `scripts/templates-docs.test.mjs:15-17` — version 0.3.0 and its stamp; the docs test's readers of templates and skills (S4)
- Test forms in use: 36 `it.each`, 2 `it.runIf`, 1 `it.skip`, 10 `test.step`; 9 names appear twice in one file (S1)

## Where this goes

- **Modules touched:** `scripts/check-intent.mjs`, `scripts/intent-check-lib.mjs`
  (one export), `REVIEW-POLICY.md`, `.claude/skills/build-plan/SKILL.md`,
  `intents/_templates/plan.md`, the implementer's two instruction files,
  `scripts/templates-docs.test.mjs`.
- **New modules:**
  - `scripts/test-changes-lib.mjs`: compares two versions of test files and lists
    what existing tests lost. Pure.
  - `scripts/test-reasons-lib.mjs`: reads the `test-change:` lines and the plan's
    stamp, and gives errors and notes. Pure, without `typescript`.
  - a test file for each.
- **Why there:** pure logic beside the scripts that use it (rule 15, "Logic is
  testable without a browser").
- **Budget lines:** none.

## Subtasks

0. **Re-read.** On the branch's base, re-read every entry under "Verified against
   the codebase". Note a moved line in `## Progress`; a changed meaning stops
   (`spec or plan amendment needed`).
1. **The comparison** (B1 to B4), `compareTests(files)` in `test-changes-lib.mjs`,
   given `{ path, before, after }` for every changed test file, `null` for a missing
   side. For each test: its full name, its expectations printed without comments and
   with even spacing, its skip marks and its own time limit.
   - Expectations are compared as a list with repeats, so a second identical one
     that goes is seen. Tests with the same full name in a file are compared
     together.
   - A missing test is looked for in the other changed files under the same name
     (moved: not listed), then among the new tests with all its expectations
     (renamed); otherwise it is removed.
   - Skip marks: `skip`, `skipIf`, `runIf`, `todo`, `fails`, `fail` and `fixme`, on
     the test, on a `describe` around it, or called inside a browser scenario. Time
     limit: the number or `{ timeout }` given to the test, and `test.setTimeout`.
   - Expectations outside any test are listed under the file.
2. **The reasons** (B5, B6, B10), `testChangeVerdict({ type, planText, entries })`
   in `test-reasons-lib.mjs`: nothing for another type or an older plan, with a note
   when the plan has no stamp. Otherwise one error per test without a reason,
   holding the start of the line to copy; notes for the list, the reasons and the
   left-over lines; and the closing note about test data. Only lines under
   `## Progress` count.
3. **`check-intent.mjs`:** for a fix whose existing test files changed, read both
   versions, load the comparison with `import()`, and add the errors and notes as
   the size budget does.
4. **The kit's words** (B7 to B9): pass 4 of `REVIEW-POLICY.md`, the implementer's
   two files, one comment line in the plan template's `## Progress`, `/build-plan`
   to its next minor version (0.4.0 today), and that version as the first one the
   rule applies to. Then `status: in-review`.

## Tests

- **`test-changes-lib.test.mjs`** (AC1, AC2, AC3): one short pair of files per case.
  Listed: a changed value, `toBe` to `toBeDefined`, a removed `.not`, a removed
  duplicate, a removed test, a deleted file, a renamed test, each skip mark, a
  raised limit in each form, a helper's expectation, a file with a syntax error.
  Not listed: a new test, an added expectation, reordered and reformatted lines,
  comments, set-up code, a test moved to another file, a lowered limit.
- **`test-reasons-lib.test.mjs`** (AC4, AC6): missing, empty, present and left-over
  reasons; a name with `:` and ` > ` in it; a line above `## Progress`, which does
  not count; the line from the error with a reason added passes; the version
  before, equal to and after the first one, 0.10.0 after 0.4.0, and no stamp.
- **`check-intent.test.mjs`** (AC5), in the temporary repository: the four cases of
  AC5, in branch mode and in working-tree mode.
- **`templates-docs.test.mjs`** (AC8): the texts name `test-change:`, and the first
  version in the code is not above the skill's own.

## Validation

- `npm run verify` green, lint at the same 17 warnings
- `npm run check:intent` PASS
- By the coordinator (AC7): the finished comparison on the merges of §90, §107 and
  §119 gives 5, 5 and 2 entries, or the report explains the difference; and the time
  of `check:intent` on a fix and on a feature
- `npm run e2e`: not needed, no game code
- Live check: not owed — no path of the live-check rule is touched, and the command
  is tested from end to end

## Assumptions I made

- **A changed condition of `runIf` or `skipIf` is not a new skip mark;** only one
  that was not there before is.
- If another intent raises `/build-plan`'s version first, this one takes the next
  minor version, and the constant follows.
- §129 rewrites pass 4 and §128 and §131 touch the implementer's instructions.
  Whichever comes second adapts its wording; none blocks this one.

## Progress

<!-- The implementer appends here, one entry per phase: date, commits, what
shipped, test counts, anything that diverged from the plan. Nothing above
this line is the implementer's to edit. -->
