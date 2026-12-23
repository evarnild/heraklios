<!-- generated-by: heraklios/spec@0.2.0 -->
# §128 spec — The coordinator's re-check skips a verify the reviewer's run already covers, and an interrupted mutant run leaves nothing behind

Accepted intent: [intent.md](intent.md)

Written against `main` at `ff1ecd4`. §116 (autonomy levels, `in-review` on
`feat/116-autonomy-levels`) also edits `.claude/skills/auto/SKILL.md` (resume
table, step 10), `REVIEW-POLICY.md`, `.claude/skills/drain/SKILL.md`,
`scripts/deliver.mjs` and the stop lists. The overlap is text only. "A
maintainer" is anyone in `maintainers.yml`. The behaviours are written as if
every recommendation below is taken; a line that depends on one is marked
*(Q<n>)*.

## Decisions

What you decide: Answer Q1-Q7 (or say all recommended), then `spec_accepted`.

### Open questions

**Q1. What evidence decides "no risk"?** (B1, B3)
a) a record `npm run verify` itself writes under the worktree's git dir: HEAD, tree, clean or not, a hash of the dirty state, each step's exit code, file/test/warning counts, node version, a `node_modules` marker, time · b) the reviewer's quoted counts plus `git` facts (HEAD unchanged, clean) · c) the coordinator always runs verify (today)
Recommend a: only a tool-written record satisfies the intent's constraint; b is the agent's text the re-check exists to distrust. → taken: a

**Q2. Tested function or a rule in the skill's text?** (B3, B4)
a) a tested command `npm run verify:covered -- --commit <hash>` whose one-line answer the coordinator pastes · b) a checklist in `/auto` step 6
Recommend a: the decision is checkable and pinned by tests; a checklist in prose drifts and cannot be audited. → taken: a

**Q3. Does the reviewer also skip when the implementer's record covers the tree?** (B5)
a) no, only the coordinator skips · b) yes, the same rule for both
Recommend a: the reviewer is the independent check. In `/auto`, the round-start `auto_round` commit (step 5.2) also moves HEAD past the implementer's run, so b would almost never apply. → taken: a

**Q4. How does `review.md` show the skip?** (B6)
a) one "Verified myself" line marked **Coordinator, record**, quoting `verify:covered`'s output; no header field, no effect on sampling or the scan · b) a header field `coordinator-verify: re-run | skipped` as well
Recommend a: no reader needs a header field; the line carries the hashes that anyone can compare with `reviewed-commit`. → taken: a

**Q5. Do the KonMari check and `update-branch` reuse the record?** (B5)
a) no: both keep their own verify; their runs write records that nothing reads for a skip · b) yes, the same `verify:covered` rule
Recommend a: both verify a tree that a commit then changes (a tidy-up, a merge), so the HEAD rule never matches; out of scope per the intent. → taken: a

**Q6. How are mutants made interruption-safe?** (B7-B9)
a) one tested command that writes a record and a backup under the worktree's git dir before it applies the mutant, then runs the suite and restores by copy · b) run each mutant in a disposable checkout (`git worktree add` + `npm ci`, ~10-60 s each, a second `node_modules` on disk, 5-15 mutants a round; a junction is ruled out, `docs/runbook.md` §4)
Recommend a: b costs an install per mutant (or a long-lived second checkout per intent) on a memory-short machine; a keeps one checkout and makes the leftover detectable. → taken: a

**Q7. What does a resume do with a mutant it finds?** (B12)
a) restore it by itself only when the backup still hashes to the recorded original and the file hashes to the recorded mutant (or already to the original), and no recorded process is alive; otherwise stop `mutant left in worktree` · b) always stop and ask
Recommend a: in a hash-matched case a restore is exact and loses nothing; any other state means someone edited the file, which is the maintainer's call. → taken: a

### Weak points

- An agent with a shell could write the record by hand; nothing makes it tamper-evident. The briefs forbid writing under `.git/heraklios/`.
- A flaky test that passed once is covered as green. Today's re-run would be a second sample.
- The counts are parsed from vitest 5.0.3's default reporter and eslint's stylish summary; a reporter change makes them `unreadable`, which forces verify (safe), and the mutant command then says "no result" *(A1)*.
- A hard kill (memory kill, `TerminateProcess`) cannot run a handler; only the record covers it. Orphaned vitest workers may keep memory after such a kill.
- "Verify has never disagreed with the reviewer" is this session's memory, not a measured history.

