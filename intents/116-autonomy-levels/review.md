<!-- generated-by: heraklios/review@0.4.0 -->
# §116 review, round 3 — An autonomy level, chosen when an intent is accepted, lets low-risk intents approve their own live check and deliver themselves

**What changed.** An intent that a maintainer sets to `autonomy: deliver` can have its all-agent live check recorded and its merge into local `main` made by the coordinator; "push main" sends the merges and "undo §<id>" reverts one.

**Verdict.** rework — 8 findings need rework, 0 of them your decision. Four are HIGH: F1 from the first reader, F6 and F7 from the second reading, and F3, which both readers found.

**You.** The three automatic rounds are used up. `116 by hand` has F1 to F4 and F6 to F9 fixed on the branch, followed by a fresh review of that change. Until then, set no intent to `autonomy: deliver`.

verdict: rework
tier: reviewed
reviewed-commit: 0869fd13
round: 3
sampled: no
run: auto
live-check: owed
diff-read: needed — most of the 28 hunks on Reviewed paths change what the coordinator may do without a person's word, over the policy's "more than about ten"

The tier comes from input 1, the paths: `REVIEW-POLICY.md` and seven files under `.claude/skills/**`.

## Findings

Round 2's findings are closed for the cases they reported (table under "Verified myself"). F1 to F3 are gaps around an undo; F6 to F9 come from the second reading, and the coordinator reproduced F6 and F7. I reproduced F1 and F2 by running the branch's real scripts in throwaway repositories with a bare local origin. F3 is a contradiction between the skill's text and the records those scripts leave.

**F1 · HIGH** `scripts/deliver.mjs:93-103` (`checkStart`), `scripts/deliver-push.mjs:56` (`startCheck`) — an undo made on the other computer is not seen, and the intent is booked as delivered without its work.
- `startCheck` asks "was this undone?" before `syncMain` fetches and fast-forwards `main`. After the sync only `unbooked` is asked again.
- What I ran: §61 is delivered by auto, undone and sent with "push main" from clone B. In clone A, whose `main` is behind, `/deliver 61` fast-forwards and says "already merged". It books §61 `done`, pushes, and removes the worktree, the local branch and the remote branch. §61's file is not on `main`.
- Second form: clone A's branch has one more commit. `/deliver 61` stops at a merge conflict and prints a plain `git rebase origin/main`, which drops the undone commits. After a new review, `/deliver 61` publishes only the later commits and books `done`.
- The lost commits stay in `main`'s history under the revert, so they can be recovered, but nothing tells anyone to look.
- `--auto` is safe here: "push main" stops on a conflict.

Blocks: yes.
Needs rework: ask again after the sync, next to `refuse(unbooked)`: `if (!auto) refuse(undoneProblem(root, loc));`, with `undoneProblem` exported. I tried this line on a scratch copy: both forms stop with the right command, and following it in the second form puts all the work on origin. Add a test with two clones that checks the files, the record and the branch.

**F2 · MEDIUM** `scripts/queue-lib.mjs:156`, `scripts/drain-lib.mjs:57` (`gateClearsStop`), `tools/orchestrator/orchestrator-lib.mjs:80` and `:157`, `.claude/skills/auto/SKILL.md` step 7 — an approval from before an undo still counts as recorded in the inbox, the queue, the page and the skill.
- After an undo and the printed rebase, the branch carries the old `live_checked:` line again. `check:intent` and `deliver` treat it as not recorded (round 2 F3). These four places do not.
- What I saw with a new round that owes a live check, stopped at `live check owed`: the inbox says "Nothing waits on you.", the queue says `live_checked: true`, and the dry run says WOULD STOP. Called directly, the page's logic refuses "Record live_checked" ("already set") and proposes "Ship (dry-run first)".
- `/auto` step 7 says "When `live_checked:` is already recorded, run neither and go to step 8", so a run skips the new check and then stops at a blocked dry run.
- Nothing unapproved is delivered. But the owed approval is hidden from the maintainer, and the page cannot record it.

Blocks: no on its own; it belongs in the same rework.
Needs rework: use `liveCheckUndone` where these places read `live_checked`, and say in step 7 that an approval from before an undo does not count. Test the inbox and the page's `gateAllowed` after undo and rebase.

**F3 · HIGH** `.claude/skills/auto/SKILL.md:50-53` (step 0) and `:67-71` (step 1) — after an undo the skill reads `main`'s copy for ever, so the rebuilt branch's rounds and stops are not seen.
- Both places say that once `main` holds a `Merge §<id>:` commit, "reverted or not", the run reads `main`'s copy. Only writing goes back to the branch after a rebuild.
- In my run, after undo, rebuild and a new round 3, the branch says `auto_round: 3` and `auto_stopped: decision needed`. `main` still says `undone, rebase needed`, with no round.
- A run that follows the text sees neither the open decision nor the used rounds, so the limit of three starts again. The inbox reads the branch and says something else.
- The rebuild also loses the used rounds: the printed advice carries over `autonomy:` and `live_checked:`, not `auto_round:` (second reading).

Blocks: no on its own; it belongs in the same rework.
Needs rework: end the rule when the branch is rebuilt: once `npm run deliver -- <id> --dry-run` no longer says the branch holds the reverted commits, read the branch's copy again. Carry `auto_round:` over in the rebuild advice. Pin the sentence in `scripts/gate-forms-docs.test.mjs`.

**F4 · LOW** tests — five guards on an undo or a level can be removed without a red test. The code is right today. What would go wrong without each:
- `g23` `deliver-push.mjs:243`: an undo would accept an intent when only one of its merges is on origin, and revert published work.
- `m7` `main-story.mjs:65`: a level lowered on `main` before any merge would no longer stop `--auto`.
- `p3` `deliver-batch-lib.mjs:33`: `Revert §70:` would count as an undo of §7, so §7's unbooked merge could be published.
- `p2` `deliver-batch-lib.mjs:29`: a booking subject could close another intent's merge.
- `g8` `deliver-push.mjs:97`: with two undone merges, a branch that still holds only the first would not be refused.

Blocks: no.
Needs rework: one test for each. The rework should kill `g23`, `m7`, `p2`, `p3` and `g8`.

**F5 · LOW** Worth a look (no change needed). Each needs a step by hand or fails safe:
- **A red auto merge reverted by hand with git's own subject** (`Revert "Merge §61: …"`). The scripts read only `Revert §61:`, so `/deliver 61` books §61 `done` and deletes the branch while its work is reverted. This also happens on `main` without §116, by reading. A cheap guard is to stop on a revert subject that names a `Merge §<id>:`.
- **A revert of the undo, by hand.** The content comes back and "push main" sends it, but "undo 61" then says there is nothing to undo.
- **A squash named `Merge §61: …`.** It blocks other deliveries. The undo commits its revert and then ends with a raw git error, and `/deliver 61` gives the same error.
- **A hand merge with another subject.** It is not recognised, and the next delivery publishes it. This was so before §116.
- **A branch rebuilt after commits were pushed to it.** `push-branch` is rejected, and `/deliver` advises a fast-forward that cannot work. Any rebase of a pushed branch has this gap (§112).
- **A bare `supervised` written by hand on `main`.** `check` and `--auto` do not see it until `update-branch` brings it to the branch, which `/auto` does before each of its checks. The second reading raised it too; only the short time between that update and the check is left.
- **A dry run while another intent is unbooked.** It says `note … ok`, so step 8 can end at "ready: `/deliver <id>`" when the delivery will stop.
- **A combined message such as "spec accepted 81 /auto 81".** `--run` refuses it. The skill could say to pass only the `/auto` or `/drain` part.
- **Judged steps written in an unusual form** (`- **3.** […]`, `2a. […]`, a table or a heading). They are ignored when they also have no result line. That takes two slips. A cheap guard is to refuse when the section holds a judged or owner-only tag outside the counted steps.
- **"Push main" after a hand push.** It also sends other local commits on `main`, and it keeps a branch that has later work.

