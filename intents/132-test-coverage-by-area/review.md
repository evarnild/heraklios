<!-- generated-by: heraklios/review@0.4.1 -->
# §132 review, round 1 — npm run coverage shows how much of the code the unit tests run, by area

**What changed.** A new command, `npm run coverage`, runs the unit tests once and shows, per area, how much of the code they ran. With `-- --write` it also records the figures, so later runs can compare. `/grid` uses it.

**Verdict.** rework — 6 findings need work, 0 of them your decision.

**You.** Nothing to decide. The six small fixes go to the implementer; round 2 follows.

verdict: rework
tier: reviewed
reviewed-commit: c39d4dcd
round: 1
run: auto
live-check: not-needed
diff-read: not-needed

The tier comes from input 1, the paths: `.claude/skills/grid/SKILL.md`.

## Findings

The command did what the spec says in everything that was tried.

**F1 · MEDIUM** `scripts/coverage.mjs:130-131` — no test starts the command as a program, so nothing proves that a refusal or a red run ends with an error code.
With the exit code left out, all 59 new tests pass, and an unknown argument ends as a success.
Needs rework: one test that runs a copy of the two files with `--nope`, and expects exit 1 and the message. Must kill M30 and M31.

**F2 · MEDIUM** `scripts/coverage.mjs:18` — recording with uncommitted changes is refused, but no test proves it for `server`, `tools` or `package-lock.json`.
Figures could then be filed under the wrong commit.
Needs rework: three more rows in that test. Must kill M1, M2 and M3.

**F3 · LOW** `scripts/coverage-lib.mjs:127` — two swapped column headings would go unnoticed.
Needs rework: check the heading line, with and without an earlier entry. Must kill M64.

**F4 · LOW** `scripts/coverage-lib.mjs:82` — the comment's example is wrong: 98.3 - 97.3 is exactly 1 in Node.
Needs rework: use 64.6 - 63.6, as the test does.

**F9 · LOW** `.claude/skills/grid/SKILL.md:68-71` — "the entry's date and commit" can be read as the previous entry.
From the second recording on, the output calls only the old one an "entry". Today's figures would then stand beside the old date. Both readers found it.
Needs rework: name the `Recorded` line.

**F10 · LOW** `docs/runbook.md`, section 8 — "every source file" is too wide: only TypeScript and JavaScript files count, so `scripts/update-stable.sh` does not.
Needs rework: "every TypeScript and JavaScript file".

**F5 · LOW** Worth a look (no change needed): if the temporary folder cannot be removed after a green run, that error replaces the result of several minutes (`coverage.mjs:77`). It fails safe. The retries that three tests here already use would do.

**F6 · LOW** Worth a look (no change needed): a watched area that loses all its files shows `-` and is not marked `DOWN` (`coverage-lib.mjs:85-94`).

**F7 · LOW** Worth a look (no change needed): an unreadable history is reported only after the whole run (`coverage.mjs:84-89`). That is the plan's order.

**F8 · LOW** Worth a look (no change needed): the length of a short commit id depends on the clone, so one commit could get two entries from two computers (`coverage.mjs:119`).

## The change

- `scripts/coverage-lib.mjs` (new) — turns the test runner's report into figures per area, compares and formats them.
- `scripts/coverage.mjs` (new) — the command. Its Ctrl+C handler is not in the plan; it serves the plan's "removed in every case", and it was tried for real.
- `package.json`, `package-lock.json` — the `coverage` script and one development package, `@vitest/coverage-v8` 5.0.3. The lock file gains 12 packages and changes no version.
- `.claude/skills/grid/SKILL.md` 0.1.4 — `/grid` records the figures and copies those of the watched areas.
- `CLAUDE.md`, `docs/runbook.md`, `README.md` — describe the command. The README line is not in the plan.
- Three test files, 59 tests.

## Read before approving

### `.claude/skills/grid/SKILL.md`

```diff
@@ -6 +6 @@
-  version: 0.1.3
+  version: 0.1.4
```
The next version. Second reading: agrees.

```diff
@@ -19 +19 @@
-Stamp: keep or add `<!-- generated-by: heraklios/grid@0.1.3 -->` as the first
+Stamp: keep or add `<!-- generated-by: heraklios/grid@0.1.4 -->` as the first
```
The same version in the stamp. Second reading: agrees.

