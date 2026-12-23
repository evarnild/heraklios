<!-- generated-by: heraklios/build-plan@0.3.0 -->
# §128 plan — The coordinator's re-check skips a verify the reviewer's run already covers, and an interrupted mutant run leaves nothing behind

Intent: [intent.md](intent.md) · Spec: [spec.md](spec.md)

Approved before any code exists. If the plan turns out wrong mid-execution,
stop, fix the plan, and re-approve — don't push through.

## Decisions

What you decide: Answer G1 (or say all recommended), then `plan_approved`.

### Gaps

**G1. B13/AC9 name agent files that carry no mutant recipe** (B13, AC9, S9)
At `e905e8be`, `.claude/agents/heraklios-implementer.md` and `.codex/agents/heraklios-implementer.toml` hold no mutant recipe or rule. `.codex/agents/heraklios-reviewer.toml` holds none either, and it is `sandbox_mode = "read-only"` with "Do not modify files." (:3, :11), so it cannot run `npm run mutant`, which writes the file and `.git/heraklios/`.
a) AC9 pins the files that carry the rule today: `.claude/agents/heraklios-{reviewer,konmari}.md`, `.codex/agents/heraklios-konmari.toml`, `/review` §3, `/auto` steps 6 and 10, `/konmari` §3 and Safety, and `REVIEW-POLICY.md` pass 4. The implementer files and the Codex reviewer stay as they are; AC9 also asserts that the Codex reviewer still says "Do not modify files" · b) add an `npm run mutant` line to all five agent files, as the spec lists them; the Codex reviewer's line would then contradict its read-only sandbox, and the implementers would gain a rule for a step they never run
Recommend a: the intent's outcome names "reviewer, coordinator and KonMari check", and b writes instructions that one agent cannot follow and two never need. → taken: a

### Weak points

- Spec weak points carried over: a hand-written record is not detectable, a flaky test that passed once counts as covered, and the counts depend on the vitest 5.0.3 and eslint summary formats (`unreadable` then forces verify). A hard kill runs no handler, and orphaned vitest workers may keep memory.
- `verify-run` pipes its children's output so it can parse the counts. A maintainer's interactive `npm run verify` therefore no longer runs vitest and eslint on a TTY. Colour comes back through `FORCE_COLOR` (S4), but vitest's live TTY reporter does not. Captured callers (deliver, update-branch, main-sync) are non-TTY today, so their bytes do not change.
- PID reuse can make `--restore` refuse a dead run's record, because the pid looks alive. That refusal is the safe direction; `docs/runbook.md` §4 says how to check the process and restore by hand from `mutant.bak`.
- The vitest output fixtures (AC1, AC4) must be copied from a real 5.0.3 run, so they are only as current as that copy.

### Answers and amendments

- 2026-12-22T14:32Z eric@new-lenovo: "128 G1 a" — G1 a.

## Goal

The coordinator's `/auto` step-6 re-check asks a tested command (`verify:covered`) whether a record that `npm run verify` itself wrote already covers the reviewed commit: a clean tree, the same HEAD, a green run, readable counts, the same modules and node, and no mutant. On `covered` it skips verify and compares the record's counts; every other check is kept, and the skip line in `review.md` can be compared with `reviewed-commit` by anyone. Mutants run through one tested command, `npm run mutant`, which writes its backup and record under the worktree's git dir before it touches the file, so a mutant left by an interrupted run is found and named by `/auto` resume, `npm run sessions` and `npm run deliver`, and `--restore` brings it back by hash.

## Risks

