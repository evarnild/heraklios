<!-- generated-by: heraklios/review@0.4.1 -->
# Round 2 (history) — The coordinator's re-check skips a verify the reviewer's run already covers, and an interrupted mutant run leaves nothing behind

**What changed.** `npm run verify` writes a record of each run, `npm run verify:covered` says whether that record covers a commit (so `/auto` may skip its own verify), and `npm run mutant` applies, tests and restores a mutant so that an interrupted run is found and undone.

**Verdict.** rework — the first reader found nothing to rework; the second reading found gaps in the instructions. 9 findings need rework, 0 of them your decision.

**You.** Nothing now. The coordinator has them fixed and starts round 3, the last of this run.

- verdict: rework
- tier: reviewed
- reviewed-commit: b4cc9869
- round: 2
- sampled: no
- run: auto
- live-check: owed
- diff-read: not-needed

## Findings

All 12 findings of round 1 that needed rework are closed as decided. I found no way for `verify:covered` to say `covered` without a complete green run on that same clean commit in that same worktree. The second reading agrees with that. None of the findings blocks and no script is wrong: F1, F5, F6 and F8 to F13 are sentences to change in the skills, the agent definitions, the policy and the runbook. F1 to F7 are the first reader's; F8 to F13, and the changes asked for in F1, F5 and F6, come from the second reading.

**F1 · MEDIUM** `.claude/skills/auto/SKILL.md:339`, `.claude/skills/review/SKILL.md:80`, `.claude/skills/konmari/SKILL.md:68`, `.claude/agents/heraklios-{reviewer,konmari}.md`, `.codex/agents/heraklios-konmari.toml`, `REVIEW-POLICY.md:342` — in Windows PowerShell 5.1, double quotes inside `--replace` are dropped, and a mutant can then look killed when it is not.
- Blocks: no.
- What I ran, in a throwaway repository with real vitest: `--find 'log.push(s);' --replace 'log.push("x");'`.
  - Git Bash: `survived`, exit 3. This is right.
  - PowerShell 5.1 (the only version on this machine): `applied … >>>log.push(x);<<<`, then `killed by a.test.mjs > greets`, exit 0. This is false.
- The texts say only "In PowerShell leave it out", and ask for a comparison with the `applied` line only after a load error. Here the result is not a load error.
- Why it does not block: it needs PowerShell, and a `--replace` with a double quote where `--find` has none. A `--find` with a double quote matches nothing and is refused. The changed text is printed on the line just above the result.
- An empty `--replace ''` is also dropped there. That gives the usage message and exit 1, which is safe.
- The fix, when these texts are next touched: "compare the `applied` line with the mutant you meant, every time", in the seven files and in the pinned sentence.

Second reading: Git Bash has the same trap with double quotes around a `$`, and a changed text can also give a false `survived`.

Needs rework: in every text with the recipe, ask to compare the `applied` line with the mutant you meant for every result, and to quote with single quotes. Change the pinned sentence with it.

**F2 · LOW** `scripts/mutant-io.mjs:109-121` — an edit that someone else makes to the mutated file during a run is lost, and nothing says so.
- Blocks: no.
- I had the suite append a line to the file. The run ended with `killed`, exit 0, a clean status, and the line was gone.
- This follows B7 ("restores by copy from the backup"), and the old hand-made recipe did the same. It sits badly with B9, where `--restore` refuses a file "edited since".
- It needs someone to edit that one file in that worktree during the 2 to 5 minutes of a run.
- A small later change: if the file is neither the mutant nor the original at the end, keep a copy beside the backup and print its path. That adds to B7, so it would be your decision.

Worth a look (no change needed).

**F3 · LOW** `scripts/mutant-io.mjs:98-99` — two mutant runs started at the same moment can spoil the first one's backup.
- Blocks: no.
- I started two on different files. The second was refused, but it had already written its own backup over the first's. The first then ended with `restore failed: the backup does not hash to the recorded original`, and `--restore` refused.
- It is loud and nothing is lost: the mutant and record stay, `sessions`, `verify` and `deliver` report them, and the original is in git. The runbook covers this refusal.
- The rules allow one mutant at a time, and the two starts must be within a fraction of a second. A backup name that carries the process id would close it.

Worth a look (no change needed).

**F4 · LOW** `scripts/mutant-io.mjs:111` — if the record is deleted during a run, the mutant stays in the worktree and the command says `killed`, exit 0.
- Blocks: no.
- I reproduced it. Afterwards `--status` says `no mutant`, the file still holds the mutant and `mutant.bak` is still there.
- Only a person or agent deleting `mutant.json` by hand during a run causes it, and every text forbids writing there. `--restore` refuses while the process runs.
- `git status --short` shows the file, every text asks for that check, and `verify:covered` then says `not covered`.
- One extra check would close it: when the run's own record is gone, compare the file with the original and exit 4 if it differs.

Worth a look (no change needed).

**F5 · MEDIUM** `.claude/skills/auto/SKILL.md:99-102` — a leftover whose process id has been reused looks like a run in progress, and that intent then waits on every pass without a stop.
- Blocks: no.
- This follows A4 ("never a stop"). `npm run sessions` still shows `mutant` and its start time, and `docs/runbook.md` §4 says how to check the process. The inbox shows nothing. I read this; I did not produce it.

Second reading: in a drain it is worse. The intent still counts as able to move, so the passes repeat at once, or the drain ends and its last list does not name it. Nobody is told to check the process.

Needs rework: in `/drain`, an intent left this way does not count as able to move until something else has finished, and the closing report names it with its process id and points to the runbook. A4 (never a stop) stays.

**F6 · LOW** `.claude/skills/auto/SKILL.md:340-341` and the same sentence elsewhere — "`no result` … run it again" has no end for a mutant that always crashes the run.
- Blocks: no.
- A mutant that calls `process.abort()`, and one that only causes an unhandled rejection, both gave `no result`, exit 1. I expect the same answer each time. This is the safe direction (A1). A reviewer should list such a mutant as "no result", not repeat it for ever.

Needs rework: "run it again once; a second `no result` goes under Not checked", in every text with the recipe.

**F7 · LOW** `scripts/verify-covered.test.mjs`, `scripts/mutant.test.mjs`, `scripts/mutant-rules-docs.test.mjs` — a few lines are right but not pinned by a test.
- Blocks: no.
- **W17, W18** `scripts/verify-covered.mjs:28-29`: if the command compared the record's own Node version or `node_modules` marker with itself, no test would fail. The rule itself is tested in the library, and simply deleting either value would fail a test. I checked the real command by hand: both changes give `not covered`, exit 3.
- **N16** `scripts/mutant.mjs:72`: no test checks that the default suite is `npm test`. My full run shows that it is, and live-check step 7 checks it again.
- **X6, X7, X8, X9**: four sentences in the skills are not pinned. The main one is "The reviewer always runs it" in `/review`.

Worth a look (no change needed).

**F8 · MEDIUM** `.claude/skills/auto/SKILL.md:315-323` (step 6) — a mutant left by the reviewer becomes a false `red verify` stop (second reading).
- Blocks: no.
- The reviewer's mutant run is killed, but its report arrives. Step 6 comes first: `verify:covered` says `not covered`, so the coordinator runs `npm run verify`, and that refuses with exit 1 because of the mutant.
- No finding explains that red, so the run stops with `red verify` and waits for you. `npm run mutant -- --restore` would have cleared it. The look for a left mutant comes only later, before the second reading, and on the Attested tier it never comes.

Needs rework: make `npm run mutant -- --status` the first action of step 6, handled as step 1 does.

**F9 · MEDIUM** `.claude/skills/auto/SKILL.md:93-96` — on a branch from before §128, a left mutant is passed over (second reading).
- Blocks: no.
- The text says `Missing script` means "go on", and only mentions where such a mutant would show. It does not say to look.
- The old `verify` does not refuse there. A mutant that no test catches leaves it green, and a relaunched implementer can commit and push it with its own work. Only `npm run deliver` would see it.
- The update from `main` at a round start brings the script in, so it needs a round that is redone or an update that is skipped.

Needs rework: on `Missing script`, run the main checkout's script with `--status` from the worktree and handle its answer the same way. The missing script itself stays no stop (A3).

**F10 · MEDIUM** `.claude/skills/konmari/SKILL.md:34-38` — a good tidy-up can be thrown away because of a left mutant (second reading).
- Blocks: no.
- The look for a left mutant is in section 1, before the agent starts. If the agent's own mutant run is killed, section 3's `npm run verify` refuses, and section 6 then reverts the tidy-up. The revert can fail on the mutated file as well.
- B12 says "before its check", and the check is section 3.

Needs rework: look again at the start of section 3.

**F11 · MEDIUM** `.claude/agents/heraklios-reviewer.md:41-59`, `.claude/skills/review/SKILL.md:74-87`, `REVIEW-POLICY.md:334-348` — a mutant that only an e2e scenario catches is called survived (second reading).
- Blocks: no.
- `npm run mutant` runs the unit tests only. `/auto`, `/konmari` and both KonMari definitions keep a by-hand route for such mutants. These three do not, although `/konmari` expects a review that recorded one as killed by a scenario.
- In a run, the coordinator's own by-hand check then disagrees with the reviewer, and the run stops with `re-check mismatch`.

Needs rework: add the same by-hand paragraph to the three.

**F12 · MEDIUM** `.claude/skills/auto/SKILL.md:137` — your answer about a mutant can count as "I have read the diff" (second reading; the first reader saw the same for the Auto button).
- Blocks: no.
- With `mutant left in worktree, was: escalate, owner reads the diff`, your next `/auto <id>` means "the file is settled". The row then follows the `escalate` row, where `/auto <id>` means "I have read the diff", and the run goes on.

Needs rework: for `was: escalate`, write the earlier reason back and stop, unless your message says that you read the diff.

**F13 · LOW** `docs/runbook.md` section 4 — a restore that failed is not described, and an edit can be lost there (second reading).
- Blocks: no.
- After a failed restore (exit 4) the record says `restoring`. In that state `--restore` copies the backup over whatever the file holds, while the section promises that an edited file is refused. B9 decided that behaviour; only the text is wrong.

Needs rework: add the exit 4 case, and say to save any edit elsewhere before running `--restore` again. Write `tasklist //FI` for Git Bash if the single slash fails there.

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
- The test files and `scripts/test-support/tool-output.mjs` — AC1 to AC9 and the rework's tests. `scripts/templates-docs.test.mjs` follows the `/review` version number.
- `intents/128-…/` — the four recorded decisions in `spec.md`, the implementer's Progress entries, and the coordinator's run fields.

**Since round 1:** F1's test fix, `no result`, the `applied` line, tests for the guards F3 named, and the texts for F4 to F6 and F12 to F17. The only product code that changed is `mutant.mjs`, `mutant-lib.mjs` and one parameter in `mutant-io.mjs`. The update from `main` (269a0d0a) is a clean merge: its tree is exactly what `git merge-tree` gives.

Every file is tied to a B item, an amendment or a plan step. No unplanned scope.

## Read before approving

All 32 hunks on Reviewed paths are here, as `git diff -U0 main...HEAD` has them. That is more than ten, but each is a few lines of text and all are quoted, so no diff read is needed. The run's one HIGH finding (round 1's F12) was about these texts, and hunks 3, 6, 7, 16, 24, 30, 31 and 32 hold its fix. The other half of that fix is the `applied` line in `scripts/mutant.mjs:71`. One paragraph ("In Git Bash keep …") is the same in seven files on purpose; `scripts/mutant-rules-docs.test.mjs` checks it word for word.

**1.** `.claude/agents/heraklios-konmari.md:55`
```diff
@@ -55 +55 @@ commit, and blocks any other commit after the review.
-`<!-- generated-by: heraklios/konmari@0.1.2 -->`, then:
+`<!-- generated-by: heraklios/konmari@0.1.3 -->`, then:
```
The stamp follows the skill's version (round 1's F17); a test compares the two.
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