### Answers and amendments

- 2026-12-22T14:15Z eric@new-lenovo: "128 all recommended, spec accepted" — Q1 a, Q2 a, Q3 a, Q4 a, Q5 a, Q6 a, Q7 a.
- 2026-12-22T14:32Z eric@new-lenovo: "128 G1 a" (plan G1) — B13 and AC9 cover only the files that carry the mutant rule today: `.claude/agents/heraklios-{reviewer,konmari}.md`, `.codex/agents/heraklios-konmari.toml`, `/review`, `/auto`, `/konmari` and `REVIEW-POLICY.md` pass 4. The two implementer files and `.codex/agents/heraklios-reviewer.toml` (read-only) stay as they are, and AC9 also asserts that the Codex reviewer still says "Do not modify files".
- 2026-12-22T21:27Z eric@new-lenovo: "/auto 128 F2 a, F6 a, F13 a, F14 a" (review round 1):
  - **A1** (F2 a): a red run that names no failing test or file is `no result`, exit 1, never "killed". Changes B8.
  - **A2** (F6 a): the README paragraph and two lines in `CLAUDE.md`'s command list. Adds to B13.
  - **A3** (F13 a): on a branch without the `mutant` script, `Missing script` from `--status` means go on, and mutants run with the main checkout's script from the worktree. Changes B12 and B13.
  - **A4** (F14 a): a mutant run in progress is skipped or left for the next pass, never a stop. Changes B12.

## Sources that apply

Kit tooling:

| Source | What it settles |
| --- | --- |
| §50 spec B6 | "the coordinator re-runs in the worktree: `npm run verify` and `npm run check:intent`; … every mutant the review lists as **surviving**; every mutant the round's resolutions say a rework now **kills**. It compares the counts … Any mismatch stops the run" — this spec amends the first bullet only |
| `.claude/skills/auto/SKILL.md` step 6 | "For a mutant: back up the target file by copy, apply the one-line change, run the full suite, restore by copy (never `git checkout --`), and end with `git status --short` clean." |
| `.claude/skills/review/SKILL.md` §3 | "back up and restore files yourself (never `git checkout --`), end with `git status --short` clean" |
| `.claude/agents/heraklios-reviewer.md` | the `cp src/engine/foo.ts "$TMPDIR/foo.bak"` recipe; "assert the file actually changed (`git diff --quiet` returns non-zero) before running" |
| `REVIEW-POLICY.md` → pass 4 | "revert each, run the full suite, confirm something fails. Guard the harness (assert the file actually changed). Report killed/survived per line." |
| `.claude/skills/drain/SKILL.md` item 4 | "Heavy steps one at a time … `npm run verify` and mutant re-checks" |
| `.claude/skills/konmari/SKILL.md` §3 | its own `npm run verify` and re-applied killed mutants (verify kept, Q5) |
| `package.json` `verify` | `"npm run build && npm run lint && npm test"`; lint `--max-warnings 17` |
| `scripts/deliver-lib.mjs` `warningCount` | reads verify's output (`✖ N problems (E errors, W warnings)`, or the `> eslint . --max-warnings` echo line for 0); `update-branch-io.mjs` and `main-sync.mjs` `runVerify` capture the same output |
| `scripts/sessions.mjs` `dirtyCount`, `scripts/session-lib.mjs` header | the `dirty` column |
| `scripts/stops-lib.mjs` `RED` | stop reasons cleared by the maintainer's word |

## Behaviour

**Part A: the verify record**

- **B1** *(Q1)* `npm run verify` runs `node scripts/verify-run.mjs`. It runs `npm run build`, `npm run lint` and `npm test` in that order and stops at the first red, as `&&` does. Its output passes through unchanged (the npm echo lines included), and its exit code is the failing step's. Afterwards it appends one JSON line to `<git-dir>/heraklios/verify-runs.jsonl` (`git rev-parse --git-dir`, so per worktree; never committed, never pushed; the last 20 lines are kept). Each line holds: `head`, `tree`, `clean` (empty `git status --porcelain --untracked-files=all`, taken before and after the run, both required), `dirtyHash` (sha256 of `git diff HEAD --binary` plus the untracked list), each step's exit code, `files`, `tests`, `warnings` (any can be `unreadable`), `node` (`process.version`), `modules` (sha256 of `node_modules/.package-lock.json`, or null), start and end time.
- **B2** While a mutant record exists (B7), `npm run verify` refuses before running anything. It exits 1, names the file and the restore command, and writes no record.
- **B3** *(Q2)* `npm run verify:covered -- --commit <hash>` (run in the worktree) prints one line and exits 0 for `covered: <head7> tree <tree7>, green, <F> files, <T> tests, <W> warnings, <time>`. Otherwise it exits 3 for `not covered: <every failing reason>`. It answers covered only if all of these hold:
  1. the latest record on the current HEAD is green, with all three counts readable;
  2. that record's `head` equals the current HEAD and `--commit` (a commit or merge since then fails this);
  3. the worktree was clean at that run and is clean now;
  4. no mutant record exists;
  5. `modules` and `node` are unchanged.

  A `package-lock.json` change is a tree change, so rule 2 covers it. The command never runs the suite.
