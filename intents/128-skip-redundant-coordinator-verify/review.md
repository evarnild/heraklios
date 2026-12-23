<!-- generated-by: heraklios/review@0.4.1 -->
# §128 review, round 3 — The coordinator's re-check skips a verify the reviewer's run already covers, and an interrupted mutant run leaves nothing behind

**What changed.** `npm run verify` writes a record of each run, `npm run verify:covered` says whether that record covers a commit (so `/auto` may skip its own verify), and `npm run mutant` applies, tests and restores a mutant so that an interrupted run is found and undone.

**Verdict.** escalate — no finding needs rework. The second reading objects to 7 of 39 hunks; the coordinator judged none of its points needs rework before the merge (F7 is the one to read).

**You.** Read `## Read before approving` and F7. The live check is owed before the merge: the coordinator runs it after the KonMari step, and you approve its result. If you want F7 to F10 fixed first, say "128 by hand".

verdict: escalate
tier: reviewed
reviewed-commit: 6741934d
round: 3
sampled: yes
run: auto
live-check: owed
diff-read: not-needed

## Findings

The nine findings that round 2 sent back (F1, F5, F6, F8 to F13) are closed in every file that carries the sentence; `## Passes` has the list. Only texts and one doc test changed since round 2, no script. I found no case in the new texts that loops, waits for ever, loses a stop or skips a verify that was needed. The six notes below are all LOW and none blocks.

**F1 · LOW** `.claude/skills/auto/SKILL.md:343-344` and `:356-359`, `.claude/skills/konmari/SKILL.md:66` and `:72-73` — two sentences pull in different directions when a mutant that must be killed gives `no result` twice.
- Blocks: no.
- "A second `no result` goes under Not checked" is right for a reviewer. In `/auto` step 6 the coordinator also compares each mutant with the reviewer's quote, and "any mismatch stops the run". In the KonMari check each one "must still be killed".
- It needs a mutant quoted as killed that then crashes the suite twice, for example on a machine short of memory.
- Strict reading: the run stops, or the tidy-up is dropped. Loose reading: the report lists it under Not checked, where you see it. Neither hides anything.
- A later wording: "for a mutant quoted as killed, a second `no result` is a mismatch".

Worth a look (no change needed).

**F2 · LOW** `docs/runbook.md:311-313` — "the record stays, in phase `restoring`, and the next `--restore` copies the backup over whatever the file holds" is not true when the restore failed because the backup is missing or damaged.
- Blocks: no.
- I ran it with the backup deleted: exit 4, the record stays in phase `applied`, and the next `--restore` is refused and changes nothing. The bullet just above covers that refusal.
- The advice, to save any edit first, is right in both cases.

Worth a look (no change needed).

**F3 · LOW** `.claude/skills/konmari/SKILL.md:35-36` — "a run in progress is waited for" differs a little from `/auto` step 1, which it points to: "leave this intent for the next pass (outside a `/drain`, end the run and say so)".
- Blocks: no.
- Both are safe: nothing is written and nothing is stopped. With a reused process id, "waited for" has no end by itself, but `/auto` step 1, `/drain` and the runbook each give a way out.

Worth a look (no change needed).

**F4 · LOW** the mutant recipe in all seven files — none says that a run takes longer than two minutes.
- Blocks: no.
- My full verify took 163 seconds in its tests, with 6 workers. If the agent's command tool ends a call after two minutes, the mutant is left behind or runs on unattended. I did not see this happen.
- The new texts find and undo both cases, so the cost is time. "Allow 10 minutes for the command" in the recipe would prevent it.

Worth a look (no change needed).

**F5 · LOW** `scripts/mutant-rules-docs.test.mjs` — four sentences from the earlier rounds can be turned round without a red test.
- Blocks: no.
- The one that matters is C1, `.claude/skills/auto/SKILL.md:137`: "(none given: write the earlier reason back and stop)" can become "go on". That sentence keeps a `decision needed` stop alive. The text itself is right. The others are C2, C3 and C4 in `## Mutants`.
- Every sentence that this rework added is pinned.

Worth a look (no change needed).

**F6 · LOW** `.claude/skills/review/SKILL.md` section 1 — the reviewer runs `npm run verify` before section 3 looks for a left mutant.
- Blocks: no.
- If the implementer left one, verify refuses, and section 1 calls a red verify an immediate `rework`. The refusal names the mutant, the file and the restore command, and the reviewer's definition has a paragraph on `--restore`, so I expect a reviewer to restore it and go on.
- B12 lists where the look is required, and this place is not on the list.

Worth a look (no change needed).