**3.** `.claude/agents/heraklios-konmari.md:92-103`
```diff
@@ -89,0 +92,12 @@ same bullet form as `## Tidied`.
+  In Git Bash keep `MSYS_NO_PATHCONV=1` in front: without it a `--find` or
+  `--replace` that starts with `/` can be changed on the way in. In PowerShell
+  leave it out. `no result` (exit 1) means a red run that named no failing
+  test, for example a crashed worker: run it again. For `killed by a load
+  error`, compare the `applied` line with the mutant you meant. A mutant that
+  does not parse proves nothing: fix the text and run it again. On a branch
+  cut before §128 there is no `mutant` script: run `MSYS_NO_PATHCONV=1 node
+  <main checkout>/scripts/mutant.mjs` with the same options from the worktree,
+  the main checkout written as `C:/…`.
+  A mutant that only an e2e scenario can catch stays by hand: copy the file to
+  your scratch folder first, apply the change, run the scenario, copy it back,
+  and check that `git status --short` is clean.
```
How to type the command, how to read its answer, what to do on an old branch, and the by-hand rule for e2e mutants (round 1's F12, F2, F13, F16). Round 1 asked for the e2e sentence in the skill only. Having it here too agrees with the skill and stops "only with `npm run mutant`" from contradicting it. The PowerShell half is incomplete (F1).
Second reading: objection: F1 and F6.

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
The example is a valid call and carries the prefix. I ran calls of this form with `%`, `&`, `|`, `<`, `^`, quotes and backslashes in the text, and each arrived unchanged.
Second reading: agrees.

**7.** `.claude/agents/heraklios-reviewer.md:41-59`
```diff
@@ -43,5 +41,19 @@ git status --short                        # must be empty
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
+for example a crashed worker: run it again. For `killed by a load error`,
+compare the `applied` line with the mutant you meant. A mutant that does not
+parse proves nothing: fix the text and run it again. On a branch cut before
+§128 there is no `mutant` script: run `MSYS_NO_PATHCONV=1 node <main
+checkout>/scripts/mutant.mjs` with the same options from the worktree, the
+main checkout written as `C:/…`.
+
+If a run was interrupted, `npm run mutant -- --status` shows the record and
+`npm run mutant -- --restore` brings the file back (`docs/runbook.md` §4). Never
+write under `.git/heraklios/` yourself.
```
It describes the command as the code behaves; I checked each exit code. See F1 for PowerShell and F6 for a mutant that always crashes.
Second reading: objection: F11, F1 and F6.

**8.** `.claude/agents/heraklios-reviewer.md:106-109`
```diff
@@ -94,4 +106,4 @@ Do not accept a reported "green" without seeing it happen yourself.
-   changed. For each: revert it, run the FULL suite, confirm something fails.
-   Guard your own harness — assert the file actually changed (`git diff
-   --quiet` returns non-zero) before running, or a patch that failed to apply
-   scores as a survivor (or worse, a false kill).
+   changed. For each: revert it with `npm run mutant` (above), which runs the
+   FULL suite, and confirm something fails. It checks that the file changed,
+   so a patch that failed to apply never scores as a survivor (or worse, a
+   false kill).
```
The tool makes this check (`mutant-io.mjs:101`), and a test now proves it (mutant M5 is killed).
Second reading: agrees.

**9.** `.claude/skills/auto/SKILL.md:6`
```diff
@@ -6 +6 @@ metadata:
-  version: 0.3.2
+  version: 0.4.0
```
The version the spec asks for.
Second reading: agrees.

**10.** `.claude/skills/auto/SKILL.md:87-110`
```diff
@@ -86,0 +87,24 @@ this skill allows, in this conversation.
+**A mutant left behind comes first (§128 B12).** On every start or resume,
+when the worktree exists, run `npm run mutant -- --status` in it before any
+other step. A worktree that a session or one of your own agents is using is
+skipped: run nothing and write nothing there.
+
+- `no mutant`: go on.
+- `Missing script: "mutant"` means the branch predates §128: no stop, go on. A
+  mutant left there by a run of the main checkout's script shows under `node
+  <main checkout>/scripts/mutant.mjs --status`; a record there is handled as
+  below, with that script.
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
B12 with A3 and A4: old branches go on, a run in progress is left alone, and an earlier stop reason is kept (round 1's F13, F14, F15). A record made with the main checkout's script is named here, where the leftover is looked for. A reused process id waits without a stop (F5).
Second reading: objection: F9 and F5.

**11.** `.claude/skills/auto/SKILL.md:137`
```diff
@@ -112,0 +137 @@ the build step, then round 1.
+| mutant left in worktree | the maintainer says the file is settled (`docs/runbook.md` §4): run `npm run mutant -- --status` again. Once it says `no mutant`: with `was: <earlier reason>` in the text, go on by that reason's own row, which still needs its answer (none given: write the earlier reason back and stop); with none, resume by the rule for an empty `auto_stopped`, above. The stop itself starts **no new round** |
```
The resume row checks the worktree again and does not lose a decision that still waits on you. This is also why an Auto click on such a stop is safe: it writes the earlier reason back and stops.
Second reading: objection: F12.

**12.** `.claude/skills/auto/SKILL.md:258-260`
```diff
@@ -233 +258,3 @@ table marks "no new round" does not come through here):
-   commit. Commit it on the branch, then `npm run push-branch -- <id>`.
+   commit. Before you launch it, run `npm run mutant -- --status` in the
+   worktree (the reviewer may have been interrupted) and handle a record as
+   step 1 does. Commit it on the branch, then `npm run push-branch -- <id>`.
```
The second reader never reads code with a mutant in it (B12).
Second reading: agrees.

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
Closes round 1's F4: only step 6 may skip, as B5 says. A test pins the sentence.
Second reading: agrees.

**14.** `.claude/skills/auto/SKILL.md:315`
```diff
@@ -286 +315 @@ reading of the report both cover the tidied code.
-Before writing each round's `review.md`, re-run in the worktree, yourself:
+Before writing each round's `review.md`, do these in the worktree, yourself:
```
Needed because verify is no longer always re-run (B4).
Second reading: agrees.

**15.** `.claude/skills/auto/SKILL.md:317-323`
```diff
@@ -288 +317,7 @@ Before writing each round's `review.md`, re-run in the worktree, yourself:
-- `npm run verify` and `npm run check:intent`;
+- **`npm run verify:covered -- --commit <the reviewed commit>` first (§128
+  B4).** It reads the record `npm run verify` itself wrote and prints one line.
+  `covered: …` (exit 0): do **not** run `npm run verify`; that line's files,
+  tests and warnings are the counts you compare. `not covered: …` (exit 3),
+  or any error: run `npm run verify`. Only the command decides, never an
+  agent's text, and you never write or edit anything under `.git/heraklios/`;
+- `npm run check:intent`, always;
```
The heart of the change: the skip rests on the tool's answer only, and anything unclear runs verify. "Any error" also covers a branch that has no such script. Tests now pin both halves (X4, X5).
Second reading: objection: F8. The skip rule itself is safe.

**16.** `.claude/skills/auto/SKILL.md:331-350`
```diff
@@ -296,3 +331,20 @@ Before writing each round's `review.md`, re-run in the worktree, yourself:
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
+for example a crashed worker: run it again. For `killed by a load error`,
+compare the `applied` line with the mutant you meant. A mutant that does not
+parse proves nothing: fix the text and run it again. On a branch cut before
+§128 there is no `mutant` script: run `MSYS_NO_PATHCONV=1 node <main
+checkout>/scripts/mutant.mjs` with the same options from the worktree, the
+main checkout written as `C:/…`.
+
+A mutant that only an e2e scenario can catch stays by hand: copy the file to
+your scratch folder first, apply the change, run the scenario, copy it back,
+and check that `git status --short` is clean.
```
The exit codes match the code, and the e2e recipe has its backup step back (round 1's F16).
Second reading: objection: F1 and F6.

**17.** `.claude/skills/auto/SKILL.md:359-362`
```diff
@@ -307 +359,4 @@ Put the results in the report's "Verified myself" section, each line marked
-**Coordinator, re-run**, as `/review` does for the commands it re-runs.
+**Coordinator, re-run**, as `/review` does for the commands it re-runs. When
+verify was skipped, its line is instead `- **Coordinator, record** — npm run
+verify not re-run: <verify:covered's line>` (§128 B6). No header field changes,
+and `sampled:` is not affected.
```
Word for word B6, so a reader can see a skip and compare its hash with `reviewed-commit`.
Second reading: agrees.

**18.** `.claude/skills/auto/SKILL.md:468-471`
```diff
@@ -413,2 +468,4 @@ Put these in the brief of each agent you launch, and keep them yourself:
-- restore mutants by copy, never `git checkout --`, and finish with `git
-  status --short` clean;
+- run mutants only with `npm run mutant`, one at a time (it restores by copy;
+  in Git Bash put `MSYS_NO_PATHCONV=1` in front; an e2e-only mutant is run by
+  hand from a copy made first, as step 6 says), never `git checkout --`, never
+  write under `.git/heraklios/`, and finish with `git status --short` clean;
```
The same rule in every agent's brief, with the ban on writing the records (B13).
Second reading: agrees.

**19.** `.claude/skills/drain/SKILL.md:6`
```diff
@@ -6 +6 @@ metadata:
-  version: 0.1.1
+  version: 0.1.2
```
The version the spec asks for.
Second reading: agrees.

**20.** `.claude/skills/drain/SKILL.md:68-72`
```diff
@@ -67,0 +68,5 @@ before.
+4. In the worktree of each covered intent that has one, run `npm run mutant --
+   --status`. One that a session or one of your own agents is using is skipped.
+   Handle the answer as `/auto` step 1 does (§128): a run in progress is left
+   for the next pass with nothing written, never a stop; a leftover is restored;
+   only a restore refused for another reason, or failed, stops that intent.
```
`/drain` no longer stops an intent whose reviewer is working (A4, round 1's F14), and points to `/auto` for the details.
Second reading: objection: F5.

**21.** `.claude/skills/drain/SKILL.md:90-92`
```diff
@@ -85,2 +90,3 @@ before.
-4. **Heavy steps one at a time**, across all runs and agents: `npm run verify`
-   and mutant re-checks, `npm run e2e`, a live check, a trace or build a plan
+4. **Heavy steps one at a time**, across all runs and agents: `npm run verify`,
+   `npm run mutant` (each one runs the full suite; `npm run verify:covered` is
+   not heavy, it runs nothing), `npm run e2e`, a live check, a trace or build a plan
```
Right: a mutant is a full suite run, and `verify:covered` never starts one (B13, AC9).
Second reading: agrees.

**22.** `.claude/skills/konmari/SKILL.md:6`
```diff
@@ -6 +6 @@ metadata:
-  version: 0.1.2
+  version: 0.1.3
```
The version the spec asks for; both KonMari agents now stamp the same one.
Second reading: agrees.

**23.** `.claude/skills/konmari/SKILL.md:34-38`
```diff
@@ -33,0 +34,5 @@ Read `intents/<id>-<slug>/metadata.yml` in the worktree. Stop and say why if:
+Then run `npm run mutant -- --status` in the worktree. A record is a mutant an
+interrupted run left (§128): handle it as `/auto` step 1 does before going on (a
+run in progress is waited for, never a stop). `Missing script: "mutant"` means
+the branch predates §128: go on, as `/auto` step 1 says.
+
```
The tidy-up never starts on code with a mutant in it, and an old branch is no stop (B12, A3, A4).
Second reading: objection: F10.

**24.** `.claude/skills/konmari/SKILL.md:61-74`
```diff
@@ -56,2 +61,14 @@ In the worktree, one heavy command at a time:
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
+   failing test, for example a crashed worker: run it again. For `killed by a
+   load error`, compare the `applied` line with the mutant you meant. A mutant
+   that does not parse proves nothing: fix the text and run it again. On a
+   branch cut before §128 there is no `mutant` script: run `MSYS_NO_PATHCONV=1
+   node <main checkout>/scripts/mutant.mjs` with the same options from the
+   worktree, the main checkout written as `C:/…`.
```
The same check with the tested command. A crash no longer passes as "still killed", and a mutant that only e2e kills is checked against its scenario (F2, F16 of round 1).
Second reading: objection: F1 and F6. The e2e route is right.

**25.** `.claude/skills/konmari/SKILL.md:132-136`
```diff
@@ -115,2 +132,5 @@ an agent on the owner's words in a comment); never touch a real `saves/`
-folder; never raise the lint warning cap; restore mutants by copy; finish with
-`git status --short` clean.
+folder; never raise the lint warning cap; run mutants only with `npm run
+mutant` (it restores by copy; never `git checkout --`), except one that only an
+e2e scenario catches, re-run by hand from a copy made first, as `/auto` step 6
+says; never write under `.git/heraklios/`; finish with `git status --short`
+clean.
```
The Safety section now names the e2e exception, so it no longer contradicts `/auto`.
Second reading: agrees.

**26.** `.claude/skills/review/SKILL.md:6`
```diff
@@ -6 +6 @@ metadata:
-  version: 0.4.0
+  version: 0.4.1
```
The version the spec asks for.
Second reading: agrees.

**27.** `.claude/skills/review/SKILL.md:18`
```diff
@@ -18 +18 @@ be current.
-Stamp: `<!-- generated-by: heraklios/review@0.4.0 -->` as the first line of
+Stamp: `<!-- generated-by: heraklios/review@0.4.1 -->` as the first line of
```
The stamp follows the version; `templates-docs.test.mjs` checks both.
Second reading: agrees.

**28.** `.claude/skills/review/SKILL.md:42-44`
```diff
@@ -41,0 +42,3 @@ not trust a sub-agent's either: re-run the commands whose results you quote.
+(One exception, for the coordinator of an `/auto` run only: it re-runs `npm run
+verify` only when its record does not already cover the reviewed commit,
+`/auto` step 6, §128 B4. The reviewer always runs it.)
```
Closes the second half of round 1's F5. It limits the skip to the coordinator, as B5 and Q3 a say. The last sentence is right but not pinned (F7).
Second reading: agrees.

**29.** `.claude/skills/review/SKILL.md:74-87` (first five lines)
```diff
@@ -71,2 +74,14 @@ expensive one and the one that has mattered most here: one mutation per
-changed behavioural line, full suite each time, back up and restore files
-yourself (never `git checkout --`), end with `git status --short` clean.
+changed behavioural line, full suite each time, run with
+`MSYS_NO_PATHCONV=1 npm run mutant -- --file <path> --find <text> --replace
+<text> --name <M-id>` (§128: it restores by copy; never `git checkout --`), one
+at a time, after `npm run mutant -- --status` says `no mutant` (or `Missing
+script`, below); end with `git status --short` clean.
```
The reviewer uses the tested command and looks for a leftover first; an old branch is allowed for (B13, A3).
Second reading: objection: F11, F1 and F6.

**30.** The rest of that hunk, `.claude/skills/review/SKILL.md:79-87`
```diff
+In Git Bash keep `MSYS_NO_PATHCONV=1` in front: without it a `--find` or
+`--replace` that starts with `/` can be changed on the way in. In PowerShell
+leave it out. `no result` (exit 1) means a red run that named no failing test,
+for example a crashed worker: run it again. For `killed by a load error`,
+compare the `applied` line with the mutant you meant. A mutant that does not
+parse proves nothing: fix the text and run it again. On a branch cut before
+§128 there is no `mutant` script: run `MSYS_NO_PATHCONV=1 node <main
+checkout>/scripts/mutant.mjs` with the same options from the worktree, the
+main checkout written as `C:/…`.
```
The shared paragraph (round 1's F12, F2, F13).
Second reading: agrees.

**31.** `.codex/agents/heraklios-konmari.toml:32` and `:45-61` (two hunks)
```diff
@@ -32 +32 @@ trailers the prompt gives. Write intents/<id>-<slug>/konmari.md with the first
-line "<!-- generated-by: heraklios/konmari@0.1.2 -->", then "outcome: kept" or
+line "<!-- generated-by: heraklios/konmari@0.1.3 -->", then "outcome: kept" or
@@ -45,2 +45,17 @@ in metadata.yml; do not edit spec.md or plan.md; never touch a real saves/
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
+for example a crashed worker: run it again. For killed by a load error,
+compare the applied line with the mutant you meant. A mutant that does not
+parse proves nothing: fix the text and run it again. On a branch cut before
+§128 there is no mutant script: run MSYS_NO_PATHCONV=1 node <main
+checkout>/scripts/mutant.mjs with the same options from the worktree, the
+main checkout written as C:/….
+A mutant that only an e2e scenario can catch stays by hand: copy the file to
+your scratch folder first, apply the change, run the scenario, copy it back,
+and check that git status --short is clean.
```
The Codex KonMari agent says the same as the Claude one, with the same stamp (B13, G1 a, F17 of round 1).
Second reading: objection: F1 and F6.

**32.** `REVIEW-POLICY.md:334-348`
```diff
@@ -334,4 +334,15 @@ Each pass reports `pass`, `findings`, or `not run` (with why).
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
+   failing test, for example a crashed worker: run it again. For `killed by a
+   load error`, compare the `applied` line with the mutant you meant. A mutant
+   that does not parse proves nothing: fix the text and run it again. On a
+   branch cut before §128 there is no `mutant` script: run `MSYS_NO_PATHCONV=1
+   node <main checkout>/scripts/mutant.mjs` with the same options from the
+   worktree, the main checkout written as `C:/…`.
```
Pass 4 asks for the same work, done by the command. No tier, gate or merge rule changes.
Second reading: objection: F11, F1 and F6.

(Blocks 29 and 30 are one hunk and block 31 is two, so the 32 blocks are the 32 hunks.)

The second reading was done by a fresh reviewer who had not seen this report. It read 37 hunks: these 32, and 5 in `CLAUDE.md`, `docs/runbook.md`, `package.json` and `sdlc.md`. 24 agree; 13 have an objection, the last of them on the runbook (F13). It found no path on which the coordinator skips a verify it needed.

## Live check

- owed: rule 3. Not-checked items 1 and 2 are runtime behaviour of the final code. I ran steps 1 to 3 and 5 to 7 on b4cc9869, some as close variants, and each did what is written; that is evidence, not the gate.
- Steps 1 and 7 are heavy (about 3 minutes each), one at a time. `<worktree>` is `<worktrees>/128-skip-redundant-coordinator-verify`; `<main>` is the main checkout. Use Git Bash. No dev server is needed.
- Changed since round 1: its steps 7 and 8 are now one step, so one full suite run checks both fixes, and the text to expect is the reworked one (an `applied` line, then the result). Step 3 says how to find the processes to stop.
- steps:
  1. [agent] In `<worktree>`, with `git status --short` empty, run `npm run verify`, then `npm run verify:covered -- --commit $(git rev-parse HEAD)`. — you should see: verify exits 0; the second prints `covered: <hash> tree <tree>, green, <F> files, <T> tests, <W> warnings, <time>` with exit 0, and F, T and W equal verify's own output.
  2. [agent] Run `npm run verify:covered -- --commit HEAD~1`. — you should see: `not covered: --commit HEAD~1 is not HEAD …`, exit 3.
  3. [agent] Save a copy of `src/engine/dice.ts` outside the repository. From a script, start `node scripts/mutant.mjs --file src/engine/dice.ts --find "rng() * 6" --replace "rng() * 7" --name LIVE` in `<worktree>` and keep its pid. After about 12 seconds, list the ids of its child processes and their children, hard-kill the pid, then stop the listed ones by id (about a dozen stay). Run `npm run sessions -- --no-fetch`. — you should see: `mutant` in the `dirty` column of the §128 row, and under the table `§128: mutant LIVE in src/engine/dice.ts since …; npm run mutant -- --restore in <worktree>`.
  4. [agent] From `<main>`, run `node <worktree>/scripts/deliver.mjs 128 --dry-run`. Never leave out `--dry-run`. — you should see: `WOULD STOP start  mutant LIVE is left in src/engine/dice.ts …`, and nothing changed.
  5. [agent] In `<worktree>`, run `npm run verify`. — you should see: `verify refused: mutant LIVE is left in src/engine/dice.ts …`, exit 1, no step run.
  6. [agent] Run `npm run mutant -- --restore`, then `npm run mutant -- --status` and `git status --short`. — you should see: `mutant LIVE in src/engine/dice.ts restored`, `no mutant`, an empty status, and the file equal to the saved copy byte for byte.
  7. [agent] Run `MSYS_NO_PATHCONV=1 npm run -s mutant -- --file src/engine/dice.ts --find "Every die in the game" --replace "// Every die in the game" --name ARG` (inside a comment, so no test can fail). — you should see two lines: `ARG: applied in src/engine/dice.ts: >>>// Every die in the game<<< in place of >>>Every die in the game<<<` with both slashes, then `ARG: survived, <F> files, <T> tests` with the counts of step 1; exit 3, and `git status --short` empty. Before the rework, `-s` made this say `killed`, and leaving out the prefix lost a slash.