- **B4** *(Q2)* `/auto` step 6: the coordinator runs `npm run verify:covered -- --commit <the reviewed commit>` first. On `covered` it does not run `npm run verify`. On `not covered` it runs verify as today. Unchanged: `check:intent` and e2e (when the paths call for them), every surviving mutant, every mutant a rework claims to kill, and the comparison of files, tests, warnings, e2e and mutant results with the reviewer's and implementer's quotes. With a skip, the record's counts are the ones compared. Any mismatch still stops with `re-check mismatch`.
- **B5** *(Q3, Q5)* The reviewer, the implementer, the KonMari agent, the KonMari check (`/konmari` §3, §6), `update-branch` and `deliver` always run verify. Their runs write records; only `/auto` step 6 reads one for a skip.
- **B6** *(Q4)* On a skip, "Verified myself" has `- **Coordinator, record** — npm run verify not re-run: <verify:covered's line>`. On a re-run, the line is **Coordinator, re-run** as today. No header field. `sampled:` and `sdlc:scan` are unaffected.

**Part B: interruption-safe mutants**

- **B7** *(Q6)* `npm run mutant -- --file <path> --find <text> --replace <text> [--name <M-id>]` (one at a time per worktree; the record is the lock).
  - It refuses (exit 1, nothing changed) when a record exists, the file is untracked or modified, `find` occurs anything but exactly once, `find` or `replace` holds a line break, or `replace` equals `find`.
  - It writes the backup (`<git-dir>/heraklios/mutant.bak`) and then the record (`mutant.json`: file, name, find, replace, `origHash`, `mutantHash`, pid, `whoami`, start time, `phase: applied`) **before** it writes the mutant. Then it checks that the file's hash changed.
  - It runs `npm test` and restores by copy from the backup. It checks that the file hashes to `origHash` and that `git status --porcelain -- <file>` is empty, then deletes the record and the backup.
  - Bytes outside the replaced text, CRLF line endings and a BOM are kept.
- **B8** The result is one line: `<name>: killed by <test> [+N more] (<F> failed)` (exit 0), `<name>: survived, <files> files, <tests> tests` (exit 3), or a load or compile failure named as the failing file (killed). A red run that names no failing test or file is no result: `<name>: no result, the suite named no failing test` (exit 1) *(A1)*. If the restore fails, the record stays and the exit code is 4. On SIGINT, SIGTERM, SIGHUP or SIGBREAK the command restores before it exits.
- **B9** *(Q7)* `npm run mutant -- --status` prints `no mutant` or the record (file, name, age, whether its pid is alive). `npm run mutant -- --restore` works by hashes:
  - if the backup does not hash to `origHash`, it refuses;
  - if the recorded pid is alive on this computer, it refuses;
  - if the file hashes to `mutantHash`, or the phase is `restoring`, it restores and checks;
  - if the file hashes to `origHash`, it only clears the record;
  - for anything else (edited since), it refuses: it prints both hashes and the diff against the backup and changes nothing.
- **B10** `npm run sessions` shows `mutant` in the `dirty` column of a worktree with a record, plus a line under the table: `§<id>: mutant <name> in <file> since <time>; npm run mutant -- --restore in <path>`. `--json` gains `mutant: {file, name, since} | null`.
- **B11** `npm run deliver -- <id>` (and `--dry-run`, as `WOULD STOP`) stops at `start`, before it writes anything, while the intent's worktree or the main checkout has a mutant record. It names the file and the restore command.
- **B12** *(Q7)* `/auto` step 1 (every start or resume), `/drain`'s start, `/konmari` before its check, and `/auto` 5.4 before the second reading run `npm run mutant -- --status` in the worktree.
  - A record that B9 can restore is restored, the report says `§<id> mutant <name> restored`, and the interrupted step is redone as the resume table says.
  - Otherwise the run stops with `auto_stopped: mutant left in worktree`, a new `RED` reason cleared by the maintainer's word.
  - A mutant run still in progress is not a leftover *(A4)*: a worktree that a session or one of the coordinator's own agents is using is skipped, and while the record's process is alive nothing is written and that intent waits for the next pass. The stop is for a restore that is refused for another reason, or that fails.
  - On a branch cut before §128 there is no `mutant` script, so there can be no record: go on *(A3)*.