**Carried over from round 2, unchanged, no action asked:**
- its F2 (someone else's edit during a run is overwritten);
- its F3 (two runs started at the same moment);
- its F4 (the record deleted by hand during a run);
- its F7 (a few right lines without a test).

The scripts are identical to round 2's, so those descriptions still hold. They are in `review-history.md`.

F7 to F10 come from the second reading. It also raised F1 and F3 on its own.

**F7 · MEDIUM** `.claude/skills/auto/SKILL.md:258-260`, `:105-109` and `:137` — a question that waits for you can go to the implementer instead (second reading).
- Blocks: no.
- It needs three things at once: the round's `review.md` is written and holds a "Needs decision:" finding; the look for a left mutant just after it finds one; and that mutant cannot be restored.
- The run then stops with `mutant left in worktree` and no `was:`, because the decision stop was not written yet. After your answer about the file, the rule for an empty `auto_stopped` relaunches the implementer with the findings, the open question among them.
- `main` has the same gap when a session closes at that moment. This change adds a second way into it.
- Why it does not block: it is rare, the finding still says "Needs decision:" in the report and in the implementer's brief, and a new review follows. A later fix: record the stop the report leads to, for example `was: decision needed`.

Worth a look (no change needed).

**F8 · LOW** `.claude/skills/auto/SKILL.md:101-104` — an edit of yours can be overwritten after a failed restore (second reading).
- Blocks: no.
- After a failed restore the record says `restoring`, and `--restore` then copies the backup whatever the file holds (B9). If you edit the file by hand and leave the record, the next `/auto` or `/drain` restores over your edit. The runbook warns you; the skills do not look at the phase.
- Until it is changed: after a failed restore, save your edit elsewhere first.

Worth a look (no change needed).

**F9 · LOW** `docs/runbook.md:276-313` — `tasklist` shows only the program's name, so another `node.exe` looks like the mutant run (second reading).
- Blocks: no.
- `--status` prints how old the run is. One much older than ten minutes is not in progress. The runbook does not say so.

Worth a look (no change needed).

**F10 · LOW** `.claude/agents/heraklios-reviewer.md:41-64`, `.claude/skills/review/SKILL.md:74-93`, `REVIEW-POLICY.md:334-353` — no advice for a line that occurs twice or a mutant of two lines (second reading).
- Blocks: no.
- The command refuses such a mutant, as B7 decided. A reviewer can change a line next to it, or list it under Not checked. No text says so.

Worth a look (no change needed).

## The change

- `scripts/verify-run.mjs`, `package.json` `verify` — verify runs the same three steps, passes their output through, and appends one record per run under the worktree's git dir. It refuses while a mutant is left. (B1, B2)
- `scripts/verify-record-lib.mjs`, `scripts/verify-record-io.mjs` — read the counts from the output, collect the git facts, and decide `covered` or `not covered` with every reason. (B1, B3)
- `scripts/verify-covered.mjs`, `package.json` `verify:covered` — the command that prints that one line. Exit 0 or 3. (B3)
- `scripts/mutant-lib.mjs`, `scripts/mutant-io.mjs`, `scripts/mutant.mjs`, `package.json` `mutant` — apply one mutant with a backup and a record written first, print the text applied, run the suite, restore by copy, check. A red run that names no test is `no result`, exit 1. Also `--status` and `--restore`. (B7, B8, B9, A1)
- `scripts/session-lib.mjs`, `scripts/sessions.mjs` — show a left mutant in the `dirty` column, in a line under the table and in `--json`. (B10)
- `scripts/deliver.mjs` — stops at `start`, before its first write, while a mutant is left in the worktree or the main checkout. (B11)
- `scripts/stops-lib.mjs` — the new red stop `mutant left in worktree`. (B12)
- `.claude/skills/{auto,review,konmari,drain}/SKILL.md`, `.claude/agents/heraklios-{reviewer,konmari}.md`, `.codex/agents/heraklios-konmari.toml`, `REVIEW-POLICY.md` — the new rules, and the command in place of the hand-written copy recipe. (B4, B5, B6, B12, B13, A3, A4, plan G1 a)
- `README.md`, `CLAUDE.md`, `sdlc.md`, `docs/runbook.md` — what the commands do, when they refuse, and how to restore. (B13, A2)
- The test files and `scripts/test-support/tool-output.mjs` — AC1 to AC9 and the reworks' tests. `scripts/templates-docs.test.mjs` follows the `/review` version number.
- `intents/128-…/` — the recorded decisions in `spec.md`, the implementer's Progress entries, the earlier review rounds, and the coordinator's run fields.

**Since round 2** (commit 9070fef7, ten files outside `intents/`):
- The recipe asks to compare the `applied` line for every result, to use single quotes, and to repeat a `no result` only once.
- `/auto` step 6 and the KonMari check look for a left mutant before they verify.
- On an old branch the look is made with the main checkout's script.
- An answer about a mutant no longer counts as "I have read the diff".
- `/drain` does not repeat its passes for a run in progress, and names it at the end.
- The reviewer, `/review` and the policy have the by-hand route for e2e-only mutants.
- The runbook describes a restore that failed.

The update from `main` (cceaa912) is a clean merge: its tree is exactly what `git merge-tree` gives, and it brought only `intents/` files.

Every file is tied to a B item, an amendment or a plan step. No unplanned scope.

## Read before approving

All 34 hunks on Reviewed paths are here, as `git diff -U0 main...HEAD` has them. That is more than ten, but each is a few lines of text and all are quoted, so no diff read is needed. **NEW** marks a hunk that is new or changed since b4cc9869: 3, 7, 10, 11, 14, 15, 20, 22, 24, 25, 26, 31, 33 and 34. The other 20 are identical to round 2, where the second reading agreed with them, except hunk 19 (its objection, round 2's F5, is met by hunks 20 and 22).

The paragraph "In Git Bash keep …" is the same in seven files on purpose; `scripts/mutant-rules-docs.test.mjs` checks it word for word.

**1.** `.claude/agents/heraklios-konmari.md:55`
```diff
@@ -55 +55 @@ commit, and blocks any other commit after the review.
-`<!-- generated-by: heraklios/konmari@0.1.2 -->`, then:
+`<!-- generated-by: heraklios/konmari@0.1.3 -->`, then:
```
The stamp follows the skill's version; a test compares the two.
Second reading: agrees.

**2.** `.claude/agents/heraklios-konmari.md:88-90`
```diff
@@ -88 +88,3 @@ same bullet form as `## Tidied`.
-- Restore any mutant you try by copy, never `git checkout --`, and finish with
+- Try a mutant only with `MSYS_NO_PATHCONV=1 npm run mutant -- --file <path>
+  --find <text> --replace <text>` (it restores by copy; never `git checkout
+  --`), never write under `.git/heraklios/`, and finish with
```
The KonMari agent uses the tested command and may not write the records by hand; the safety words stay (B13, AC9).
Second reading: agrees.

**3. NEW** `.claude/agents/heraklios-konmari.md:92-105`
```diff
@@ -89,0 +92,14 @@ same bullet form as `## Tidied`.
+  In Git Bash keep `MSYS_NO_PATHCONV=1` in front: without it a `--find` or
+  `--replace` that starts with `/` can be changed on the way in. In PowerShell
+  leave it out. `no result` (exit 1) means a red run that named no failing
+  test, for example a crashed worker: run it again once; a second `no result`
+  goes under Not checked. For every result, compare the `applied` line with
+  the mutant you meant: a shell can change the text, so quote `--find` and
+  `--replace` with single quotes. A mutant that does not parse proves nothing:
+  fix the text and run it again. On a branch cut before §128 there is no
+  `mutant` script: run `MSYS_NO_PATHCONV=1 node <main
+  checkout>/scripts/mutant.mjs` with the same options from the worktree, the
+  main checkout written as `C:/…`.
+  A mutant that only an e2e scenario can catch stays by hand: copy the file to
+  your scratch folder first, apply the change, run the scenario, copy it back,
+  and check that `git status --short` is clean.
```
Closes round 2's F1 and F6 here: a text changed by the shell is noticed for every result, and a mutant that always crashes is tried twice, not for ever. Both sentences are pinned.
Second reading: agrees.

**4.** `.claude/agents/heraklios-reviewer.md:29-31`
```diff
@@ -29,3 +29,3 @@ Either way you are **read-only**: no `checkout` of files, `reset`, `stash`,
-`merge`, `commit`, or worktree creation/removal. If you mutate anything to
-probe (e.g. reverting a line to test a mutation), restore it immediately and
-end with `git status --short` clean — and say in your report that you did.
+`merge`, `commit`, or worktree creation/removal. A mutant is the one change
+you make to the code: it is restored right away, you end with `git status
+--short` clean, and you say in your report that you did.
```
The same rule as before, now naming the mutant as the only allowed change (B13).
Second reading: agrees.

**5.** `.claude/agents/heraklios-reviewer.md:33-34`
```diff
@@ -33,2 +33,2 @@ end with `git status --short` clean — and say in your report that you did.
-**How to restore, given `git checkout --` is forbidden to you.** Back the
-file up first and restore from the backup:
+**Mutants go through `npm run mutant`** (§128), in the worktree, one at a time,
+never `git checkout --`:
```
The command replaces the hand-made backup (B13).
Second reading: agrees.

**6.** `.claude/agents/heraklios-reviewer.md:37`
```diff
@@ -37,3 +37 @@ file up first and restore from the backup:
-cp src/engine/foo.ts "$TMPDIR/foo.bak"   # before mutating
-# … mutate, run the suite …
-cp "$TMPDIR/foo.bak" src/engine/foo.ts   # restore
+MSYS_NO_PATHCONV=1 npm run mutant -- --file src/engine/foo.ts --find 'a > b' --replace 'a >= b' --name M1
```
The example is a valid call, carries the prefix and uses single quotes, as hunk 7 now asks.
Second reading: agrees.

**7. NEW** `.claude/agents/heraklios-reviewer.md:41-64`
```diff
@@ -43,5 +41,24 @@ git status --short                        # must be empty
-This matters on Windows: `sed -i` rewrites line endings, so a mutated file
-stays "modified" even after the text is put back, and the obvious cleanup
-(`git checkout --`) is the banned command. It is also the safer habit in
-general — `git checkout -- <path>` restores to HEAD, which silently destroys
-any *uncommitted* work in that path.
+It takes only a tracked, unmodified file and a one-line `--find` that occurs
+exactly once; writes a backup and a record under the git dir before it touches
+the file; runs `npm test` (the FULL suite); restores by copy and checks the
+hash. It prints the text it applied and then one result line: `killed by
+<test>` (exit 0) or `survived` (exit 3); exit 1 is a refusal or no result and 4
+a failed restore, neither a result.
+In Git Bash keep `MSYS_NO_PATHCONV=1` in front: without it a `--find` or
+`--replace` that starts with `/` can be changed on the way in. In PowerShell
+leave it out. `no result` (exit 1) means a red run that named no failing test,
+for example a crashed worker: run it again once; a second `no result` goes
+under Not checked. For every result, compare the `applied` line with the
+mutant you meant: a shell can change the text, so quote `--find` and
+`--replace` with single quotes. A mutant that does not parse proves nothing:
+fix the text and run it again. On a branch cut before §128 there is no
+`mutant` script: run `MSYS_NO_PATHCONV=1 node <main
+checkout>/scripts/mutant.mjs` with the same options from the worktree, the
+main checkout written as `C:/…`.
+A mutant that only an e2e scenario can catch stays by hand: copy the file to
+your scratch folder first, apply the change, run the scenario, copy it back,
+and check that `git status --short` is clean.
+
+If a run was interrupted, `npm run mutant -- --status` shows the record and
+`npm run mutant -- --restore` brings the file back (`docs/runbook.md` §4). Never
+write under `.git/heraklios/` yourself.
```
Closes F1, F6 and F11 here. In a manual review too, a mutant that only e2e catches now has a way to be reported as killed, with the copy made first.
Second reading: objection: F10.

**8.** `.claude/agents/heraklios-reviewer.md:111-114`
```diff
@@ -94,4 +111,4 @@ Do not accept a reported "green" without seeing it happen yourself.
-   changed. For each: revert it, run the FULL suite, confirm something fails.
-   Guard your own harness — assert the file actually changed (`git diff
-   --quiet` returns non-zero) before running, or a patch that failed to apply
-   scores as a survivor (or worse, a false kill).
+   changed. For each: revert it with `npm run mutant` (above), which runs the
+   FULL suite, and confirm something fails. It checks that the file changed,
+   so a patch that failed to apply never scores as a survivor (or worse, a
+   false kill).
```
The tool makes this check (`mutant-io.mjs:101`), and a test proves it.
Second reading: agrees.

**9.** `.claude/skills/auto/SKILL.md:6`
```diff
@@ -6 +6 @@ metadata:
-  version: 0.3.2
+  version: 0.4.0
```
The version the spec asks for.
Second reading: agrees.

**10. NEW** `.claude/skills/auto/SKILL.md:87-110` (changed: the `Missing script` bullet)
```diff
@@ -86,0 +87,24 @@ this skill allows, in this conversation.
+**A mutant left behind comes first (§128 B12).** On every start or resume,
+when the worktree exists, run `npm run mutant -- --status` in it before any
+other step. A worktree that a session or one of your own agents is using is
+skipped: run nothing and write nothing there.
+
+- `no mutant`: go on.
+- `Missing script: "mutant"` means the branch predates §128: that is no stop.
+  Run `node <main checkout>/scripts/mutant.mjs --status` from the worktree
+  instead and handle its answer as these bullets say, with that script for
+  `--restore` too.
+- A record whose pid is `running` is a run in progress, not a leftover: do not
+  restore, write nothing, and leave this intent for the next pass (outside a
+  `/drain`, end the run and say so). The same when `--restore` refuses because
+  the process is still running. It is never a stop.
+- Any other record: run `npm run mutant -- --restore` there. When it restores
+  the file (or clears the record because the file is already the original), put
+  `§<id> mutant <name> restored` in the report and redo the interrupted step as
+  the table below says.
+- When `--restore` refuses for another reason, or fails (exit 4), **stop** with
+  `auto_stopped: mutant left in worktree` and give its output (both hashes and
+  the diff). When `auto_stopped` already holds another reason, keep it in the
+  text: write `mutant left in worktree, was: <earlier reason>` (an existing
+  `was:` is kept, never nested). Never restore it by hand yourself.
+
```
Closes F9: on an old branch the coordinator now really looks. The missing script itself is still no stop, as A3 decided. I tried it in a repository without the script: `Missing script`, then this script from another folder found the left mutant and restored it.
Second reading: objection: F8.

**11. NEW** `.claude/skills/auto/SKILL.md:137` (changed: the sentence on `was: escalate`)
```diff
@@ -112,0 +137 @@ the build step, then round 1.
+| mutant left in worktree | the maintainer says the file is settled (`docs/runbook.md` §4): run `npm run mutant -- --status` again. Once it says `no mutant`: with `was: <earlier reason>` in the text, go on by that reason's own row, which still needs its answer (none given: write the earlier reason back and stop); with none, resume by the rule for an empty `auto_stopped`, above. For `was: escalate`, write it back and stop unless the message says the maintainer read the diff. The stop itself starts **no new round** |
```
Closes F12: "the file is settled" can no longer pass as "I have read the diff". A `was: decision needed` still needs its own answer. Dropping the new sentence, or turning it round in two ways, fails a test.
Second reading: agrees.

**12.** `.claude/skills/auto/SKILL.md:258-260`
```diff
@@ -233 +258,3 @@ table marks "no new round" does not come through here):
-   commit. Commit it on the branch, then `npm run push-branch -- <id>`.
+   commit. Before you launch it, run `npm run mutant -- --status` in the
+   worktree (the reviewer may have been interrupted) and handle a record as
+   step 1 does. Commit it on the branch, then `npm run push-branch -- <id>`.
```
The second reader never reads code with a mutant in it (B12). It stays useful after hunk 14, because step 6 runs mutants of its own.
Second reading: objection: F7.

**13.** `.claude/skills/auto/SKILL.md:306-309`
```diff
@@ -279,2 +306,4 @@ reading of the report both cover the tidied code.
-  nothing had been tidied. The step's heavy commands run one at a time, and
-  the step 6 re-check applies to anything it commits before you act. After
+  nothing had been tidied. The step's heavy commands run one at a time. The
+  KonMari check always runs `npm run verify` itself and never uses
+  `verify:covered` (§128 B5); the rest of the step 6 re-check applies to
+  anything it commits before you act. After
```
Only step 6 may skip, as B5 says. A test pins the sentence.
Second reading: agrees.

**14. NEW** `.claude/skills/auto/SKILL.md:315-325`
```diff
@@ -286,3 +315,11 @@ reading of the report both cover the tidied code.
-Before writing each round's `review.md`, re-run in the worktree, yourself:
-
-- `npm run verify` and `npm run check:intent`;
+Before writing each round's `review.md`, do these in the worktree, yourself:
+
+- **`npm run mutant -- --status` first (§128 B12)**, in the worktree, and
+  handle the answer as step 1 does. A left mutant turns `npm run verify` red;
+- **then `npm run verify:covered -- --commit <the reviewed commit>` (§128
+  B4).** It reads the record `npm run verify` itself wrote and prints one line.
+  `covered: …` (exit 0): do **not** run `npm run verify`; that line's files,
+  tests and warnings are the counts you compare. `not covered: …` (exit 3),
+  or any error: run `npm run verify`. Only the command decides, never an
+  agent's text, and you never write or edit anything under `.git/heraklios/`;
+- `npm run check:intent`, always;
```
Closes F8: a mutant left by the reviewer is restored before anything can turn red because of it, on both tiers. After an exact restore the reviewer's record still covers the commit, so the skip still works. The skip still rests on the tool's answer only. A test pins the order.
Second reading: agrees.

**15. NEW** `.claude/skills/auto/SKILL.md:333-354`
```diff
@@ -296,3 +333,22 @@ Before writing each round's `review.md`, re-run in the worktree, yourself:
-For a mutant: back up the target file by copy, apply the one-line change, run
-the full suite, restore by copy (never `git checkout --`), and end with `git
-status --short` clean.
+Run each mutant with `MSYS_NO_PATHCONV=1 npm run mutant -- --file <path> --find
+<text> --replace <text> --name <M-id>`, one at a time: it records and backs up
+the file under the git dir, applies the one-line change, prints the text it
+applied, runs `npm test`, restores by copy (never `git checkout --`) and checks
+the hash. End with `git status --short` clean. Exit 0 is killed and 3 survived;
+1 (refused, or no result) and 4 (restore failed) are no result: read the
+message.
+In Git Bash keep `MSYS_NO_PATHCONV=1` in front: without it a `--find` or
+`--replace` that starts with `/` can be changed on the way in. In PowerShell
+leave it out. `no result` (exit 1) means a red run that named no failing test,
+for example a crashed worker: run it again once; a second `no result` goes
+under Not checked. For every result, compare the `applied` line with the
+mutant you meant: a shell can change the text, so quote `--find` and
+`--replace` with single quotes. A mutant that does not parse proves nothing:
+fix the text and run it again. On a branch cut before §128 there is no
+`mutant` script: run `MSYS_NO_PATHCONV=1 node <main
+checkout>/scripts/mutant.mjs` with the same options from the worktree, the
+main checkout written as `C:/…`.
+
+A mutant that only an e2e scenario can catch stays by hand: copy the file to
+your scratch folder first, apply the change, run the scenario, copy it back,
+and check that `git status --short` is clean.
```
The shared paragraph with the fixes for F1 and F6. The exit codes match the code. Finding F1 of this round is about the second `no result` in this step.
Second reading: objection: F1.

**16.** `.claude/skills/auto/SKILL.md:363-366`
```diff
@@ -307 +363,4 @@ Put the results in the report's "Verified myself" section, each line marked
-**Coordinator, re-run**, as `/review` does for the commands it re-runs.
+**Coordinator, re-run**, as `/review` does for the commands it re-runs. When
+verify was skipped, its line is instead `- **Coordinator, record** — npm run
+verify not re-run: <verify:covered's line>` (§128 B6). No header field changes,
+and `sampled:` is not affected.
```
Word for word B6, so a reader can see a skip and compare its hash with `reviewed-commit`.
Second reading: agrees.

**17.** `.claude/skills/auto/SKILL.md:472-475`
```diff
@@ -413,2 +472,4 @@ Put these in the brief of each agent you launch, and keep them yourself:
-- restore mutants by copy, never `git checkout --`, and finish with `git
-  status --short` clean;
+- run mutants only with `npm run mutant`, one at a time (it restores by copy;
+  in Git Bash put `MSYS_NO_PATHCONV=1` in front; an e2e-only mutant is run by
+  hand from a copy made first, as step 6 says), never `git checkout --`, never
+  write under `.git/heraklios/`, and finish with `git status --short` clean;
```
The same rule in every agent's brief, with the ban on writing the records (B13).
Second reading: agrees.

**18.** `.claude/skills/drain/SKILL.md:6`
```diff
@@ -6 +6 @@ metadata:
-  version: 0.1.1
+  version: 0.1.2
```
The version the spec asks for.
Second reading: agrees.

**19.** `.claude/skills/drain/SKILL.md:68-72`
```diff
@@ -67,0 +68,5 @@ before.
+4. In the worktree of each covered intent that has one, run `npm run mutant --
+   --status`. One that a session or one of your own agents is using is skipped.
+   Handle the answer as `/auto` step 1 does (§128): a run in progress is left
+   for the next pass with nothing written, never a stop; a leftover is restored;
+   only a restore refused for another reason, or failed, stops that intent.
```
`/drain` does not stop an intent whose reviewer is working (A4), and points to `/auto` for the details, so an old branch is covered as well.
Second reading: agrees.

**20. NEW** `.claude/skills/drain/SKILL.md:86-88`
```diff
@@ -81 +86,3 @@ before.
-   for the next pass; that is not a stop.
+   for the next pass; that is not a stop. An intent left for a mutant run in
+   progress (§128) does not count as able to move until something else has
+   finished.
```
Closes the first half of F5. Each finished agent gives such an intent one more look. With nothing else to do, "no intent can move" is true and the drain ends (section 4), so it neither repeats nor waits. A4 holds: nothing is written and nothing is stopped.
Second reading: agrees.

**21.** `.claude/skills/drain/SKILL.md:92-94`
```diff
@@ -85,2 +92,3 @@ before.
-4. **Heavy steps one at a time**, across all runs and agents: `npm run verify`
-   and mutant re-checks, `npm run e2e`, a live check, a trace or build a plan
+4. **Heavy steps one at a time**, across all runs and agents: `npm run verify`,
+   `npm run mutant` (each one runs the full suite; `npm run verify:covered` is
+   not heavy, it runs nothing), `npm run e2e`, a live check, a trace or build a plan
```
Right: a mutant is a full suite run, and `verify:covered` never starts one (B13, AC9).
Second reading: agrees.

**22. NEW** `.claude/skills/drain/SKILL.md:139-140`
```diff
@@ -131 +139,2 @@ maintainer, the stop, and the words that move it. `npm run sessions` shows the s
-list under "Waiting on you".
+list under "Waiting on you". Name each intent left for a mutant run in
+progress, with its process id, and point to `docs/runbook.md` §4.
```
Closes the second half of F5. The inbox cannot show this case, because nothing is written, so the closing report does. `--status` prints the process id, and the runbook says how to check it.
Second reading: agrees.

**23.** `.claude/skills/konmari/SKILL.md:6`
```diff
@@ -6 +6 @@ metadata:
-  version: 0.1.2
+  version: 0.1.3
```
The version the spec asks for; both KonMari agents stamp the same one.
Second reading: agrees.

**24. NEW** `.claude/skills/konmari/SKILL.md:34-39` (changed: the last sentence)
```diff
@@ -33,0 +34,6 @@ Read `intents/<id>-<slug>/metadata.yml` in the worktree. Stop and say why if:
+Then run `npm run mutant -- --status` in the worktree. A record is a mutant an
+interrupted run left (§128): handle it as `/auto` step 1 does before going on (a
+run in progress is waited for, never a stop). `Missing script: "mutant"` means
+the branch predates §128: look with the main checkout's script, as `/auto` step
+1 says.
+
```
F9 for the KonMari step: it says "look", no longer "go on" (B12, A3, A4). Finding F3 of this round is about "is waited for".
Second reading: objection: F3.

**25. NEW** `.claude/skills/konmari/SKILL.md:55-57`
```diff
@@ -49 +55,3 @@ with `run_in_background: true` and wait. The brief carries:
-In the worktree, one heavy command at a time:
+In the worktree, one heavy command at a time. First run `npm run mutant --
+--status` again and handle the answer as section 1 does: a left mutant makes
+`verify` refuse, and that is not a failed check.
```
Closes F10: a good tidy-up is not thrown away because the agent's own mutant run was killed. The command takes only an unmodified file, so the restore cannot lose an uncommitted tidy-up that was there before the run. B12 asks for the look "before its check", and this is that place.
Second reading: agrees.

**26. NEW** `.claude/skills/konmari/SKILL.md:64-79`
```diff
@@ -56,2 +64,16 @@ In the worktree, one heavy command at a time:
-   description (restore by copy, never `git checkout --`); each must still be
-   killed;
+   description with `MSYS_NO_PATHCONV=1 npm run mutant -- --file <path> --find
+   <text> --replace <text> --name <M-id>` (it restores by copy; never `git
+   checkout --`); each must still be killed. One recorded as killed by an e2e
+   scenario is re-run by hand against it instead, as `/auto` step 6 says (copy
+   the file first);
+   In Git Bash keep `MSYS_NO_PATHCONV=1` in front: without it a `--find` or
+   `--replace` that starts with `/` can be changed on the way in. In
+   PowerShell leave it out. `no result` (exit 1) means a red run that named no
+   failing test, for example a crashed worker: run it again once; a second `no
+   result` goes under Not checked. For every result, compare the `applied`
+   line with the mutant you meant: a shell can change the text, so quote
+   `--find` and `--replace` with single quotes. A mutant that does not parse
+   proves nothing: fix the text and run it again. On a branch cut before §128
+   there is no `mutant` script: run `MSYS_NO_PATHCONV=1 node <main
+   checkout>/scripts/mutant.mjs` with the same options from the worktree, the
+   main checkout written as `C:/…`.
```
The shared paragraph with the fixes for F1 and F6. The e2e route was already here and is unchanged. See finding F1 of this round for "must still be killed".
Second reading: objection: F1.

**27.** `.claude/skills/konmari/SKILL.md:137-141`
```diff
@@ -115,2 +137,5 @@ an agent on the owner's words in a comment); never touch a real `saves/`
-folder; never raise the lint warning cap; restore mutants by copy; finish with
-`git status --short` clean.
+folder; never raise the lint warning cap; run mutants only with `npm run
+mutant` (it restores by copy; never `git checkout --`), except one that only an
+e2e scenario catches, re-run by hand from a copy made first, as `/auto` step 6
+says; never write under `.git/heraklios/`; finish with `git status --short`
+clean.
```
The Safety section names the e2e exception, so it does not contradict `/auto`.
Second reading: agrees.

**28.** `.claude/skills/review/SKILL.md:6`
```diff
@@ -6 +6 @@ metadata:
-  version: 0.4.0
+  version: 0.4.1
```
The version the spec asks for.
Second reading: agrees.

**29.** `.claude/skills/review/SKILL.md:18`
```diff
@@ -18 +18 @@ be current.
-Stamp: `<!-- generated-by: heraklios/review@0.4.0 -->` as the first line of
+Stamp: `<!-- generated-by: heraklios/review@0.4.1 -->` as the first line of
```
The stamp follows the version; `templates-docs.test.mjs` checks both.
Second reading: agrees.

**30.** `.claude/skills/review/SKILL.md:42-44`
```diff
@@ -41,0 +42,3 @@ not trust a sub-agent's either: re-run the commands whose results you quote.
+(One exception, for the coordinator of an `/auto` run only: it re-runs `npm run
+verify` only when its record does not already cover the reviewed commit,
+`/auto` step 6, §128 B4. The reviewer always runs it.)
```
It limits the skip to the coordinator, as B5 and Q3 a say.
Second reading: agrees.

**31. NEW** `.claude/skills/review/SKILL.md:74-93`
```diff
@@ -71,2 +74,20 @@ expensive one and the one that has mattered most here: one mutation per
-changed behavioural line, full suite each time, back up and restore files
-yourself (never `git checkout --`), end with `git status --short` clean.
+changed behavioural line, full suite each time, run with
+`MSYS_NO_PATHCONV=1 npm run mutant -- --file <path> --find <text> --replace
+<text> --name <M-id>` (§128: it restores by copy; never `git checkout --`), one
+at a time, after `npm run mutant -- --status` says `no mutant` (on `Missing
+script`, ask the main checkout's script, below); end with `git status --short`
+clean.
+In Git Bash keep `MSYS_NO_PATHCONV=1` in front: without it a `--find` or
+`--replace` that starts with `/` can be changed on the way in. In PowerShell
+leave it out. `no result` (exit 1) means a red run that named no failing test,
+for example a crashed worker: run it again once; a second `no result` goes
+under Not checked. For every result, compare the `applied` line with the
+mutant you meant: a shell can change the text, so quote `--find` and
+`--replace` with single quotes. A mutant that does not parse proves nothing:
+fix the text and run it again. On a branch cut before §128 there is no
+`mutant` script: run `MSYS_NO_PATHCONV=1 node <main
+checkout>/scripts/mutant.mjs` with the same options from the worktree, the
+main checkout written as `C:/…`.
+A mutant that only an e2e scenario can catch stays by hand: copy the file to
+your scratch folder first, apply the change, run the scenario, copy it back,
+and check that `git status --short` is clean.
```
Closes F1, F6, F9 and F11 in `/review`: a manual review now has the same e2e route as `/auto`, and looks for a leftover on an old branch as well.
Second reading: agrees.

**32.** `.codex/agents/heraklios-konmari.toml:32`
```diff
@@ -32 +32 @@ trailers the prompt gives. Write intents/<id>-<slug>/konmari.md with the first
-line "<!-- generated-by: heraklios/konmari@0.1.2 -->", then "outcome: kept" or
+line "<!-- generated-by: heraklios/konmari@0.1.3 -->", then "outcome: kept" or
```
The same stamp as the Claude agent.
Second reading: agrees.

**33. NEW** `.codex/agents/heraklios-konmari.toml:45-63`
```diff
@@ -45,2 +45,19 @@ in metadata.yml; do not edit spec.md or plan.md; never touch a real saves/
-folder; restore mutants by copy, never git checkout --, and finish with git
-status --short clean; never kill a process you did not start.
+folder; try a mutant only with MSYS_NO_PATHCONV=1 npm run mutant -- --file
+<path> --find <text> --replace <text> (it restores by copy), never git checkout
+--, never write under .git/heraklios/, and finish with git status --short clean;
+never kill a process you did not start.
+
+In Git Bash keep MSYS_NO_PATHCONV=1 in front: without it a --find or
+--replace that starts with / can be changed on the way in. In PowerShell
+leave it out. no result (exit 1) means a red run that named no failing test,
+for example a crashed worker: run it again once; a second no result goes
+under Not checked. For every result, compare the applied line with the
+mutant you meant: a shell can change the text, so quote --find and
+--replace with single quotes. A mutant that does not parse proves nothing:
+fix the text and run it again. On a branch cut before §128 there is no
+mutant script: run MSYS_NO_PATHCONV=1 node <main
+checkout>/scripts/mutant.mjs with the same options from the worktree, the
+main checkout written as C:/….
+A mutant that only an e2e scenario can catch stays by hand: copy the file to
+your scratch folder first, apply the change, run the scenario, copy it back,
+and check that git status --short is clean.
```
The Codex KonMari agent says the same as the Claude one (B13, G1 a), with the fixes for F1 and F6.
Second reading: agrees.

**34. NEW** `REVIEW-POLICY.md:334-353`
```diff
@@ -334,4 +334,20 @@ Each pass reports `pass`, `findings`, or `not run` (with why).
-   diff, one per changed behavioural line; revert each, run the full suite,
-   confirm something fails. Guard the harness (assert the file actually
-   changed). Report killed/survived per line. Fixes must carry a test that
-   failed before the fix.
+   diff, one per changed behavioural line; run each with `MSYS_NO_PATHCONV=1
+   npm run mutant -- --file <path> --find <text> --replace <text>` (§128: it
+   runs the full suite, guards the harness by checking that the file changed,
+   and restores by copy; never `git checkout --`), confirm something fails, and
+   end with `git status --short` clean. Report killed/survived per line. Fixes
+   must carry a test that failed before the fix.
+   In Git Bash keep `MSYS_NO_PATHCONV=1` in front: without it a `--find` or
+   `--replace` that starts with `/` can be changed on the way in. In
+   PowerShell leave it out. `no result` (exit 1) means a red run that named no
+   failing test, for example a crashed worker: run it again once; a second `no
+   result` goes under Not checked. For every result, compare the `applied`
+   line with the mutant you meant: a shell can change the text, so quote
+   `--find` and `--replace` with single quotes. A mutant that does not parse
+   proves nothing: fix the text and run it again. On a branch cut before §128
+   there is no `mutant` script: run `MSYS_NO_PATHCONV=1 node <main
+   checkout>/scripts/mutant.mjs` with the same options from the worktree, the
+   main checkout written as `C:/…`.
+   A mutant that only an e2e scenario can catch stays by hand: copy the file
+   to your scratch folder first, apply the change, run the scenario, copy it
+   back, and check that `git status --short` is clean.
```
Pass 4 asks for the same work, done by the command, and now has the e2e route (F11). No tier, gate or merge rule changes.
Second reading: agrees.

**Not a Reviewed path, quoted because it closes round 2's F13:** `docs/runbook.md:300-313`, the lines changed since round 2 (`git diff b4cc9869 HEAD`)
```diff
-  (`tasklist /FI "PID eq <pid>"`); if it is another program, restore by hand as
-  below.
+  (`tasklist /FI "PID eq <pid>"`; in Git Bash `tasklist //FI "PID eq <pid>"`);
+  if it is another program, restore by hand as below.
@@ -308,6 +308,10 @@ A refusal changes nothing:
+A restore that fails (exit 4) is not a refusal: the record stays, in phase
+`restoring`, and the next `--restore` copies the backup over whatever the file
+holds, edits included. Save any edit elsewhere first.
+
```
I ran both `tasklist` forms in Git Bash: `/FI` fails there and `//FI` works. An edit made in phase `restoring` is overwritten, as the text warns. Finding F2 of this round names the one case the sentence does not fit.
Second reading: objection: F9.

The second reading was done by a fresh reviewer who had not seen this report. It read 39 hunks: these 34, the runbook lines above, and 4 in `CLAUDE.md`, `package.json` and `sdlc.md`. 32 agree and 7 have an objection. It found no text that skips a needed verify, undoes a run still going, or makes `/drain` loop.

## Live check

- owed: rule 3. Not-checked items 1 and 2 are runtime behaviour of the final code. In this round I ran steps 1 and 2 on 6741934d, and each did what is written; round 2's reviewer ran steps 3 and 5 to 7 on identical scripts. That is evidence, not the gate.
- Steps 1 and 7 are heavy (about 3 minutes each), one at a time; allow 10 minutes for the command. `<worktree>` is `<worktrees>/128-skip-redundant-coordinator-verify`; `<main>` is the main checkout. Use Git Bash. No dev server is needed.
- Changed since round 2: only the quotes in steps 3 and 7 (single quotes, as the texts now ask). Both `--find` texts still occur exactly once in the file.
- steps:
  1. [agent] In `<worktree>`, with `git status --short` empty, run `npm run verify`, then `npm run verify:covered -- --commit $(git rev-parse HEAD)`. — you should see: verify exits 0; the second prints `covered: <hash> tree <tree>, green, <F> files, <T> tests, <W> warnings, <time>` with exit 0, and F, T and W equal verify's own output.
  2. [agent] Run `npm run verify:covered -- --commit HEAD~1`. — you should see: `not covered: --commit HEAD~1 is not HEAD …`, exit 3.
  3. [agent] Save a copy of `src/engine/dice.ts` outside the repository. From a script, start `node scripts/mutant.mjs --file src/engine/dice.ts --find 'rng() * 6' --replace 'rng() * 7' --name LIVE` in `<worktree>` and keep its pid. After about 12 seconds, list the ids of its child processes and their children, hard-kill the pid, then stop the listed ones by id (about a dozen stay). Run `npm run sessions -- --no-fetch`. — you should see: `mutant` in the `dirty` column of the §128 row, and under the table `§128: mutant LIVE in src/engine/dice.ts since …; npm run mutant -- --restore in <worktree>`.
  4. [agent] From `<main>`, run `node <worktree>/scripts/deliver.mjs 128 --dry-run`. Never leave out `--dry-run`. — you should see: `WOULD STOP start  mutant LIVE is left in src/engine/dice.ts …`, and nothing changed.
  5. [agent] In `<worktree>`, run `npm run verify`. — you should see: `verify refused: mutant LIVE is left in src/engine/dice.ts …`, exit 1, no step run.
  6. [agent] Run `npm run mutant -- --restore`, then `npm run mutant -- --status` and `git status --short`. — you should see: `mutant LIVE in src/engine/dice.ts restored`, `no mutant`, an empty status, and the file equal to the saved copy byte for byte.
  7. [agent] Run `MSYS_NO_PATHCONV=1 npm run -s mutant -- --file src/engine/dice.ts --find 'Every die in the game' --replace '// Every die in the game' --name ARG` (inside a comment, so no test can fail). — you should see two lines: `ARG: applied in src/engine/dice.ts: >>>// Every die in the game<<< in place of >>>Every die in the game<<<` with both slashes, then `ARG: survived, <F> files, <T> tests` with the counts of step 1; exit 3, and `git status --short` empty.

result: pass

Run by a fresh live checker on 2026-12-23 at 5e49e8b2, after the KonMari step. Page: https://claude.ai/artifact/9M6f6F14dLoKwmVxdRYWjG (private). Copy: [`live-check/result.md`](live-check/result.md).

- Step 1 [agent]: pass. `covered: 5e49e8b …, 182 files, 2943 tests, 17 warnings`, the counts of verify's own output.
- Step 2 [agent]: pass. Step 3 [agent]: pass. Step 4 [agent]: pass; nothing changed. Step 5 [agent]: pass. Step 6 [agent]: pass; the file is back byte for byte. Step 7 [agent]: pass.
- **Coordinator, re-run:** steps 2 to 7 with the checker's scripts, into another folder: the same results.
- Seen besides: the hard kill of step 3 leaves folders of the interrupted tests in the temp folder.

## Not checked

1. The live-check steps on the code after the KonMari step, which may still change it.
2. `deliver`'s refusal on the real repository in this round. I was told not to run `deliver`; round 1 saw it work, its code has not changed since, and its tests pass. Step 4 checks it.
3. An `/auto`, `/drain` or `/konmari` session that follows the new texts. I walked them by reading, and acted out the commands of three cases in a throwaway repository. I did not run a session.
4. Whether an agent's command tool really cuts a mutant run short after two minutes (finding F4).
5. The script mutants of round 2. The scripts are identical, so I did not repeat them.
6. A crash of a worker in the real, full suite. I used a stand-in suite that aborts.
7. A closed console window, a logoff and a sleeping machine during a mutant run. No test covers that the command installs its signal handlers (round 2's T1), only that the handler restores.
8. Another operating system, and PowerShell 7. I did not repeat round 2's PowerShell 5.1 comparison; the fix is a sentence.
9. What `verify:covered` cannot see, as in round 2: a change in a file git ignores, a hand edit inside `node_modules`, the age of the record, and the number of workers. A test that passes only sometimes counts as green, which the spec accepts.
10. Tampering. An agent with a shell can write a false record by hand. The spec accepts this, and the texts forbid it.
11. `npm run e2e` was not run: no path under `src/` or `e2e/` changed (I confirmed this).

## Earlier rounds

- r2: rework — F1, F5, F6, F8, F9, F10, F11, F12, F13 fixed; F2, F3, F4, F7 needed no change and stand as written
- r1: rework — F1, F3, F4, F5, F12, F15, F16, F17 fixed; F2 decided a, F6 decided a, F13 decided a, F14 decided a (the maintainer); F7 to F11 needed no change and stand as written

---
Evidence: what the verdict rests on.

## Passes

| # | Pass | Result |
| --- | --- | --- |
| 1 | Intent and plan match | pass — the rework touches texts and one doc test only, and stays inside B12, B13 and A1 to A4 |
| 2 | Type check | FAIL only because the live check is owed; that is the maintainer's to clear, not rework |
| 3 | Rulebook fidelity | not run — tooling, no rulebook rule |
| 4 | Tests prove the rule | findings (1: F5); script part carried over from round 2 |
| 5 | Engine/presentation boundary and conventions | pass — no path under `src/` |
| 6 | Numbers in prose | pass — the eight test counts in the new Progress entry are right |
| 7 | Documentation | findings (F1 to F4, F6 to F10) |
| 8 | Guardrails and hygiene | pass — 17 warnings, cap 17, not raised; no new dependency |
| 9 | Repository-specific footguns | pass — carried over, scripts identical |
| 10 | Architecture | pass — carried over, scripts identical; no `konmari.md` yet |

Tier: Reviewed. The path table sets it (`REVIEW-POLICY.md`, `.claude/agents/**`, `.codex/agents/**`, `.claude/skills/**`), and `review_tier: reviewed` says the same.

Do the tests prove the rules? For the scripts, yes, as round 2 found. For the texts, a doc test can only prove that a sentence is there. Every sentence this rework added is pinned word for word, two of them with their place, so dropping one or turning it round fails. No test proves that an agent follows them.

**Round 2's findings, one by one**
- F1: closed in all seven files (hunks 3, 7, 15, 26, 31, 33, 34).
- F5: closed in `/drain` (hunks 20, 22). A4 is unchanged.
- F6: closed in all seven files.
- F8: closed in `/auto` step 6 (hunk 14).
- F9: closed in `/auto` step 1, `/konmari` section 1 and `/review` section 3; `/drain` and `/konmari` section 3 point there. The runbook already said it.
- F10: closed in `/konmari` section 3 (hunk 25).
- F11: closed in the reviewer's definition, `/review` and the policy (hunks 7, 31, 34).
- F12: closed in the resume table (hunk 11).
- F13: closed in the runbook, apart from the rare case in this round's F2.

**The new texts, case by case**
- *The reviewer leaves a mutant before step 6.* It is restored first, and the reviewer's record then still covers the commit. If the restore is refused, the run stops with the right reason. The report was not written, so the resume repeats that round's review: time lost, nothing else.
- *An old branch with a left mutant.* It is found and restored with the main checkout's script. I acted this out.
- *A run in progress in a drain with nothing else to do.* The intent does not count, no agent runs, so the drain ends and names it. No loop and no endless wait.
- *A KonMari agent whose mutant run is killed.* It is restored before the check, and the tidy-up is kept. If the restore is refused, the run stops as B12 says. "A failed KonMari is never a stop" is not contradicted: the text says this is not a failed check.
- *`was: escalate`.* It is written back, unless the message says the diff was read. A bare `/auto <id>` or an Auto click stops again.
- *`was: decision needed`.* Its row still needs the answer; without one it is written back.
- *An e2e-only mutant in a manual review.* By hand, from a copy. An interruption there leaves no record, which the spec puts out of scope.
- *A mutant that always crashes.* Two runs, then Not checked. See F1 for a mutant that was quoted as killed.

**Contradictions.** I compared the new sentences with the scripts and with A1 to A4. The only differences I found are F1, F2 and F3.

## Type check

```
type-check: FAIL (intent 128, feature)
  error: A live check is owed and not recorded. Do the steps in intents/128-skip-redundant-coordinator-verify/review.md → ## Live check, then set live_checked: <stamp> in intents/128-skip-redundant-coordinator-verify/metadata.yml.
  note:  36 file(s), 2193 line(s) changed outside intents/.
  note:  updates from main: 3
```

Exit 1, for that one reason. `./node_modules/.bin/tsc --noEmit` exits 0.

## Mutants

36 text mutants, each a replacement that matched exactly once, or a moved sentence (F8b, F10b), run against `scripts/mutant-rules-docs.test.mjs`: 32 killed, 4 survived. All 32 on the rework's own sentences are killed. The survivors then ran against seven doc and stop test files (146 tests) and still survive. I did not run them over the full suite.

**Survived (all on sentences from earlier rounds):**

| Mutant | Result |
| --- | --- |
| C1 `.claude/skills/auto/SKILL.md:137` "(none given: write the earlier reason back and stop)" → "(none given: go on)" | survived — F5 |
| C2 `.claude/skills/konmari/SKILL.md:35-36` "is waited for, never a stop" → "is a stop" | survived — F5 |
| C3 `.claude/skills/auto/SKILL.md:259-260` drop "and handle a record as step 1 does" | survived — F5 |
| C4 `.claude/skills/auto/SKILL.md:110` "Never restore it by hand yourself." → "Restore it by hand yourself." | survived — F5 |

**Dropped sentences (13 of 13 killed by mutant-rules-docs):**

| Mutant | Result |
| --- | --- |
| D1 `/auto:317-318` the look before `verify:covered` | killed by /auto step 6 and the KonMari check look for a left mutant… |
| D2 `/auto:137` the `was: escalate` sentence | killed by a mutant answer is not "I have read the diff" |
| D3 `/drain:86-88`; D4 `/drain:139-140` | killed by /drain does not spin on a run in progress… |
| D5 `/konmari:55-57` the second look | killed by /auto step 6 and the KonMari check look… |
| D6 reviewer definition; D7 `/review`; D8 `REVIEW-POLICY.md`: the opening of the e2e paragraph | killed, each by its file's "keeps the by-hand route…" |
| D9 Codex KonMari: "a second no result…" | killed by its file's recipe test |
| D10 Claude KonMari: the single quotes | killed by its file's recipe test |
| D11 `docs/runbook.md:313` "Save any edit elsewhere first." | killed by the runbook covers a restore that failed… |
| D12 `/review:77-78`; D13 `/konmari:37-38` "look" → "go on" | killed by a missing script is no stop… |

**Meaning turned round (19 of 19 killed by mutant-rules-docs):**

| Mutant | Result |
| --- | --- |
| F8a "handle the answer as step 1 does" → "go on whatever it says"; F8b the look moved after `verify:covered` | killed by /auto step 6 and the KonMari check look… |
| F9a "no stop" → "a stop"; F9b "from the worktree" → "from the main checkout"; F9c "never run `--restore`" | killed by a missing script is no stop… |
| F10a "is not a failed check" → "is"; F10b the look moved after verify | killed by /auto step 6 and the KonMari check look… |
| F12a the message means the diff was read; F12b "unless the message says the file is settled" | killed by a mutant answer is not "I have read the diff" |
| F5a "does not count" → "counts"; F5b "until the next pass"; F5c no process id | killed by /drain does not spin… |
| F6a "run it again until it names one" (`/auto`); F6b a second `no result` "counts as killed" (policy) | killed by each file's recipe test |
| F1a "For every result" → "For a load error" (reviewer); F1b "single" → "double" quotes (`/konmari`) | killed by each file's recipe test |
| F11a no copy made first (reviewer) | killed by the reviewer's "keeps the by-hand route…" |
| F13a "edits included" → "except your edits"; F13b `//FI` → `/FI` | killed by the runbook covers a restore that failed… |

**For the coordinator:** round 2 listed no mutant that the rework had to kill by name. The equivalents are D1 to D5, F8b, F10b and F12b above. The surviving mutants of round 2 stand; their code is unchanged.

## Verified myself vs. taken on trust

**Verified myself**
- `npm run verify` in the worktree at 6741934d, 6 workers: exit 0, 182 files, 2943 tests (2941 passed, 2 skipped), 17 warnings, 0 errors, 173 seconds.
- `npm run verify:covered -- --commit <HEAD>`: `covered: 6741934 tree 8f8b4e3, green, 182 files, 2943 tests, 17 warnings, 2026-12-23T02:17:35Z`, exit 0. For `HEAD~1`: `not covered: --commit HEAD~1 is not HEAD 6741934`, exit 3. After the mutants the worktree is clean at the same commit.
- `npm run check:intent` and `tsc --noEmit`: as above.
- No script changed since b4cc9869: the only file under `scripts/` that differs is `mutant-rules-docs.test.mjs`, and `package.json` is the same. The merge cceaa912 has the tree that `git merge-tree` gives.
- 20 of the 34 Reviewed hunks are identical to round 2, compared by a script.
- The Progress counts, file by file: mutant-rules-docs 35, templates-docs 20, push-rules-docs 11, gate-forms-docs 6, update-rules-docs 32, claim-docs 8, stops-lib 34, review-layout 6.
- In a throwaway repository without the `mutant` script, with this branch's script started from there:
  - a run in progress: `--status` says `running`, `--restore` is refused;
  - the same run hard-killed: `not running`, `--restore` brings the file back, then `no mutant` and a clean status;
  - a suite that always aborts: `no result`, exit 1, twice, and the file is back each time;
  - phase `restoring` with an edit: `--restore` overwrites the edit, as the runbook warns;
  - the backup deleted during the run: exit 4, phase `applied`, then a refusal (F2).
- Both `tasklist` forms in Git Bash.
- Sampling, after one `git fetch`: the 57th approved auto change, every 3rd, so `sampled: yes`. A full read after the merge is due. Delivery counts again.
- I changed tracked files only for mutants and restored each by copy. At the end: `git status --short` empty, HEAD 6741934d, `no mutant`, only `verify-runs.jsonl` in the record folder. I committed, pushed and recorded nothing, and stopped only one process of my own, by its id.

**Taken on trust**
- The implementer's count of 35 dropped-sentence mutants. I ran 13 of that kind and 19 of another, over all nine text files.
- That the update from `main` had a green verify. My own run at the head covers the same tree plus one metadata line.
- Round 2's results for the scripts: its 91 mutants, the PowerShell comparison, the hard kill and Ctrl+C in the real worktree.

**Coordinator**
- **Coordinator, re-run:** `npm run verify`: exit 0, 182 test files, 2941 passed, 2 skipped, lint 17 warnings. The same as the reviewer's. The branch's own rule would allow skipping it; it was run because the rule is not merged yet.
- **Coordinator, re-run:** `npm run check:intent`: the same text, with the owed live check as its only error.
- **Coordinator, re-run:** C1 to C4 together over the full suite: 2941 passed, so all four still survive.
- **Coordinator, re-run:** D1 to D5, F5a, F8b, F9a, F10b and F12b, one at a time: all killed, by the same tests.
- **Coordinator:** round 2's surviving script mutants were re-run by the coordinator in round 2; the scripts are identical, so they were not repeated.
- **Coordinator:** F7 to F10 were checked by reading the texts and scripts; none was staged. Files restored from copies; the worktree is clean and `--status` says `no mutant`.

## KonMari check

The tidy-up is kept: 052d0543, 047ac7a0 and a0c7a842, all in `scripts/mutant-io.mjs`, `scripts/mutant.mjs` and `scripts/verify-record-io.mjs`. Record: `konmari.md`.

- **Coordinator, re-run:** `npm run verify` at a9ab0fa0: exit 0, 182 test files, 2941 passed, 2 skipped, lint 17 warnings. The same counts as the review.
- **Coordinator, re-run:** `npm run check:intent`: the owed live check is its only error.
- **Coordinator, re-run:** round 3's killed mutants are on texts the tidy-up did not touch. The 21 script mutants that rounds 1 and 2 recorded as killed on the three files were applied again, one at a time: all killed (I4, M1, M5, M8, M9, T3, T6, N8, N17 to N28, W21; N28 on its new wording). M15 still survives, as recorded.
- `npm run e2e`: no path calls for it. No baselined file changed.
- **Reviewer's read** of the KonMari commits only, by a fresh reviewer: keep. No behaviour change, within reach, the three dropped exports are used nowhere else, no test or guardrail touched. One nit: `konmari.md` says the root and folder were asked for "two or three times"; it was at most twice each.