## Not checked

1. The live-check steps on the code after the KonMari step, which may still change it.
2. `deliver`'s refusal on the real repository in this round. I was told not to run `deliver`; round 1 saw it work, its code has not changed since, and its tests pass. Step 4 checks it.
3. A crash of a worker in the real, full suite. I crashed vitest only in a small throwaway repository.
4. A closed console window, a logoff and a sleeping machine during a mutant run. I tried a hard kill and a real Ctrl+C. No test covers that the command installs its signal handlers (mutant T1), only that the handler restores.
5. Another operating system, and PowerShell 7. Everything ran on Windows with PowerShell 5.1.
6. An `/auto`, `/drain` or `/konmari` session that follows the new texts. I read them; I did not run a session.
7. What `verify:covered` cannot see:
   - a change in a file git ignores (I tried one: still `covered`), or a hand edit inside `node_modules`;
   - a changed clock, and the age of the record: it has no limit, but its time is printed;
   - the number of workers. My record was made with 6.

   I found no test that depends on an ignored file. Three test files read the clock, and I did not run them on another date. A test that passes only sometimes counts as green, which the spec accepts.
8. Tampering. An agent with a shell can write a false record by hand. The spec accepts this, and the texts forbid it.
9. `npm run e2e` was not run: no path under `src/` or `e2e/` changed (I confirmed this).

## Earlier rounds

- r1: rework — F1, F3, F4, F5, F12, F15, F16, F17 fixed; F2 decided a, F6 decided a, F13 decided a, F14 decided a (eric@new-lenovo); F7 to F11 needed no change and stand as written

---
Evidence: what the verdict rests on.

## Passes

| # | Pass | Result |
| --- | --- | --- |
| 1 | Intent and plan match | pass — the four amendments are recorded in `spec.md` on the maintainer's words, and the rework stays inside them |
| 2 | Type check | FAIL only because the live check is owed; that is the maintainer's to clear, not rework |
| 3 | Rulebook fidelity | not run — tooling, no rulebook rule |
| 4 | Tests prove the rule | findings (1: F7) |
| 5 | Engine/presentation boundary and conventions | pass — no path under `src/` |
| 6 | Numbers in prose | pass — the rework's ten test counts in Progress are all right |
| 7 | Documentation | findings (F1, F5, F6, F8 to F13) |
| 8 | Guardrails and hygiene | pass — 17 warnings, cap 17, not raised; no new dependency |
| 9 | Repository-specific footguns | pass — both decision functions return on every branch |
| 10 | Architecture | pass — pure `-lib` files, shell in `-io` and the commands; `suiteOutcome` moved into the pure half, so it is testable; no `konmari.md` yet |

F2, F3 and F4 come from trying to break the mutant command, not from one pass.

Tier: Reviewed. The path table sets it (`REVIEW-POLICY.md`, `.claude/agents/**`, `.codex/agents/**`, `.claude/skills/**`), and `review_tier: reviewed` says the same.

Do the tests prove the rules? Yes for what decides "covered", "killed" and "restored": every guard I removed there is caught, apart from the wiring named in F7. The rule texts are pinned by their key sentences only.

**Round 1's findings, one by one**
- F1: closed. A comment-only mutant with `npm run -s mutant` over the real full suite now says `survived`.
- F2: closed. A crash gives `no result`, exit 1. I tried `process.abort()`, a worker that kills itself and an unhandled rejection, with real vitest.
- F3: closed. All 11 mutants are killed.
- F4, F5, F6, F15, F16, F17: closed in the texts, and pinned.
- F12: closed. With the prefix `// …` arrives whole. Without it, the `applied` line shows the lost slash.
- F13: closed. `Missing script: "mutant"` on §126's branch, and the text now says go on. A copy of the script outside the repository worked on the folder it was started in.
- F14: closed. `--status` says `running` during a run, and the texts leave it alone.

**The points the implementer left**
- Record deleted during a run: true, F4. Not blocking.
- An edit during the run is overwritten: true, F2. It follows B7. Not blocking.
- An Auto click on `mutant left in worktree, was: decision needed`: it is allowed, because it sorts as `red`. The session then writes `decision needed` back and stops, and the page disables Auto again. The cost is one short session. The confirm text shows the whole reason. One rare case is less clear: with `was: escalate`, the click could be read as "I have read the diff", which the confirm text does not say.
- The e2e sentence in both KonMari definitions: right, see hunk 3.
- A record made with the main checkout's script: `/auto` step 1 and the runbook say how to see it, and `/drain` and `/konmari` point to `/auto` step 1. `/review` and the reviewer definition name only how to run mutants there. If a reviewer is interrupted on such a branch, the next run is refused and names `npm run mutant -- --restore`, which that branch lacks; the runbook has the answer. That is enough.
- Live-check step 7: updated.

## Type check