- **Verify's output changes for its parsers.** `warningCount` (deliver's cap ratchet), `main-sync` `runVerify` and `update-branch` read verify's captured stdout+stderr. A missing `> eslint . --max-warnings` echo line turns 0 warnings into `unreadable`, and the cap then never ratchets. The plan tees each stream byte for byte and keeps the real `npm run <step>` calls; a byte-compat test (S4) pins this.
- **The `npm` environment.** The three steps must still run as npm children: they inherit `process.env`, and `npm run` sets the `npm_*` and `.bin` PATH again. On win32 they need `shell: true` (Node 24 refuses to spawn `npm.cmd` without a shell), as `update-branch-io.mjs:122` does.
- **Tests that pass whatever the code does.** Every rule in `coveredVerdict` and every row of the restore table gets its own negative case. The ordering "record before mutant" is tested with an injected writer, not inferred.
- **Windows.** SIGTERM is never delivered, SIGHUP comes only on console close, and SIGBREAK exists only on win32: listen only to the names in `os.constants.signals`. `process.kill(pid, 0)` throws ESRCH when dead and EPERM when alive. A hard-killed child's grandchild suite can hold the sandbox open (EBUSY on cleanup), so the blocking suite writes its pid and the test kills it. Every read splits on `/\r?\n/`; mutants replace raw bytes, which keeps CRLF and BOM.
- **Fall-through.** `restoreAction` and `coveredVerdict` return on each branch; their tests cover each branch alone.
- **Stale line citations.** Subtask 0 re-reads them. §116 rewrites `deliver.mjs` `checkStart` and the `stops-lib` RED list.
- **The lint cap** stays at 17. New files stay under 500 lines with functions of 80 lines or fewer. `deliver.mjs` gains one call; its helper lives in `mutant-io.mjs`.
- **Recursion.** `verify-run.test` runs inside the real `npm run verify`. Its sandbox must pass `GIT_ENV` and must never write to the real repo's `.git/heraklios`.

## Verified against the codebase

Re-read on `main` at `e905e8be`.

- `package.json:32` — `"verify": "npm run build && npm run lint && npm test"`; `:16` `"lint": "eslint . --max-warnings 17"`; `:10` `"test": "vitest run"` (S4, S5, S3)
- `scripts/deliver-lib.mjs:309-313` — `warningCount`: the `✖ N problems (E errors, W warnings)` regex, else `/^> eslint \. --max-warnings/m` → 0, else `'unreadable'` (S1, S4)
- `scripts/main-sync.mjs:217-225` — `runVerify`: `spawnSync(command, {shell:true, encoding:'utf8'})`, `output = stdout+stderr`; `:252` `warningCount(output)` (S4)
- `scripts/update-branch-io.mjs:122` — `shell = (command, cwd) => spawnSync(command, { cwd, shell: true, … })`; `:159` verify on the uncommitted merge (S3, S4)
- `scripts/deliver.mjs:77-93` — `checkStart`; `:86` `checkMetadataClean`; `:90` `syncMain` (fetch/ff: the first write); `:250-267` `dryRun`, `say('WOULD STOP', 'preconditions', …)`; `:345` `checkStart(root, loc, opts.dryRun)` (S8)
- `scripts/deliver-cleanup.mjs:35-39` — `worktreeRowOf(root, branch)` (S8)
- `scripts/claim.mjs:132` — `git rev-parse --absolute-git-dir`, the per-worktree git dir (S3)
- `scripts/sessions.mjs:64-70` — `dirtyCount`; `:89` `dirty: dirtyCount(wt.path)`; `:94-106` `printTable` (S7)
- `scripts/session-lib.mjs:248` — the header with `'dirty'`; `:257` `r.dirty ? String(r.dirty) : ''`; `:291` `dirty: r.dirty ?? null` in `sessionsData`; `:316-325` `behindLines` (the pattern for a line under the table) (S7)
- `scripts/sessions.test.mjs:8-17` — the two-clones fixture with worktree `wtA` (S7)
- `scripts/stops-lib.mjs:35-47` — `RED` list; `scripts/stops-lib.test.mjs:37-45` — "every reason the auto skill writes is in a list" (S6, S9)
- `scripts/test-support/sandbox-git.mjs:16-31` — `sandboxGit(root)` refuses a cwd outside the temp root (S3, S4, S5)
- `scripts/push-rules-docs.test.mjs:10-11` — `read(p)` of real files, the doc-test pattern (S9)
- `.claude/skills/auto/SKILL.md:6` — `version: 0.3.2`; `:60-127` — step 1 and the resume table (`:123` the red row); `:219-233` — 5.4 and the second reading; `:286-298` — step 6, its verify bullet and mutant recipe; `:305-307` — "**Coordinator, re-run**"; `:413-414` — step 10 "restore mutants by copy" (S9)
- `.claude/skills/review/SKILL.md:6` — `0.4.0`; `:68-72` — pass 4 "back up and restore files yourself (never `git checkout --`)" (S9)
- `.claude/skills/konmari/SKILL.md:6` — `0.1.2`; `:51-57` — §3 items 1 and 3; `:110-116` — Safety (S9)
- `.claude/skills/drain/SKILL.md:6` — `0.1.1`; `:55-57` — Start; `:85-89` — item 4 "Heavy steps one at a time" (S9)
- `.claude/agents/heraklios-reviewer.md:33-47` — the `cp … "$TMPDIR/foo.bak"` recipe; `:95-97` — "assert the file actually changed (`git diff --quiet` …)" (S9)
- `.claude/agents/heraklios-konmari.md:88-89`, `.codex/agents/heraklios-konmari.toml:45-46` — "restore mutants by copy, never git checkout --" (S9)
- `.codex/agents/heraklios-reviewer.toml:3,11` — `sandbox_mode = "read-only"`, "Do not modify files."; the implementer `.md` and `.toml` carry no mutant text *(G1)* (S9)
- `REVIEW-POLICY.md:333-337` — pass 4 "revert each, run the full suite … Guard the harness" (S9)
- `docs/runbook.md:111` — "## 4. Runbook: detailed launch hazards appendix" (S9)
- `.gitignore:2,4` — `dist/`, `*.tsbuildinfo`: build leaves the tree clean, so `clean` after a run can hold (S4)
- `scripts/size-budget-lib.mjs:30-37` — `isBudgeted`: `.md` files are not budgeted; `eslint.config.js:78-82` — the 500/80/20/7/4 rules (S1-S8)