```diff
@@ -26,0 +27 @@
+npm run coverage -- --write     # a heavy command: run it alone
```
The command, in the list of what `/grid` collects. Second reading: agrees.

```diff
@@ -28,0 +30,5 @@
+`npm run coverage -- --write` writes `scripts/coverage-history.json`, an edit
+like any other: do section 5's `main` check first, and commit
+`scripts/coverage-history.json` with the grid. If it fails or refuses, say why
+and copy no figure.
+
```
The `main` check comes before the write, and nothing is copied after a refusal or a red run. Second reading: agrees.

```diff
@@ -61,0 +68,6 @@
+Copy the line and branch coverage of the watched areas (`src/engine`,
+`src/data`, `server`) that `npm run coverage` printed, with the entry's date and
+commit, into the Coverage table under Measures and into the Test stage's
+evidence. When the table is not there yet, add it under Measures:
+`### Coverage (from npm run coverage)`, columns date, commit, `src/engine`,
+`src/data`, `server` (lines / branches).
```
Where the figures go; the first run adds the table, as amendment A1 decided. Second reading: objection, now F9.

The second reading was done by a fresh reviewer who had not seen this report. It also read the hunks in `CLAUDE.md`, `README.md`, `docs/runbook.md` and `package.json`: agrees, except one phrase in the runbook (F10).

## Live check

- not needed: no path on the policy's list, and `npm ci` with the new lock file and Ctrl+C were run for real. The whole command is the coordinator's to run (plan subtask 5), before this can pass.

## Not checked

- `npm run verify`, the full suite and the whole `npm run coverage` (AC6, AC7) at this commit: the session closed before their turn. They are owed in round 2. Look then at whether the suite stays green under coverage, whether a `heraklios-coverage-*` folder is left in the temporary folder, and how long it takes: the runbook's "about as much as `npm test` or more" is not measured yet.
- `/grid` itself was read, not run.
- A closed window or a killed process: the temporary folder would stay.
- Ctrl+C on Linux or macOS.
- The survivors over the full suite; they ran against the three new test files.

## Earlier rounds

- None; this is round 1.

---

Evidence: what the verdict rests on.

## Passes

| # | Pass | Result |
| --- | --- | --- |
| 1 | Intent match | pass; the README line and the Ctrl+C handler are small additions |
| 2 | Type check | pass |
| 3 | Rulebook fidelity | not run; no rule code |
| 4 | Tests prove the rule | findings (F1, F2, F3) |
| 5 | Boundary and conventions | pass; no game code |
| 6 | Numbers in prose | findings (F4) |
| 7 | Documentation | findings (F9, F10) |
| 8 | Guardrails | pass on what was run; eslint clean on the new files, cap 17 unchanged; the new package is explained and pinned |
| 9 | Footguns | pass; none apply |
| 10 | Architecture | pass; the logic is in the `-lib` file |

## Type check

```
type-check: PASS (intent 132, feature)
  note:  11 file(s), 1000 line(s) changed outside intents/.
```

## Mutants

73 in a throwaway copy, against the three new test files, not with `npm run mutant`: 51 killed, 22 survived.

| Mutant | Result |
| --- | --- |
| M1, M2, M3 `package-lock.json`, `tools` or `server` left out of the measured paths | survived; F2 |
| M30 no exit code; M31 no arguments passed on | survived; F1 |
| M64 column headings swapped | survived; F3 |
| M10, M12, M16, M17, M24, M32, M38, M40, M41, M65, M77 wording or no visible effect | survived, accepted |
| M29 no Ctrl+C handler | survived, accepted; tried by hand |
| M55, M56, M57 a malformed history accepted | survived, accepted; two of them still end in an error |
| M67, M69, M71 prose no test was asked to hold | survived, accepted |

## Verified myself vs. taken on trust

- Reviewer, ran: the three test files, `tsc`, `eslint`, `check:intent`, the 73 mutants, the real command in a small repository with a space in its path, `--write` refusals with real git, Ctrl+C in a real console, and `npm ci` with the lock file (it stays byte for byte the same).
- **Coordinator** — nothing re-run in this round: the verdict is rework, and `verify` and the coverage run are owed in round 2 (see Not checked).
- On trust: the implementer's `npm audit` comparison (no new advisory).