```
> heraklios@0.1.0 check:intent
> node scripts/check-intent.mjs

type-check: FAIL (intent 128, feature)
  error: A live check is owed and not recorded. Do the steps in intents/128-skip-redundant-coordinator-verify/review.md → ## Live check, then set live_checked: <stamp> in intents/128-skip-redundant-coordinator-verify/metadata.yml.
  note:  36 file(s), 2114 line(s) changed outside intents/.
  note:  updates from main: 2
```

Exit 1, for that one reason. `./node_modules/.bin/tsc --noEmit` exits 0.

## Mutants

91 mutants, each an exact replacement that matched once, run against their related test files: 66 killed, 25 survived. 24 of the survivors then ran together over the full suite: 182 files and 2934 tests passed, 2 skipped. M15 was left out of that run because T1 removes the same line. X7 and X13 did not apply at first (line endings) and were run again with a one-line text.

**Survived, new in this round:**

| Mutant | Result |
| --- | --- |
| W17 `scripts/verify-covered.mjs:29` `nodeNow: process.version` → the record's own | survived — F7; checked by hand |
| W18 `scripts/verify-covered.mjs:28` `modulesNow: modulesHash(top)` → the record's own | survived — F7; checked by hand |
| N16 `scripts/mutant.mjs:72` `'npm test'` → `'npm run lint'` | survived — F7; my full run shows the default |
| N6 `scripts/mutant-lib.mjs:51` failed count from the number of names, not the summary | survived — only the number in the text |
| N12 `scripts/mutant-lib.mjs:47` do not drop repeated names | survived — only the `+N more` number |
| W5 `scripts/verify-record-lib.mjs:39` `clean !== true` → `clean === false` | survived — verify always writes true or false |
| W6 `scripts/verify-record-lib.mjs:41` "not an integer" → "is `unreadable`" | survived — verify writes nothing else |
| X6 `.claude/skills/auto/SKILL.md:90` "run nothing and write nothing there" | survived — text, F7 |
| X7 `.claude/skills/auto/SKILL.md:110` "`was:` is kept, never nested" | survived — text, F7 |
| X8 `.claude/skills/review/SKILL.md:44` "The reviewer always runs it." | survived — text, F7 |
| X9 `.claude/skills/auto/SKILL.md:469` the prefix in the step 10 brief | survived — text, F7; every full recipe is pinned |

**Survived, as in round 1, with the same reasons:** V4, V9b (`verify-record-lib.mjs`), I3, I5 (`verify-record-io.mjs`), R1, R3, R4 (`verify-run.mjs`), M2, M4, M6b, M14, M15b (`mutant-io.mjs`), M15, T1 (`mutant.mjs`). For M4, the guard helps only partly (F3 above). For M15 and T1, I sent a real Ctrl+C again.

**The rework says it kills these (16 of 16 killed):**

| Mutant | Result |
| --- | --- |
| R5 `scripts/verify-run.mjs:53` drop `!before.dirty.length && ` | killed by verify-run › is not clean when the tree was dirty only before the run |
| R7 `scripts/verify-run.mjs:62` record `modules` without comparing | killed by verify-run › records no modules marker… |
| I4 `scripts/verify-record-io.mjs:25` `: null` → `: 'none'` | killed by verify-run › records no modules marker… |
| L12 `scripts/mutant-lib.mjs:44` do not strip colour | killed by mutant-lib › reads coloured and CRLF output |
| M1 `scripts/mutant-io.mjs:30` unreadable record → `return null` | killed by mutant › a record that cannot be read still counts as a mutant |
| M5 `scripts/mutant-io.mjs:101` changed-file check → `if (false)` | killed by mutant › a mutant that did not reach the file is an error |
| M8 `scripts/mutant-io.mjs:115` drop the `phase: 'restoring'` write | killed by mutant › keeps the record when the restored file is not clean in git |
| M9 `scripts/mutant-io.mjs:118` hash check after restore → `if (false)` | killed by mutant › keeps the record when the copy did not give the original back |
| T3 `scripts/mutant.mjs:79` `restored.ok ? outcome.exit : 4` → `outcome.exit` | killed by mutant › exits 4 and keeps the record… |
| T6 `scripts/mutant.mjs:54` `exitCode = 4` → `0` | killed by mutant › exits 4 and keeps the record… |
| T4 `scripts/mutant-lib.mjs:73` `code === null` → `false` | killed by mutant-lib › is no result for a stopped suite… |
| L9 `scripts/mutant-lib.mjs:46` `code === 0` → `code !== 1` | killed by mutant-lib › is no result when a red run names no test… |
| K1 `package.json` script `mutant` → `mutants` | killed by verify-run › runs exactly build, lint and test… |
| K2 `package.json` script `verify:covered` → `verify-covered` | killed by verify-run › runs exactly build, lint and test… |
| X4 `.claude/skills/auto/SKILL.md:319` "do **not** run" → "run" | killed by mutant-rules-docs › /auto step 6 keeps the skip conditional |
| X5 `.claude/skills/auto/SKILL.md:321` "or any error: run" → "go on" | killed by mutant-rules-docs › /auto step 6 keeps the skip conditional |

**Other guards (50 killed):**

| Mutant | Result |
| --- | --- |
| W1 `--commit` not compared; W2 a record on any HEAD; W3 red not seen; W4 step list not compared | killed by verify-record-lib, each by its own test |
| W7 no marker now; W8 modules; W9 node; W10 dirty now; W11 mutant record | killed by verify-record-lib, each by its own test |
| W12 drop "clean after"; W21 ignore untracked files | killed by verify-run › is not clean when the tree is dirty… |
| W13 do not stop at the first red; W14 always exit 0 | killed by verify-run › stops at the first red step… |
| W15 do not refuse with a mutant | killed by verify-run › refuses while a mutant record exists |
| W16 always exit 0; W19 dirty always empty | killed by verify-covered › is not covered after a commit… |
| W20 mutant always null | killed by verify-covered › is not covered while a mutant record exists |
| N1 a crash counts as a load error; N2 `no result` exits 0 | killed by mutant-lib › is no result when a red run names no test… |
| N3 a survivor exits 0 | killed by mutant-lib › exits 0 for a kill and 3 for a survivor |
| N4 failing tests not read | killed by mutant-lib › names the first failing test… |
| N5 load errors not read; N15 the file name not cleaned | killed by mutant-lib › names the failing file of a load or parse error |
| N7 applied text swapped | killed by mutant-lib › shows the text as the command received it… |
| N8 applied line not printed; N17 stderr dropped; N19 no restore after the run | killed by mutant › a killed run… |
| N10 a stopped suite exits 0 | killed by mutant-lib › is no result for a stopped suite… |
| N18 a refusal is ignored; N24 a modified file is taken; N25 an untracked file is taken | killed by mutant › refuses, changing nothing… |
| N20 the signal handler does not restore | killed by mutant › a signal restores before the process exits |
| N21 the backup's hash is not checked | killed by mutant › keeps the record when the backup does not hash… |
| N22 git status is not checked | killed by mutant › keeps the record when the restored file is not clean in git |
| N23 restores another run's mutant | killed by mutant › writes the backup and the record before… |
| N26 a second run is allowed | killed by mutant › a record that cannot be read… |
| N27 `--restore` always restores; N28 a refusal exits 0 | killed by mutant › interrupted… |
| Q1 to Q4 each rule of the restore table | killed by mutant-lib › restoreAction |
| Q5 two matches are accepted | killed by mutant-lib › refuses 2 occurrences… |
| X10 the prefix in the reviewer's recipe; X11 KonMari "always"; X12 `/drain` "never a stop"; X13 e2e mutants skipped; X14 "still needs its answer" | killed by mutant-rules-docs |
| Z1 remove the stop reason | killed by stops-lib › every reason the auto skill writes is in a list |
| Z2 `sessions` does not look | killed by sessions › names a mutant left in a worktree… |

With the change's own command, over the real full suite: ARG (a comment, silent npm, text starting with `//`) `survived, 182 files, 2936 tests`, exit 3.

## Verified myself vs. taken on trust

**Verified myself**
- `npm run verify` in the worktree at b4cc9869, 6 workers: exit 0, 182 files, 2936 tests (2934 passed, 2 skipped), 17 warnings, 0 errors, 173 seconds.
- Its record holds the same numbers and `clean: true`. `verify:covered` says `covered` for b4cc9869, exit 0, and `not covered`, exit 3, for `HEAD~1`, `main`, an unknown name, and from the main checkout.
- In a throwaway repository, `verify:covered` refused: another Node version, a changed `node_modules` marker, a later red run, a run of two steps, a tree dirty at the run, another commit, an untracked file, no record.
- `npm run check:intent` and `tsc --noEmit`: as above.
- Real vitest runs through `npm run mutant` in a throwaway repository: killed, survived, load error, three kinds of crash, shell characters, CRLF, and F1's comparison between Git Bash and PowerShell.
- The edge cases of F2, F3 and F4, each reproduced there with a stand-in suite.
- Interruptions: a hard kill there and in the real worktree (`sessions`, `verify`, `verify:covered`, `--status` and `--restore` all as the spec says; the file came back byte for byte), and a real Ctrl+C in its own console (file restored, suite stopped, no record left).
- After the hard kill in the real worktree, 14 processes stayed. I stopped them by their ids. Round 1's F8 still stands: nothing tells the user about them.
- The Progress counts of the rework: verify-run 11, mutant-lib 49, mutant 15, mutant-rules-docs 28, stops-lib 34, templates-docs 20, push-rules-docs 11, gate-forms-docs 6, update-rules-docs 32, claim-docs 8.
- The Auto button's and the inbox's answers for the combined stop reason, by calling their functions.
- Sampling: the 57th approved auto change would be due a full read. This round is `rework`, so `sampled: no`; the approving round counts again.
- I changed tracked files only for mutants, and restored each by copy. At the end: `git status --short` empty, HEAD b4cc9869, `no mutant`, only `verify-runs.jsonl` in the record folder. I committed, pushed and recorded nothing. I ran one `git fetch` for the sampling count.

**Coordinator**
- **Coordinator, re-run:** `npm run verify`: exit 0, 182 test files, 2934 passed, 2 skipped, lint 17 warnings. The same as the reviewer's.
- **Coordinator, re-run:** `npm run check:intent`: the same text, with the owed live check as its only error.
- **Coordinator, re-run:** 24 survivors together over the full suite: 2934 passed, so all still survive. M15 was left out, as above: T1 removes the same line.
- **Coordinator, re-run:** the 16 mutants the rework had to kill, one at a time: all killed.
- **Coordinator:** F8 to F13 were checked against the texts and scripts by reading; none was staged. Files restored from copies; the worktree is clean.

**Taken on trust**
- That the update from `main` had a green verify in 198 seconds. The worktree's record of it is green with the same counts; I did not repeat that run.
- That the vitest and eslint fixtures were copied from real runs. Their form matches the real output I saw.
- Round 1's kills in `deliver.mjs`: that code has not changed, and its tests passed in the full run.

# Round 1 (history) — The coordinator's re-check skips a verify the reviewer's run already covers, and an interrupted mutant run leaves nothing behind

**What changed.** `npm run verify` now writes a record of each run, `npm run verify:covered` says whether that record covers a commit (so `/auto` may skip its own verify), and `npm run mutant` applies, tests and restores a mutant so that an interrupted run is found and undone.

**Verdict.** rework — 12 findings need rework, 4 of them your decision.

**You.** Nothing open: F2, F6, F13, F14 are answered in `spec.md` → Answers and amendments, A1 to A4.

- verdict: rework
- tier: reviewed
- reviewed-commit: 2db216ee
- round: 1
- sampled: no
- run: auto
- live-check: owed
- diff-read: not-needed

## Findings

I found no way for `verify:covered` to answer `covered` without a complete green run on that same commit in that same worktree. A record from another commit, a dirty tree, another worktree, a red latest run and an unreadable record were all refused. The problems are in what counts as "killed", in tests that do not prove some guards, and in rule texts. The second reading found F12 to F17 and added to F4 and F5; the coordinator reproduced F12 and the missing script of F13, and read the text of the others.

**F1 · MEDIUM** `scripts/verify-run.test.mjs:30-33` (the `npm()` helper), failing at `:139` — a test fails whenever anything above it was started with `npm run -s`, and this makes every mutant look killed.
- Blocks: yes.
- What I ran: `npm_config_loglevel=silent npx vitest run scripts/verify-run.test.mjs --maxWorkers=1` gives 1 failed, 8 passed. `npm_config_loglevel=verbose` fails too. Without either, 9 pass.
- Why it matters: I changed one word in a comment of `src/engine/dice.ts` and ran it twice over the full suite.
  - `npm run mutant`: `NOOP: survived, 182 files, 2910 tests`, exit 3. This is right.
  - `npm run -s mutant`: `NOOP-silent: killed by scripts/verify-run.test.mjs > … prints byte for byte …`, exit 0. This is false.
  - It also made a real `npm run -s update-branch` red. By the same path `npm run -s deliver` would go red on `main` after the merge; I did not run that one.