- **B13** The mutant recipe in prose is replaced by `npm run mutant`, with "never `git checkout --`" and "end with `git status --short` clean" kept. This applies to the reviewer, implementer and KonMari agents (Claude and Codex), `/review` §3, `/auto` steps 6 and 10, `/konmari` §3 and Safety, and `REVIEW-POLICY.md` pass 4. `/drain` item 4 lists `npm run mutant` as a heavy step and `verify:covered` as not heavy. `docs/runbook.md` §4 gains "A mutant left by an interrupted run" (status, restore, what a refusal means). On a branch cut before §128, mutants run through the main checkout's script, started in the worktree: `node <main checkout>/scripts/mutant.mjs …` *(A3)*. `README.md` has a short paragraph on the record, the skip and the mutant command, and `CLAUDE.md`'s command list names `npm run verify:covered` and `npm run mutant` *(A2)*.

## Interpretations

- "The full suite" for a mutant is `npm test` (vitest), as the reviewer brief's "run the FULL suite" is practised. A mutant that only tsc or lint would catch is reported as surviving the suite. An e2e mutant stays by hand (out of scope).
- "Covers exactly the tree under review" means the same HEAD commit and a clean worktree at both times, not only an equal tree. The intent lists a commit after the run as forcing verify, and an empty or reverting commit is treated the same way.
- `files` and `tests` are the parenthesised totals of vitest's `Test Files` and `Tests` lines. `warnings` comes from `warningCount` (imported from `deliver-lib.mjs`, not copied).
- The `node_modules` marker is npm's hidden lockfile, rewritten by every install. A missing marker at either time means not covered.

## Acceptance criteria

- **AC1 (B1, B3)** — `scripts/verify-record-lib.test.mjs`: counts are parsed from fixture outputs (green, red, skipped tests, no lint summary → 0, garbled → `unreadable`). `coveredVerdict` returns covered for the one good case and each named reason for: a new commit, an empty commit, a merge, a dirty tracked file, an untracked file, a red latest run, a red run later on the same HEAD, no record, `unreadable` counts, a lock change, a `modules` change, a `node` change, a mutant record, and `--commit` ≠ HEAD.
- **AC2 (B1, B2)** — `scripts/verify-run.test.mjs` (sandbox repo via `test-support/sandbox-git.mjs`, a step seam `HERAKLIOS_VERIFY_STEPS`): a green run appends a record with `head`, `tree`, `clean` and counts; a red second step skips the third and passes its exit code through; the output read by `warningCount` is unchanged; a mutant record makes it refuse with no record; the file keeps 20 lines. Also asserts that the real `package.json` steps are exactly build, lint, test.
- **AC3 (B3)** — `scripts/verify-covered.test.mjs`: the CLI in a sandbox prints `covered: …` with exit 0, and `not covered: …` with exit 3 after a commit, a merge and a dirtied file.
- **AC4 (B7, B9)** — `scripts/mutant-lib.test.mjs`: the replacement keeps CRLF and BOM, and all other bytes are identical. 0 or 2 occurrences, a line break, and `replace == find` are refused. The restore table maps every combination of hashes, phase and live pid to restore, clear or refuse. The vitest fixtures parse to killed by `<file> > <test>`, survived, and load-error killed.
- **AC5 (B7, B8, B9)** — `scripts/mutant.test.mjs` (sandbox repo, suite seam `HERAKLIOS_MUTANT_SUITE`):
  - a killed run and a survived run each leave the file byte-identical, no record and `git status` clean;
  - a second apply while a record exists is refused;
  - **interruption:** the CLI is spawned with a suite that blocks, then hard-killed (`child.kill()`). Afterwards the record and backup are in the git dir and the file holds the mutant; `--restore` brings it back to `origHash`;
  - with the file edited after the kill, `--restore` refuses and changes nothing;
  - the signal handler, called directly, restores.
