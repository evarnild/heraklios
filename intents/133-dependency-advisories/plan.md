<!-- generated-by: heraklios/build-plan@0.3.0 -->
# §133 plan — Clear the open npm audit advisories, and report new ones at each delivery

Intent: [intent.md](intent.md)

Approved before any code exists. If the plan turns out wrong mid-execution,
stop, fix the plan, and re-approve — don't push through.

## Decisions

What you decide: Nothing open: approve or say what to change.

### Gaps

None.

### Weak points

- **New advisories can appear before this is built.** Subtask 1 starts with a
  fresh `npm audit`. One with a fix that is too young or needs a major move is
  listed in Progress with its reason, as the intent allows, not forced.
- `npm audit` gives an affected range, not always the first fixed version. For
  "up to and including 11.0.7" the check prints "after 11.0.7".
- The whole test suite and `npm run e2e` have not run on the new versions.
  Lint, the build, the server tests and the native config test have.

### Answers and amendments

None.

## Goal

`npm audit` is back to 0 with the smallest version moves, and from now on every
delivery says whether an advisory is open, so the next one is not found by
chance.

## Risks

- **"Unreachable" read as "none".** Offline, npm still exits 1 and prints valid
  JSON, with a `message` and no `vulnerabilities`. Only an answer that has
  `vulnerabilities` counts as an answer; all else is "not checked".
- **The report breaks a delivery.** The delivery has already happened when the
  line is written. Any error in the check becomes "not checked", and the exit
  code of `deliver` does not depend on it.
- **A hanging registry.** The call is cut off after 15 s, the cap `git fetch`
  has (§112). npm is started as a Node program, not through a shell, so that
  the cut-off ends npm itself on Windows.
- **Tests that go online.** The deliver tests start the real script dozens of
  times. They read a saved answer through a test seam, never the registry.
- **Too young versions coming along.** A plain `npm install` brought
  `postcss` and `@rolldown/pluginutils` versions under 14 days old. npm's
  `--before` keeps every package to the date.
- **Overlap.** §116 and §127 also change `scripts/deliver.mjs`. This adds one
  call in `finish` and an import.

## Verified against the codebase

Re-read on `main` at `c8731f2a`. The upgrade was tried in a throwaway clone.

- `package.json:46` — `"vite": "8.3.4"`, pinned exactly (S1)
- `package.json:49-53` — the `overrides` entry holding `minimatch` at 11.0.1 (S1)
- `npm install --before=2026-12-08` with `vite` 8.3.8 and the override at 11.0.11, then `npm update cross-spawn semver --before=2026-12-08`: `npm audit` 0; `cross-spawn` 7.1.2, `semver` 7.8.6; the other moved packages belong to `vite`, plus five optional ones for its WebAssembly build; none removed; no version younger than 14 days (S1)
- the same trial: `npm ci` works; the 17 lint warnings are at the same places; `npm run build` makes both pages; 149 tests in 6 files pass, the server and native config ones (S1)
- `npm audit --json`: advisories are the objects in `vulnerabilities[*].via`; a string there names a parent. Online 2.4 s, exit 1. Offline: `{"message": …, "error": …}`, exit 1 (S2, S3)
- `scripts/deliver.mjs:236` — `say(status, id, text)` adds a report line (S4)
- `scripts/deliver.mjs:362` — `finish(...)`, the one place every run's report is printed, stopped runs included (S4)
- `scripts/deliver.mjs:16-17` — the existing test seam, `HERAKLIOS_SHIP_VERIFY` (S4)
- `scripts/deliver.test.mjs:41`, `scripts/deliver-sync.test.mjs:41`, `scripts/deliver-update.test.mjs:45` — where the three test files start `deliver` with their own environment (S4)
- `CLAUDE.md:26` — `npm run check:intent` in the command list (S5)

## Where this goes

- **Modules touched:** `package.json`, `package-lock.json`,
  `scripts/deliver.mjs`, the three deliver test files, `CLAUDE.md`,
  `docs/runbook.md`.
- **New modules:**
  - `scripts/deps-check-lib.mjs`: reads an `npm audit --json` answer and gives
    the advisories per package, the one-line summary and the exit code. Pure.
  - `scripts/deps-check-io.mjs`: runs `npm audit` with a time limit and returns
    its text, or the saved answer named by the test seam.
  - `scripts/deps-check.mjs`: the command, a few lines.
  - `scripts/deps-check-lib.test.mjs`, `scripts/deps-check.test.mjs`, and a
    saved answer in `scripts/fixtures/npm-audit-2026-12-22.json`.