- The product code is not wrong. Under `npm run -s verify` the exit code is right. With 17 warnings eslint prints its summary and the count is readable. With 0 warnings the count reads `unreadable`, so `verify:covered` says `not covered`. That is the safe direction, and the old `&&` chain gave the same unreadable count.

Needs rework: in the `npm()` helper, drop npm's own variables from the environment: filter out keys matching `/^npm_/i` from `GIT_ENV`. I tried this and all 9 pass under silent, verbose and normal. Setting only `npm_config_loglevel: 'notice'` does **not** fix it; I tried that too.

**F2 · MEDIUM** `scripts/mutant-lib.mjs:54,64` and `scripts/mutant.mjs:82` — a suite that crashes is reported as a killed mutant, with exit code 0.
- Blocks: yes.
- What I ran, in a throwaway repository with real vitest: a test worker that dies, and a worker that runs out of memory (`--max-old-space-size=60`). Both print `killed, test unreadable` and exit 0. No test had judged the mutant. vitest itself says "Worker exited unexpectedly" and `Tests  no tests`.
- This machine is short on memory, and that is the reason for this intent, so the case is likely.
- Two texts warn about it (`.claude/agents/heraklios-reviewer.md`, `/auto` step 6: "run it again"). `/konmari` §3, `/review` §3, `REVIEW-POLICY.md` pass 4 and both KonMari agents do not. `/konmari` §3 only asks that each mutant "must still be killed", so a crash passes that check.
- B8 lists three results: killed by a test, survived, load failure. The words "killed, test unreadable" come from the spec's Weak points, for a changed reporter. Changing them changes what the spec says.

Needs decision:
a) A red run that names no failing test or file prints `<name>: no result, the suite named no failing test` and exits 1, like the existing "suite was stopped" case. Add tests for a crash output and for exit codes other than 1 (mutants L9 and T4) · b) Keep the result and its exit code, and add the "run it again before you count it" sentence to the five texts that lack it.
Recommend a: "killed" is a claim that a test caught the mutant, and an exit code of 0 is what a script or a tired reader trusts. → taken: a

**F3 · MEDIUM** `scripts/verify-run.test.mjs`, `scripts/verify-covered.test.mjs`, `scripts/mutant-lib.test.mjs`, `scripts/mutant.test.mjs` — some guards that the spec or plan asks for can be removed and the whole suite stays green.
- Blocks: yes.
- I ran 93 mutants. 30 survived their related tests, and those 30 also survived together over the full suite (182 files, 2908 passed). These 11 must be killed:
  - **R5** `verify-run.mjs:53`, drop `!before.dirty.length`: a tree that was dirty at the start and clean at the end is recorded as clean. The test "is not clean when the tree is dirty, before the run or by it" does not prove "before", because its stray file is still there afterwards. The plan names "`clean` before AND after" as a target.
  - **R7** `verify-run.mjs:62`, always record `modules`: a `node_modules` that changed during the run is not noticed.
  - **I4** `verify-record-io.mjs:25`, a missing marker hashes to `'none'`: two missing markers would then match and cover (B3 rule 5).
  - **L12** `mutant-lib.mjs:43`, do not strip colour: the test "reads coloured and CRLF output" colours only the first `FAIL` line, and its pattern then matches the second, uncoloured one.
  - **M1** `mutant-io.mjs:30`, an unreadable record counts as no mutant.
  - **M5** `mutant-io.mjs:101`, drop the check that the file changed (B7).
  - **M8** `mutant-io.mjs:115`, never write `phase: restoring` (B9 reads it).
  - **M9** `mutant-io.mjs:118`, drop the hash check after a restore (B7; the plan names it as a target).
  - **T3** `mutant.mjs:81`, drop exit code 4 when the restore fails (B8).
  - **K1**, **K2** `package.json`, rename the `mutant` or `verify:covered` script: every rule text names these commands, and no test checks they exist.

Needs rework: add a test for each. Hints:
- R5: a test step that deletes the stray file.
- R7: a test step that rewrites `node_modules/.package-lock.json`.
- I4: the CLI with no marker file.
- L12: expect the whole line, `adds +1 more (2 failed)`, with every `FAIL` coloured.
- M1: an empty `mutant.json`.
- M5: `applyMutant` with a writer that writes nothing.
- M8: check `phase` in the existing "not clean in git" test.
- M9: give `restoreNow` an injected writer, as `applyMutant` has.
- T3: a suite command that runs `git add` on the mutated file, then fails.
- K1, K2: check both script lines, as the `verify` line is checked today.

**F4 · LOW** `.claude/skills/auto/SKILL.md:292` — `/auto` step 5a sends the KonMari check through the skip, which B5 forbids.
- Blocks: no. Followed to the letter, step 6 asks about `<the reviewed commit>`, which is no longer HEAD after a tidy-up, so the answer is `not covered` and verify runs (second reading). The risk is a reader who asks about HEAD instead.
- Step 5a says "the step 6 re-check applies to anything it commits". Step 6 now begins with `verify:covered` and "do **not** run `npm run verify`". `/konmari` §3 item 1 still says to run it. If the KonMari agent runs verify once more after its last commit, the record covers HEAD, and the two texts give opposite orders.
- B5: "the KonMari check (`/konmari` §3, §6) … always run verify … only `/auto` step 6 reads one for a skip."

Needs rework: in step 5a, say that the KonMari check always runs `npm run verify` and never uses `verify:covered` (§128 B5). Pin it in `scripts/mutant-rules-docs.test.mjs`.

**F5 · LOW** `sdlc.md:145` — still says `/auto` "re-runs the reviewer's commands and surviving mutants itself before it writes `review.md`".
- Blocks: no.
- With a skip this is no longer true.
  - `.claude/skills/review/SKILL.md:40-41` has the same fault: "re-run the commands whose results you quote" (second reading). `/auto` step 5.4 tells the coordinator to follow that skill.

Needs rework: in both places, say that verify is re-run only when its record does not already cover the reviewed commit (B4).

**F6 · LOW** `README.md` (the tooling text, about lines 1121-1245) and `CLAUDE.md:18-50` — neither names `npm run verify:covered` or `npm run mutant`, nor the new refusals.
- Blocks: no.
- This is not against the spec, which names neither file. It is against `REVIEW-POLICY.md` pass 7 ("`README.md` documents new behaviour in its existing style"). The README describes the earlier tooling changes §110 to §113 and §123. `npm run verify` and `npm run deliver` now refuse in a case no user text explains, except the runbook.

Needs decision:
a) one short README paragraph (the record, the skip, the mutant command, what refuses while a mutant is left, a link to `docs/runbook.md` §4), and two lines in `CLAUDE.md`'s command list · b) the README paragraph only
Recommend a: every session reads `CLAUDE.md`'s list, and the new commands are the ones the rules now ask for. It is a decision because the spec does not list `CLAUDE.md`. → taken: a

**F7 · LOW** `scripts/verify-run.mjs:68-90` — the record cannot show two things that happened around a green run.
- Blocks: no.
- A later verify on the same commit that is killed half way leaves no record. I killed one, and `verify:covered` still answered `covered` from the earlier run.
- A mutant applied and restored while verify runs is not noticed. I did this, and the record says `clean: true` and covers.
- The first claim is still true: a complete green run exists. The second needs two heavy steps at once, which the rules forbid. A "started" line in the record, and a refusal of `npm run mutant` while a verify is running, would close both.

Worth a look (no change needed).

**F8 · LOW** `scripts/mutant.mjs:64` — after a hard kill the suite keeps running, and nothing says so.
- Blocks: no.
- I killed the tool while a suite ran. Four processes (npm, vitest, a worker) stayed. The restore still held: the file came back, git was clean and the record was gone. `--status`, `--restore` and the next run do not mention the leftovers, which keep using memory.
- `child.kill()` ends only the outer `cmd.exe` on Windows. A real Ctrl+C in a console is fine: I sent one, and the file was restored, the exit code was 1 and no process was left.
- The spec accepts leftovers after a hard kill. A line in the runbook section would help.

Worth a look (no change needed).

**F9 · LOW** `.claude/skills/auto/SKILL.md:87-94,243-245` — a small gap in when `/auto` looks for a left mutant.
- Blocks: no.
- A branch made before this change has no `mutant` script: now F13.
  - In step 5.4 the check comes after the re-check of step 6. If the reviewer left a mutant, `verify:covered` says `not covered` and `npm run verify` then refuses with exit 1. That is safe, but it can be read as `red verify`. B12 places the check there, so this follows the spec.

Worth a look (no change needed).

**F10 · LOW** `docs/runbook.md:276-311` — the case where the mutated file is the tool itself is not described.
- Blocks: no.
- If a mutant in `mutant-io.mjs` or `mutant-lib.mjs` is left behind, `--status` and `--restore` run the mutated code. I read this from the code; I did not try it. This will happen when mutants of this intent are re-run. The "By hand" part of the runbook still works.

Worth a look (no change needed).

**F11 · LOW** `tools/orchestrator/public/app.js:187` — the orchestrator page shows the git count (`1`), not `mutant`, while a mutant is applied.
- Blocks: no.
- B10 names only `npm run sessions`, so this is within the spec. `sessions --json` already carries `mutant`, so showing it later is a one-line change.

Worth a look (no change needed).

**F12 · HIGH** `.claude/agents/heraklios-reviewer.md:37,41-49`, `.claude/skills/auto/SKILL.md:314-322`, `.claude/skills/konmari/SKILL.md:59-61`, `.claude/skills/review/SKILL.md:71-74`, `REVIEW-POLICY.md:334-338` — a mutant typed in Git Bash can be changed on the way in and then counted as killed (second reading).
  - Blocks: yes.
  - What the coordinator ran, in a throwaway repository with real vitest, on a line that no test covers: `npm run mutant -- --file src/a.mjs --find 'seen.push(s);' --replace '// seen.push(s);' --name M1` prints `M1: killed by a load error in a.test.mjs`, exit 0. The same command with `MSYS_NO_PATHCONV=1` in front prints `M1: survived`, exit 3, which is the truth.
  - Cause: Git Bash treats an argument that starts with `/` as a path. `// seen` arrives as `/ seen`, which does not parse, so the test file fails to load.
  - Commenting a line out is a common mutant, and the texts tell the agent to doubt only `test unreadable`. An untested line would be recorded as tested. The spec asks that the mutant applied is the one asked for (B7).
  - A changed `--find` is safe: it matches nothing and is refused.

Needs rework: put `MSYS_NO_PATHCONV=1` in front of the command in every text that gives it, and pin it. The command prints the text it applied beside the result. The texts that explain the results say that for `killed by a load error` the agent compares that text with the mutant it meant, and that a mutant which does not parse proves nothing.

**F13 · MEDIUM** `.claude/skills/auto/SKILL.md:87-95`, `.claude/skills/konmari/SKILL.md:34-36,59-61`, `.claude/skills/review/SKILL.md:71-74` — branches cut before this change have no `mutant` script (second reading).
  - Blocks: yes.
  - What the coordinator saw: in §116's worktree `npm run mutant -- --status` prints `Missing script: "mutant"` and exits 1. §93, §126 and §127 lack it too.
  - The skills come from `main`, so this applies to every open branch on the day §128 is delivered. The text names only "no mutant", "a record" and "it refuses", so an agent may stop with a false `mutant left in worktree`, or run no mutants because the only permitted command is missing.

Needs rework for `--status`: say that `Missing script` means the branch predates §128, so no record can exist: go on.
Needs decision, for running mutants on such a branch:
a) run the main checkout's script from the worktree: `node <main checkout>/scripts/mutant.mjs …` · b) update the branch from `main` first, and only then run mutants
Recommend a: the script works on the folder it is started in (the coordinator ran it that way in two throwaway repositories), and the branch does not change under a review. → taken: a

**F14 · MEDIUM** `.claude/skills/drain/SKILL.md:68-70`, `.claude/skills/auto/SKILL.md:87-95` — a mutant run that is still going is handled as a leftover (second reading).
  - Blocks: yes.
  - `/drain` checks every covered worktree at its start, before it leaves out the ones in use. If a reviewer is running a mutant there, `--restore` rightly refuses, and the text then stops that intent: it commits `auto_stopped` in a worktree in use, and HEAD moves under the review.
  - `docs/runbook.md` §4 says "Wait for it" for the same refusal.
  - The text also names no action when `--restore` fails with exit 4.