## Where this goes

- **Modules touched:** `package.json` (`verify`, new `verify:covered`, `mutant`), `scripts/deliver.mjs` (+~4: one call in `checkStart` before `syncMain`), `scripts/sessions.mjs` (+~6), `scripts/session-lib.mjs` (+~15), `scripts/stops-lib.mjs` (+1). Text only: the skills, agents, policy and runbook in S9.
- **New modules:**
  - `scripts/verify-record-lib.mjs`: pure; parses verify's counts and decides `covered` or `not covered` from records and git facts.
  - `scripts/verify-record-io.mjs`: the git facts (head, tree, porcelain, dirty hash), the modules hash, reading and appending `verify-runs.jsonl` (atomic, last 20).
  - `scripts/verify-run.mjs`: the `npm run verify` CLI; refuses on a mutant, runs the steps with tee, writes the record.
  - `scripts/verify-covered.mjs`: the `verify:covered` CLI; one line, exit 0 or 3 (a seventh small module the spec's list omits, principle 12).
  - `scripts/mutant-lib.mjs`: pure; argument checks, the byte-exact single replace, the restore table, the vitest result parse, the output lines.
  - `scripts/mutant-io.mjs`: `stateDir`, the record and backup files, hashes, `pidAlive`, the restore and its checks, the suite runner, the signal hook, and `mutantProblem(paths)` for deliver.
  - `scripts/mutant.mjs`: the `npm run mutant` CLI (apply, `--status`, `--restore`).
- **Why there:** tooling lives in `scripts/`, which the game never imports (principle 4). Decisions sit in pure `-lib` files with tests, the shell in `-io` and CLIs (principle 15). Each module has one job (12). `warningCount` is imported, not copied, and the stop reason lives only in `stops-lib` (6). No new dependency, only `node:crypto` (14).
- **Budget lines:** none (every touched file stays under 500 lines: `deliver.mjs` 376, `session-lib.mjs` 371).

## Subtasks

0. **Re-read.** On the branch's base, re-read every entry under "Verified against the codebase". Note a moved line in `## Progress`; a changed meaning stops (`spec or plan amendment needed`). If §116 has merged, `checkStart` takes `{dryRun, auto}` and RED holds `'undone'`: adapt the call site only.
1. **`verify-record-lib`** (B1, B3; AC1). Write `verify-record-lib.test.mjs` first, with fixtures from a real vitest 5.0.3 and eslint run (green, red, skipped tests, no lint summary, ANSI-coloured, garbled). Then: `parseCounts({testOutput, lintOutput})` (strip ANSI; the parenthesised totals of `Test Files` and `Tests`; warnings from the imported `warningCount`); `coveredVerdict({records, head, commit, cleanNow, mutant, modulesNow, nodeNow})` returning `{covered, line}` with every failing reason; `coveredLine`.
2. **`mutant-lib`** (B7-B9; AC4). Write `mutant-lib.test.mjs` first. Then `checkArgs` (refusals); `replaceOnce(buf, find, replace)` on Buffers (exactly one occurrence, no `\r` or `\n` either side, `replace ≠ find`); `restoreAction({backupHash, origHash, mutantHash, fileHash, phase, pidAlive})` → `restore`, `clear` or `refuse:<why>`, in B9's order; `parseSuite(output, code)` → killed by `<file> > <test>` [+N], survived with counts, or a load error naming the file; `resultLine`, `statusLine`.
3. **`mutant-io` + `mutant.mjs` + the `mutant` script** (B7-B9; AC5). Write `mutant.test.mjs` first (a sandbox repo plus the `HERAKLIOS_MUTANT_SUITE` seam, spawning `node scripts/mutant.mjs` with `GIT_ENV`). `stateDir = <--absolute-git-dir>/heraklios`; refuse an untracked or modified file (`git status --porcelain -- <file>`); copy the backup and write `mutant.json` (`phase: applied`, `pid`, `whoami`) through an injected writer, then write the mutant and check its hash changed; run the suite (`npm test` with `shell: true`, or the seam); restore (`phase: restoring`, copy, check `origHash` and an empty porcelain, delete both files); exit 0/3/4/1. Signals: hook each of `['SIGINT','SIGTERM','SIGHUP','SIGBREAK']` present in `os.constants.signals`; the handler is an exported `restoreNow(ctx)`. `--status` shows the record, its age and whether its pid is alive. `--restore` follows `restoreAction`; on a refusal it prints both hashes and the diff against the backup (`git diff --no-index`).
4. **`verify-record-io` + `verify-run.mjs` + `"verify": "node scripts/verify-run.mjs"`** (B1, B2; AC2). Write `verify-run.test.mjs` first. Seam `HERAKLIOS_VERIFY_STEPS` (a JSON array of command lines). Default `STEPS = ['npm run build', 'npm run lint', 'npm test']`, each spawned with `shell: true` and `env: process.env`, plus `FORCE_COLOR=1` only when the parent's stdout is a TTY and neither `FORCE_COLOR` nor `NO_COLOR` is set; each child stream is teed to the same parent stream and kept for parsing. Stop at the first non-zero exit and exit with its code. Facts before and after; the record appended under `stateDir`, last 20 kept; a record write failure prints one stderr line and keeps the exit code. B2: a `mutant.json` makes it refuse before any step (exit 1, file named, no record).
5. **`verify-covered.mjs` + `"verify:covered"`** (B3; AC3). Write `verify-covered.test.mjs` first. `--commit` required; reads facts and records, prints `coveredVerdict`'s line, exits 0 or 3; a usage error exits 1.
6. **Stop reason** (B12; AC8). In `stops-lib.test.mjs` first assert `mutant left in worktree` is `red` and known; then add it to `RED` after `'re-check mismatch'` (not at the end, where §116 appends).
7. **Sessions** (B10; AC6). First, in `session-lib.test.mjs`: a row with `mutant` shows `mutant` in `dirty`; `mutantLines(rows)` gives `§<id>: mutant <name> in <file> since <time>; npm run mutant -- --restore in <path>`; `sessionsData` has `mutant: {file,name,since}|null`. In `sessions.test.mjs`: a `mutant.json` in `wtA`'s git dir shows in `--json`. Then `rowFor` gets `mutant: readMutantSummary(wt.path)` (null on any error) and `printTable` prints `mutantLines`.
8. **Deliver** (B11; AC7). In `deliver.test.mjs` first: a `mutant.json` in the worktree's git dir gives `STOPPED start` naming the file and the restore command, with main's HEAD and `origin/main` unchanged; `--dry-run` gives `WOULD STOP start`. Then `mutantProblem([root, worktreeRowOf(root, loc.branch)?.path])` in `checkStart` after `checkMetadataClean` and before `syncMain`: throws `Stop('start')`; in a dry run it says `WOULD STOP` and goes on, as `WOULD STOP preconditions` does.
9. **Docs and briefs** (B4, B6, B12, B13; AC9). First `scripts/mutant-rules-docs.test.mjs` on the real files, the G1 a list *(G1)*: each names `npm run mutant`, none holds `$TMPDIR`/`.bak` copying, each keeps "never `git checkout --`" and "`git status --short` clean"; `/auto` step 6 names `verify:covered` and **Coordinator, record**; `/drain` item 4 lists `npm run mutant` as heavy and `verify:covered` as not heavy; the Codex reviewer still says "Do not modify files". Then the text:
   - `/auto`: step 1 runs `npm run mutant -- --status` on start or resume; a resume-table row for `mutant left in worktree`; 5.4 runs `--status` before the second reading; step 6 runs `verify:covered` first, compares the record's counts on a skip, writes the **Coordinator, record** line and uses `npm run mutant`; step 10 gets the mutant rule.
   - `/review` §3; `/konmari` §1 (`--status` before the check), §3 item 3 and Safety; `/drain` Start and item 4; `REVIEW-POLICY.md` pass 4.
   - `.claude/agents/heraklios-{reviewer,konmari}.md` and `.codex/agents/heraklios-konmari.toml` *(G1)*.
   - `docs/runbook.md` §4: "A mutant left by an interrupted run" (status, restore, each refusal, PID reuse, restore by hand from `mutant.bak`).
   - Versions: auto 0.4.0, review 0.4.1, konmari 0.1.3, drain 0.1.2, or the next free ones after §116.
10. **Close.** `npm run verify` (now through `verify-run`) green, then `npm run verify:covered -- --commit HEAD` answers `covered`, then `npm run check:intent`. Append to `## Progress`.

## Tests

- **AC1** `verify-record-lib.test.mjs`: counts from each fixture; `coveredVerdict`'s one covered case, and each of these alone giving its own named reason: a new commit, an empty commit, a merge, a dirty tracked file, an untracked file, a red latest run, a red run later on the same HEAD, no record, `unreadable` counts, a lock change, a `modules` change, a `node` change, a mutant record, `--commit` ≠ HEAD. *Mutation targets:* each `&&` rule in `coveredVerdict`; "latest record on HEAD" vs "any record on HEAD"; `clean` before AND after.
- **AC2** `verify-run.test.mjs`: a green seam run appends a record with head, tree, clean and counts; a red second step skips the third and passes its exit code; the file keeps 20 lines; a mutant record means a refusal with no record and no step run. **Byte compat:** a sandbox `package.json` with fake build, lint and test scripts (lint prints `✖ 2 problems (0 errors, 2 warnings)` on one run, nothing on the other); `npm run old` (the `&&` chain) and `npm run verify` (`node <abs>/verify-run.mjs`) are run, the outer banner dropped, and stdout+stderr bytes and `warningCount` must be equal. `STEPS` deep-equals `['npm run build','npm run lint','npm test']` and `package.json` `verify` is `node scripts/verify-run.mjs`. *Targets:* the tee (drop stderr passthrough), stop-at-first-red, exit-code passthrough, the B2 guard.
- **AC3** `verify-covered.test.mjs`: the CLI in a sandbox with a seeded record: `covered: …` exit 0; `not covered: …` exit 3 after a commit, a merge and a dirtied file.
- **AC4** `mutant-lib.test.mjs`: CRLF, BOM and other bytes identical; 0 or 2 occurrences, `\n` or `\r` in `find`, `replace == find` refused; `restoreAction` over every combination of backupOk × pidAlive × fileHash ∈ {mutant, orig, other} × phase ∈ {applied, restoring}, against B9's order; fixtures parse to killed by `<file> > <test>`, survived, load-error killed. *Targets:* the occurrence count `=== 1`, the order of the pid and backup checks, `clear` vs `restore` on `origHash`.
- **AC5** `mutant.test.mjs`: killed and survived runs each leave the file byte-identical, no record, clean status; a second apply refused; the injected writer sees the backup and record on disk when the mutant is written. **Interruption:** the seam suite writes its pid and blocks; the test waits for `mutant.json`, `child.kill()`, awaits `exit`; record, backup and mutant are present; `--restore` brings the file to `origHash` with a clean status; the blocking pid is killed in `afterEach`. With the file edited after the kill, `--restore` refuses and changes nothing. `restoreNow(ctx)` called directly restores. *Targets:* record before mutant, the hash check after restore, the `git status` check.
- **AC6** session-lib and sessions tests as in S7. *Target:* the `mutant` cell and the `--json` field.
- **AC7** deliver tests as in S8. *Target:* the check placed after `syncMain` → the main ff test fails.
- **AC8** stops-lib as in S6; the existing "every reason the auto skill writes is in a list" test also fails if S9 writes the reason before S6.
- **AC9** `mutant-rules-docs.test.mjs` as in S9 *(G1)*; `push-rules-docs`, `gate-forms-docs`, `update-rules-docs` and `stops-lib` stay green.
- **AC10** under Validation.

## Validation

- `npm run verify` green with lint warnings ≤ 17 (AC10)
- `npm run check:intent` PASS (AC10)
- `npm run e2e`: not called for (no `src/scenes`, `src/ui`, `src/main.ts` or `e2e` paths)
- Live check: owed (rule 3: real verify records, a real npm environment and a real interrupted run are runtime behaviour). Both steps are heavy, one at a time:
  1. In the intent's worktree, a real `npm run verify`; the last line of `<git-dir>/heraklios/verify-runs.jsonl` has readable files, tests and warnings; `npm run verify:covered -- --commit HEAD` prints `covered: …` with exit 0, its counts matching verify's own output — `agent`
  2. A real `npm run mutant` on a real `src/engine` line, its process killed mid-suite (the agent's own pid); `npm run sessions` shows `mutant` and the restore line; `npm run deliver -- 128 --dry-run` shows `WOULD STOP start` naming the file; `npm run mutant -- --restore` brings the file back and `git status --short` is clean — `agent`

## Assumptions I made

- B11's dry run prints `WOULD STOP start` and goes on with exit 0, as `WOULD STOP preconditions` does today (`deliver.mjs:266`); a real run throws `Stop('start')`, before `syncMain`, the first write.
- B10's `dirty` cell shows `mutant` in place of the count while a record exists; `--json` keeps `dirty` as the count and adds `mutant`.
- `verify:covered` is its own `scripts/verify-covered.mjs`, a seventh module the spec's list omits (placement, not design).
- The record's `file` is relative to the toplevel with `/` separators; `--file` resolves from cwd.
- The pid check is `process.kill(pid, 0)` (ESRCH dead, EPERM alive); the git dir is local, so no hostname is compared.
- The new RED reason goes after `'re-check mismatch'`, away from the line §116 appends after `'too many sessions'`.
- No `blocked_by`: §116 overlaps in text only. If §116 merges first, S0 adapts the `checkStart` call and S9 takes the next free versions.

## Progress

<!-- The implementer appends here, one entry per phase: date, commits, what
shipped, test counts, anything that diverged from the plan. Nothing above
this line is the implementer's to edit. -->

### 2026-12-22 — subtasks 0-10 (implementer)

Commits: `4467e7ce` (S1), `67fc3922` (S2), `3a59863d` (S3), `8222455c` (S4),
`d9d97269` (S5), `0c5df867` (S6), `2e4c82d0` (S7), `3d2da131` (S8),
`81d5ac9f` (S9), `c4d876db` (lint count).

Shipped: `npm run verify` is `scripts/verify-run.mjs` and records each run;
`npm run verify:covered`; `npm run mutant` (apply, `--status`, `--restore`);
the `mutant left in worktree` red stop; `sessions` and `deliver` name a left
mutant; the skills, agents (G1 a), policy and runbook. S0: §116 is not on this
branch and the cited lines used still meant what the plan says. The vitest and
eslint fixtures (`scripts/test-support/tool-output.mjs`) are copied from real
single-file runs of this checkout, shortened.

Tests, run file by file: verify-record-lib 29, mutant-lib 45, mutant 10,
verify-run 9, verify-covered 4, mutant-rules-docs 13 (new); stops-lib 34,
session-lib 42, sessions 5, deliver 41; claim-docs, gate-forms-docs,
main-sync-lib, push-rules-docs, templates-docs, update-rules-docs pass.
Lint: `17 problems (0 errors, 17 warnings)`, the cap. `check:intent`: PASS.

**Left to the coordinator (memory):** the full `npm run verify` and the full
suite were not run, so S10's real `verify` then `verify:covered -- --commit
HEAD`, and any real `npm run mutant`, are still to do (also the live check).
`verify:covered` on this branch answered `not covered: no verify record`.

Divergences:
- `STEPS` lives in `verify-record-lib.mjs`; `coveredVerdict` takes `dirtyNow`
  (porcelain lines, so a dirty lock file is named) instead of `cleanNow`.
- One more "not covered" reason: the record's steps are not build, lint and
  test (a record written under the test seam never covers).
- `restoreNow` with a run's own context leaves another run's record alone (a
  refused second apply must not restore the first one's mutant).
- A suite that ends without an exit code gives `no result`, exit 1.
- `mutantLines` keeps the row order, as `behindLines` does.
- `templates-docs.test.mjs` pins the review skill's version: 0.4.0 → 0.4.1.
- `sessionsData`'s session object moved to a helper to keep 17 warnings.
- Not changed: `CLAUDE.md`'s command list (no subtask names it) and the
  orchestrator page's `dirty` cell, which does not show `mutant`.

### 2026-12-22 — rework after review round 1 (implementer)

Commits: `55d87abf` (F1), `5eec1bb1` (F2/A1, F12, F3), `e25303ba` (F4, F5,
F6/A2, F12, F13/A3, F14/A4, F15, F16, F17 in the texts).

Shipped: a red run with no named test is `no result`, exit 1; `npm run mutant`
prints the text it applied; every recipe carries `MSYS_NO_PATHCONV=1` and the
load-error rule; mutants on a branch without the script run with the main
checkout's script; a run in progress is never a stop; the mutant stop keeps an
earlier reason; e2e mutants are copied first; the README paragraph.

Tests, run file by file: verify-run 11, mutant-lib 49, mutant 15,
mutant-rules-docs 28, stops-lib 34, templates-docs 20, push-rules-docs 11,
gate-forms-docs 6, update-rules-docs 32, claim-docs 8. The mutants R5, R7, I4,
L12, M1, M5, M8, M9, T3, K1, K2, L9, T4 (and T6, X4, X5) are killed; T3 and T4
were re-aimed at the moved lines. The full suite and verify were not run
(memory). `check:intent`: FAIL only because the live check is owed.

Divergences:
- **Not done: the two `CLAUDE.md` command lines of A2.** The implementer may
  not change `CLAUDE.md` on an agent's message; left to the coordinator.
- `suiteOutcome` in `mutant-lib.mjs` now holds the line and exit code (testable
  without a signal); `restoreNow` takes an injected writer.
- The texts add to A3: a mutant left by the main checkout's script on an old
  branch is found with that script's `--status`.
- In Git Bash the main checkout's script path must be `C:/…`: the `/c/…` form
  fails with the prefix.

### 2026-12-23 — rework after review round 2 (implementer)

Commits: `9070fef7` (F1, F5, F6, F8, F9, F10, F11, F12, F13; texts and
their doc tests, no script behaviour).

Tests, run file by file: mutant-rules-docs 35, templates-docs 20,
push-rules-docs 11, gate-forms-docs 6, update-rules-docs 32, claim-docs 8,
stops-lib 34, review-layout 6. The new and changed sentences were seen failing
first; each was then dropped once from each file (35 mutants, all killed). No
verify, full suite or build (another run had the heavy slot).

Divergences: none. `.codex/agents/heraklios-reviewer.toml` is unchanged: it is
read-only and runs no mutants (G1 a).