**F6 · HIGH** `scripts/autonomy-lib.mjs:343`, `.claude/skills/auto/SKILL.md` step 7 — an approval of an earlier round lets a later round deliver itself (second reading).
- `check <id> deliver` and `--auto` only ask whether `live_checked:` is filled in. Step 7 says: when it is already recorded, go to step 8. Nothing clears it when a new round starts.
- What I ran: round 1 owes a live check with a step you must judge, and you approve it. Round 2 brings new code and owes the check again. `check 61 deliver` says "eligible", `--auto` merges, and the new code is on `main`.
- So code that nobody approved is merged on an old approval, and the judged step is skipped. The spec says the level never covers such a step.
- A plain `/deliver` has the same gap on `main` today, which §137 closes. There a maintainer still says `/deliver`; here nobody does.

Blocks: yes.
Needs rework: under the level, a recorded approval counts only when it was made after the current review's `reviewed-commit`. Otherwise `check` and `--auto` refuse, and the run stops with `live check owed`. §137 later makes this the rule for every delivery. Test it with two rounds.

**F7 · HIGH** `scripts/deliver.mjs` (the already-merged path), `.claude/skills/auto/SKILL.md` step 8, `.claude/skills/deliver/SKILL.md` — a red automatic merge can be finished and published without any live-check approval (second reading).
- After a red `verify`, the run lowers the level, and that empties the `by-auto` `live_checked:` so that you approve it instead (A3). `/deliver <id>` then finds the branch merged and skips every precondition.
- What I ran: record by auto, red `--auto`, lower, `/deliver 61`. It books §61 `done` and pushes, with an empty `live_checked:` and a review that says `live-check: owed`. Words given with `--live-checked` would be ignored as well.

Blocks: yes.
Needs rework: finishing such a merge stops while the review owes a check and `main`'s record has no approval. With `--live-checked` it writes your words to `main`'s record first. The two skills say to ask for it.

**F8 · MEDIUM** `.claude/skills/auto/SKILL.md` steps 1, 8 and 9, `scripts/deliver-push.mjs:56` — four places where a run that follows the text to the letter goes wrong or gets stuck (second reading; read in the code, the first one reproduced).
- While another delivery waits for "push main", the dry run of an undone intent prints only that. The row for `undone, rebase needed` sends the run there for the rebuild commands, and they are missing.
- Step 8 writes `ready for /deliver` before the level's own path. Step 9 lowers the level on that stop, so the check that follows says not eligible, and the level never delivers.
- Step 9 says to write every stop on the branch and push it. After an automatic merge that adds a commit `main` lacks, and "push main" can then no longer remove the worktree.
- If the session closes after `--auto` and before its stop is written, the next `/auto` writes on the branch, and a second merge of the same intent becomes possible.

Blocks: no on its own; it belongs in the same rework.
Needs rework: print the rebuild commands also while a batch waits. Put the level's path before the `ready` stop, and clear an old stop first. While `main` holds a merge of the intent that is not undone, write only on `main`. Pin the sentences.

**F9 · LOW** `.claude/skills/drain/SKILL.md:119`, `CLAUDE.md:113` — two sentences forbid what the rest allows (second reading).
- The drain says "Words that name no id authorise nothing", but "push main" names none and is what the inbox tells you to say.
- `CLAUDE.md` says no agent ever raises the level. `intents/README.md` lets an agent record it on your words ("accept 121, autonomy deliver").

Blocks: no.
Needs rework: except "push main" in the first; "without a maintainer's words naming the level and the id" in the second.

## The change

- A new `autonomy:` line holds the level. `npm run autonomy` checks it, records the live check `by-auto`, or lowers the level. Nothing in it raises a level.
- `npm run deliver` gets `--auto` (merge, verify and book, with no push), `--push` ("push main") and `--undo` ("undo §<id>").
- Since round 2, all scripts read what happened to an intent from one place, `storyOf`: the subjects of `main`'s commits, oldest to newest. Undo reverts every live merge of the intent. The refusals read `main`, not the branch tip. An approval from before an undo counts as not recorded in `check:intent`, `deliver` and `npm run autonomy`.
- When the branch took `main` in, the undo prints a cherry-pick instead of a rebase.
- Outside `intents/`: 70 files, 4820 changed lines (from `check:intent`). `src/` is untouched.

## Read before approving

All 28 hunks on Reviewed paths, the 5 in `CLAUDE.md`, and the code that fixes the HIGH findings of rounds 1 and 2.

### Reviewed paths

#### `.claude/skills/auto/SKILL.md` (12)

```diff
@@ -29,2 +29,2 @@ to another id, and it covers none of these, which stay the maintainer's:
-- `live_checked` (the maintainer approves the live-check result, step 7);
-- `/deliver` and every merge, push, branch deletion and worktree removal (the one push you do make is the intent's own branch through `npm run push-branch -- <id>`, steps 1, 5, 5a, 8 and 9: never forced, never `main`, never another branch). The one merge you do run is `npm run update-branch -- <id>` (steps 5, 7 and 8, §123): it merges `main` into the intent's own branch (never a rebase, never another branch, never a conflict resolved), and the maintainer's `/auto <id>` or `/drain` message is that request, for that intent and that run.
+- `live_checked` (the maintainer approves the live-check result, step 7; the one exception is step 7's path under `intents/README.md` → "The autonomy level");
+- `/deliver` and every merge, push, branch deletion and worktree removal (the one delivery you do run is step 8's `--auto`, under `intents/README.md` → "The autonomy level"; the one push you do make is the intent's own branch through `npm run push-branch -- <id>`, steps 1, 5, 5a, 8 and 9: never forced, never `main`, never another branch). The one merge you do run is `npm run update-branch -- <id>` (steps 5, 7 and 8, §123): it merges `main` into the intent's own branch (never a rebase, never another branch, never a conflict resolved), and the maintainer's `/auto <id>` or `/drain` message is that request, for that intent and that run.
```
Second reading: agrees.
Opens the two exceptions: the live check at step 7 and the unpushed delivery at step 8.