Needs decision, because B12 says "Otherwise the run stops":
a) skip a worktree that a session or one of your own agents is using; when the record's process is still running, write nothing and leave that intent for the next pass; stop only when the restore refuses for another reason, or fails · b) keep B12 as it is
Recommend a: stopping changes the branch while someone is working on it. → taken: a

**F15 · MEDIUM** `.claude/skills/auto/SKILL.md:122` — the new stop overwrites an older one that still waits on you (second reading; read, not run).
  - Blocks: yes.
  - If an intent is stopped at `decision needed` and a mutant is later found there that cannot be restored, `mutant left in worktree` replaces that reason. The new reason needs no answer, so the open decision disappears from `metadata.yml` and from the inbox.

Needs rework: write `mutant left in worktree, was: <earlier reason>` when there was one (the lists match the start of the text, so it still sorts the same). The resume row says: go on by the `was:` reason's own row, which still needs its answer, or by the rule for an empty `auto_stopped`.

**F16 · MEDIUM** `.claude/skills/auto/SKILL.md:320-322`, `.claude/skills/konmari/SKILL.md:57-61,119-121` — mutants that only an e2e scenario catches lost part of their rule (second reading).
  - Blocks: yes.
  - `/auto` step 6 now says "apply it, run the scenario, restore by copy", without the backup the old text began with. There is then nothing to copy back.
  - `/konmari` §3 re-runs every killed mutant with `npm run mutant`, which runs `npm test` only. One that e2e killed survives there, and the step then discards a correct tidy-up. Seven earlier review reports mention e2e kills. Its Safety section's "only with `npm run mutant`" also contradicts `/auto` step 10.
  - The spec's interpretation: "An e2e mutant stays by hand".

Needs rework: in `/auto` step 6, "copy the file to your scratch folder first, apply the change, run the scenario, copy it back, check that `git status --short` is clean". In both `/konmari` places, say that a mutant recorded as killed by an e2e scenario is re-run by hand against it, as `/auto` step 6 says.

**F17 · LOW** `.claude/agents/heraklios-konmari.md:55`, `.codex/agents/heraklios-konmari.toml:32` — both still write the stamp `heraklios/konmari@0.1.2`, while the skill is now 0.1.3 (second reading).
  - Blocks: no.

Needs rework: change both to 0.1.3.

## The change

- `scripts/verify-run.mjs`, `package.json` `verify` — verify runs the same three steps, passes their output through, and appends one record per run under the worktree's git dir. It refuses while a mutant is left. (B1, B2)
- `scripts/verify-record-lib.mjs`, `scripts/verify-record-io.mjs` — read the counts from the output, collect the git facts, and decide `covered` or `not covered` with every reason. (B1, B3)
- `scripts/verify-covered.mjs`, `package.json` `verify:covered` — the command that prints that one line. Exit 0 or 3. (B3)
- `scripts/mutant-lib.mjs`, `scripts/mutant-io.mjs`, `scripts/mutant.mjs`, `package.json` `mutant` — apply one mutant with a backup and a record written first, run the suite, restore by copy, check. Also `--status` and `--restore`. (B7, B8, B9)
- `scripts/session-lib.mjs`, `scripts/sessions.mjs` — show a left mutant in the `dirty` column, in a line under the table and in `--json`. One helper was split out to stay at the lint cap. (B10)
- `scripts/deliver.mjs` — stops at `start`, before its first write, while a mutant is left in the worktree or the main checkout. (B11)
- `scripts/stops-lib.mjs` — the new red stop `mutant left in worktree`. (B12)
- `.claude/skills/{auto,review,konmari,drain}/SKILL.md`, `.claude/agents/heraklios-{reviewer,konmari}.md`, `.codex/agents/heraklios-konmari.toml`, `REVIEW-POLICY.md` — the new rules and the command in place of the hand-written copy recipe. (B4, B5, B6, B12, B13, plan G1 a)
- `docs/runbook.md` — "A mutant left by an interrupted run". (B13)
- The test files and `scripts/test-support/tool-output.mjs` — AC1 to AC9. `scripts/templates-docs.test.mjs` follows the `/review` version number.
- `intents/128-…/plan.md`, `metadata.yml` — the implementer's Progress entry and status, and the coordinator's run fields.

Every file is tied to a B item or a plan step. No unplanned scope.

## Read before approving

All 27 hunks on Reviewed paths are here, as `git diff main...HEAD -U0` has them. They are more than ten, but each is a few lines of text and all are quoted, so no diff read is needed. The HIGH finding (F12) is about these same texts, so there is no other fix hunk to add. The second reading was done by a fresh reviewer who had not seen this report.