- **Why there:** the `-lib` / `-io` / command split the other scripts use (rule
  15, "Logic is testable without a browser").
- **Dependencies:** none added on purpose. Versions move because of the
  advisories; the five optional packages come with `vite` 8.3.8.
- **Budget lines:** none.

## Subtasks

0. **Re-read.** On the branch's base, re-read every entry under "Verified
   against the codebase". Note a moved line in `## Progress`; a changed meaning
   stops (`spec or plan amendment needed`).
1. **The failing test, then the versions.** Save today's `npm audit --json`
   as the fixture first. Then re-run `npm audit`; set `vite` to the newest 8.3
   release at least 14 days old and the override to the newest 11.0 release of
   that age; run `npm install --before=<14 days ago>` and `npm update cross-spawn
   semver --before=<the same date>`. `npm audit` gives 0. Note in Progress every
   package that moved, with its date. `vitest` and `typescript-eslint` stay.
2. **`deps-check-lib.mjs`** and its tests:
   - `parseAudit(text)`: `{ checked: true, packages }` or `{ checked: false,
     reason }`. A package is listed when it has an advisory of its own; parents
     are not. Each has its worst severity, its advisory ids and the fixed
     version, the highest one when it has several;
   - `summaryLine(result)`: "no open advisories", "2 critical, 3 high, 2
     moderate open: run `npm run check:deps`", or "not checked: <reason>". It
     counts advisories, each once;
   - `exitCode(result)`: 0, 1 or 2.
3. **`deps-check-io.mjs`, `deps-check.mjs`** and the `check:deps` script. npm is
   started through `process.execPath` and `npm_execpath`, which npm sets for
   every script; without it, through the shell. 15 s limit. Any argument is
   refused with exit 2 and a usage line.
4. **`deliver.mjs`:** in `finish`, on every run but a dry run, the last line of
   the report is `note  deps  <summaryLine>`, inside a `try`. Exit codes and the
   other lines do not change. The three test files pass
   `HERAKLIOS_DEPS_AUDIT`, the path of a saved answer.
5. **Docs:** `check:deps` in `CLAUDE.md`'s command list, and a short runbook
   section: what it checks, the 14-day rule with the `--before` commands, and
   why it is not in `verify`. Then `status: in-review`.

## Tests

`deps-check-lib.test.mjs`, the failing-first test, on the saved answer:
- exactly `cross-spawn`, `minimatch`, `semver` and `vite`; none of the
  `typescript-eslint` parents; `vite` critical, fixed in 8.3.7; `cross-spawn`
  critical, fixed in 7.1.1, not 7.1.0; `minimatch` high, "after 11.0.7";
- counts 2 critical, 3 high, 2 moderate, though 10 packages are listed;
- an answer with an empty `vulnerabilities`: none, exit 0;
- the offline answer, empty text, text that is not JSON, and JSON without
  `vulnerabilities`: "not checked", exit 2, and never the words of "none".

`deps-check.test.mjs`, through the seam: the three exit codes and an unknown
argument; a stand-in program that never answers is ended at a short limit and
gives "not checked".

`deliver.test.mjs`: a completed delivery ends with the line; the same with open
advisories and with "not checked" exits 0 and removes the worktree; a stopped
run has the line and still exits 1; a dry run has none.

## Validation

- `npm run verify` green, lint at the same 17 warnings
- `npm run check:intent` PASS
- `npm run e2e`, by the coordinator: `vite` serves the game there
- By the coordinator: `npm audit` 0 and `npm run check:deps` exit 0 for real;
  exit 2 with the registry set to a closed port; `npm ci` in a clean clone; and
  `npm run preview` serves both pages and refuses `/api/saves` for a foreign
  `Host`
- Live check: not owed — no path of the live-check rule is touched, and the
  commands above cover the dev and preview servers

## Assumptions I made

- **A dry run has no line:** it "changes nothing (it does not even fetch)"
  (`.claude/skills/deliver/SKILL.md`), and the check needs the network.
- The override is raised, not removed: removing it means moving
  `typescript-eslint` to 8.75.0, a larger change that could add lint warnings.
- The deliver skill already relays the report as it is, so its text does not
  change.

## Progress

<!-- The implementer appends here, one entry per phase: date, commits, what
shipped, test counts, anything that diverged from the plan. Nothing above
this line is the implementer's to edit. -->