```diff
@@ -33,2 +33,3 @@ You never run `/deliver` or `npm run deliver` except `npm run deliver -- <id>
---dry-run` at step 8. A subagent never records a gate: you write the one gate
-this skill allows, in this conversation.
+--dry-run` at step 8, and `npm run deliver -- <id> --auto` at step 8 under
+`intents/README.md` → "The autonomy level" (§116). You never raise a level. A subagent never records a gate: you write the one gate
+this skill allows (and, under "The autonomy level", step 7's `by-auto` live check, through its command), in this conversation.
```
Second reading: agrees.
Names the only new command that delivers, and forbids raising a level.

```diff
@@ -49 +50,4 @@ this skill allows, in this conversation.
-  branch in its worktree once spawned: read the worktree's copy then) and
+  branch in its worktree once spawned: read the worktree's copy then, unless
+  `main` already holds a `Merge §<id>:` commit: from then on read `main`'s copy,
+  `git show main:intents/<id>-<slug>/metadata.yml`, where an automatic
+  delivery's stops and a lowering are) and
```
Second reading: objection, now part of F3.
Right for a waiting or red merge. It has no end after an undo and rebuild: F3.

```diff
@@ -62,0 +67,5 @@ this skill allows, in this conversation.
+   Once `main` holds a `Merge §<id>:` commit, reverted or not, read `main`'s
+   copy (step 0). For the stops `delivered, push pending`, `undone, rebase
+   needed` and `red verify after the auto merge`, write nothing on the branch
+   (no `auto_authorized`, no resume commit): report what the table says. An
+   `undone` run writes again only once the branch is rebuilt after "rebase <id>".
```
Second reading: objection, now part of F3 and F8.
Keeps a resumed run from moving the branch tip. The same gap as above: F3.

```diff
@@ -118,0 +128,3 @@ the build step, then round 1.
+| delivered, push pending | nothing to resume: report that "push main" sends it and "undo §<id>" reverts it (`/deliver`) |
+| undone, rebase needed | only after the maintainer's "rebase <id>": in the branch's worktree, run the commands `npm run deliver -- <id> --dry-run` prints (a rebase with `--reapply-cherry-picks`, or, when the branch took `main` in, `git switch -C <branch> main` and a `git cherry-pick`; a plain rebase drops the work), then **a new round** |
+| red verify after the auto merge | the maintainer chooses: "undo §<id>", or the cause cleared and their `/deliver <id>` |
```
Second reading: objection, now F8 (the rebuild commands).
The three new stops. Each waits for a maintainer's words.

```diff
@@ -332,0 +345,13 @@ a finding, and it goes to rework first (step 5, against the same cap).
+- **Under `autonomy: deliver`** (`intents/README.md` → "The autonomy level"),
+  before that stop: `npm run autonomy -- check <id> live-check --recheck <n,m>`
+  (the two steps you re-ran). Exit 0: `npm run autonomy -- record-live-check
+  <id> --recheck <n,m> --run "<the run's message without its slash>"
+  --trailer "<your attribution line>"` (`"auto 116"` or `"drain"`: Git Bash
+  rewrites an argument that starts with `/`, and the script adds it),
+  `npm run push-branch -- <id>`, and go on
+  to step 8. This is the only place the record is made (`/live-check` does not).
+  When `live_checked:` is already recorded, run neither and go to step 8.
+  Exit 2: stop with `live check owed` as below (step 9 lowers the
+  level). Exit 3: the branch predates §116; say "branch predates §116: autonomy
+  not applied", do not lower, stop as below. Exit 1 (of either command): stop
+  with `live check owed` and relay what it printed.
```
Second reading: objection, now F6.
The script decides, not the agent. "Already recorded" also matches an approval from before an undo: F2.

```diff
@@ -357 +382,4 @@ check is recorded or `not-needed`, and `npm run deliver -- <id> --dry-run`
-and does not even fetch. Report:
+and does not even fetch. Only a line marked `WOULD STOP` or `STOPPED` is in
+the way: a `note` line, such as `note start auto-delivered changes wait to be
+pushed`, is not (it is the batch, which `--auto` joins).
+Report:
```
Second reading: agrees.
Right for the batch. An unbooked merge of another intent is also only a `note` in a dry run (F5).

```diff
@@ -366,0 +395,21 @@ blocked` and relay it. Set `auto_stopped: ready for /deliver` and commit it, so
+**Under `autonomy: deliver`** (`intents/README.md` → "The autonomy level"), a
+clean dry run is not the end. Run `npm run autonomy -- check <id> deliver`. On
+exit 0, run `npm run deliver -- <id> --auto --trailer "<your attribution line>"`
+from the main checkout (a heavy step: it runs `verify`; in a drain, one at a
+time). It merges, keeps the worktree and branch, and pushes nothing. Then write
+`auto_stopped: delivered, push pending` into the intent's `metadata.yml` **on
+`main`**, commit it (`§<id>: auto stopped: delivered, push pending`) and report
+"push main" and "undo §<id>". A red `verify` after the merge: write
+`auto_stopped: red verify after the auto merge` on `main`, lower the level, and
+report "undo §<id>"; nothing is undone by you. A conflict: the same as `ship
+dry-run blocked`, with the commands `deliver` printed. The same stop when
+`npm run autonomy` exits 1, or `--auto` stops at `start` or `preconditions`
+after a clean check: relay what it printed. A stop at `bookkeeping`, after a
+green `verify`: the merge is on `main` unbooked, so write `auto_stopped: red
+verify after the auto merge` on `main` as for a red one, lower the level and
+relay it (the maintainer finishes it or undoes it). Exit 2: the run ends at
+"ready: `/deliver <id>`" as above, with the reason, and the level is lowered;
+when the lowering emptied a `by-auto` `live_checked:` it is not ready: stop with
+`live check owed` instead, the refusal as the reason.
+Exit 3: as above with "branch predates §116: autonomy not applied", not lowered.
+
```
Second reading: objection, now F7 and F8.
The delivery itself. `--auto` repeats every check, so a level changed in between stops it (I ran that).

```diff
@@ -369 +418,2 @@ branch deletion or worktree removal, even if the maintainer seems to imply it:
-only a `/deliver <id>` message does. The only push is the intent's own branch
+only a `/deliver <id>` message does. The one exception is the `--auto` delivery
+above, under `intents/README.md` → "The autonomy level". The only push is the intent's own branch
```
Second reading: agrees.
Repeats the exception where the rule stands.

```diff
@@ -376,0 +427,7 @@ On each stop, before you report:
+0. If the intent is at `autonomy: deliver` and the stop needs a person (every
+   stop except `blocked by`, `blocked_by record broken`, `spec drafted` and
+   `delivered`: `lowersAutonomy` in `scripts/stops-lib.mjs`), and also whenever
+   step 7's or step 8's check says not eligible (exit 2), but never after exit 3
+   (the branch predates §116, at step 7 or 8: nothing is lowered), run `npm run autonomy -- lower
+   <id> --reason "<reason>"` (`intents/README.md` → "The autonomy level"). It
+   edits `metadata.yml` without committing; the stop commit below carries it.
```
Second reading: objection, now F8.
One stop that needs a person ends the automatic path until a maintainer raises the level again.

```diff
@@ -418,0 +476,3 @@ Put these in the brief of each agent you launch, and keep them yourself:
+Your own exception, never an agent's: `npm run deliver -- <id> --auto` at step 8
+under "The autonomy level". The briefs keep the rule above as written.
+
```
Second reading: agrees.
Launched agents still may not deliver.

```diff
@@ -425 +485,3 @@ Every `review.md` of a run says `run: auto`. `sampled:` comes from
-approved (attested or reviewed) auto-run change gets a post-merge full read. `npm run sdlc:scan`
+approved (attested or reviewed) auto-run change gets a post-merge full read
+(a change delivered by auto, "The autonomy level", is counted on its own, every
+second one, and delivery sets its `sampled:`). `npm run sdlc:scan`
```
Second reading: agrees.
Every second automatic delivery gets a full read, and that read blocks the push.

#### `.claude/skills/deliver/SKILL.md` (1)

```diff
@@ -29,0 +30,30 @@ another.
+## Auto-delivered changes: push main, undo
+
+Under `intents/README.md` → "The autonomy level" (§116) a run may have merged
+into local `main` without pushing (`autonomy: deliver`).
+
+- **"push main"** is the request for `npm run deliver -- --push --trailer "…"`
+  (no id). It refuses while a sampled read of the batch is owed (relay the
+  words: `sampled read §<id> clean`, or `found — <what>`) or a merge is unbooked; else it verifies
+  `main`, pushes and removes the pushed worktrees and branches. It also sends
+  undone merges with their reverts when nothing else waits, and clears the
+  `push pending` stop of a batch that reached origin some other way.
+- **"undo §<id>"**, before the push, is the request for `npm run deliver -- <id>
+  --undo --words "<their words>" --trailer "…"`: one revert commit of every
+  merge of the id that is not on origin, the intent
+  back in review at `supervised`, its branch kept. A `review.md` with a recorded
+  `sample-result:` stays on `main`, so the reason stays readable. Before any delivery the
+  branch is rebased (a maintainer's "rebase <id>"), in its worktree, with the
+  command the undo prints: `git rebase --reapply-cherry-picks --onto main <old
+  merge base> <branch>`. A plain rebase drops the work. When the branch took
+  `main` in, the undo or the refusal prints `git switch -C
+  <branch> main` and a `git cherry-pick` of the branch's own commits instead:
+  run what is printed, never a rebase from memory. Then a new review
+  round. Once on `origin/main` it refuses: the forward fix is a new intent.
+- **While such merges wait**, `/deliver <id>` stops with "say `push main` first".
+  Relay it; never push them on your own. The one exception: `/deliver <id>` of an
+  auto merge that a red `verify` left unbooked verifies and books it without
+  pushing, and it goes out with "push main".
+- A merge of another id that is not booked stops `/deliver <id>` and `--auto`
+  too. An undone merge stops nothing.
+
```
Second reading: objection, now F7.
Matches what the scripts did in my runs. "Run what is printed" fails only where the script prints the wrong command (F1, second form).

#### `.claude/skills/drain/SKILL.md` (4)

```diff
@@ -34 +34,2 @@ recorded or done without a maintainer's words naming them:
-- `intent_accepted`, `spec_accepted` and `live_checked`;
+- `intent_accepted`, `spec_accepted` and `live_checked` (the one exception for
+  `live_checked` is `intents/README.md` → "The autonomy level");
@@ -37 +38,2 @@ recorded or done without a maintainer's words naming them:
-  `npm run deliver -- <id> --dry-run` at `/auto` step 8).
+  `npm run deliver -- <id> --dry-run` at `/auto` step 8, and `--auto` there
+  under `intents/README.md` → "The autonomy level").
@@ -40 +42 @@ A subagent never records a gate: the coordinator writes the two this skill
-allows, in this conversation. A feature's run still stops once for
+allows (and the `by-auto` live check of `intents/README.md` → "The autonomy level"), in this conversation. A feature's run still stops once for
```
Second reading: agrees.
The same two exceptions for a drain, and no others.

```diff
@@ -89,0 +92,5 @@ before.
+   **Automatic deliveries** (`autonomy: deliver`, `intents/README.md` → "The
+   autonomy level") run one at a time, blockers first, then by id (`nextDelivery`
+   in `scripts/drain-lib.mjs`), each checked again against the new `main`. A red
+   `verify` after one ends this drain's automatic deliveries: the others stop at
+   `ready for /deliver`. A drain never pushes: "push main" is a maintainer's.
```
Second reading: objection, now F9.
A red merge stops the others. The script enforces it too: `--auto` refuses while another merge is unbooked.

#### `.claude/skills/grid/SKILL.md` (1), `intent/SKILL.md` (1), `review/SKILL.md` (1)

```diff
@@ -25,0 +26 @@ npm run -s sdlc:scan            # readiness, intents, stamps, verdicts, outcome
+                                # (auto-delivered changes, their fixes and reverts; by-auto gates; §116)
```
Second reading: agrees.
```diff
@@ -112,0 +113,2 @@ writing anything (§111 B5). Its result is this clone's `<handle>@<computer>`.
+   Your report may propose an autonomy level (`intents/README.md` → "The
+   autonomy level"); the proposal records nothing, and `autonomy:` stays empty.
```
Second reading: agrees.
```diff
@@ -150 +150,2 @@ last one, appended by `/konmari`; `/review` never writes that heading. Rules:
-  delivery recounts on the merged `main`, §113 B9). It counts the approved reviews
+  delivery recounts on the merged `main`, §113 B9, and counts a change delivered
+  by auto as its own kind, `auto-delivered`, §116). It counts the approved reviews
```
Second reading: agrees.
A comment, a proposal that records nothing, and the separate sampling count.

#### `.claude/skills/live-check/SKILL.md` (3)

```diff
@@ -19 +19,2 @@ page this skill publishes (policy → "Who records it"), and you write it only
-on their words, as `/deliver` and `intents/README.md` say.
+on their words, as `/deliver` and `intents/README.md` say. The one exception is
+`intents/README.md` → "The autonomy level" (step 6).
```
Second reading: agrees.
```diff
@@ -107 +108,7 @@ In `review.md`'s `## Live check` (keep the steps), add:
-- one line per step: its tag and its result;
+- one line per step, under the `result:` line, in exactly this form (§116 B10;
+  `npm run autonomy` reads it, and any other form never qualifies):
+  `- step <n> [<tag>]: <pass|fail|not done>`, then optionally ` — <text>`, where
+  `<tag>` is `agent`, `agent, owner judges` or `owner only` (no reason inside
+  the brackets) and `<n>` is the step's number in the list above. Every
+  top-level numbered item in the section counts as a step, so one without an
+  exact tag never qualifies;
```
Second reading: agrees.
```diff
@@ -129,0 +137,5 @@ never pushes). Do not touch `metadata.yml`.
+Under `autonomy: deliver` in a `/auto` or `/drain` run (`intents/README.md` →
+"The autonomy level"), run no `npm run autonomy` command here: `/auto` step 7
+checks and records, once. Give it the two steps you re-ran; when it has made the
+record, report that instead of asking.
+
```
Second reading: agrees.
The exact form lets the script read a result. The last hunk closes round 2's F17: one place makes the record.

#### `REVIEW-POLICY.md` (5)

```diff
@@ -72 +72,4 @@ show that it runs, so moving them to Reviewed would not close the gap.
-  between its steps). `npm run sdlc:scan -- --sample-due <auto|manual>
+  between its steps). A change delivered by auto (`autonomy: deliver`,
+  `intents/README.md` → "The autonomy level") is a third kind,
+  `auto-delivered`, sampled every second change, and an owed read of one blocks
+  "push main". `npm run sdlc:scan -- --sample-due <auto|manual|auto-delivered>
@@ -88 +91 @@ show that it runs, so moving them to Reviewed would not close the gap.
-  tier and per run kind (`auto` | `manual`), follow-up fixes — fix intents whose `follows_up:` names the
+  tier and per run kind (`auto` | `auto-delivered` | `manual`), follow-up fixes — fix intents whose `follows_up:` names the
```
Second reading: agrees.
Sampling is denser for automatic deliveries and happens before the push. In my run 906 and 907 were sampled and blocked it.

```diff
@@ -203 +206,4 @@ you** before the merge (§104).
-  including one who did not hold the intent; they read the committed copy. When another person holds the intent, say so and get a confirming yes before recording (`intents/README.md` → "Any maintainer, any gate"). **`live_checked:` means: "I
+  including one who did not hold the intent; they read the committed copy. One
+  exception, written once in `intents/README.md` → "The autonomy level": under
+  `autonomy: deliver` the coordinator records it `by-auto` when every step is
+  `agent` and passed. When another person holds the intent, say so and get a confirming yes before recording (`intents/README.md` → "Any maintainer, any gate"). **`live_checked:` means: "I
```
Second reading: agrees.
The live-check gate opens for all-agent checks only. A judged step was refused by `check`, `record-live-check` and `--auto`.

```diff
@@ -226,0 +233,13 @@ earlier session, a memory or a `CLAUDE.local.md` brief does not.
+**The autonomy level (§116)** (`intents/README.md`, the bullet of that name).
+Under `autonomy: deliver`, inside a `/auto` or `/drain` run, that run message is
+the request for `npm run deliver -- <id> --auto`: preconditions, `--no-ff` merge,
+`verify` and bookkeeping, with no push and no removal. A maintainer's "push main"
+is the request for `npm run deliver -- --push`: it refuses while a sampled read
+of the batch is owed or a merge is unbooked, verifies `main`, pushes it (never
+forced) and removes the pushed worktrees and branches. Before the push, "undo
+§<id>" is the request for `npm run deliver -- <id> --undo --words "…"`, a revert
+commit. While auto-delivered merges wait to be pushed, or another intent's merge
+is unbooked, a plain `deliver <id>` stops and says so (it still finishes, without
+a push, an auto merge a red `verify` left unbooked): a request covers only the
+change it names.
+
@@ -280 +299,2 @@ up to date before it merges anything:
-  `npm run deliver -- <that id>`; this delivery's own unpushed merge resumes.
+  `npm run deliver -- <that id>`; this delivery's own unpushed merge resumes,
+  and undone merges with their reverts block nothing: they go out with it (§116).
```
Second reading: agrees.
The policy agrees with the code as I ran it. The last sentence is amendment A4.

### `CLAUDE.md` (5)

```diff
@@ -35,0 +36,2 @@ npm run deliver -- <id>  # merge a reviewed intent, bookkeep, push, remove workt
+                         # §116: <id> --auto (merge, no push), --push ("push main"), <id> --undo --words "…" ("undo §<id>")
+npm run autonomy -- check|record-live-check|lower <id>  # §116: the coordinator's side of `autonomy: deliver`; never raises a level
@@ -102 +104 @@ and in `intents/README.md` / `REVIEW-POLICY.md` win if they disagree.
-  `live_checked` without the maintainer's yes; the `/auto` authorisation covers neither. A stop shows in `npm run sessions` as `auto · r<n> · <reason>`.
+  `live_checked` without the maintainer's yes; the `/auto` authorisation covers neither. For `live_checked` and the delivery only, never `spec_accepted`, an intent a maintainer set to `autonomy: deliver` is the exception (`intents/README.md` → "The autonomy level", §116). A stop shows in `npm run sessions` as `auto · r<n> · <reason>`.
@@ -110 +112,5 @@ and in `intents/README.md` / `REVIEW-POLICY.md` win if they disagree.
-- Merges into `main` are local. An agent merges, pushes, deletes a branch
+  `by-auto` records exist only under `intents/README.md` → "The autonomy level"
+  (§116), and no agent ever raises an intent's `autonomy:`.
+- Merges into `main` are local. (Under "The autonomy level", §116, a `/auto` or
+  `/drain` run may merge without pushing, and "push main" sends the batch.)
+  An agent merges, pushes, deletes a branch
@@ -134 +140,2 @@ and in `intents/README.md` / `REVIEW-POLICY.md` win if they disagree.
-  the gate. The only exception, when all of these
+  the gate (but see `intents/README.md` → "The autonomy level" for an all-agent
+  check at `autonomy: deliver`). The only exception to owing the check, when all of these
@@ -195 +202,3 @@ npm run sessions -- --log 30    # the raw event tail
-  `plan_approved` and `auto_authorized` for that one intent and nothing wider.
+  `plan_approved` and `auto_authorized` for that one intent and nothing wider
+  (what that message lets a run do at `autonomy: deliver` is
+  `intents/README.md` → "The autonomy level").
```
Second reading: objection, now F9 (one of these hunks; agrees with the others).
Points to the one rule instead of repeating it. The words "never `spec_accepted`" close round 2's F11.

### Code that fixed rounds 1's and 2's HIGH findings

Round 2 F1, what an undo reverts (`deliver-batch-lib.mjs`, `deliver-push.mjs`):
```js
function tell(story, id, { hash, subject }) {
  if (subject.startsWith(`Merge §${id}:`)) {
    story.merges.push({ hash, state: 'open', books: [] });
    Object.assign(story, { undone: false, pending: false });
  } else if (subject.startsWith(`§${id}: merged (`)) {
    for (const m of story.merges) if (m.state === 'open') m.state = 'booked';
    story.merges.findLast((m) => m.state === 'booked')?.books.push(hash);
    story.pending = subject.endsWith(PUSH_PENDING);
  } else if (subject.startsWith(`Revert §${id}:`)) {
    story.group = story.merges.filter((m) => m.state !== 'undone');
    for (const m of story.group) m.state = 'undone';
    Object.assign(story, { undone: true, revert: hash, pending: false });
  }
}
export function storyOf(commits, id) {
  const story = { merges: [], group: [], revert: null, undone: false, pending: false };
  for (let i = commits.length - 1; i >= 0; i -= 1) tell(story, id, commits[i]);
  story.live = story.merges.filter((m) => m.state !== 'undone');
  return story;
}
function toRevert(root, id) {
  const story = storyOf(historyOf(root), id);
  if (!story.live.length) throw new Stop('start', `main holds no delivery of §${id} to undo.`);
  const onOrigin = story.live.some((m) => gitOk(root, 'merge-base', '--is-ancestor', m.hash, 'origin/main'));
  const merges = new Set(story.live.map((m) => m.hash));
  const all = new Set([...merges, ...story.live.flatMap((m) => m.books)]);
  const reverts = commitsIn(root, 'main').filter((c) => all.has(c.hash)).map((c) => (merges.has(c.hash) ? ['-m', '1', c.hash] : [c.hash]));
  return { story, onOrigin, reverts };
}
```
Undo now reverts every live merge with its bookkeeping, newest first. §11 and §116 are kept apart by the colon after the id. The weak side is a revert subject the scripts did not write (F5).

Round 2 F2, `main` decides whether an automatic step may run (`deliver-batch-lib.mjs`, `main-story.mjs`; called by `autoGate` and `npm run autonomy -- check`):
```js
export function mainRefusal({ id, open, since, stamps }) {
  if (open) return `a merge of §${id} is on main without its bookkeeping (a red verify?). A maintainer finishes it (/deliver ${id}) or undoes it (undo §${id}).`;
  if (since && !stamps.some((s) => minuteOf(Date.parse(s.replace(/Z$/, ':00Z'))) > minuteOf(since * 1000))) {
    return `main records §${id} as lowered or undone, and no later level: only a maintainer raises it to autonomy: deliver again (B5).`;
  }
  return null;
}
export function refusalOnMain(root, id, metadata) {
  const story = storyOf(historyOf(root), id);
  const meta = metaOnMain(root, id);
  const stamps = [metadata?.autonomy, meta.autonomy].map((v) => parseAutonomy(v)).filter((l) => l.state === 'deliver').map((l) => l.stamp);
  return mainRefusal({ id, open: isOpen(story, meta), since: loweredSince(root, id, story), stamps });
}
```
A level raised in the same minute as the undo is refused, which is the safe side.

Round 2 F3, an approval from before an undo (`deliver-batch-lib.mjs`, `main-story.mjs`):
```js
export function undoneLiveCheck(line, reverts) {
  const stamp = /^live_checked:[ \t]*(\d{4}-\d{2}-\d{2})(T\d{2}:\d{2}Z)?/.exec(line);
  if (!stamp) return false;
  return reverts.some((r) => {
    if (r.line === line) return true;
    if (!stamp[2]) return stamp[1] < new Date(r.at * 1000).toISOString().slice(0, 10);
    return minuteOf(Date.parse(`${stamp[1]}${stamp[2].slice(0, -1)}:00Z`)) < minuteOf(r.at * 1000);
  });
}
export function liveCheckUndone(root, id, dir, text) {
  const reverts = historyOf(root)
    .filter((c) => c.subject.startsWith(`Revert §${id}:`))
    .map((c) => ({ at: timeOf(root, c.hash), line: liveLine(recordAt(root, `${c.hash}^`, dir)) }));
  return undoneLiveCheck(liveLine(text), reverts);
}
```
Correct where it is used. The queue, the inbox and the page do not use it: F2.

Round 2 F4 and round 1, the undone branch (`deliver-push.mjs`):
```js
function adviceFor(root, merges, branch) {
  const [{ hash: oldest }] = merges;
  const base = git(root, 'rev-parse', '--short', git(root, 'merge-base', `${oldest}^1`, `${oldest}^2`));
  const where = worktreeRowOf(root, branch)?.path ?? null;
  if (!git(root, 'rev-list', '--merges', `${base}..${branch}`)) return rebaseAdvice({ base, branch, where });
  const delivered = (c) => merges.some((m) => gitOk(root, 'merge-base', '--is-ancestor', c, `${m.hash}^2`));
  const commits = lines(git(root, 'rev-list', '--reverse', '--no-merges', '--first-parent', `${base}..${branch}`))
    .filter((c) => delivered(c) || !gitOk(root, 'merge-base', '--is-ancestor', c, 'main'))
    .map((c) => git(root, 'rev-parse', '--short', c));
  return rebaseAdvice({ base, branch, where, commits });
}
export function undoneProblem(root, loc) {
  const id = loc.metadata.id;
  if (!loc.branchExists) return null;
  const story = storyOf(historyOf(root), id);
  if (!story.undone || !story.group.length) return null;
  const own = lines(git(root, 'rev-list', '--first-parent', loc.branch, `^${story.group[0].hash}^1`));
  if (!story.group.some((m) => own.includes(git(root, 'rev-parse', `${m.hash}^2`)))) return null;
  return `§${id} was undone on main and its branch still holds the reverted commits. ${adviceFor(root, story.group, loc.branch)}`;
}
```
The refusal and its command are right whenever `main` is current. F1 is about when it is asked.

Round 2 F5, the undo by hand (`deliver-batch-lib.mjs`):
```js
export function byHandUndo({ reverts, dir, who, words, subject }) {
  return [
    'By hand in the main checkout. After a conflict: resolve it, `git add` the files, then `git revert --quit`, and go on.',
    ...reverts.map((args) => `  git revert --no-commit ${args.join(' ')}`),
    `Then in ${dir}/metadata.yml write these lines:`,
    '  status: in-review',
    '  merged:',
    '  delivered:',
    '  live_checked:',
    `  autonomy: ${undoneAutonomy(who, words)}`,
    `  auto_stopped: ${UNDONE_STOP}`,
    `  git add ${dir}/metadata.yml`,
    `  git commit -m "${subject.replace(/["$`\\]/g, '\\$&')}"`,
  ].join('\n');
}
```
It now gives every line and the commit subject that the guards read.

Round 1, what a plain delivery may start on (`deliver-push.mjs`):
```js
export function startCheck(root, loc) {
  const id = String(loc.metadata.id);
  const waiting = unpushed(root);
  const [batch, open] = [batchOf(waiting), unfinishedOf(waiting)];
  if (batch.length && open.includes(id) && isAutoMerge(root, id)) return { problem: null, holdPush: true };
  const unbooked = batch.length ? null : unbookedProblem(root, open.filter((i) => i !== id));
  const problem = batch.length ? `${BATCH_WAITS} (${named(batch)}).` : undoneProblem(root, loc);
  return { problem, holdPush: false, unbooked };
}
```
`unbooked` is asked again after the sync, and `undoneProblem` is not: F1.

Round 1, what the level never covers (`autonomy-lib.mjs`):
```js
function diffReadProblem(header) {
  const value = String(header?.['diff-read'] ?? '');
  return value.startsWith('not-needed') ? null : `the review's diff-read is ${value ? value.split(' ')[0] : 'missing'}, not not-needed`;
}
function listedSteps(section) {
  const items = section.map((l) => ITEM_RE.exec(l)).filter(Boolean);
  const outermost = Math.min(...items.filter((m) => m[2]).map((m) => m[1].length));
  const isStep = (m) => TAG_RE.test(m[3]) || (!!m[2] && m[1].length < outermost + 3);
  return items.filter(isStep).map((m) => ({ n: Number(m[2] ?? Number.NaN), tag: TAG_RE.exec(m[3])?.[1] ?? null }));
}
```
A missing `diff-read:` also refuses. The step forms still ignored are listed in F5.

The second reading was done by a fresh reviewer who had not seen this report. It read 44 hunks: these 33, 6 in `intents/README.md` and 5 in `scripts/check-intent.mjs`. It agreed with 34 and objected to 10, one of them the "autonomy level" rule in `intents/README.md` (F6, F7, and the lowering by hand in F5). It found no way to a push or an undo that no maintainer asked for.

## Live check

- owed: the paths (`tools/orchestrator/` is not on the list, but its page's behaviour is) and rule 3 — the orchestrator page in a real browser, and a real `/drain` under the level. Run it after the rework.
- Compared with round 2: step 3 now also sends the undone merge with "push main" (A4); step 2 gives `--run` without its slash; step 5 expects 906 to be sampled too; step 6 records 906's read first.
- **Setup for steps 1 to 7.** Never run these commands in the real checkout. Use Git Bash, in a new empty folder:
  - `git clone -q --bare --no-local <worktrees>/116-autonomy-levels origin.git`, then `git -C origin.git update-ref refs/heads/main <the reviewed commit>`, `git -C origin.git symbolic-ref HEAD refs/heads/main` and `git -C origin.git remote remove origin`.
  - `git clone -q origin.git repo`, then `cd repo`. `git remote -v` must show only your `origin.git`; if not, stop.
  - `git config user.name live`, `git config user.email <a made-up address>`, `git config heraklios.computer sandbox`.
  - `npm run -s whoami -- --hash` prints a line. Add it to the end of `maintainers.yml` with the handle `live`, and commit. `npm run -s whoami` now says `live@sandbox`.
  - `export HERAKLIOS_SHIP_VERIFY='node -e "process.exit(0)"'` (a stand-in for `verify`). For a red one, put `HERAKLIOS_SHIP_VERIFY='node -e "process.exit(3)"'` in front of that single command.
  - Save this as `../probe.mjs`. `node ../probe.mjs <id> <deliver|supervised> [judged|agent]`, run in `repo`, makes a reviewed intent on its own branch and worktree:
```js
import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
const [id, level, live] = process.argv.slice(2);
const wt = `../heraklios-wt/${id}-probe`, dir = `${wt}/intents/${id}-probe`;
const git = (...a) => execFileSync('git', a, { encoding: 'utf8' }).trim();
git('worktree', 'add', '-q', '-b', `adjust/${id}-probe`, wt, 'main');
mkdirSync(dir, { recursive: true });
writeFileSync(`${wt}/docs/probe-${id}.md`, `probe ${id}\n`);
writeFileSync(`${dir}/intent.md`, `# Probe ${id}\n`);
writeFileSync(`${dir}/metadata.yml`, `id: ${id}\nslug: probe\nholder: live@sandbox\ntype: adjustment\nstatus: in-review\ntitle: Probe ${id}\nreview_tier:\nautonomy: ${level === 'deliver' ? 'deliver 2026-12-20T10:00Z live@sandbox' : 'supervised'}\nintent_accepted: 2026-12-20T10:00Z live@sandbox\nlive_checked:\nmerged:\ndelivered:\nauto_authorized: 2026-12-20T10:00Z live@sandbox\nauto_round: 1\nauto_stopped:\n`);
git('-C', wt, 'add', '.'); git('-C', wt, 'commit', '-q', '-m', `§${id}: probe`);
const rc = git('-C', wt, 'rev-parse', '--short', 'HEAD');
const step2 = live === 'judged' ? 'agent, owner judges' : 'agent';
const section = live ? `\n## Live check\n\n1. [agent] one\n2. [${step2}] two\n3. [agent] three\n\nresult: pass\n- step 1 [agent]: pass\n- step 2 [${step2}]: pass\n- step 3 [agent]: pass\n` : '';
writeFileSync(`${dir}/review.md`, `# §${id} review\n\nverdict: attest\ntier: attested\nreviewed-commit: ${rc}\nround: 1\nsampled: no\nrun: auto\nlive-check: ${live ? 'owed' : 'not-needed'}\ndiff-read: not-needed\n\n## Findings\n\nNone\n${section}`);
git('-C', wt, 'add', '.'); git('-C', wt, 'commit', '-q', '-m', `§${id}: review`);
```
- steps (I ran 1 to 7 at 0869fd13; the expected results are what I saw):
  1. [agent] `node ../probe.mjs 901 deliver judged`, then `npm run autonomy -- check 901 live-check --recheck 1,3`, then `npm run autonomy -- lower 901 --reason "live check owed"`
     — you should see: "not eligible: … a step is judged or owner-only", exit 2. The 901 worktree's `metadata.yml` then reads `autonomy: supervised    # lowered by auto: live check owed, was deliver …`.
  2. [agent] `node ../probe.mjs 902 deliver agent`, the same check for 902, then `npm run autonomy -- record-live-check 902 --recheck 1,3 --run "auto 902"`, the check once more, `npm run check:intent -- adjust/902-probe`, and `npm run autonomy -- lower 902 --reason "live check mismatch"`
     — you should see: `eligible`; `recorded live_checked by-auto in <hash>`, and a comment that ends `run: live@sandbox "/auto 902"`; then "live_checked is already recorded", exit 1; `type-check: PASS`; after the lowering, an empty `live_checked:`.
  3. [agent] `node ../probe.mjs 903 deliver` and a red `npm run deliver -- 903 --auto`; `node ../probe.mjs 904 supervised` and `npm run deliver -- 904`; `node ../probe.mjs 905 deliver` and `npm run deliver -- 905 --auto`; `npm run deliver -- 903 --undo --words "undo 903"`; then `npm run deliver -- --push`
     — you should see: 903 "STOPPED verify … failed on main AFTER the merge"; 904 and 905 both "STOPPED start §903 is merged into main but not booked"; the undo "§903 is in review again (supervised)" with a full `git rebase --reapply-cherry-picks --onto main <hash> adjust/903-probe` line; the push "undone, with their reverts: §903", then "pushed origin/main …". `docs/probe-903.md` is not on origin's `main`, and all worktrees are still there.
  4. [agent] `npm run deliver -- 905 --auto`; `node ../probe.mjs 906 deliver`, a red `npm run deliver -- 906 --auto`, then a green `npm run deliver -- 906`; then `npm run deliver -- 904` and `npm run inbox`
     — you should see: 905 booked with "push pending: say "push main""; 906 booked, also without a push; 904 "auto-delivered changes wait to be pushed: say `push main` first"; the inbox item "push main: §905, §906 auto-delivered". Origin has not changed since step 3.
  5. [agent] `node ../probe.mjs 907 deliver`, `npm run deliver -- 907 --auto`, then `npm run deliver -- --push`. In `intents/907-probe/review.md` add the line `sample-result: found — wrong text` under `sampled: yes` and commit; then `npm run deliver -- 907 --undo --words "undo 907"` and the printed rebase in 907's worktree
     — you should see: the push "STOPPED start a sampled diff read is owed before the push: §907 …, §906 …" (which ids are sampled depends on the count). After the undo `docs/probe-907.md` is gone from `main`, and `review.md` there still holds the `found` line. After the rebase (in the `metadata.yml` conflict keep `main`'s lines, in `review.md` the branch's) `git diff --name-only main...HEAD` lists `docs/probe-907.md`.
  6. [agent] add `sample-result: clean` under `sampled: yes` in 906's `review.md` on `main` and commit; `git remote set-url --push origin DISABLED`; `npm run deliver -- --push`; `npm run inbox`; set the push address back to your `origin.git`; `npm run deliver -- --push` again; `npm run inbox`
     — you should see: "STOPPED push git push origin main was rejected", with the inbox item still there; then "pushed origin/main …", the worktrees and branches of 905 and 906 removed, 901 to 904 and 907 kept. `docs/probe-905.md` and `docs/probe-906.md` are on origin, `docs/probe-907.md` is not, and the inbox item is gone.
  7. [agent] commit a draft intent `intents/910-probe` on `main` in `repo` (title `Probe 910`, `status: draft`, empty `autonomy:` and `intent_accepted:`), run `node tools/orchestrator/orchestrator.mjs --port 5316`, and open `http://127.0.0.1:5316/`. In 910's row of the intent table choose `deliver`, wait 10 seconds, click `Record intent_accepted` and confirm, then click `Lower to supervised` and confirm. Stop only the server you started
     — you should see: `deliver` still chosen after the wait; a confirm that says what the level allows; a commit "§910: intent_accepted recorded with autonomy: deliver (orchestrator)"; then `autonomy: supervised    # lowered by live@sandbox (orchestrator), was deliver …`. No button on the page contains "push".
  8. [owner only — launches a real session that merges into your own `main`] set one small, accepted intent to `autonomy: deliver` in your own words, type `/drain <id>`, then "push main"
     — you should see: the run records the live check `by-auto` or stops and says why; it merges without pushing; it pushes only after your words.