**1.** `.claude/agents/heraklios-konmari.md:88-90`
```diff
@@ -88,2 +88,3 @@ same bullet form as `## Tidied`.
-- Restore any mutant you try by copy, never `git checkout --`, and finish with
-  `git status --short` clean.
+- Try a mutant only with `npm run mutant -- --file <path> --find <text>
+  --replace <text>` (it restores by copy; never `git checkout --`), never write
+  under `.git/heraklios/`, and finish with `git status --short` clean.
```
The KonMari agent uses the tested command and may not write the records by hand; the safety words stay (B13, AC9).
Second reading: agrees.

**2.** `.claude/agents/heraklios-reviewer.md:29-31`
```diff
@@ -29,3 +29,3 @@ Either way you are **read-only**: no `checkout` of files, `reset`, `stash`,
-`merge`, `commit`, or worktree creation/removal. If you mutate anything to
-probe (e.g. reverting a line to test a mutation), restore it immediately and
-end with `git status --short` clean — and say in your report that you did.
+`merge`, `commit`, or worktree creation/removal. A mutant is the one change
+you make to the code: it is restored right away, you end with `git status
+--short` clean, and you say in your report that you did.
```
Same rule as before, now naming the mutant as the only allowed change (B13).
Second reading: agrees.

**3.** `.claude/agents/heraklios-reviewer.md:33-34`
```diff
@@ -33,2 +33,2 @@ end with `git status --short` clean — and say in your report that you did.
-**How to restore, given `git checkout --` is forbidden to you.** Back the
-file up first and restore from the backup:
+**Mutants go through `npm run mutant`** (§128), in the worktree, one at a time,
+never `git checkout --`:
```
The command replaces the hand-made backup (B13).
Second reading: agrees.

**4.** `.claude/agents/heraklios-reviewer.md:37`
```diff
@@ -37,3 +37 @@ file up first and restore from the backup:
-cp src/engine/foo.ts "$TMPDIR/foo.bak"   # before mutating
-# … mutate, run the suite …
-cp "$TMPDIR/foo.bak" src/engine/foo.ts   # restore
+npm run mutant -- --file src/engine/foo.ts --find 'a > b' --replace 'a >= b' --name M1
```
The example is a valid call; I ran calls of this form (B7).
Second reading: objection, Git Bash changes a `--replace` that starts with `/` (F12).

**5.** `.claude/agents/heraklios-reviewer.md:41-49`
```diff
@@ -43,5 +41,9 @@ git status --short                        # must be empty
-This matters on Windows: `sed -i` rewrites line endings, so a mutated file
-stays "modified" even after the text is put back, and the obvious cleanup
-(`git checkout --`) is the banned command. It is also the safer habit in
-general — `git checkout -- <path>` restores to HEAD, which silently destroys
-any *uncommitted* work in that path.
+It takes only a tracked, unmodified file and a one-line `--find` that occurs
+exactly once; writes a backup and a record under the git dir before it touches
+the file; runs `npm test` (the FULL suite); restores by copy and checks the
+hash. It prints one line: `killed by <test>` (exit 0) or `survived` (exit 3);
+exit 1 is a refusal and 4 a failed restore, neither a result. `killed, test
+unreadable` names no test and can also be a suite that crashed: run it again.
+If a run was interrupted, `npm run mutant -- --status` shows the record and
+`npm run mutant -- --restore` brings the file back (`docs/runbook.md` §4). Never
+write under `.git/heraklios/` yourself.
```
It describes the command as the code behaves. The "test unreadable" sentence is right today and changes if F2 a is chosen.
Second reading: objection, it counts a mutant that does not parse as killed (F12).

**6.** `.claude/agents/heraklios-reviewer.md:96-99`
```diff
@@ -94,4 +96,4 @@ Do not accept a reported "green" without seeing it happen yourself.
-   changed. For each: revert it, run the FULL suite, confirm something fails.
-   Guard your own harness — assert the file actually changed (`git diff
-   --quiet` returns non-zero) before running, or a patch that failed to apply
-   scores as a survivor (or worse, a false kill).
+   changed. For each: revert it with `npm run mutant` (above), which runs the
+   FULL suite, and confirm something fails. It checks that the file changed,
+   so a patch that failed to apply never scores as a survivor (or worse, a
+   false kill).
```
The tool does make this check (`mutant-io.mjs:101`), but no test proves it yet (F3, M5).
Second reading: agrees.

**7.** `.claude/skills/auto/SKILL.md:6`
```diff
@@ -6 +6 @@ metadata:
-  version: 0.3.2
+  version: 0.4.0
```
The version the spec asks for.
Second reading: agrees.

**8.** `.claude/skills/auto/SKILL.md:87-95`
```diff
@@ -86,0 +87,9 @@ this skill allows, in this conversation.
+**A mutant left behind comes first (§128 B12).** On every start or resume,
+when the worktree exists, run `npm run mutant -- --status` in it before any
+other step. `no mutant`: go on. A record: run `npm run mutant -- --restore`
+there. When it restores the file (or clears the record because the file is
+already the original), put `§<id> mutant <name> restored` in the report and
+redo the interrupted step as the table below says. When it refuses, **stop**
+with `auto_stopped: mutant left in worktree` and give its output (both hashes
+and the diff). Never restore it by hand yourself.
+
```
This is B12 with the Q7 a rule: restore only when the hashes match, otherwise stop. See F9 for branches without the command.
Second reading: objection, it does not cover a branch without the script, a run still in progress, or a failed restore (F13, F14).

**9.** `.claude/skills/auto/SKILL.md:122`
```diff
@@ -112,0 +122 @@ the build step, then round 1.
+| mutant left in worktree | the maintainer says the file is settled (`docs/runbook.md` §4): run `npm run mutant -- --status` again, and once it says `no mutant`, redo the step that stopped; **no new round** |
```
The resume row for the new stop; it checks again and does not trust the message alone (B12).
Second reading: objection, the stop overwrites an earlier reason that still needs an answer (F15).

**10.** `.claude/skills/auto/SKILL.md:243-245`
```diff
@@ -233 +243,3 @@ table marks "no new round" does not come through here):
-   commit. Commit it on the branch, then `npm run push-branch -- <id>`.
+   commit. Before you launch it, run `npm run mutant -- --status` in the
+   worktree (the reviewer may have been interrupted) and handle a record as
+   step 1 does. Commit it on the branch, then `npm run push-branch -- <id>`.
```
The second reader never reads code with a mutant in it (B12).
Second reading: agrees.

**11.** `.claude/skills/auto/SKILL.md:298`
```diff
@@ -286 +298 @@ reading of the report both cover the tidied code.
-Before writing each round's `review.md`, re-run in the worktree, yourself:
+Before writing each round's `review.md`, do these in the worktree, yourself:
```
Needed because verify is no longer always re-run (B4).
Second reading: agrees.

**12.** `.claude/skills/auto/SKILL.md:300-306`
```diff
@@ -288 +300,7 @@ Before writing each round's `review.md`, re-run in the worktree, yourself:
-- `npm run verify` and `npm run check:intent`;
+- **`npm run verify:covered -- --commit <the reviewed commit>` first (§128
+  B4).** It reads the record `npm run verify` itself wrote and prints one line.
+  `covered: …` (exit 0): do **not** run `npm run verify`; that line's files,
+  tests and warnings are the counts you compare. `not covered: …` (exit 3),
+  or any error: run `npm run verify`. Only the command decides, never an
+  agent's text, and you never write or edit anything under `.git/heraklios/`;
+- `npm run check:intent`, always;
```
The heart of the change: the skip rests on the tool's answer only, and anything unclear runs verify. It matches B3 and B4, but step 5a must not send the KonMari check through it (F4).
Second reading: the hunk is right; objection to two sentences elsewhere that still ask for the old re-run (F4, F5).

**13.** `.claude/skills/auto/SKILL.md:314-322`
```diff
@@ -296,3 +314,9 @@ Before writing each round's `review.md`, re-run in the worktree, yourself:
-For a mutant: back up the target file by copy, apply the one-line change, run
-the full suite, restore by copy (never `git checkout --`), and end with `git
-status --short` clean.
+Run each mutant with `npm run mutant -- --file <path> --find <text> --replace
+<text> --name <M-id>`, one at a time: it records and backs up the file under
+the git dir, applies the one-line change, runs `npm test`, restores by copy
+(never `git checkout --`) and checks the hash. End with `git status --short`
+clean. Exit 0 is killed and 3 survived; 1 (refused) and 4 (restore failed)
+are no result: read the message. `killed, test unreadable` names no test and
+can also be a suite that crashed: run it again before you count it. A mutant
+that only an e2e scenario can catch stays by hand: apply it, run the
+scenario, restore by copy.
```
The exit codes match the code. An e2e mutant stays by hand, as the spec's out-of-scope list says.
Second reading: objection, the by-hand e2e mutant lost its backup step (F16), and F12 applies here too.

**14.** `.claude/skills/auto/SKILL.md:331-334`
```diff
@@ -307 +331,4 @@ Put the results in the report's "Verified myself" section, each line marked
-**Coordinator, re-run**, as `/review` does for the commands it re-runs.
+**Coordinator, re-run**, as `/review` does for the commands it re-runs. When
+verify was skipped, its line is instead `- **Coordinator, record** — npm run
+verify not re-run: <verify:covered's line>` (§128 B6). No header field changes,
+and `sampled:` is not affected.
```
Word for word B6, so a reader can see a skip and compare its hash with `reviewed-commit`.
Second reading: agrees.

**15.** `.claude/skills/auto/SKILL.md:440-443`
```diff
@@ -413,2 +440,4 @@ Put these in the brief of each agent you launch, and keep them yourself:
-- restore mutants by copy, never `git checkout --`, and finish with `git
-  status --short` clean;
+- run mutants only with `npm run mutant`, one at a time (it restores by copy;
+  an e2e-only mutant is restored by copy by hand), never `git checkout --`,
+  never write under `.git/heraklios/`, and finish with `git status --short`
+  clean;
```
The same rule in every agent's brief, with the ban on writing the records (B13).
Second reading: agrees.

**16.** `.claude/skills/drain/SKILL.md:6`
```diff
@@ -6 +6 @@ metadata:
-  version: 0.1.1
+  version: 0.1.2
```
The version the spec asks for.
Second reading: agrees.

**17.** `.claude/skills/drain/SKILL.md:68-70`
```diff
@@ -67,0 +68,3 @@ before.
+4. In the worktree of each covered intent that has one, run `npm run mutant --
+   --status`. A record is handled as `/auto` step 1 does (§128): restored, or
+   that intent stops with `auto_stopped: mutant left in worktree`.
```
`/drain`'s start looks for a left mutant too, and points to `/auto` instead of repeating the rule (B12).
Second reading: objection, it stops an intent whose reviewer is running a mutant right now (F14).

**18.** `.claude/skills/drain/SKILL.md:88-90`
```diff
@@ -85,2 +88,3 @@ before.
-4. **Heavy steps one at a time**, across all runs and agents: `npm run verify`
-   and mutant re-checks, `npm run e2e`, a live check, a trace or build a plan
+4. **Heavy steps one at a time**, across all runs and agents: `npm run verify`,
+   `npm run mutant` (each one runs the full suite; `npm run verify:covered` is
+   not heavy, it runs nothing), `npm run e2e`, a live check, a trace or build a plan
```
Right: a mutant is a full suite run, and `verify:covered` never starts one (B13, AC9).
Second reading: agrees.

**19.** `.claude/skills/konmari/SKILL.md:6`
```diff
@@ -6 +6 @@ metadata:
-  version: 0.1.2
+  version: 0.1.3
```
The version the spec asks for.
Second reading: objection, both KonMari agents still stamp 0.1.2 (F17).

**20.** `.claude/skills/konmari/SKILL.md:34-36`
```diff
@@ -33,0 +34,3 @@ Read `intents/<id>-<slug>/metadata.yml` in the worktree. Stop and say why if:
+Then run `npm run mutant -- --status` in the worktree. A record is a mutant an
+interrupted run left (§128): handle it as `/auto` step 1 does before going on.
+
```
The tidy-up never starts on code with a mutant in it (B12).
Second reading: objection, a branch without the script (F13).

**21.** `.claude/skills/konmari/SKILL.md:59-61`
```diff
@@ -56,2 +59,3 @@ In the worktree, one heavy command at a time:
-   description (restore by copy, never `git checkout --`); each must still be
-   killed;
+   description with `npm run mutant -- --file <path> --find <text> --replace
+   <text> --name <M-id>` (it restores by copy; never `git checkout --`); each
+   must still be killed;
```
Same check with the tested command (B13). It lacks the warning about a crashed suite (F2).
Second reading: objection, a mutant that only e2e kills survives here and discards a good tidy-up (F16).

**22.** `.claude/skills/konmari/SKILL.md:119-121`
```diff
@@ -115,2 +119,3 @@ an agent on the owner's words in a comment); never touch a real `saves/`
-folder; never raise the lint warning cap; restore mutants by copy; finish with
-`git status --short` clean.
+folder; never raise the lint warning cap; run mutants only with `npm run
+mutant` (it restores by copy; never `git checkout --`); never write under
+`.git/heraklios/`; finish with `git status --short` clean.
```
The Safety section says the same as the other files (B13).
Second reading: objection, "only" contradicts the e2e exception (F16).

**23.** `.claude/skills/review/SKILL.md:6`
```diff
@@ -6 +6 @@ metadata:
-  version: 0.4.0
+  version: 0.4.1
```
The version the spec asks for.
Second reading: agrees.

**24.** `.claude/skills/review/SKILL.md:18`
```diff
@@ -18 +18 @@ be current.
-Stamp: `<!-- generated-by: heraklios/review@0.4.0 -->` as the first line of
+Stamp: `<!-- generated-by: heraklios/review@0.4.1 -->` as the first line of
```
The stamp follows the version; `templates-docs.test.mjs` checks both.
Second reading: agrees.

**25.** `.claude/skills/review/SKILL.md:71-74`
```diff
@@ -71,2 +71,4 @@ expensive one and the one that has mattered most here: one mutation per
-changed behavioural line, full suite each time, back up and restore files
-yourself (never `git checkout --`), end with `git status --short` clean.
+changed behavioural line, full suite each time, run with `npm run mutant --
+--file <path> --find <text> --replace <text> --name <M-id>` (§128: it restores
+by copy; never `git checkout --`), one at a time, after `npm run mutant --
+--status` says `no mutant`; end with `git status --short` clean.
```
The reviewer's own verify (section 1) is untouched, so only the coordinator can skip (B5, B13).
Second reading: objection, a branch without the script (F13).

**26.** `.codex/agents/heraklios-konmari.toml:45-47`
```diff
@@ -45,2 +45,3 @@ in metadata.yml; do not edit spec.md or plan.md; never touch a real saves/
-folder; restore mutants by copy, never git checkout --, and finish with git
-status --short clean; never kill a process you did not start.
+folder; try a mutant only with npm run mutant (it restores by copy), never git
+checkout --, never write under .git/heraklios/, and finish with git status
+--short clean; never kill a process you did not start.
```
The Codex KonMari agent says the same as the Claude one (B13, G1 a).
Second reading: agrees.

**27.** `REVIEW-POLICY.md:334-338`
```diff
@@ -334,3 +334,5 @@ Each pass reports `pass`, `findings`, or `not run` (with why).
-   diff, one per changed behavioural line; revert each, run the full suite,
-   confirm something fails. Guard the harness (assert the file actually
-   changed). Report killed/survived per line. Fixes must carry a test that
+   diff, one per changed behavioural line; run each with `npm run mutant --
+   --file <path> --find <text> --replace <text>` (§128: it runs the full suite,
+   guards the harness by checking that the file changed, and restores by copy;
+   never `git checkout --`), confirm something fails, and end with `git status
+   --short` clean. Report killed/survived per line. Fixes must carry a test that
```
Pass 4 asks for the same work, done by the command. No tier, gate or merge rule changes.
Second reading: agrees.

## Live check

- owed: rule 3. Not-checked items 1 and 2 are runtime behaviour of the final code.
- Heavy steps, one at a time. `<worktree>` is `<worktrees>/128-skip-redundant-coordinator-verify`; `<main>` is the main checkout. No dev server is needed.
- The plan's step 2 cannot work as written. `npm run deliver` refuses to run in a worktree, and the main checkout still has the old script. Step 4 below gives a command that works; I ran it.
- steps:
  1. [agent] In `<worktree>`, with `git status --short` empty, run `npm run verify`, then `npm run verify:covered -- --commit $(git rev-parse HEAD)`. — you should see: verify exits 0; the second prints `covered: <hash> tree <tree>, green, <F> files, <T> tests, <W> warnings, <time>` with exit 0, and F, T and W equal verify's own output.
  2. [agent] Run `npm run verify:covered -- --commit HEAD~1`. — you should see: `not covered: --commit HEAD~1 is not HEAD …`, exit 3.
  3. [agent] Save a copy of `src/engine/dice.ts` outside the repository. From a script, start `node scripts/mutant.mjs --file src/engine/dice.ts --find "rng() * 6" --replace "rng() * 7" --name LIVE` in `<worktree>` and keep its pid. After about 12 seconds hard-kill that pid, then stop the child processes it started, by their ids. Run `npm run sessions -- --no-fetch`. — you should see: `mutant` in the `dirty` column of the §128 row, and under the table `§128: mutant LIVE in src/engine/dice.ts since …; npm run mutant -- --restore in <worktree>`.
  4. [agent] From `<main>`, run `node <worktree>/scripts/deliver.mjs 128 --dry-run`. Never leave out `--dry-run`. — you should see: `WOULD STOP start  mutant LIVE is left in src/engine/dice.ts …`, and nothing changed.
  5. [agent] In `<worktree>`, run `npm run verify`. — you should see: `verify refused: mutant LIVE is left in src/engine/dice.ts …`, exit 1, no step run.
  6. [agent] Run `npm run mutant -- --restore`, then `npm run mutant -- --status` and `git status --short`. — you should see: `mutant LIVE in src/engine/dice.ts restored`, `no mutant`, an empty status, and the file equal to the saved copy byte for byte.
  7. [agent] Run `npm run -s mutant -- --file src/engine/dice.ts --find "Every die in the game" --replace "Each die in the game" --name NOOP` (a comment, so no test can fail; 3 to 5 minutes). — you should see: `NOOP: survived, <F> files, <T> tests`, exit 3. Today it says `killed`; this checks the fix of F1.
  8. [agent] In Git Bash, run `MSYS_NO_PATHCONV=1 npm run mutant -- --file src/engine/dice.ts --find "Every die in the game" --replace "// Every die in the game" --name ARG` (inside a comment, so no test can fail). — you should see: the applied text printed with both slashes, and `ARG: survived`, exit 3. This checks the fix of F12.

## Not checked

1. The live-check steps on the reworked code. I ran steps 1 to 6, or close variants, on 2db216ee only.
2. A crash of a worker in the real, full suite. I crashed vitest only in a small throwaway repository.
3. A closed console window, a logoff and a sleeping machine during a mutant run. I tried a hard kill and a real Ctrl+C.
4. Another operating system. Everything ran on Windows. Mutants R3 and T4 can only matter where a process ends by a signal.
5. An `/auto`, `/drain` or `/konmari` session that follows the new texts. I read them; I did not run a session.
6. Files that git ignores. A change in an ignored file that a test reads would not make the tree "not clean". I know of no such test.
7. Tampering. An agent with a shell can write a false record by hand. The spec accepts this, and the texts forbid it.
8. `npm run e2e` was not run: no path under `src/` or `e2e/` changed (I confirmed this).

---
Evidence: what the verdict rests on.

## Passes

| # | Pass | Result |
| --- | --- | --- |
| 1 | Intent and plan match | findings (F4, F13 to F16). The implementer's listed divergences are sound |
| 2 | Type check | pass |
| 3 | Rulebook fidelity | not run — tooling, no rulebook rule |
| 4 | Tests prove the rule | findings (4: F1, F2, F3, F12) |
| 5 | Engine/presentation boundary and conventions | pass — no path under `src/` |
| 6 | Numbers in prose | pass — the Progress counts are right for all eleven files listed below |
| 7 | Documentation | findings (F5, F6, F17) |
| 8 | Guardrails and hygiene | pass — 17 warnings, cap 17, not raised; no new dependency |
| 9 | Repository-specific footguns | pass — both decision functions return on every branch |
| 10 | Architecture | pass — pure `-lib` files, shell in `-io` and the commands, `warningCount` imported and not copied; no `konmari.md` yet |

Tier: Reviewed. The path table sets it (`REVIEW-POLICY.md`, `.claude/agents/**`, `.codex/agents/**`, `.claude/skills/**`), and `review_tier: reviewed` says the same.

Do the tests prove the rules? For the skip decision (`coveredVerdict`), the restore table, `deliver`, `sessions` and the stop reason: yes. For the facts that feed the decision (clean before the run, the modules marker) and for several guards of the mutant command: they only pass (F3).

The other points the coordinator asked about:
- **Colour and a real terminal:** parsed correctly. I ran verify and a mutant with `FORCE_COLOR=1`, and verify in a real console window (`isTTY` true). The counts were readable each time. The unit test for coloured red output proves nothing yet (F3, L12).
- **Codex and Claude reviewer definitions:** they do not contradict each other. The Codex one is read-only ("Do not modify files"), so it runs no mutants, as G1 a decided. Both still run or ask for verify, and neither may skip it.
- **All rule texts:** they agree that only `/auto` step 6 may skip, except step 5a (F4) and `sdlc.md` (F5).

## Type check

```
> heraklios@0.1.0 check:intent
> node scripts/check-intent.mjs

type-check: PASS (intent 128, feature)
  note:  33 file(s), 1772 line(s) changed outside intents/.
  note:  updates from main: 1
```

Exit 0. `./node_modules/.bin/tsc --noEmit` also exits 0.

## Mutants

93 mutants, each an exact replacement that matched once. Each ran against its related test files. The 30 survivors then ran together against the full suite: 182 files passed, 2908 tests passed, 2 skipped. `git status --short` was clean afterwards.

**Must be killed by the rework (F3):**

| Mutant | Result |
| --- | --- |
| R5 `scripts/verify-run.mjs:53` drop `!before.dirty.length && ` | survived |
| R7 `scripts/verify-run.mjs:62` record `modules` without comparing | survived |
| I4 `scripts/verify-record-io.mjs:25` `: null` → `: 'none'` | survived |
| L12 `scripts/mutant-lib.mjs:43` do not strip colour | survived |
| M1 `scripts/mutant-io.mjs:30` unreadable record → `return null` | survived |
| M5 `scripts/mutant-io.mjs:101` changed-file check → `if (false)` | survived |
| M8 `scripts/mutant-io.mjs:115` drop the `phase: 'restoring'` write | survived |
| M9 `scripts/mutant-io.mjs:118` hash check after restore → `if (false)` | survived |
| T3 `scripts/mutant.mjs:81` drop `if (!restored.ok) return 4` | survived |
| K1 `package.json` script `mutant` → `mutants` | survived |
| K2 `package.json` script `verify:covered` → `verify-covered` | survived |

**Must be killed if F2 a is chosen:**

| Mutant | Result |
| --- | --- |
| L9 `scripts/mutant-lib.mjs:45` `code === 0` → `code !== 1` | survived |
| T4 `scripts/mutant.mjs:75` `run.code === null` → `false` | survived |

**May stay, with the reason:**

| Mutant | Result |
| --- | --- |
| V4 `scripts/verify-record-lib.mjs:22` do not strip lint colour | survived — same answer, the colour codes are outside the matched text |
| V9b `scripts/verify-record-lib.mjs:49` drop `!r.modules` | survived — still not covered, only the reason text differs |
| I3 `scripts/verify-record-io.mjs:19` leave the untracked list out of `dirtyHash` | survived — nothing reads `dirtyHash` |
| I5 `scripts/verify-record-io.mjs:36` throw on a bad line | survived — safe direction, verify then runs |
| R1 `scripts/verify-run.mjs:27` never set `FORCE_COLOR` | survived — colour only; checked by hand in a console |
| R3 `scripts/verify-run.mjs:47` `code ?? 1` → `code ?? 0` | survived — not reachable through a shell on Windows |
| R4 `scripts/verify-run.mjs:53` drop the head comparison | survived — a moved HEAD fails the later head rule anyway |
| M2 `scripts/mutant-io.mjs:53` EPERM → not alive | survived — needs another user's process |
| M4 `scripts/mutant-io.mjs:98` always write the backup | survived — matters only when two runs start at the same instant |
| M6b `scripts/mutant-io.mjs:111` drop the `startedAt` comparison | survived — matters only when a pid is reused |
| M14 `scripts/mutant-io.mjs:80` drop the outside-the-worktree check | survived — the tracked-file check should refuse too, with another message |
| M15 `scripts/mutant-io.mjs:161` do not stop the suite on a signal | survived — Ctrl+C reaches the whole console; checked by hand |
| M15b `scripts/mutant-io.mjs:164` signal exit always 1 | survived — optional |
| T1 `scripts/mutant.mjs:64` do not install the signal handlers | survived — AC5 asks only for the handler; checked by hand with a real Ctrl+C |
| T6 `scripts/mutant.mjs:52` `--restore` failure exits 0 | survived — optional, easy to add beside T3 |
| X4 `.claude/skills/auto/SKILL.md:302` "do **not** run" → "run" | survived — AC9 pins names only; worth adding a check |
| X5 `.claude/skills/auto/SKILL.md:304` "or any error: run" → "go on" | survived — same |

**Killed (63):**

| Mutant | Result |
| --- | --- |
| V1 first summary instead of last | killed by verify-record-lib › takes the last summary |
| V2 do not strip test colour | killed by verify-record-lib › strips colour |
| V5 `exit !== 0` → `exit > 2` | killed by verify-record-lib › a red latest run |
| V6 step list not compared | killed by verify-record-lib › a run of other steps |
| V7 `clean` not checked | killed by verify-record-lib › a tree dirty at that run |
| V8a, V8b, V8c drop files, tests or warnings from the readable check | killed by verify-record-lib › unreadable files, tests, warnings |
| V9a drop `!modulesNow` | killed by verify-record-lib › no modules marker now |
| V10 modules not compared | killed by verify-record-lib › a modules change |
| V11 node not compared | killed by verify-record-lib › a node change |
| V12 `--commit` not compared | killed by verify-record-lib › --commit other than HEAD |
| V13 oldest record on HEAD | killed by verify-record-lib › takes the latest record on HEAD |
| V14 latest record on any HEAD | killed by verify-record-lib › ignores a later record on another HEAD |
| V15 dirty now not checked | killed by verify-record-lib › a dirty tracked file |
| V16 mutant record not checked | killed by verify-record-lib › a mutant record |
| I1 keep 21 | killed by verify-run › keeps the last 20 records |
| I2 ignore untracked files | killed by verify-run › is not clean when the tree is dirty |
| I6 keep the oldest 20 | killed by verify-run › keeps the last 20 records |
| R2 drop stderr | killed by verify-run › appends a record of a green run |
| R6 drop the "clean after" check | killed by verify-run › is not clean when the tree is dirty |
| R8 do not stop at the first red | killed by verify-run › stops at the first red step |
| R9 always exit 0 | killed by verify-run › stops at the first red step |
| R10 do not refuse with a mutant | killed by verify-run › refuses while a mutant record exists |
| R11 swap lint and test output | killed by verify-run › appends a record of a green run |
| C1 exit 1 instead of 3 | killed by verify-covered › is not covered after a commit… |
| C2 mutant always null | killed by verify-covered › while a mutant record exists |
| C3 dirty always empty | killed by verify-covered › is not covered after a commit… |
| C4 `--commit` ignored | killed by verify-covered › is not covered after a commit… |
| L1 allow a line break in `--replace` | killed by mutant-lib › a newline in replace |
| L2 allow replace equal to find | killed by mutant-lib › replace equal to find |
| L3, L4 allow 2 or overlapping matches | killed by mutant-lib › refuses 2 occurrences |
| L5, L6, L7, L8 each rule of the restore table | killed by mutant-lib › restoreAction |
| L10 "+N more" one too high | killed by mutant › a killed run… |
| L13 always "running" | killed by mutant › interrupted… |
| M3 mutant before record | killed by mutant › writes the backup and the record before… |
| M6 restore another run's mutant | killed by mutant › writes the backup and the record before… |
| M7 backup hash not checked | killed by mutant › the backup does not hash to the original |
| M10 git status not checked | killed by mutant › the restored file is not clean in git |
| M12, M13 allow an untracked or modified file | killed by mutant › refuses, changing nothing |
| M18 the record is not a lock | killed by mutant › writes the backup and the record before… |
| T2 do not restore | killed by mutant › a killed run… |
| T5 a survivor exits 0 | killed by mutant › a survived run… |
| T8 allow a second apply (`mutant-io.mjs:78`) | killed by mutant › interrupted… |
| D1, D2, D3, D4, D6 `deliver`: main, worktree, stop, dry-run line, dry run goes on | killed by deliver › stops at start before the first write |
| S1 no `mutant` cell | killed by session-lib › shows 'mutant' in the dirty column |
| S4 no `--json` field | killed by session-lib › gives the table rows as data |
| S2, S3 no line, no lookup | killed by sessions › names a mutant left in a worktree |
| P1 remove the stop reason | killed by stops-lib › every reason the auto skill writes is in a list |
| K3 the old `verify` chain | killed by verify-run › runs exactly build, lint and test |
| X1, X2, X3 texts of `/auto` 5.4, `/konmari` §1, `/drain` item 4 | killed by mutant-rules-docs |

Runs with the change's own command over the full suite: NOOP (a comment) survived with `npm run mutant`; the same mutant was "killed" with `npm run -s mutant` (F1).

## Verified myself vs. taken on trust

**Verified myself**
- `npm run verify` (not silent) in the worktree at 2db216ee: exit 0, 182 files, 2910 tests (2908 passed, 2 skipped), 17 warnings, 0 errors.
- The record it wrote holds the same numbers, the right head and tree, and `clean: true`. `npm run verify:covered -- --commit 2db216ee` answered `covered`, exit 0. With `6072b1f7` and with `main` it answered `not covered`, exit 3.
- `npm run check:intent`: PASS.
- In a throwaway repository, `verify:covered` refused: no record, a dirty tree now, a tree dirty at the run, a new empty commit, an unreadable count, an unreadable mutant record, and another worktree on the same commit.
- In the same repository, real vitest runs through `npm run mutant`: killed, survived, load error, coloured output, a deleting replace, shell characters in the text, a dead worker, out of memory, and four refusals.
- Interruptions there: a hard kill (record and mutant found, verify and a second run refused, `--restore` exact), a kill during a restore (`phase restoring`, `--restore` finished it), and a real Ctrl+C in its own console (restored, exit 1, no process left).
- In the real worktree: a mutant on `src/engine/dice.ts` hard-killed while the suite ran. `sessions`, `verify`, `--status` and `--restore` behaved as the spec says, and the file came back byte for byte. With a second left mutant, the branch's `deliver` dry run said `WOULD STOP start`. The main checkout did not change.
- F1: the failure, one fix that does not work and one that does.
- The Progress test counts for verify-record-lib, mutant-lib, mutant, verify-run, verify-covered, mutant-rules-docs, stops-lib, session-lib and sessions (by running them) and deliver (41, by counting its cases). Every new script is under 500 lines.
- No `src/` or `e2e/` path changed.
- I changed tracked files only for mutants and for the two trial fixes of F1, and restored each by copy. At the end: `git status --short` empty, `no mutant`, HEAD 2db216ee. I committed, pushed and recorded nothing.

**Coordinator**
- **Coordinator, re-run:** `npm run verify`: exit 0, 182 files, 2908 passed and 2 skipped, 17 warnings. The same as the reviewer's. This is also the plan's subtask 10: `npm run verify:covered -- --commit HEAD` then printed `covered: 2db216e tree 2536d80, green, 182 files, 2910 tests, 17 warnings, 2026-12-22T20:54:02Z`, exit 0, and `--commit HEAD~1` gave `not covered`, exit 3.
- **Coordinator, re-run:** `npm run check:intent`: PASS, as above.
- **Coordinator, re-run:** the 30 survivors together against the full suite: 182 files and 2908 tests passed, so all 30 still survive. Files restored from copies; the worktree is clean.
- **Coordinator, re-run:** F1: 1 failed and 8 passed with `npm_config_loglevel=silent`, 9 passed without. F2: a suite command that prints vitest's crash output and exits with 1, then with 134, gives `killed, test unreadable` and exit 0 both times.
- **Coordinator, run:** F12 and the missing script of F13, as described there.
- Not repeated: the 63 killed mutants and the interruption tests.

**Taken on trust**
- That the full verify of the update from `main` (ff409686) was green. Its record in the worktree agrees, but I did not repeat it.
- That the red `npm run -s update-branch` had this cause. The record of a red test step on 6072b1f7 fits.
- That the vitest and eslint fixtures were copied from real runs. Their form matches the real output I saw.
- `sampled:` is `no` because the verdict is `rework`.