- **AC6 (B10)** — `scripts/session-lib.test.mjs` and `scripts/sessions.test.mjs`: a row with a mutant shows `mutant` in `dirty` and the restore line; `--json` has `mutant`.
- **AC7 (B11)** — `scripts/deliver.test.mjs`: a mutant record in the worktree stops at `start`, naming the file, with main untouched; the dry run reports `WOULD STOP`.
- **AC8 (B12)** — `scripts/stops-lib.test.mjs`: `mutant left in worktree` is a `RED` reason.
- **AC9 (B4, B6, B13)** — `scripts/mutant-rules-docs.test.mjs` (a doc test on the real files, like `push-rules-docs.test.mjs`):
  - every file in B13 names `npm run mutant`; none holds the `$TMPDIR`/`.bak` copy recipe;
  - each still says never `git checkout --`;
  - `/auto` step 6 names `verify:covered` and **Coordinator, record**;
  - `/drain` lists `npm run mutant` as heavy.
- **AC10** — `npm run verify` green with lint warnings ≤ the cap; `npm run check:intent` PASS.

## Non-functional

Kit tooling:

- **Git safety:** the new scripts write only under `<git-dir>/heraklios/` and the one mutated file. They never commit, push, `checkout --`, `stash` or `reset`. Tests run in a temp sandbox (`sandbox-git.mjs` refuses the real repo). `spawn --remove` already refuses a dirty worktree (no `--force`).
- **Records others read:**
  - new: `verify-runs.jsonl`, `mutant.json`, `mutant.bak`, the `verify:covered` and `mutant` output lines, the `mutant` field in sessions `--json` and the new stop reason;
  - unchanged: `review.md` header, the `re-check mismatch` stop, deliver's verify-output readers.
- **Size and lint:** new `scripts/verify-record-lib.mjs`, `verify-record-io.mjs`, `verify-run.mjs`, `mutant-lib.mjs`, `mutant-io.mjs`, `mutant.mjs`, all under 500 lines with functions ≤ 80 lines and no new warnings (cap 17). `deliver.mjs` is 376 lines and gains about 10. `/auto` SKILL.md is 426 lines, and §116 adds more.
- **Same words in several files:** the mutant rule in `.claude/agents/heraklios-{reviewer,konmari}.md`, `.codex/agents/heraklios-{reviewer,konmari,implementer}.toml`, `/review`, `/auto` steps 6 and 10, `/konmari` and `REVIEW-POLICY.md` pass 4 changes together (pinned by AC9). `push-rules-docs.test.mjs` and `gate-forms-docs.test.mjs` must stay green.
- **Skill versions:** auto 0.3.2 → 0.4.0, review 0.4.0 → 0.4.1, konmari 0.1.2 → 0.1.3, drain 0.1.1 → 0.1.2 (or the next free version after §116 merges).

## Out of scope

- A skip for the reviewer, the KonMari check or `update-branch`.
- e2e mutants, and a record for `npm run e2e`.
- Running mutants in parallel.
- A cross-worktree mutant lock (`/drain`'s heavy-step rule covers it).
- Tamper-proof records.
- Measuring how often the coordinator's verify disagreed.

## Assumptions I made

- `update-branch` needs no change: it already skips a dirty worktree (`update-branch-lib.mjs` `dirty`), and a mutant on a tracked file is dirty.
- The reviewer in `/auto` runs in the intent's worktree. A reviewer in a scratch worktree writes its record there, so the coordinator finds none and runs verify (safe).
- Records live in `.git/heraklios/` (per worktree: `.git/worktrees/<name>/heraklios/`) and are lost when the worktree is removed, after delivery. `review.md`'s pasted line is the lasting evidence.
- Exit 3 for "survived" and "not covered" keeps 1 for refusals and errors.
- No `blocked_by`: §116 overlaps in text only. Whichever merges second puts B11's refusal in `deliver`'s shared `start` check (so §116's `deliver --auto` is covered) and takes the next free skill versions.
- Live check owed under rule 3, for commands only (no Claude session): (1) a real `npm run verify` writes readable counts and `verify:covered` answers `covered`; (2) a real `npm run mutant` on a real source file, killed mid-suite, shows in `npm run sessions` and `npm run deliver -- <id> --dry-run`, and `npm run mutant -- --restore` brings the file back with `git status` clean. Both are heavy steps.