## Not checked

- A real `/auto` or `/drain` under the level. The skills are instructions, and only a coordinator session shows whether they are followed (step 8).
- Whether a session acts only on a message "in the current conversation". No script can enforce that.
- `--auto` and `--push` with the real `npm run verify`. Every sandbox run used the stand-in, so the lint-cap change during an automatic delivery was not seen.
- How the orchestrator page looks. I drove it without a screen and read its text. F2's page part was shown by calling its logic, not by clicking.
- Two real computers. The second one was a second clone.
- `npm run e2e`: not run. No `src/` or `e2e/` path is touched.
- Mutants on `public/app.js` (no test suite), message wording and argument parsing.

## Earlier rounds

- r1: rework — fixed for the cases reported (F7 decided b, F8 a, F9 a, by the maintainer); what was left became round 2's F1 to F6 and F8.
- r2: rework — F1 to F15, F17 and F18 fixed for the cases reported (F7, F8 answered as A4, A5). What is left near F1 and F4 is new F1, near F3 is new F2, near F2 is new F3, near F6 is in new F5. F16 needed no change.

---
Evidence: what the verdict rests on.

## Passes

| # | Pass | Result |
| --- | --- | --- |
| 1 | Intent and plan match | findings (F1 to F3); A1 to A5 are built as amended; nothing built beyond the spec |
| 2 | Type check | pass: the only error is the owed live check |
| 3 | Rulebook fidelity | not applicable: no game rule touched |
| 4 | Tests prove the rule | findings (F4) |
| 5 | Engine/presentation boundary | pass: `src/` untouched |
| 6 | Numbers in prose | pass for what I re-measured: warnings and changed-line counts; the plan's per-file test counts were not recounted |
| 7 | Documentation | findings (F2 step 7, F3, F6 to F9); `REVIEW-POLICY.md`, `sdlc.md` and the other skills agree with the code |
| 8 | Guardrails and hygiene | pass: 17 warnings, cap 17 unchanged; every changed script under 500 lines |
| 9 | Repository-specific footguns | pass: no drift, AI or map change; the slash problem of Git Bash is handled |
| 10 | Architecture | pass: one reader for `main`'s history, pure half and git half apart. No `konmari.md` yet |

**Do the tests prove the rules?** For what rounds 1 and 2 reported, yes. The two new test files run the real scripts, and 17 of their 21 cases fail on the scripts of the commit before the rework. The other four:
- Three guard code that already existed. The mutants `c1`, `b6` and `b8` show they are real tests: removing each guard turns them red.
- One ("after an undo and the printed rebase, a red delivery is undone again") describes behaviour that was already right. I did not find a mutant only it catches.

No test has an undo that arrives from the other computer (F1), or reads the inbox or the page after an undo with an old approval (F2).

## Type check

```
type-check: FAIL (intent 116, feature)
  error: A live check is owed and not recorded. Do the steps in intents/116-autonomy-levels/review.md → ## Live check, then set live_checked: <stamp> in intents/116-autonomy-levels/metadata.yml.
  note:  70 file(s), 4820 line(s) changed outside intents/.
  note:  updates from main: 3
```
Exit 1. This is the expected owed live check, which is the maintainer's to clear.

## Mutants

92 mutants: 57 killed, 35 survived. All were made in a scratch copy. Each ran first against the closest tests. The survivors then ran in four groups against the 510 delivery and autonomy tests. 33 of them also ran together against the test files under `scripts/` and `tools/`; `m6` and `m8` did not, because they edit the same lines as `m7` and `m8b`.

That combined run was not all green, so I traced each failure:
- Five test files cannot run in the scratch copy with or without mutants: four lack an installed package there, and the Vite config test fails there too.
- One `deliver-auto` test fails only when `g17` and `g18` are applied together. Without `g17` it passes, and `g17` passed in its own group.
- One `update-branch` test failed there and passed when I re-ran the file with 32 of the 33 mutants (all but `g18`). I take it for a timeout under load.

| Mutant | Result |
| --- | --- |
| `g23` `deliver-push.mjs:243`: `some` → `every` in "is a merge on origin" | **survived, must kill (F4)** |
| `m7` `main-story.mjs:65`: the "lowered by / undone:" comment not read | **survived, must kill (F4)** |
| `p2` `deliver-batch-lib.mjs:29`: booking subject matched anywhere | **survived, must kill (F4)** |
| `p3` `deliver-batch-lib.mjs:33`: `Revert §7` without the colon | **survived, must kill (F4)** |
| `g8` `deliver-push.mjs:97`: only the newest undone merge looked at | **survived, must kill (F4)** |
| `m6` `main-story.mjs:65`: a bare `supervised` on `main` after a merge not counted | survived, optional |
| `m1` `main-story.mjs:16`, `m2` `:42`: `--topo-order`, `--first-parent` dropped | survived, optional |
| `m3` `main-story.mjs:52`, `m4` `:54`, `s14` `deliver-batch-lib.mjs:135`: one of the overlapping tests for "was this an auto merge" | survived, optional |
| `m8`, `m8b` `main-story.mjs:67`, `m9` `:74`: one of two times, or one of two levels | survived, optional |
| `m12` `main-story.mjs:89`, `a2` `deliver-auto.mjs:40`, `a6` `autonomy.mjs:75`, `a8` `:59`: old approval not blanked; `check:intent` still refuses it | survived, optional |
| `a4b` `autonomy.mjs:89`: second "already recorded" test | survived, optional |
| `b3` `deliver-auto.mjs:45`, `b4` `autonomy.mjs:62`: unknown person; `check:intent` still catches it | survived, optional |
| `b5` `deliver-push.mjs:103`: "run from the main checkout" dropped | survived, optional |
| `b7` `deliver-push.mjs:196`: fallback restore after a failed revert | survived, optional |
| `c11` `deliver-push.mjs:232`, `c15` `:270`: which records an undo writes back | survived, optional |
| `c26` `deliver.mjs:102`: the sync also runs when a waiting batch holds the push | survived, optional |
| `g12` `deliver-push.mjs:77`: `--first-parent` dropped from the cherry-pick list | survived, optional |
| `g17` `deliver-push.mjs:154`, `g18` `:155`: one of the two filters on an old "push pending" stop | survived, optional |
| `i4` `inbox-lib.mjs:191`: the "already said" test dropped | survived, optional |
| `s10` `deliver-batch-lib.mjs:69`, `b1` `autonomy-lib.mjs:273`, `l3` `:125` | survived, equivalent by reading |
| `b2` `autonomy-lib.mjs:375`, `s13` `deliver-batch-lib.mjs:110`: text only | survived, optional |

Killed, among them round 2's must-kill `c1`, `c44`, `b6` and `b8`: `s1`–`s6`, `s8`, `s9`, `s15`, `s17`–`s19`, `s21`, `s22`, `s22b`, `p1`; `m5`, `m10`, `m11`; `g1`, `g3`, `g4`, `g6`, `g9`–`g11`, `g14`, `g15`, `g19`, `g19b`, `g21`, `g22`, `g24`–`g27`; `d1`, `d3`, `d4`; `a1`, `a3`–`a5`, `a7`; `l1`, `l2`, `l4`, `l5`; `k1`, `i1`, `i3`, `y1`, `y2`.

## Verified myself vs. taken on trust

**Checks.** At 0869fd13 I ran:
- `npm run verify`: exit 0, 189 test files, 3137 tests passed and 2 skipped, 17 warnings.
- `npm run check:intent`: as above.
- `sdlc-scan --sample-due auto` (without 116): the 57th approved auto change, so a full read would be due if this round were approved. This round is rework, so `sampled: no`.
- `git merge-tree` on the parents of 98dda5ed: exactly its tree, so the update from `main` was clean.

**Round 2's findings.**

| Round 2 | Closed? | How I know |
| --- | --- | --- |
| F1 | yes | two red merges, two undos and a second delivery after an undo: nothing undone is published |
| F2 | yes in the scripts; the text overshoots (new F3) | lowered on `main`, finished by a person, raised in the same minute: `check` and `--auto` refuse |
| F3 | in `check:intent`, `deliver` and `npm run autonomy`; not in the inbox, queue and page (new F2) | undo, printed rebase, new round |
| F4 | yes when `main` is current (new F1) | the printed cherry-pick and rebase keep all the work |
| F5 | yes | a conflict on the second revert prints both reverts and every record line |
| F6 | for the forms reported (rest in new F5) | nine forms tried |
| F7, F8 | yes, as A4 and A5 | live-check step 3 |
| F9, F10, F12 | yes | tests, killed mutants, and a hand-pushed batch |
| F13 | yes | the comment reads `"/auto 902"` |
| F11, F14, F18 | yes | read the texts |
| F15 | yes for `c1`, `c44`, `b6`, `b8` | mutants |
| F17 | yes | a second record says "already recorded" and leaves the first |

**Your questions about the story read from commit subjects.** An intent id that is a prefix of another is kept apart. An undo from the other computer is F1. The hand-made cases are in F5: none blocks other deliveries for good, but the squash leaves its own intent stuck, and a hand revert with git's own subject gets the intent booked `done` without its work. An unfetched `origin/main` stops the delivery. Reading the real history (2460 commits) took 131 ms.

**Walked against the texts.** At level `deliver` I tried a judged step, `escalate`, `diff-read: needed`, a Reviewed path, `supervised`, a level lowered on the branch between check and delivery, and an undone branch. `--auto` refused each one, and `main` did not move. I found no way for an agent that follows the texts to record or deliver something the level does not allow; the second reading then found one, F6. The other gaps are F1 and F7, which need a maintainer's `/deliver`, and F3, which can restart the round limit.

**The implementer's doubts.** Same minute: refused, safe. Old approval after a rebase: F2. Booked by hand: read as booked (killed mutants). "Push main" after a hand push: works, and also sends other local commits (F5). The message after an undo is only noise.

**Coordinator.**
- **Coordinator, re-run:** `npm run verify`: exit 0, 189 test files, 3137 tests passed, 2 skipped, lint 17 warnings. The same as the reviewer's.
- **Coordinator, re-run:** `npm run check:intent`: the same text, with the owed live check as its only error.
- **Coordinator, re-run:** all 35 survivors over the full suite, 32 together and then `g18`, `m6` and `m8`: 3137 passed both times, so all 35 still survive.
- **Coordinator, re-run:** round 2's must-kill `c1`, `c44`, `b6` and `b8`, one at a time: all killed.
- **Coordinator, re-run:** F1 (first form), F2 and F3 with the reviewer's sandbox scripts: as described.
- **Coordinator, run:** F6, F7 and the first point of F8 in throwaway repositories: as described. The rest of F8 and F9 were checked by reading the texts and scripts.
- Files restored from copies; the worktree is clean.

**On trust.** The implementer's per-file test counts, and that no other session changed `main` while I worked.
