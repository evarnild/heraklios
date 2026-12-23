<!-- generated-by: heraklios/review@0.4.0 -->
# Round 2 (history) — An autonomy level, chosen when an intent is accepted, lets low-risk intents approve their own live check and deliver themselves

**What changed.** An intent that a maintainer sets to `autonomy: deliver` can have its all-agent live check recorded and its merge into local `main` made by the coordinator; "push main" sends the merges and "undo §<id>" reverts one.

**Verdict.** rework — 17 findings need rework, 2 of them your decision.

**You.** Nothing open: F7, F8 are answered in `spec.md` → Decisions, A4 and A5.

- verdict: rework
- tier: reviewed
- reviewed-commit: ede7928a
- round: 2
- sampled: no
- run: auto
- live-check: owed
- diff-read: needed — more than ten of the 24 hunks on Reviewed paths change what the coordinator may do without a person's word, over the policy's "more than about ten"

The tier comes from input 1, the paths: `REVIEW-POLICY.md` and seven files under `.claude/skills/**`.

## Findings

Round 1's findings are mostly fixed (table under "Verified myself"). The new HIGH findings are about what happens after an undo or a red `verify`. F1 to F10 and F12 to F14 were reproduced by running the branch's real scripts in throwaway repositories whose only origin was a bare folder; the coordinator repeated them. The second reading found F1, F2, F5, F8 and F11 by itself, added cases to F2, F6 and F7, and found F17 and F18, which the coordinator then reproduced (F18: its first half).

Only round 3 is left. **F1 to F8 and F17 should each hold the merge. F9 to F15 and F18 would not on their own, but belong in the same rework.**

**F1 · HIGH** `scripts/deliver-push.mjs:165-168` (`mergeOf`), `:219-240` (`runUndo`) — undo reverts only the newest merge of an intent, so work that was undone can still be published.
- What I ran: `61 --auto` with a red verify, a fix commit and a round 2 review on the branch, `61 --auto` again (green), then `undo §61`. The first merge's file is still on `main`, while the record says `in-review` and `undone`.
- A plain `/deliver 62` then exited 0 and pushed that file to `origin/main`. "push main" does the same when another delivery is waiting.
- Cause: `mergeOf` takes the first `Merge §61:` it finds, and `unfinishedOf` skips an undone id, so nothing notices the other merge.

Blocks: yes.
Needs rework: undo reverts every merge of the id in `origin/main..main` that is not reverted yet, newest first, each with its bookkeeping, or refuses and names them. Add a sandbox test for this sequence that looks at the files on `main`.

**F2 · HIGH** `scripts/deliver-auto.mjs:29-45` (`autoGate`), `scripts/autonomy.mjs:52-60` (`judge`) — a lowering or an undo recorded on `main` does not stop the automatic commands.
- After a red auto merge, `lower` writes `supervised` on `main` only; the branch still says `deliver`. With one fix commit and a new review on the branch, `check 61 deliver` says `eligible` and `--auto` merges and books it `by-auto`, while `main` says `supervised`.
- The check at `:31` that an automatic run never finishes an unbooked merge is skipped too, because the branch tip has moved.
- After an undo and the printed rebase, a branch line that says `deliver` again makes `check` refuse, but `--auto` merges. `record-live-check` also exits 0 on an undone branch.
- From the second reading, and reproduced: no fix commit is needed. The red stop and the lowering are on `main`, but `/auto` step 0 reads the worktree's copy, so a new session does not see them. Its own `auto run resumed` commit moves the branch tip; then `update-branch` skips the branch, `check 52 deliver` says `eligible`, and `--auto` books §52 `by-auto`. One `/auto 52` message is enough.
- The rule (spec B5): "A lowered intent stays `supervised` for the rest of its life unless a maintainer raises it again under B3."
- The reverse is wrong too: `check deliver` keeps refusing while `main` says `undone`, even after a maintainer has raised the level again.

Blocks: yes.
Needs rework: `autoGate` and both kinds of `check` read `main`'s record. They refuse when an unbooked merge of the id is on `main`, or when `main`'s `autonomy:` is lowered or undone and the branch's level stamp is not newer than that. "Unbooked" is judged by the `Merge §<id>:` subject, not by whether the branch tip is in `main`. `/auto` steps 0 and 1 read `main`'s copy once `main` holds such a merge, and write nothing on the branch for the stops `delivered`, `undone` and `red verify after the auto merge`. Test all three commands, the resume commit, and the raised-again case.

**F3 · HIGH** `scripts/deliver-batch-lib.mjs:94-103` (`undoPlan`), `:61-67` (`rebaseAdvice`) — an old live-check approval comes back after an undo.
- The undo empties `live_checked:` on `main` only. The printed rebase replays the branch's own commit that recorded it, without a conflict on that line, so "keep main's `live_checked:` line" shows nothing to keep.
- What I ran, with a person's approval: after the rebase and a round 2 review that says `live-check: owed`, `check:intent` gave PASS and `/deliver` pushed to origin. Nobody had looked at the new live check.
- With a `by-auto` approval `check:intent` fails, which is safe.
- The rule (spec A3): "an undo empties any `live_checked:`".

Blocks: yes.
Needs rework: treat a `live_checked:` stamped before the intent's `Revert §<id>:` commit as not recorded, in `check:intent` and in `deliver`'s preconditions, and let `--live-checked` replace it. Test it through the printed rebase.

**F4 · HIGH** `scripts/update-branch-lib.mjs:68`, `scripts/inbox-lib.mjs:146-163`, `scripts/deliver-push.mjs:70-89` — after a rework commit on an undone branch, the inbox sends you on a path that loses the work.
- The inbox stops saying `rebase 71` and says `update §71 by hand: main carries a Merge §71: commit`.
- I merged `main` into the branch, as that asks. `/deliver` refused and printed the rebase command. That command then replayed `main`'s own `Revert §71` commit and removed the work without a word.
- The guard accepted the result, and `/deliver` pushed §71 without its file.
- `update-branch` itself does not cause this: it skips an undone branch with exit 0. The implementer's note that it still merges `main` is wrong.

Blocks: yes.
Needs rework: for an undone intent the inbox always says `rebase <id>`. When the branch already contains the `Revert §<id>:` commit, `undoneProblem` keeps refusing and prints a command that works in that case (for example reverting the revert on the branch; I have not tested one). Test that the work is still in the diff afterwards.

**F5 · HIGH** `scripts/deliver-push.mjs:200` (`revertStep`) — the by-hand text for a conflicting undo leaves out what the scripts need to see that it is undone.
- It names no commit subject, and does not mention `live_checked:`, `autonomy:` or `auto_stopped:`.
- I followed it as printed. Every other delivery then refused with "finish it (/deliver 49)", and `/deliver 49` booked §49 as `done`, pushed it, and deleted the branch that held the only copy of the reverted work.

Blocks: yes.
Needs rework: print the exact subject (`plan.subject`) and all the lines to write: `status: in-review`, `merged:`, `delivered:` and `live_checked:` empty, `autonomy: supervised    # undone: …`, `auto_stopped: undone, rebase needed`. Test that the guards treat a hand-made undo as an undo.

**F6 · MEDIUM** `scripts/autonomy-lib.mjs:83-96` (`listedSteps`) — some tagged live-check steps are still ignored (round 1 F3, partly fixed).
- Two `[agent]` steps plus `   3. [agent, owner judges] …` (indented three spaces), or plus `- [owner only — …] …` (a bullet), are still `eligible`. The judged or owner-only step is skipped and the gate is recorded without a person.
- From the second reading, and reproduced: two groups that each number their steps 1 and 2 are four steps, but result lines for 1 and 2 alone give `eligible`.
- The rule (spec B10): "with fewer step lines than steps, never qualifies".

Blocks: yes; it is the remaining hole in a gate.
Needs rework: any list item that starts with an `[agent…` or `[owner…` tag counts as a step, at any indent and with any marker. A bullet, having no number, makes the check not eligible, and so do two steps with the same number. Test the three forms.

**F7 · MEDIUM** `scripts/main-sync-lib.mjs:99-113` (`deliverSyncPlan`) — an undone merge blocks every other delivery once `origin/main` has moved.
- What I ran: undo §71, then a commit arrived on origin from elsewhere. `/deliver 72` stops with "Finish that delivery first: npm run deliver -- 71", `/deliver 71` refuses because it is undone, and "push main" says nothing waits.
- With two computers pushing `main` this will happen often. The only way out is `git merge --no-ff origin/main` by hand, after which §72 delivers.

Blocks: yes.
- From the second reading, and reproduced: with only an undone merge waiting, "push main" answers "nothing auto-delivered waits" and does nothing. The refusal of `npm run claim` still tells you to say it.

Needs decision:
a) both: `/deliver <id>` brings `main` up to date and goes on when the only unpushed merges of other ids are undone ones, and "push main" also verifies and sends undone merges when nothing else waits · b) only "push main" sends them; `/deliver` keeps its stop and tells you to say it
Recommend a: an undone merge and its revert are safe to publish together, and `/deliver` already does so when `origin/main` has not moved. It adds a case to §113's rule in `REVIEW-POLICY.md` → "Merging". → taken: a

**F8 · MEDIUM** `scripts/deliver-auto.mjs:29`, `scripts/deliver-push.mjs:55-67` — `--auto` starts while another intent's merge is unbooked, and then neither can be finished.
- A person's `/deliver 61` goes red, then `62 --auto` goes green. Now `/deliver 61`, "push main", `undo §61` and `/deliver 62` all refuse. The only way out is to undo §62, which was fine.
- Two red auto merges block each other in the same way. The second one's `verify` also runs on a `main` that is already red.

Blocks: yes.
Needs decision:
a) `--auto` stops at `start` while another id's merge is unbooked, naming it · b) `/deliver <id>` finishes any unbooked merge without a push while a batch or another unbooked merge waits
Recommend a: it is the smaller change, and it matches B15, where a red verify ends a drain's automatic deliveries. → taken: a

**F9 · LOW** `scripts/deliver.mjs:90`, `scripts/deliver-push.mjs:29-34` (`unpushed`) — the waiting merges are read before the fetch, and an unknown `origin/main` counts as "nothing waits". In a clone without that ref, `/deliver 62` published an unbooked §61, and in a second run a waiting batch. Rare, but it fails open.

Blocks: no.
Needs rework: fetch before `startCheck`, or refuse when `origin/main` cannot be read. Add a test.

**F10 · LOW** `scripts/deliver-push.mjs:63`, `scripts/deliver-batch-lib.mjs:81-84` (`automatic`) — two messages offer a way out that is refused.
- The unbooked message offers `undo §<id>` for a person's merge, which `--undo` refuses ("not delivered by auto").
- If a maintainer writes a bare `supervised` on `main` after a red auto merge (allowed by B5), the merge no longer counts as automatic, and with a batch waiting `/deliver`, `--push` and `--undo` all refuse.

Blocks: no.
Needs rework: offer the undo only for an automatic merge, and recognise one by a trace that a hand-written `supervised` does not remove, such as the branch's own `autonomy:` line at the merge's second parent. Test both.

**F11 · LOW** policy texts — three sentences do not match the spec or the code.
- `sdlc.md:139` ("`spec_accepted`, `live_checked` and `/deliver` stay yours (unless you set the intent to `autonomy: deliver`…)") and `CLAUDE.md:104` ("the `/auto` authorisation covers neither. The one exception is an intent…") read as if the level covered `spec_accepted`. B1 and B19 exclude it.
- `REVIEW-POLICY.md:242-243` says a plain `deliver <id>` stops while a batch waits. It leaves out A2's exception, and that another id's unbooked merge also stops it.

Blocks: no.
Needs rework: say that the exception is for `live_checked` and the delivery only, and add A2's exception to the policy sentence.

**F12 · LOW** `scripts/inbox-io.mjs`, `scripts/deliver-push.mjs:128` (`recordPushed`) — if a batch reaches origin some other way (a hand `git push`), the inbox says "push main" for ever. `--push` answers that nothing waits, and does not clear the stop. `/deliver <id>` cleans up but does not clear it either.

Blocks: no.
Needs rework: `--push` with nothing waiting clears `delivered, push pending` from records whose merge is already on `origin/main`. Add a test.

**F13 · LOW** `.claude/skills/auto/SKILL.md:339-341`, `scripts/autonomy.mjs:67` (`recordLiveCheck`) — the recorded words of the maintainer come out wrong on Windows.
- Run as the skill says, `--run "/drain"` was committed as `run: live@sandbox "C:/Program Files/Git/drain"`. Git Bash rewrites an argument that starts with `/` into a Windows path, and `"/auto 116 F7 b"` is changed the same way.
- That comment is the only record of which message allowed the run (B9).

Blocks: no.
Needs rework: have the skill pass the words without the leading slash and let the script add it, and refuse a `--run` that does not then read as `/auto …` or `/drain …`. Add a test.

**F14 · LOW** `.claude/skills/auto/SKILL.md:392-393` (step 8, exit 2) — after a `by-auto` live check, the run can end at "ready: `/deliver <id>`" when it is not ready.
- When step 8's check refuses, the level is lowered, which empties the `by-auto` `live_checked:` (A3). The stop and the inbox still say `/deliver 81`, and that delivery stops at the preconditions because the live check is owed. It fails safe.

Blocks: no.
Needs rework: when the lowering emptied the record, step 8 ends at `live check owed`, with the refusal as the reason.

**F15 · LOW** tests — 13 of 98 mutants survive that are not equivalent. Four of them drop a guard on a merge, push or undo.

Blocks: no.
Needs rework: add tests that kill the four marked "must kill" under "Mutants": c1, c44, b6 and b8.

**F16 · LOW** Worth a look (no change needed):
- A red auto merge whose stop was never written shows "Nothing waits on you", although the next delivery does stop and name it.
- A plain `git rebase main` on an undone branch still drops the work and passes the guard afterwards. The text warns about it, and the diff in the new review would be empty.
- `--cleanup` of an unbooked auto merge deletes its worktree and branch.
- `52 --auto` run again after the push still prints "push pending".
- Round 1's notes still hold: `update-branch` can carry an auto-delivered merge to GitHub on another intent's branch, and the level's own scripts are on the Attested tier.

**F17 · MEDIUM** `.claude/skills/live-check/SKILL.md:137-141`, `.claude/skills/auto/SKILL.md:337-345` — a passed all-agent live check is recorded twice, and the second attempt destroys the record (second reading).
- `/auto` step 7 runs the live-check skill, whose step 6 already runs `check` and `record-live-check`. Step 7 then runs both again.
- What I ran: the second `check` says `eligible`, the second `record-live-check` exits 1 with "live_checked is already recorded". "Exit 1 (of either command)" stops the run and lowers the level, and the lowering empties the good `live_checked:`.
- It fails safe, but a run that follows the text to the letter never delivers a change with a live check, which is half of what this intent is for.
- Spec B6 also asks for the stop `live check owed` here, not `ship dry-run blocked`, which a maintainer's later approval does not clear.

Blocks: yes.
Needs rework: record in one place. `/live-check` step 6 points to `/auto` step 7 and runs nothing itself; `check … live-check` refuses, with its own message, when the gate is already recorded; an exit 1 at step 7 stops with `live check owed` and relays the error. Pin the texts.

**F18 · LOW** `.claude/skills/auto/SKILL.md:380-394` — step 8 leaves two results of the scripts unexplained (second reading).
- While a batch waits, every dry run prints `note start auto-delivered changes wait to be pushed: say push main first`. Step 8 says to stop when the dry run "shows something in the way", so a literal reader stops and lowers the second intent of a drain. Spec G2 made it a note for this reason.
- A stop of `--auto` at `bookkeeping`, after a green `verify`, has no instruction.

Blocks: no.
Needs rework: say that only a line marked `WOULD STOP` or `STOPPED` is in the way, and treat a `bookkeeping` stop like the red `verify` one.

## The change

- `scripts/autonomy-lib.mjs`, `autonomy-io.mjs`, `autonomy.mjs` — decide whether a live check may be recorded and a delivery made under the level; record the first; lower the level. New since round 1: `diff-read`, a missing `sampled:` line, untagged steps and an undo on `main` refuse, and lowering empties a `by-auto` record (B1 to B10, A3).
- `scripts/deliver-auto.mjs`, `deliver.mjs`, `deliver-lib.mjs` — `--auto` merges, verifies and books without pushing. New: a plain delivery stops while another id's merge is unbooked, and finishes an unbooked auto merge without a push while a batch waits (B8, B11, A2).
- `scripts/deliver-push.mjs`, `deliver-batch-lib.mjs` — "push main" and "undo §<id>". New: undo keeps a recorded sampled read and prints the rebase command with the real base (B13, B14, A1).
- `scripts/inbox-io.mjs`, `inbox-lib.mjs`, `queue-lib.mjs`, `drain-lib.mjs`, `stops-lib.mjs`, `claim-lib.mjs` — the "push main" item, also after a rejected push; owed reads by date; the order in a drain; which stops lower the level (B5, B11, B13, B15, B16).
- `scripts/sdlc-scan.mjs`, `scan-lib.mjs`, `main-sync.mjs` — the third run kind `auto-delivered`, and its sampling (B12, B18).
- `scripts/check-intent.mjs`, `intent-check-lib.mjs`, `maintainers-lib.mjs` — the new forms, and the evidence behind a `by-auto` record (B2, B9).
- `tools/orchestrator/**` — the level choice, now kept across refreshes, and "Lower to supervised" (B17).
- `intents/README.md`, `REVIEW-POLICY.md`, `CLAUDE.md`, `README.md`, `sdlc.md`, seven skills, the metadata template — the rule text (B19).
- The update merge `1c62f8c9` has exactly the tree `git merge-tree` produces, so nothing was changed inside it.

## Read before approving

The second reading was done by a fresh reviewer who had not seen this report.

Quoted from `git diff main...HEAD -U0`. All 24 hunks on Reviewed paths are here, then the `CLAUDE.md` hunks, then the code that fixed round 1's HIGH findings.

### Reviewed paths

- `.claude/skills/auto/SKILL.md:29-30`
```diff
-- `live_checked` (the maintainer approves the live-check result, step 7);
-- `/deliver` and every merge, push, branch deletion and worktree removal (the one push you do make is the intent's own branch through `npm run push-branch -- <id>`, steps 1, 5, 5a, 8 and 9: never forced, never `main`, never another branch). The one merge you do run is `npm run update-branch -- <id>` (steps 5, 7 and 8, §123): it merges `main` into the intent's own branch (never a rebase, never another branch, never a conflict resolved), and the maintainer's `/auto <id>` or `/drain` message is that request, for that intent and that run.
+- `live_checked` (the maintainer approves the live-check result, step 7; the one exception is step 7's path under `intents/README.md` → "The autonomy level");
+- `/deliver` and every merge, push, branch deletion and worktree removal (the one delivery you do run is step 8's `--auto`, under `intents/README.md` → "The autonomy level"; the one push you do make is the intent's own branch through `npm run push-branch -- <id>`, steps 1, 5, 5a, 8 and 9: never forced, never `main`, never another branch). The one merge you do run is `npm run update-branch -- <id>` (steps 5, 7 and 8, §123): it merges `main` into the intent's own branch (never a rebase, never another branch, never a conflict resolved), and the maintainer's `/auto <id>` or `/drain` message is that request, for that intent and that run.
```
  Adds the two exceptions to the list of what `/auto` does not cover. Right: they are exactly B6 and B8. Second reading: agrees.

- `.claude/skills/auto/SKILL.md:33-35`
```diff
---dry-run` at step 8. A subagent never records a gate: you write the one gate
-this skill allows, in this conversation.
+--dry-run` at step 8, and `npm run deliver -- <id> --auto` at step 8 under
+`intents/README.md` → "The autonomy level" (§116). You never raise a level. A subagent never records a gate: you write the one gate
+this skill allows (and, under "The autonomy level", step 7's `by-auto` live check, through its command), in this conversation.
```
  Lets the coordinator run `--auto` and says it never raises a level (B3). Second reading: agrees.

- `.claude/skills/auto/SKILL.md:120-122`
```diff
+| delivered, push pending | nothing to resume: report that "push main" sends it and "undo §<id>" reverts it (`/deliver`) |
+| undone, rebase needed | only after the maintainer's "rebase <id>": in the branch's worktree, `git rebase --reapply-cherry-picks --onto main <old merge base> <branch>` (the undo and `deliver` print it in full; a plain rebase drops the work), then **a new round** |
+| red verify after the auto merge | the maintainer chooses: "undo §<id>", or the cause cleared and their `/deliver <id>` |
```
  What a resumed run does at the three new stops. The rebase row is right for a branch as the undo left it, and loses the work once `main` was merged into the branch (F4). Second reading: objection, the stops are on `main` but `/auto` reads the worktree's copy, so these rows are never matched (F2).

- `.claude/skills/auto/SKILL.md:337-345`
```diff
+- **Under `autonomy: deliver`** (`intents/README.md` → "The autonomy level"),
+  before that stop: `npm run autonomy -- check <id> live-check --recheck <n,m>`
+  (the two steps you re-ran). Exit 0: `npm run autonomy -- record-live-check
+  <id> --recheck <n,m> --run "<the maintainer's /auto or /drain message>"
+  --trailer "<your attribution line>"`, `npm run push-branch -- <id>`, and go on
+  to step 8. Exit 2: stop with `live check owed` as below (step 9 lowers the
+  level). Exit 3: the branch predates §116; say "branch predates §116: autonomy
+  not applied", do not lower, stop as below. Exit 1 (of either command): stop with
+  `ship dry-run blocked` and relay what it printed.
```
  Step 7's automatic path. The script decides, not the agent, and every exit code has an answer (B6). The `--run` words are recorded wrongly under Git Bash (F13). Second reading: objection, the record is made twice, and exit 1 has the wrong stop (F17).

- `.claude/skills/auto/SKILL.md:380-395`
```diff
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
+after a clean check: relay what it printed. Exit 2: the run ends at
+"ready: `/deliver <id>`" as above, with the reason, and the level is lowered.
+Exit 3: as above with "branch predates §116: autonomy not applied", not lowered.
+
```
  The automatic delivery. Merge, no push, and a person decides after a red verify (B8, B11, B15). The lowering after a red verify is not enforced afterwards (F2), and "ready" can be wrong after a `by-auto` live check (F14). Second reading: objection, `note` lines and a stop at `bookkeeping` are not explained (F18).

- `.claude/skills/auto/SKILL.md:398-399`
```diff
-only a `/deliver <id>` message does. The only push is the intent's own branch
+only a `/deliver <id>` message does. The one exception is the `--auto` delivery
+above, under `intents/README.md` → "The autonomy level". The only push is the intent's own branch
```
  Removes round 1's contradiction (F11). `gate-forms-docs.test.mjs` pins it. Second reading: agrees.

- `.claude/skills/auto/SKILL.md:407-413`
```diff
+0. If the intent is at `autonomy: deliver` and the stop needs a person (every
+   stop except `blocked by`, `blocked_by record broken`, `spec drafted` and
+   `delivered`: `lowersAutonomy` in `scripts/stops-lib.mjs`), and also whenever
+   step 7's or step 8's check says not eligible (exit 2), but never after exit 3
+   (the branch predates §116, at step 7 or 8: nothing is lowered), run `npm run autonomy -- lower
+   <id> --reason "<reason>"` (`intents/README.md` → "The autonomy level"). It
+   edits `metadata.yml` without committing; the stop commit below carries it.
```
  B5's lowering, with the exit 3 exception from round 1 (F17). Second reading: agrees.

- `.claude/skills/auto/SKILL.md:456-458`
```diff
+Your own exception, never an agent's: `npm run deliver -- <id> --auto` at step 8
+under "The autonomy level". The briefs keep the rule above as written.
+
```
  Keeps the exception with the coordinator; launched agents still never deliver. Second reading: agrees.

- `.claude/skills/auto/SKILL.md:465-467`
```diff
-approved (attested or reviewed) auto-run change gets a post-merge full read. `npm run sdlc:scan`
+approved (attested or reviewed) auto-run change gets a post-merge full read
+(a change delivered by auto, "The autonomy level", is counted on its own, every
+second one, and delivery sets its `sampled:`). `npm run sdlc:scan`
```
  B12's separate count; in my run the second auto-delivered change got `sampled: yes`. Second reading: agrees.

- `.claude/skills/deliver/SKILL.md:30-52`
```diff
+## Auto-delivered changes: push main, undo
+
+Under `intents/README.md` → "The autonomy level" (§116) a run may have merged
+into local `main` without pushing (`autonomy: deliver`).
+
+- **"push main"** is the request for `npm run deliver -- --push --trailer "…"`
+  (no id). It refuses while a sampled read of the batch is owed (relay the
+  words: `sampled read §<id> clean`, or `found — <what>`) or a merge is unbooked; else it verifies
+  `main`, pushes and removes the pushed worktrees and branches.
+- **"undo §<id>"**, before the push, is the request for `npm run deliver -- <id>
+  --undo --words "<their words>" --trailer "…"`: one revert commit, the intent
+  back in review at `supervised`, its branch kept. A `review.md` with a recorded
+  `sample-result:` stays on `main`, so the reason stays readable. Before any delivery the
+  branch is rebased (a maintainer's "rebase <id>"), in its worktree, with the
+  command the undo prints: `git rebase --reapply-cherry-picks --onto main <old
+  merge base> <branch>`. A plain rebase drops the work. Then a new review
+  round. Once on `origin/main` it refuses: the forward fix is a new intent.
+- **While such merges wait**, `/deliver <id>` stops with "say `push main` first".
+  Relay it; never push them on your own. The one exception: `/deliver <id>` of an
+  auto merge that a red `verify` left unbooked verifies and books it without
+  pushing, and it goes out with "push main".
+- A merge of another id that is not booked stops `/deliver <id>` too.
+
```
  Ties each command to a maintainer's words (B13, B14, A1, A2). The text is right; the undo behind it is incomplete after two merges (F1), and an old approval survives it (F3). Second reading: agrees.

- `.claude/skills/drain/SKILL.md:34-35`
```diff
-- `intent_accepted`, `spec_accepted` and `live_checked`;
+- `intent_accepted`, `spec_accepted` and `live_checked` (the one exception for
+  `live_checked` is `intents/README.md` → "The autonomy level");
```
  Names the exception for `live_checked` only, which is the wording F11 asks for elsewhere. Second reading: agrees.

- `.claude/skills/drain/SKILL.md:38-39`
```diff
-  `npm run deliver -- <id> --dry-run` at `/auto` step 8).
+  `npm run deliver -- <id> --dry-run` at `/auto` step 8, and `--auto` there
+  under `intents/README.md` → "The autonomy level").
```
  The same exception for the delivery (B8). Second reading: agrees.

- `.claude/skills/drain/SKILL.md:42`
```diff
-allows, in this conversation. A feature's run still stops once for
+allows (and the `by-auto` live check of `intents/README.md` → "The autonomy level"), in this conversation. A feature's run still stops once for
```
  Matches step 7 of `/auto`. Second reading: agrees.

- `.claude/skills/drain/SKILL.md:92-96`
```diff
+   **Automatic deliveries** (`autonomy: deliver`, `intents/README.md` → "The
+   autonomy level") run one at a time, blockers first, then by id (`nextDelivery`
+   in `scripts/drain-lib.mjs`), each checked again against the new `main`. A red
+   `verify` after one ends this drain's automatic deliveries: the others stop at
+   `ready for /deliver`. A drain never pushes: "push main" is a maintainer's.
```
  B15. The rule that a red verify ends the automatic deliveries is text only; the script does not enforce it (F8). Second reading: agrees.

- `.claude/skills/grid/SKILL.md:26`
```diff
+                                # (auto-delivered changes, their fixes and reverts; by-auto gates; §116)
```
  A comment on what the scan prints (B18). Second reading: agrees.

- `.claude/skills/intent/SKILL.md:113-114`
```diff
+   Your report may propose an autonomy level (`intents/README.md` → "The
+   autonomy level"); the proposal records nothing, and `autonomy:` stays empty.
```
  B3: a proposal is not a record. Second reading: agrees.

- `.claude/skills/live-check/SKILL.md:19-20`
```diff
-on their words, as `/deliver` and `intents/README.md` say.
+on their words, as `/deliver` and `intents/README.md` say. The one exception is
+`intents/README.md` → "The autonomy level" (step 6).
```
  A pointer to the exception. Second reading: agrees.

- `.claude/skills/live-check/SKILL.md:108-114`
```diff
-- one line per step: its tag and its result;
+- one line per step, under the `result:` line, in exactly this form (§116 B10;
+  `npm run autonomy` reads it, and any other form never qualifies):
+  `- step <n> [<tag>]: <pass|fail|not done>`, then optionally ` — <text>`, where
+  `<tag>` is `agent`, `agent, owner judges` or `owner only` (no reason inside
+  the brackets) and `<n>` is the step's number in the list above. Every
+  top-level numbered item in the section counts as a step, so one without an
+  exact tag never qualifies;
```
  The form the parser reads, as B10 gives it. The last sentence is true only for items indented less than three columns past the first (F6). Second reading: agrees.

- `.claude/skills/live-check/SKILL.md:137-141`
```diff
+Under `autonomy: deliver` in a `/auto` or `/drain` run (`intents/README.md` →
+"The autonomy level"), first run `/auto` step 7's `npm run autonomy -- check <id>
+live-check --recheck <n,m>` and, on exit 0, its `record-live-check` (`check`
+records nothing); when the record is made, report that instead of asking.
+
```
  Now names the option the check needs (round 1, F11). Second reading: objection, it makes the record that `/auto` step 7 makes again (F17).

- `.claude/skills/review/SKILL.md:150-151`
```diff
-  delivery recounts on the merged `main`, §113 B9). It counts the approved reviews
+  delivery recounts on the merged `main`, §113 B9, and counts a change delivered
+  by auto as its own kind, `auto-delivered`, §116). It counts the approved reviews
```
  B12, in the reviewer's instructions. Second reading: agrees.

- `REVIEW-POLICY.md:72-75`
```diff
-  between its steps). `npm run sdlc:scan -- --sample-due <auto|manual>
+  between its steps). A change delivered by auto (`autonomy: deliver`,
+  `intents/README.md` → "The autonomy level") is a third kind,
+  `auto-delivered`, sampled every second change, and an owed read of one blocks
+  "push main". `npm run sdlc:scan -- --sample-due <auto|manual|auto-delivered>
```
  B12 and B13: closer sampling, with the read before the push. Second reading: agrees.

- `REVIEW-POLICY.md:91`
```diff
-  tier and per run kind (`auto` | `manual`), follow-up fixes — fix intents whose `follows_up:` names the
+  tier and per run kind (`auto` | `auto-delivered` | `manual`), follow-up fixes — fix intents whose `follows_up:` names the
```
  B18. Second reading: agrees.

- `REVIEW-POLICY.md:206-209`
```diff
-  including one who did not hold the intent; they read the committed copy. When another person holds the intent, say so and get a confirming yes before recording (`intents/README.md` → "Any maintainer, any gate"). **`live_checked:` means: "I
+  including one who did not hold the intent; they read the committed copy. One
+  exception, written once in `intents/README.md` → "The autonomy level": under
+  `autonomy: deliver` the coordinator records it `by-auto` when every step is
+  `agent` and passed. When another person holds the intent, say so and get a confirming yes before recording (`intents/README.md` → "Any maintainer, any gate"). **`live_checked:` means: "I
```
  The one exception to who records the live check, pointing at the full rule (B6, B19). Second reading: agrees.

- `REVIEW-POLICY.md:233-243`
```diff
+**The autonomy level (§116)** (`intents/README.md`, the bullet of that name).
+Under `autonomy: deliver`, inside a `/auto` or `/drain` run, that run message is
+the request for `npm run deliver -- <id> --auto`: preconditions, `--no-ff` merge,
+`verify` and bookkeeping, with no push and no removal. A maintainer's "push main"
+is the request for `npm run deliver -- --push`: it refuses while a sampled read
+of the batch is owed or a merge is unbooked, verifies `main`, pushes it (never
+forced) and removes the pushed worktrees and branches. Before the push, "undo
+§<id>" is the request for `npm run deliver -- <id> --undo --words "…"`, a revert
+commit. While auto-delivered merges wait to be pushed, a plain `deliver <id>`
+stops and says so: a request covers only the change it names.
+
```
  Says which words ask for which merge or push (B8, B14). The last sentence lacks A2's exception (F11). Second reading: objection, it leaves out A2's exception (F11).

### `CLAUDE.md`

- `CLAUDE.md:36-37`
```diff
+                         # §116: <id> --auto (merge, no push), --push ("push main"), <id> --undo --words "…" ("undo §<id>")
+npm run autonomy -- check|record-live-check|lower <id>  # §116: the coordinator's side of `autonomy: deliver`; never raises a level
```
  Two command notes; `autonomy.mjs` has no command that raises a level. Second reading: agrees.

- `CLAUDE.md:104`
```diff
-  `live_checked` without the maintainer's yes; the `/auto` authorisation covers neither. A stop shows in `npm run sessions` as `auto · r<n> · <reason>`.
+  `live_checked` without the maintainer's yes; the `/auto` authorisation covers neither. The one exception is an intent a maintainer set to `autonomy: deliver` (`intents/README.md` → "The autonomy level", §116). A stop shows in `npm run sessions` as `auto · r<n> · <reason>`.
```
  Not right as written: "covers neither" refers to `spec_accepted` and `live_checked`, so the exception reads as covering both (F11). Second reading: objection, it reads as covering `spec_accepted` (F11).

- `CLAUDE.md:112-116`
```diff
-- Merges into `main` are local. An agent merges, pushes, deletes a branch
+  `by-auto` records exist only under `intents/README.md` → "The autonomy level"
+  (§116), and no agent ever raises an intent's `autonomy:`.
+- Merges into `main` are local. (Under "The autonomy level", §116, a `/auto` or
+  `/drain` run may merge without pushing, and "push main" sends the batch.)
+  An agent merges, pushes, deletes a branch
```
  The merge exception, which keeps the push a maintainer's (B14). Second reading: agrees.

- `CLAUDE.md:140-141`
```diff
-  the gate. The only exception, when all of these
+  the gate (but see `intents/README.md` → "The autonomy level" for an all-agent
+  check at `autonomy: deliver`). The only exception to owing the check, when all of these
```
  Separates "who approves" from "is it owed", so the two exceptions do not mix. Second reading: agrees.

- `CLAUDE.md:202-204`
```diff
-  `plan_approved` and `auto_authorized` for that one intent and nothing wider.
+  `plan_approved` and `auto_authorized` for that one intent and nothing wider
+  (what that message lets a run do at `autonomy: deliver` is
+  `intents/README.md` → "The autonomy level").
```
  Matches G6, and what the page's Auto confirm says. Second reading: agrees.

### Code that fixed round 1's HIGH findings

- `scripts/deliver-push.mjs:55-67` (F1, F8)
```js
export function startCheck(root, loc) {
  const id = String(loc.metadata.id);
  const waiting = unpushed(root);
  const [batch, open] = [batchOf(waiting), unfinishedOf(waiting)];
  if (batch.length && open.includes(id) && automatic(recordOnMain(root, id))) return { problem: null, holdPush: true };
  const others = open.filter((i) => i !== id);
  const unbooked =
    others.length && !batch.length
      ? `${named(others)} is merged into main but not booked (a red verify?): finish it (/deliver ${others[0]}) or undo it (undo §${others[0]}) first, or this push would publish it.`
      : null;
  const problem = batch.length ? `${BATCH_WAITS} (${named(batch)}).` : undoneProblem(root, loc);
  return { problem, holdPush: false, unbooked };
}
```
  A plain delivery no longer publishes another id's unbooked or waiting merge (`deliver-unbooked.test.mjs`; mutants c2 to c6 killed). Still open: an undone id with a second merge (F1), and an unknown `origin/main` (F9). Second reading: objection, `--auto` never looks for another id's unbooked merge (F8).

- `scripts/autonomy-lib.mjs:284-287` (F2)
```js
function diffReadProblem(header) {
  const value = String(header?.['diff-read'] ?? '');
  return value.startsWith('not-needed') ? null : `the review's diff-read is ${value ? value.split(' ')[0] : 'missing'}, not not-needed`;
}
```
  Used by both checks; a missing line refuses too (mutants c38, c39 and c42 killed). Second reading: agrees.

- `scripts/autonomy-lib.mjs:92-96` (F3)
```js
function listedSteps(section) {
  const items = section.map((l) => NUMBERED_RE.exec(l)).filter(Boolean);
  const outermost = Math.min(...items.map((m) => m[1].length));
  return items.filter((m) => m[1].length < outermost + 3).map((m) => ({ n: Number(m[2]), tag: TAG_RE.exec(m[3])?.[1] ?? null }));
}
```
  Counts untagged and wrongly tagged numbered items. Not complete: a deeper item or a bullet with a tag is still skipped (F6). Second reading: objection, repeated step numbers qualify (F6).

- `scripts/deliver-push.mjs:82-89` and `scripts/deliver-batch-lib.mjs:61-67` (F4, F5)
```js
export function undoneProblem(root, loc) {
  const id = loc.metadata.id;
  if (!loc.branchExists || !wasUndone(subjectsOf(root, 'main'), id)) return null;
  const merge = mergeOf(root, id);
  if (!merge || !lines(git(root, 'rev-list', '--first-parent', loc.branch, `^${merge}^1`)).includes(git(root, 'rev-parse', `${merge}^2`))) return null;
  return `§${id} was undone on main and its branch still holds the reverted commits. ${adviceFor(root, merge, loc.branch)}`;
}
```
```js
export function rebaseAdvice({ base, branch, where }) {
  return [
    `Rebase it first (a maintainer's "rebase <id>"), ${where ? `in ${where}` : 'with the branch checked out'}:`,
    `  git rebase --reapply-cherry-picks --onto main ${base} ${branch}`,
    "A plain rebase drops the work: these commits are already in main, under the revert. A conflict in metadata.yml or review.md is expected: keep main's `autonomy:` and `live_checked:` lines. Then a new review round.",
  ].join('\n');
}
```
  The first-parent test tells a rebased branch from an unrebased one, and the command keeps the work (`deliver-undone.test.mjs`; I ran it by hand as well). Wrong once `main` was merged into the branch (F4), and the advice about `live_checked:` cannot be followed (F3). Second reading: agrees; its `mergeOf` shares the defect of F1.

- `scripts/deliver-push.mjs:198-202`, `:206-211` (F7)
```js
  if (others.length || (failure && !conflicted.length)) {
    abortRevert(root);
    throw new Stop('undo', `the revert of §${id} ${others.length ? `conflicts in ${others.join(', ')}` : `failed: ${failure}`}. It was aborted; main is unchanged.\nBy hand in the main checkout, resolving and \`git add\`ing after each: ${byHand}; then empty merged: and delivered:, set status: in-review, git commit.`);
  }
  for (const r of records.filter((x) => conflicted.includes(x.rel))) writeRecord(root, r.rel, r.text);
```
```js
function recordedRead(root, dir) {
  const rel = `${dir}/review.md`;
  if (!existsSync(join(root, rel))) return [];
  const text = readFileSync(join(root, rel), 'utf8');
  return parseReviewHeader(text)['sample-result'] ? [{ rel, text }] : [];
}
```
  Undo now works after a recorded read and keeps it on `main` (A1; mutants c10 and c12 killed). The by-hand sentence is incomplete (F5). Second reading: objection, only the newest merge is reverted (F1), and the by-hand text is incomplete (F5).

## Live check

- owed: rule 3 — the orchestrator page in a real browser, and a real `/drain` under the level (both under "Not checked"). Run it after the rework, on the round 3 report's steps.
- **Setup for steps 1 to 7.** Never run these commands in the real checkout. Use Git Bash, in a new empty folder, with these files:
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
- steps (I ran 1 to 7 at ede7928a; the expected results are what I saw):
  1. [agent] `node ../probe.mjs 901 deliver judged`, then `npm run autonomy -- check 901 live-check --recheck 1,3`, then `npm run autonomy -- lower 901 --reason "live check owed"`
     — you should see: "not eligible: … a step is judged or owner-only", exit 2. The 901 worktree's `metadata.yml` then reads `autonomy: supervised    # lowered by auto: live check owed, was deliver …`.
  2. [agent] `node ../probe.mjs 902 deliver agent`, the same check for 902, then `npm run autonomy -- record-live-check 902 --recheck 1,3 --run "<the words, in the form the skill gives>"`, `npm run check:intent adjust/902-probe`, and `lower 902 --reason "live check mismatch"`
     — you should see: `eligible`; `recorded live_checked by-auto in <hash>`, with the words of `--run` unchanged in the comment (at ede7928a `/drain` was changed into a path, F13); `type-check: PASS`; after the lowering, an empty `live_checked:`.
  3. [agent] `node ../probe.mjs 903 deliver` and a red `npm run deliver -- 903 --auto`; `node ../probe.mjs 904 supervised` and `npm run deliver -- 904`; then `npm run deliver -- 903 --undo --words "undo 903"`
     — you should see: 903 "STOPPED verify … failed on main AFTER the merge"; 904 "STOPPED start §903 is merged into main but not booked"; the undo "§903 is in review again (supervised)" with a full `git rebase --reapply-cherry-picks --onto main <hash> adjust/903-probe` line. `git -C ../origin.git rev-parse main` has not changed.
  4. [agent] `node ../probe.mjs 905 deliver`, `npm run deliver -- 905 --auto`; `node ../probe.mjs 906 deliver`, a red `deliver -- 906 --auto`, then a green `deliver -- 906`; then `deliver -- 904` and `npm run inbox`
     — you should see: 905 booked with `delivered: … by-auto live@sandbox` and "push pending: say "push main""; 906 booked, also without a push; 904 "auto-delivered changes wait to be pushed: say `push main` first"; the inbox item "push main: §905, §906 auto-delivered". Both worktrees are still there and origin has not changed.
  5. [agent] `node ../probe.mjs 907 deliver`, `deliver -- 907 --auto`, then `npm run deliver -- --push`. In `intents/907-probe/review.md` add the line `sample-result: found — wrong text` under `sampled: yes` and commit, then `deliver -- 907 --undo --words "undo 907"` and the printed rebase in 907's worktree
     — you should see: 907's `sampled: yes`; the push "STOPPED start a sampled diff read is owed before the push: §907" (906 may be listed too, depending on the count). After the undo `docs/probe-907.md` is gone from `main`, and `review.md` still holds the `found` line. After the rebase (in the `metadata.yml` conflict keep `main`'s lines, in `review.md` the branch's) `git diff --name-only main...HEAD` lists `docs/probe-907.md`.
  6. [agent] record `sample-result: clean` for 906 if a read is owed; `git remote set-url --push origin DISABLED`; `npm run deliver -- --push`; `npm run inbox`; set the push address back to your `origin.git`; `deliver -- --push` again
     — you should see: "STOPPED push git push origin main was rejected", with the inbox item still there; then "pushed origin/main …", the worktrees and branches of 905 and 906 removed, 901 to 904 and 907 kept, and `docs/probe-907.md` not on origin.
  7. [agent] commit a draft intent `intents/910-probe` on `main` in `repo` (`status: draft`, empty `autonomy:` and `intent_accepted:`), run `node tools/orchestrator/orchestrator.mjs --port 5316`, and open `http://127.0.0.1:5316/`. Choose `deliver` in 910's row, wait 10 seconds, click `Record intent_accepted` and confirm, then click `Lower to supervised` and confirm. Stop only the server you started
     — you should see: `deliver` still chosen after the wait; a confirm that says what the level allows; a commit "§910: intent_accepted recorded with autonomy: deliver (orchestrator)"; then `autonomy: supervised    # lowered by live@sandbox (orchestrator), was deliver …`. No button on the page contains "push".
  8. [owner only — launches a real session that merges into your own `main`] set one small, accepted intent to `autonomy: deliver` in your own words, type `/drain <id>`, then "push main"
     — you should see: the run records the live check `by-auto` or stops and says why; it merges without pushing; it pushes only after your words.

## Not checked

- A real `/auto` or `/drain` under the level. The skills are instructions, and only a coordinator session shows whether they are followed (step 8).
- Whether a session acts only on a message "in the current conversation". No script can enforce that.
- `--auto` and `--push` with the real `npm run verify`. Every sandbox run used the stand-in, so the lint-cap lowering during an automatic delivery was not seen; `verify` itself ran on the branch.
- How the orchestrator page looks. I drove it without a screen and read its text, not its layout.
- A replacement command for F4. I only showed that the printed one loses the work.
- Two real computers. A moved origin was simulated with a second clone.
- `npm run e2e`: not run. No `src/` or `e2e/` path is touched.
- Mutants not run: `public/app.js` (no test suite), message wording, and the argument parsing in `autonomy.mjs`.

## Earlier rounds

- r1: rework — F1, F2, F4, F5, F7 to F10, F12 to F15 and F17 fixed for the cases reported (F7 decided b, F8 a, F9 a, by the maintainer); F3 partly (now F6); F6 fixed; F11 fixed except the wording in the new F11; F16 needed no change. What is left near F2, F4, F5, F7, F8 and F9 is new F1 to F5 and F8.

---
Evidence: what the verdict rests on.

## Passes

| # | Pass | Result |
| --- | --- | --- |
| 1 | Intent and plan match | findings (F1 to F10, F12 to F14); A1 to A3 are built as amended; nothing built beyond the spec |
| 2 | Type check | pass: the only error is the owed live check |
| 3 | Rulebook fidelity | not applicable: no game rule touched |
| 4 | Tests prove the rule | findings (F15) |
| 5 | Engine/presentation boundary | pass: `src/` untouched |
| 6 | Numbers in prose | pass: test and lint counts match my own run |
| 7 | Documentation | findings (F11, F14, F17, F18) |
| 8 | Guardrails and hygiene | pass: 17 warnings, cap 17 unchanged; every changed script under 500 lines |
| 9 | Repository-specific footguns | findings (F13); no drift, AI or map change |
| 10 | Architecture | pass: round 1's duplicates are gone (F15 of round 1). No `konmari.md` yet |

**Do the tests prove the rules?** For what round 1 reported, yes: each condition and its wiring now has a test that fails without it, through the real scripts. For sequences, no: F1 to F5, F7 and F8 each need two or three commands in a row, and no test covers those.

## Type check

```
type-check: FAIL (intent 116, feature)
  error: A live check is owed and not recorded. Do the steps in intents/116-autonomy-levels/review.md → ## Live check, then set live_checked: <stamp> in intents/116-autonomy-levels/metadata.yml.
  note:  65 file(s), 3909 line(s) changed outside intents/.
  note:  updates from main: 2
```
Exit 1. This is the expected owed live check, which is the maintainer's to clear.

## Mutants

98 mutants: 36 from round 1's must-kill list, 9 optional survivors of round 1, and 53 of my own on the rework's new lines. 84 killed, 14 survived. Each ran against the related test files. The survivors then ran against the full suite, applied together in two groups (7 and 7), and both runs passed 3097 tests.

Of round 1's 38 must-kill mutants, 35 are killed for the right reason. One is equivalent (M266), and two had their lines removed as dead code (the `delivered` branch in `drain-lib.mjs`, and an unused argument in `session-routes.mjs`).

| Mutant | Result |
| --- | --- |
| c1 `deliver-push.mjs:59`: drop `&& automatic(recordOnMain(root, id))`, so a person's unbooked merge is also finished without a push | survived — **must kill** |
| c44 `autonomy-lib.mjs:381`: `staleAutoLiveCheck` ignores the level, so a valid `by-auto` record counts as stale | survived — **must kill** |
| b6 `deliver-push.mjs:96`: an unknown person may push or undo (`if (!who.ok)` → `if (false)`) | survived — **must kill** |
| b8 `deliver-push.mjs:198`: a revert that fails without a conflict is ignored (drop `\|\| (failure && !conflicted.length)`) | survived — **must kill** |
| b1 `autonomy-lib.mjs:269`: `level.state !== 'deliver'` dropped; the missing stamp still refuses, with another reason | survived, optional |
| b2 `autonomy-lib.mjs:373`: `by-agent` left out of the level text in the comment | survived, optional |
| b3 `deliver-auto.mjs:42`: `people` not passed; `check:intent` still catches an unknown name | survived, optional |
| b4 `autonomy.mjs:59`: `people` not passed to the live-check judge; `check:intent` fails the record afterwards | survived, optional |
| b5 `deliver-push.mjs:91` (`startChecks`): the "run from the main checkout" refusal dropped | survived, optional |
| b7 `deliver-push.mjs:174`: the fallback restore after a failed revert dropped | survived, optional |
| c11 `deliver-push.mjs:210`: undo always keeps `review.md`, with or without a recorded read | survived, optional |
| c15 `deliver-push.mjs:237`: `review.md` not written again after the reverts; the conflict path has already written it | survived, optional |
| c26 `deliver.mjs:100`: A2's finish also brings `main` up to date with origin | survived, optional |
| M266 `main-sync.mjs:266`: the null guard on `loc` dropped (`existsSync(null)` is false) | survived, equivalent |
| Round 1 must-kill, 35 mutants: `--auto` and `check` reading real `check:intent`, paths, lines and commit time; the re-run steps; `check:intent`'s by-auto evidence; `--push` and `--undo` refusals; inbox, scan and queue wiring; the page's routes | killed by `deliver-wiring`, `autonomy-lib`, `deliver-inbox`, `queue-lib`, `scan-lib` and orchestrator `server` tests |
| b9 `deliver-push.mjs:237`: the record not written after the reverts | killed by `deliver-lowered.test.mjs`, `deliver-inbox.test.mjs` |
| c2 to c6, `startCheck`: no A2 hold; hold without a batch; own id counted as another; unbooked ignored; undone ignored | killed by `deliver-unbooked.test.mjs`, `deliver-undone.test.mjs` |
| c7 to c9, `undoneProblem` and `adviceFor`: any earlier merge counts; whole history; wrong base | killed by `deliver-auto.test.mjs`, `deliver-undone.test.mjs` |
| c10, c12 to c14, undo: read never kept; every conflict settled; finished merge not waiting; advice left out | killed by `deliver-undone`, `deliver-auto`, `deliver-unbooked` tests |
| c16 to c22, c53, `deliver-batch-lib.mjs`: the push-pending mark, older bookings, undone ids, `live_checked:` kept, any delivery undoable, the rebase flag | killed by `deliver-batch-lib`, `deliver`, `deliver-lowered`, `deliver-undone` tests |
| c23 to c25, c27 to c33, `deliver.mjs`: each refusal at the start, the stale record, and A2's stop, mark, push, cleanup and dry run | killed by `deliver-undone`, `deliver-unbooked`, `deliver-lowered`, `deliver-auto` tests |
| c34 to c43, `autonomy-lib.mjs`: untagged steps, indents, the `)` marker, `diff-read`, `sampled:`, undone on `main`, `by-auto` inside a comment | killed by `autonomy-lib.test.mjs`, `orchestrator-lib.test.mjs` |
| c45 to c52: lowering keeps the record, `main`'s record not read, the inbox batch and date cut, the Lower button, the level-choice file and ids | killed by `deliver-lowered`, `deliver-undone`, `deliver-inbox` and orchestrator tests |

## Verified myself vs. taken on trust

- `npm run verify`: exit 0. 187 test files, 3097 passed and 2 skipped; lint 0 errors, 17 warnings (cap 17).
- `npm run check:intent`: exit 1, as shown above.
- Round 1's findings, each run again in a sandbox except where noted:

| r1 | Now | What I saw |
| --- | --- | --- |
| F1 | resolved | `/deliver 62` stops at `start` naming §61; origin unchanged. New cases: F1, F9 |
| F2 | resolved | both commands refuse `diff-read: needed` |
| F3 | partly | the round 1 example is refused; see F6 |
| F4 | resolved for a branch as the undo left it | the printed command keeps the work; see F4 |
| F5 | resolved for an unrebased branch | plain, `--auto` and `check deliver` refuse after a new commit; see F2 |
| F6 | resolved | the mutants above |
| F7 | resolved | undo works after `clean` and `found`, and keeps the file; see F5 |
| F8 | resolved for an auto merge | `/deliver` books it without a push, and "push main" sends both; see F8 |
| F9 | resolved for lowering, partly for undo | after `lower`, only the "owed" error is left and `--live-checked` delivers; see F3 |
| F10 | resolved | the item stays after a rejected push; see F12 |
| F11 | resolved except the new F11 | read all the texts against the bullet |
| F12 | resolved | 116, 130 and 117 are all listed |
| F13 | resolved | `deliver` was still chosen after 10 seconds, in a real browser |
| F14, F15, F17 | resolved | F14 by its test and mutant c40; F15 and F17 by reading |
| F16 | no change was needed | |

- **A person's `live_checked:` is never emptied by `lower`.** I tried five forms, some with "by-auto" in the comment, with both kinds of line ending. All were kept, and only `by-auto` values were emptied. An undo does empty a person's value on `main`, as A3 says.
- **Paths that deliver, push or record without the level.** `--auto`, `check` and `record-live-check` refused a missing level, a wrong tier, a Reviewed path under an `attested` header, a judged step and a missing re-run. The round limit is proven by its test and mutant L310. The ways round these checks that I found are F2, F3 and F6.
- **The implementer's assumptions.** Placing the unbooked refusal after the sync is fine, because the sync only reads or stops when a merge is ahead. The first-parent test is right except after a merge of `main` (F4). The `; push pending` mark works. Recognising an auto merge by `main`'s `autonomy:` line has a gap (F10). Two unbooked merges blocking each other needs a decision (F8). `update-branch` does not merge `main` into an undone branch (F4).
- Live-check steps 1 to 7: run once at ede7928a, in a clone whose only origin was a bare folder. Step 7 ran in headless Chromium.
- The update merge: compared with `git merge-tree`, same tree. ede7928a changes only two lines of `metadata.yml`.
- I changed tracked files only for mutants, restored each by copy, and finished with `git status --short` empty at ede7928a. My sandbox for the live check is deleted. No command in the real repository delivered, pushed or recorded anything; I ran one `git fetch` there.
- **Coordinator, re-run:** `npm run verify`: exit 0, test files 187 passed (187), tests 3097 passed | 2 skipped (3099), lint 17 warnings. The same as the reviewer's.
- **Coordinator, re-run:** `npm run check:intent`: the same text as above, with the owed live check as its only error.
- **Coordinator, re-run:** the 14 survivors, in two groups of 7 (M266, b1, b3, b5, c1, c15, c26; then b2, b4, b6, b7, b8, c11, c44), each against the full suite: 3097 passed | 2 skipped (3099) both times, so all 14 still survive.
- **Coordinator, re-run:** round 1's must-kill mutants, one at a time: 35 killed, and only M266 (equivalent) survives.
- **Coordinator, re-run:** F1 to F10, F12 and F14 with the reviewer's scripts, on an exported copy of ede7928a in throwaway repositories: the same output as the reviewer's, apart from hashes and times.
- **Coordinator, run:** the second reading's cases for F2, F6, F7, F17 and the first half of F18: all as described in the findings. F13's rewriting of `/drain` and `/auto …` by Git Bash: seen as well. The stop at `bookkeeping` (F18) was read, not run.
- **Coordinator:** counted the hunks on Reviewed paths again: 24, not the 22 first reported. Files restored from copies; the worktree is clean.
- On trust: that the tests for round 1's findings were seen failing before their fixes, as the implementer reports. `sampled:` is `no` because the verdict is `rework`.

# Round 1 (history) — An autonomy level, chosen when an intent is accepted, lets low-risk intents approve their own live check and deliver themselves

**What changed.** An intent that a maintainer sets to `autonomy: deliver` can have its all-agent live check recorded and its merge into local `main` made by the coordinator; "push main" sends the merges and "undo §<id>" reverts one.

**Verdict.** rework — 16 findings need rework, 3 of them your decision.

**You.** Answer F7, F8 and F9 in the coordinator terminal: `/auto 116 F7 b, F8 a, F9 a` takes the recommendations.

- verdict: rework
- tier: reviewed
- reviewed-commit: 47b757cb
- round: 1
- sampled: no
- run: auto
- live-check: owed
- diff-read: needed — 14 of the 21 hunks on Reviewed paths change what the coordinator may do without a person's word, over the policy's "more than about ten"

The tier comes from input 1, the paths: `REVIEW-POLICY.md` and seven files under `.claude/skills/**`.

## Findings

F1 to F5, F7 to F10 and F12 were reproduced by running the branch's real scripts in throwaway repositories; the coordinator repeated F1, F2, F5, F7, F8 and F9 and read the code of F3. F13 comes from reading only. The second reading found F1, F4, F8, F9 and F11 by itself, and added F17.

**F1 · HIGH** `scripts/deliver-push.mjs:38-44` (`startProblem`) — a plain `/deliver` can publish another intent's auto-merge that failed `verify`.
- What I ran: `deliver 61 --auto` with a red verify left `Merge §61` unbooked on `main`. Then `deliver 62` with a green verify exited 0 and pushed both merges.
- Result on `origin/main`: §61 is there with `status: in-review` and an empty `merged:`. Nobody said "push main" and no owed-read check ran.
- Cause: `startProblem` looks at `waitingBatch` (booked by-auto merges) and never at `unfinishedOf`. `--push` does check it (`:74`).

Needs rework: `startProblem` also refuses while `origin/main..main` holds another id's merge that is neither booked nor undone, naming it. Resuming the same id stays allowed. Add a sandbox test for this sequence.

**F2 · HIGH** `scripts/autonomy-lib.mjs:296-318` (`DELIVER_CHECKS`) and `:254-267` (`liveCheckRecordable`) — `diff-read: needed` does not stop an automatic delivery.
- What I ran: a report with `verdict: attest` and `diff-read: needed — many hunks` gives `check:intent` exit 0, `autonomy check deliver` says `eligible`, and `--auto` merges.
- The rule (`intents/README.md:179-182`, spec B19): the level "never covers … `diff-read: needed`".
- Such a change is also left out of sampling, so nobody would ever read it.

Needs rework: both functions refuse unless the header's `diff-read` starts with `not-needed`. Add one test per function.

**F3 · HIGH** `scripts/autonomy-lib.mjs:83` (`LISTED_RE`) — a live-check step with an unrecognised or missing tag is ignored instead of disqualifying.
- What I ran: steps 1 and 2 tagged `[agent]`, step 3 `**[agent, owner judges the look]**`, step 4 `Owner: launch a real session`, and result lines for 1 and 2 only. The answer was `eligible`.
- The rule (spec B10): "fewer step lines than steps, never qualifies".
- Effect: a judged or owner-only step with a slightly different tag is skipped, and the gate is recorded without a person.

Needs rework: count every top-level numbered item in the current `## Live check` as a step. One without an exact tag makes the check not eligible. Test both forms.

**F4 · HIGH** `scripts/deliver-push.mjs:42,186`, `.claude/skills/deliver/SKILL.md:41-43`, `.claude/skills/auto/SKILL.md:121` — after an undo, an ordinary rebase silently drops the intent's work.
- What I ran: `git rebase main` on an undone branch finished cleanly and left an empty diff against `main`. The commits are already ancestors of `main`, which now also holds their revert.
- `git rebase --reapply-cherry-picks --onto main <old merge base> <branch>` keeps the work. Its only conflict was `metadata.yml`.
- That command exists only in `plan.md:28`. Every text a person sees says just "rebase <id>".

Needs rework: print the full command, with the real merge base filled in, in the undo report and in `startProblem`'s message. The rebased branch still pushes without force, because the undone merge keeps its old tip in the history of `main` (checked in a throwaway repository). Put the command in the `/deliver` section and the `/auto` row. Add a sandbox test that undoes, runs the printed command and finds the work still in the diff.

**F5 · HIGH** `scripts/deliver-push.mjs:42` and `scripts/deliver.mjs:76-97` — one new commit on an undone branch switches off the "undone, rebase first" guard, and `--auto` never had it.
- What I ran: undo, then a rework commit and a new review on the un-rebased branch. The tip is no longer an ancestor of `main`, so the guard is silent.
- `autonomy check deliver` said `eligible`, because the undo lowers only `main`'s copy and the branch still says `deliver`. `--auto` then tried the merge.
- Only an incidental conflict in `review.md` stopped it. Without that conflict, `main` would have booked the intent as done with most of its work reverted.

Needs rework: refuse, for a plain delivery and for `--auto`, while the undone merge's second parent is an ancestor of the branch. Make `check <id> deliver` refuse when `main`'s record says `undone`. Test both. The conflict advice `deliver` prints here, `git rebase origin/main`, is the rebase that loses the work (F4), so it must not appear for an undone branch.

**F6 · HIGH** tests — the pure rules are well proven, but the wiring that feeds them real evidence is not.
- 47 of 160 mutants survive, and the full suite stays green with them applied.
- `--auto`'s own `check:intent` result, `--auto`'s Reviewed-path check, the "two steps re-run" condition, all of `check:intent`'s by-auto evidence reading, and `--push`'s refusal over an unbooked merge can each be removed with nothing failing.
- The real code does behave correctly on the paths I ran (see "Verified myself"), so this is missing proof, not a known defect.

Needs rework: add tests that kill the mutants marked "must kill" under "Mutants".

**F7 · HIGH** `scripts/deliver-push.mjs:141-155` (`revertStep`) — undo fails once a sampled read has been recorded, including one that found a defect.
- What I ran: `sample-result: found — …` committed on `main`, then `--undo`. It stopped with "conflicts in intents/43-t43/review.md", aborted, and left `main` unchanged. The same happens after a `clean` read.
- The sampled read exists to find defects before the push, and undo is the remedy for one. The two do not work together.
- The printed way out names only the first of the two reverts, so following it leaves the merge in place.

Needs decision:
a) settle a `review.md` conflict by removing the file, as the undo already does; the read's result stays only in git history · b) settle it by keeping `review.md` on `main` with its `sample-result:`, so the scan and the inbox still see why it was undone
Recommend b: the finding is the reason for the undo and should stay readable. Either way, the by-hand text must name both reverts. → taken: b

**F8 · MEDIUM** `scripts/deliver-push.mjs:41,74`, `scripts/deliver-auto.mjs:31` — with one booked delivery waiting and a second one left unbooked by a red verify, the messages send you in a circle.
- `deliver 52` says "push main first". `--push` says finish §52 with `/deliver` or undo it. `52 --auto` refuses.
- Only `undo §52` works, although the stop text, the inbox and `/auto`'s table all offer `/deliver 52`.

Needs decision:
a) `/deliver <id>` of the unbooked merge runs verify and the bookkeeping, and leaves the push to "push main" · b) keep the code and change every text to offer the undo only
Recommend a: the usual cause is a flaky or since-fixed verify, and undoing good work for that is costly. → taken: a

**F9 · MEDIUM** `scripts/autonomy-lib.mjs:257,271`, `scripts/autonomy.mjs:95` (`lower`), `scripts/deliver-batch-lib.mjs:70-76` (`undoPlan`) — lowering an intent after its live check was recorded `by-auto` makes the record invalid, with no command that repairs it.
- What I ran: `record-live-check`, then `lower`. `check:intent` goes from PASS to FAIL ("autonomy is not deliver set by …").
- `/deliver 81` and `/deliver 81 --live-checked "…"` both stop at the preconditions. Only a hand edit gets out, while the inbox says `/deliver`.
- An undo has the same effect: it writes `supervised` and leaves the by-auto `live_checked:`.
- Spec B5 (lower on any stop) and B9 (by-auto is valid only at `deliver`) contradict each other here.

Needs decision:
a) `lower` empties a by-auto `live_checked:` and `--undo` empties any value, so a maintainer approves the live check in the normal way · b) `check:intent` accepts a by-auto value when the lowered line's "was deliver …" names the same person
Recommend a: once a person has to look, the person approves the evidence too, which is B5's own reasoning. After an undo there is a new round, so an older approval must not carry over either. → taken: a

**F10 · MEDIUM** `scripts/inbox-io.mjs:99`, `scripts/deliver-push.mjs:110` — after a failed push, nothing reminds anyone that a delivery is unpushed.
- What I ran: `origin` rejected the push. The inbox then said "Nothing waits on you" while `main` was 7 commits ahead of `origin/main`.
- Cause: the item is read only from `auto_stopped: delivered`, which `--push` empties before it pushes (G3). A coordinator that dies before writing that stop has the same effect.
- An unreachable `origin` is fine: that stops earlier, and the item stays.

Needs rework: derive the item from the waiting batch (`waitingBatch`, the by-auto merges in `origin/main..main`) as well as from the stop, as B11 requires ("Auto-delivered merges stay on local `main` … list one item"). Add a test.

**F11 · MEDIUM** policy texts — several sentences still state the old rule without the exception, so the same rule reads differently by file.
- `.claude/skills/auto/SKILL.md:393-395`: "Never run … `npm run deliver` without `--dry-run`, or any merge … only a `/deliver <id>` message does", 20 lines below the paragraph that orders `--auto`.
- `.claude/skills/auto/SKILL.md:373-387`: the new paragraph splits "> ready: `/deliver <id>`" from its continuation "with the verdict, tier, round count".
- `.claude/skills/drain/SKILL.md:34` and `:40`: `live_checked` stays the maintainers', and "the coordinator writes the two this skill allows". There is no exception.
- `CLAUDE.md:201-202`: an Auto click authorises two gates "and nothing wider", against G6. `README.md:1100-1102` says the same.
- `intents/README.md:221-222` (`live_checked` and `/ship` "stay yours") and `:226-230` ("The decision stays yours"): no pointer to the level.
- `intents/README.md:193` (orchestrator buttons): no mention of the level choice, the Lower button or G6.
- `intents/README.md:231,239,242`: "Four forms", then "A fifth form", then "counts the four forms as recorded and FAILs any other value".

- From the second reading: `.claude/skills/auto/SKILL.md:30,34` have no exception either; the owed-read words in `/deliver` leave out `found — <what>` (B13); `/live-check`'s text names `check … live-check` without the `--recheck <n,m>` it needs; the bullet in `intents/README.md` leaves out B8's "`auto_round` at most 3 and the run is not stopped", and its "when also" can be read as asking for an all-agent live check where none is owed.
- No text says what to do on exit 1 of `npm run autonomy`, or when `--auto` stops at `start` or `preconditions` after a clean check.

Needs rework: for the last point, stop with `ship dry-run blocked`, as for a conflict. For the others, give each a short pointer to "The autonomy level", move the paragraph, and correct the count of forms. Extend `gate-forms-docs.test.mjs` to fail on the `/auto` and `/drain` sentences without the pointer.

**F12 · LOW** `scripts/inbox-io.mjs:48-59` (`owedReadsOf`) — an owed read on a delivery made on the other computer is never listed when it arrived through `Merge origin/main into main`, because ranking follows first-parent history only. I expected 116, 130 and 117 and got 116 and 117.

Needs rework: rank by the `merged:` commit's date, as the plan says, and add that case to the test.

**F13 · MEDIUM** `tools/orchestrator/public/app.js:76-98,184,343` — the level choice is lost at the next refresh. The table is rebuilt every 3 seconds with a new `<select>` at `supervised`, so `deliver` survives only if you click Accept within that time. It fails safe, but B17's control hardly works. Found by reading; live-check step 5 tests it.

Needs rework: keep the chosen level per intent id across renders.

**F14 · LOW** `scripts/main-sync.mjs:266ff` — a report with no `sampled:` line passes `check:intent`, is auto-delivered and never gets a sampling slot (B12).

Needs rework: `--auto` stops at the preconditions when the line is missing. Add a test.

**F15 · LOW** `scripts/autonomy.mjs` — `runCheckIntent` and `worktreeOf` duplicate `runCheckIntent` and `worktreeRowOf` in the deliver scripts (pass 10, duplication).

Needs rework: import the existing ones.

**F16 · LOW** Worth a look (no change needed):
- `update-branch` merges local `main` into intent branches, and `push-branch` then pushes those. An auto-delivered merge can therefore reach GitHub on another intent's branch before "push main". `origin/main` itself is unaffected.
- A read recorded as `found — …` does not block "push main"; only a missing result does. That is what the spec says.
- `scripts/autonomy-lib.mjs` and `scripts/deliver*.mjs` are on the Attested tier, so a later change to the level's own rules could deliver itself. That is Q3 a as accepted; consider adding them to the Reviewed row.
- `update-branch` always skips an undone intent as already merged, even after its rebase, so the inbox says to update it by hand.
- `planSteps({ auto })` is tested as AC7 asks, but `deliver.mjs` never passes `auto` to it.
- The claim refusal says "auto-delivered changes wait" for a person's unpushed merge too.

**F17 · MEDIUM** `.claude/skills/auto/SKILL.md:403-408` (step 9, item 0) — it lowers the level on every stop except four kinds, and `live check owed` and `ready for /deliver` are not among them. Steps 7 and 8 say "do not lower" for a branch that predates §116 (exit 3), and so do the spec's Interpretations.

Needs rework: add "never after exit 3" to item 0.

### The five points the coordinator asked about

- **(a) Undo reverting the bookkeeping and removing `review.md`.** It is what the spec asks: B14's `git revert -m 1` removes that file by itself, and without the bookkeeping revert a sampled delivery cannot be undone. The readers cope: the scan reads the tier from `<revert>^`, the owed-read list looks at shipped intents only, and delivery and the orchestrator read the branch's copy. The gap is a recorded read (F7).
- **(b) The stops.** Each is clear alone. A person cannot get out as told in F8 and F9, and F5's guard can be bypassed.
- **(c) A forgotten push.** Yes, it can be forgotten (F10).
- **(d) Skill versions.** No bump is required. No policy sentence asks for one, and `templates-docs.test.mjs:214-223` pins only spec, build-plan, review and intent's own stamp. Past practice is mixed.
- **(e) Widening.** The central bullet in `intents/README.md` widens nothing beyond the spec. The code does not enforce two of its limits (F2, F3), and other texts contradict it (F11). The agent files in `.claude/agents/` and `.codex/agents/` are unchanged and consistent: subagents still never deliver or record a gate.

## The change

- `scripts/autonomy-lib.mjs`, `autonomy.mjs`, `autonomy-io.mjs` (new) — read the level, decide whether a live check or a delivery qualifies, write the by-auto and lowered lines, and give the coordinator `npm run autonomy -- check | record-live-check | lower` (B1 to B10).
- `scripts/deliver-auto.mjs`, `deliver.mjs`, `deliver-lib.mjs`, `main-sync.mjs` — `deliver <id> --auto` merges, verifies and books `by-auto`, with no fetch, push or removal (B8, B9, B12, G4).
- `scripts/deliver-push.mjs`, `deliver-batch-lib.mjs` (new) — `--push` sends the waiting merges and `--undo` reverts one before the push (B13, B14, G1 to G3).
- `scripts/check-intent.mjs`, `intent-check-lib.mjs`, `maintainers-lib.mjs` — accept `by-auto` on two fields only and re-check its evidence (B2, B9).
- `scripts/stops-lib.mjs`, `drain-lib.mjs`, `inbox-*.mjs`, `queue-lib.mjs`, `claim-lib.mjs` — the new stops, which stops lower the level, one delivery at a time, the "push main" and owed-read items, and the claim refusal's words (B5, B11, B13, B15, B16).
- `scripts/scan-lib.mjs`, `sdlc-scan.mjs` — `auto-delivered` as its own kind, with every second change sampled (B12, B18).
- `tools/orchestrator/**` — shows the level, offers a choice beside Accept and a "Lower to supervised" button (B17, G6).
- Policy, skills, README and the metadata template — B19.

## Read before approving

All 21 hunks on Reviewed paths, without context lines. The first 14 change what the coordinator may do. The rule they all point to is `intents/README.md:164-192`, which is not on a Reviewed path but should go to the second reader too. The second reading, by a fresh reviewer who had not seen this report, is recorded under each hunk. For that rule itself it objects: two of B8's conditions are missing and `:221-230` of the same file contradict it (F11).

**Hunks that change authority**

1. `.claude/skills/auto/SKILL.md:29`
```
-- `live_checked` (the maintainer approves the live-check result, step 7);
+- `live_checked` (the maintainer approves the live-check result, step 7; the one exception is step 7's path under `intents/README.md` → "The autonomy level");
```
Right: it names the exception where the rule is stated.
Second reading: agrees.

2. `.claude/skills/auto/SKILL.md:33-34`
```
---dry-run` at step 8, and `npm run deliver -- <id>` …
+--dry-run` at step 8, and `npm run deliver -- <id> --auto` at step 8 under
+`intents/README.md` → "The autonomy level" (§116). You never raise a level. A subagent never records a gate: you write the one gate
```
(The removed line is abridged.) Right, but `:393-395` contradicts it (F11).
Second reading: objection, `:393-395`, `:30` and `:34` contradict it (F11).

3. `.claude/skills/auto/SKILL.md:120-122`
```
+| delivered, push pending | nothing to resume: report that "push main" sends it and "undo §<id>" reverts it (`/deliver`) |
+| undone, rebase needed | only after the maintainer's "rebase <id>": their rebase onto `main`, then **a new round** |
+| red verify after the auto merge | the maintainer chooses: "undo §<id>", or the cause cleared and their `/deliver <id>` |
```
Row 2 lacks the command that keeps the work (F4). Row 3's `/deliver` does not always work (F8).
Second reading: objection, no rebase command (F4) and row 3 can deadlock (F8).

4. `.claude/skills/auto/SKILL.md:337-344`
```
+- **Under `autonomy: deliver`** (`intents/README.md` → "The autonomy level"),
+  before that stop: `npm run autonomy -- check <id> live-check --recheck <n,m>`
+  (the two steps you re-ran). Exit 0: `npm run autonomy -- record-live-check
+  <id> --recheck <n,m> --run "<the maintainer's /auto or /drain message>"
+  --trailer "<your attribution line>"`, `npm run push-branch -- <id>`, and go on
+  to step 8. Exit 2: stop with `live check owed` as below (step 9 lowers the
+  level). Exit 3: the branch predates §116; say "branch predates §116: autonomy
+  not applied", do not lower, stop as below.
```
Matches B6. The check behind it misses F2 and F3.
Second reading: agrees.

5. `.claude/skills/auto/SKILL.md:373-386`
```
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
+dry-run blocked`, with the commands `deliver` printed. Exit 2: the run ends at
+"ready: `/deliver <id>`" as above, with the reason, and the level is lowered.
+Exit 3: as above with "branch predates §116: autonomy not applied", not lowered.
+
```
Matches B8. It sits in the middle of a sentence (F11).
Second reading: objection, "ready: `/deliver <id>`" can be false after a lowering (F9), and the paragraph splits a sentence (F11).

6. `.claude/skills/auto/SKILL.md:403-408`
```
+0. If the intent is at `autonomy: deliver` and the stop needs a person (every
+   stop except `blocked by`, `blocked_by record broken`, `spec drafted` and
+   `delivered`: `lowersAutonomy` in `scripts/stops-lib.mjs`), and also whenever
+   step 7's or step 8's check says not eligible, run `npm run autonomy -- lower
+   <id> --reason "<reason>"` (`intents/README.md` → "The autonomy level"). It
+   edits `metadata.yml` without committing; the stop commit below carries it.
```
Matches B5 and `stops-lib.test.mjs`. It leads to F9 when a by-auto live check is already recorded.
Second reading: objection, it contradicts hunks 4 and 5 on exit 3 (F17) and strands a by-auto live check (F9).

7. `.claude/skills/auto/SKILL.md:451-453`
```
+Your own exception, never an agent's: `npm run deliver -- <id> --auto` at step 8
+under "The autonomy level". The briefs keep the rule above as written.
+
```
Right: launched agents get no new authority.
Second reading: agrees.

8. `.claude/skills/deliver/SKILL.md:30-46`
```
+## Auto-delivered changes: push main, undo
+
+Under `intents/README.md` → "The autonomy level" (§116) a run may have merged
+into local `main` without pushing (`autonomy: deliver`).
+
+- **"push main"** is the request for `npm run deliver -- --push --trailer "…"`
+  (no id). It refuses while a sampled read of the batch is owed (relay the
+  words: `sampled read §<id> clean`) or a merge is unbooked; else it verifies
+  `main`, pushes and removes the pushed worktrees and branches.
+- **"undo §<id>"**, before the push, is the request for `npm run deliver -- <id>
+  --undo --words "<their words>" --trailer "…"`: one revert commit, the intent
+  back in review at `supervised`, its branch kept. Its branch is then rebased (a
+  maintainer's "rebase <id>") and reviewed again before any delivery. Once on
+  `origin/main` it refuses: the forward fix is a new intent.
+- **While such merges wait**, `/deliver <id>` stops with "say `push main` first".
+  Relay it; never push them on your own.
+
```
Matches B14 and G2. The last bullet is not true for an unbooked merge (F1), and the rebase needs its command (F4).
Second reading: objection, untrue for an unbooked merge (F1), no rebase command (F4), `found` missing (F11).

9. `.claude/skills/drain/SKILL.md:37-38`
```
-  `npm run deliver -- <id> --dry-run` at `/auto` step 8).
+  `npm run deliver -- <id> --dry-run` at `/auto` step 8, and `--auto` there
+  under `intents/README.md` → "The autonomy level").
```
Right. `:34` and `:40` still need the same exception (F11).
Second reading: objection, `:34-35` keeps the flat ban (F11).

10. `.claude/skills/drain/SKILL.md:91-95`
```
+   **Automatic deliveries** (`autonomy: deliver`, `intents/README.md` → "The
+   autonomy level") run one at a time, blockers first, then by id (`nextDelivery`
+   in `scripts/drain-lib.mjs`), each checked again against the new `main`. A red
+   `verify` after one ends this drain's automatic deliveries: the others stop at
+   `ready for /deliver`. A drain never pushes: "push main" is a maintainer's.
```
Matches B15; `drain-lib.test.mjs` proves the order and the halt.
Second reading: objection, the others are lowered and one with a by-auto live check cannot be delivered (F9).

11. `.claude/skills/live-check/SKILL.md:19-20`
```
-on their words, as `/deliver` and `intents/README.md` say.
+on their words, as `/deliver` and `intents/README.md` say. The one exception is
+`intents/README.md` → "The autonomy level" (step 6).
```
Right.
Second reading: agrees.

12. `.claude/skills/live-check/SKILL.md:135-138`
```
+Under `autonomy: deliver` in a `/auto` or `/drain` run (`intents/README.md` →
+"The autonomy level"), first try `/auto` step 7's `npm run autonomy -- check <id>
+live-check`; when it records the check, report that instead of asking.
+
```
Right in intent. `check` only checks; `record-live-check` is what records.
Second reading: objection, the command lacks `--recheck` and only checks (F11).

13. `REVIEW-POLICY.md:206-209`
```
-  including one who did not hold the intent; they read the committed copy. When another person holds the intent, …
+  including one who did not hold the intent; they read the committed copy. One
+  exception, written once in `intents/README.md` → "The autonomy level": under
+  `autonomy: deliver` the coordinator records it `by-auto` when every step is
+  `agent` and passed. When another person holds the intent, …
```
(The unchanged end of the line is abridged.) Matches B6.
Second reading: agrees.

14. `REVIEW-POLICY.md:233-243`
```
+**The autonomy level (§116)** (`intents/README.md`, the bullet of that name).
+Under `autonomy: deliver`, inside a `/auto` or `/drain` run, that run message is
+the request for `npm run deliver -- <id> --auto`: preconditions, `--no-ff` merge,
+`verify` and bookkeeping, with no push and no removal. A maintainer's "push main"
+is the request for `npm run deliver -- --push`: it refuses while a sampled read
+of the batch is owed or a merge is unbooked, verifies `main`, pushes it (never
+forced) and removes the pushed worktrees and branches. Before the push, "undo
+§<id>" is the request for `npm run deliver -- <id> --undo --words "…"`, a revert
+commit. While auto-delivered merges wait to be pushed, a plain `deliver <id>`
+stops and says so: a request covers only the change it names.
+
```
Matches B8 and B14. F1 breaks its last sentence.
Second reading: objection, the last sentence fails for an unbooked merge (F1).

**Hunks that record, count or format**

15. `.claude/skills/auto/SKILL.md:460-462`
```
-approved (attested or reviewed) auto-run change gets a post-merge full read. `npm run sdlc:scan`
+approved (attested or reviewed) auto-run change gets a post-merge full read
+(a change delivered by auto, "The autonomy level", is counted on its own, every
+second one, and delivery sets its `sampled:`). `npm run sdlc:scan`
```
Second reading: agrees.
16. `REVIEW-POLICY.md:72-75`
```
-  between its steps). `npm run sdlc:scan -- --sample-due <auto|manual>
+  between its steps). A change delivered by auto (`autonomy: deliver`,
+  `intents/README.md` → "The autonomy level") is a third kind,
+  `auto-delivered`, sampled every second change, and an owed read of one blocks
+  "push main". `npm run sdlc:scan -- --sample-due <auto|manual|auto-delivered>
```
Second reading: agrees.
17. `REVIEW-POLICY.md:91`
```
-  tier and per run kind (`auto` | `manual`), follow-up fixes — …
+  tier and per run kind (`auto` | `auto-delivered` | `manual`), follow-up fixes — …
```
Second reading: agrees.
18. `.claude/skills/review/SKILL.md:150-151`
```
-  delivery recounts on the merged `main`, §113 B9). It counts the approved reviews
+  delivery recounts on the merged `main`, §113 B9, and counts a change delivered
+  by auto as its own kind, `auto-delivered`, §116). It counts the approved reviews
```
Second reading: agrees.
19. `.claude/skills/grid/SKILL.md:26`
```
+                                # (auto-delivered changes, their fixes and reverts; by-auto gates; §116)
```
Second reading: agrees.
20. `.claude/skills/intent/SKILL.md:113-114`
```
+   Your report may propose an autonomy level (`intents/README.md` → "The
+   autonomy level"); the proposal records nothing, and `autonomy:` stays empty.
```
Second reading: agrees.
21. `.claude/skills/live-check/SKILL.md:108-112`
```
-- one line per step: its tag and its result;
+- one line per step, under the `result:` line, in exactly this form (§116 B10;
+  `npm run autonomy` reads it, and any other form never qualifies):
+  `- step <n> [<tag>]: <pass|fail|not done>`, then optionally ` — <text>`, where
+  `<tag>` is `agent`, `agent, owner judges` or `owner only` (no reason inside
+  the brackets) and `<n>` is the step's number in the list above;
```
Second reading: agrees.

15 to 18 match B12 and are proven in `scan-lib.test.mjs`. 19 is a comment. 20 matches B3. 21 matches B10; F3 is about the listed steps, not these lines.

## Live check

- owed: rule 3. The Not-checked items are the orchestrator page's behaviour in a browser and a real `/drain` run. No rule 1 or rule 2 path is touched.
- **Run it after the rework**, because F1 to F10 and F13 change what the steps show.
- Setup, before step 1:
  - Make a bare copy of the repository in the evidence area, with its `main` at the checked commit.
  - Clone that copy, run `git remote set-url --push origin DISABLED`, then `npm ci`.
  - Set `git config user.email` and `git config heraklios.computer` so that `npm run whoami` prints a person.
  - Make four probe intents (free ids A, B, C, D). For A and B, commit the folder on `main` first, then make the branch and its worktree. Set `autonomy: deliver <stamp> <who>` with a stamp earlier than the reviewed commit.
- steps:
  1. [agent] Give A a review with `verdict: attest`, `tier: attested`, `live-check: not-needed` and `diff-read: not-needed`. Run `npm run autonomy -- check A deliver`, then `npm run deliver -- A --auto`. Write and commit `auto_stopped: delivered, push pending` on `main`, then run `npm run inbox`. — you should see: `eligible`; a merge with push and remove `n/a`; `delivered: … by-auto …` on `main`; A's worktree and branch still there; one item `push main: §A auto-delivered`.
  2. [agent] Give B two `[agent]` steps and one `[agent, owner judges]` step, all `pass`. Run `npm run autonomy -- check B live-check --recheck 1,2`, then `npm run autonomy -- lower B --reason "live check owed"`. — you should see: exit 2 with a reason naming a judged step; then `autonomy: supervised    # lowered by auto: live check owed, was deliver …`.
  3. [agent] Commit `sampled: yes` in A's `review.md` on `main`, then run `npm run deliver -- --push`. — you should see: a stop at `start` naming the owed read of §A, before any push; the bare copy's `main` unchanged.
  4. [agent] Set that line back to its old value and commit. Run `npm run deliver -- A --undo --words "undo A"`. — you should see: one `Revert §A: …` commit; verify green; `status: in-review`, empty `merged:` and `delivered:`, `autonomy: supervised    # undone: …`, `auto_stopped: undone, rebase needed`; and the full rebase command (F4).
  5. [agent] Run `npm run orchestrator -- --port 5316` in the clone and open the page, with C as a `draft` intent. Choose `autonomy: deliver` beside its Accept button, wait 10 seconds, then click and confirm. — you should see: the choice still says `deliver` after 10 seconds; the confirm explains what `deliver` allows; one commit with both `intent_accepted:` and `autonomy: deliver <stamp> <who>`.
  6. [agent] On the same page, click "Lower to supervised" on C. Then look over the whole page. — you should see: one commit writing `autonomy: supervised` with a comment naming the person; no push control anywhere.
  7. [agent] Run `npm run deliver -- D --auto` with `HERAKLIOS_SHIP_VERIFY='node -e "process.exit(3)"'`, D being a qualifying intent. Then run `npm run deliver -- <another ready id>` normally. — you should see: the first stops at `verify`; the second stops at `start` naming D (F1); the bare copy unchanged.
  8. [owner only — needs an interactive coordinator session] In a coordinator conversation, run a real `/drain` with one all-agent probe and one judged probe, both at `deliver`. — you should see: the first ends at `delivered, push pending`; the second stops at `live check owed` with its level lowered.

## Not checked

- The orchestrator page in a browser. F13 is from reading; steps 5 and 6 cover it.
- A real `/auto` or `/drain` under the level. The skills are instructions, and only a coordinator session shows whether they are followed.
- Whether a session acts only on a message "in the current conversation". No script can enforce that.
- `npm run e2e`: not run. No `src/` or `e2e/` path is touched.
- `f1fe919a` in full: I compared counts for the files under "Verified myself" and read about the first 260 lines of its combined diff, not all of it.
- Mutants not run: lines in `public/app.js` (no test suite), message wording, the rest of `autonomy.mjs`'s argument parsing, `loweredValue` and the scan's print lines.

## Earlier rounds

None.

---
Evidence: what the verdict rests on.

## Passes

| # | Pass | Result |
| --- | --- | --- |
| 1 | Intent and plan match | findings (F1 to F5, F7 to F10, F12 to F14); nothing built beyond the spec |
| 2 | Type check | pass |
| 3 | Rulebook fidelity | not applicable: no game rule touched |
| 4 | Tests prove the rule | findings (F6) |
| 5 | Engine/presentation boundary | pass: `src/` untouched |
| 6 | Numbers in prose | pass: the counts in "Verified myself" match the Progress entries |
| 7 | Documentation | findings (F11) |
| 8 | Guardrails and hygiene | pass: 17 warnings, cap 17 unchanged; no new dependency; no `innerHTML` or `eval` |
| 9 | Repository-specific footguns | not applicable: no drift, AI or map change |
| 10 | Architecture | findings (F15); the pure-library and thin-git split follows principle 15 and the plan's "Where this goes". No `konmari.md` yet |

**Do the tests prove the rules?** The pure decisions, yes: each single condition of B6, B7 and B8 has a test that fails without it. The wiring that supplies real evidence, no: it only passes (F6). F1 to F5 have no test at all.

## Type check

```
type-check: PASS (intent 116, feature)
  note:  55 file(s), 2772 line(s) changed outside intents/.
  note:  updates from main: 1
```

## Mutants

160 mutants, each applied alone against its related test files: 113 killed, 47 survived. The survivors then went through the full suite: 46 applied together in one run, and `check-intent.mjs:173` in a second, because it hides two others. Both runs gave 3017 passed. A combined run could in theory hide one mutant behind another.

**Survived, must kill**

| Mutant (file:line, change) | Result |
| --- | --- |
| `scripts/deliver-auto.mjs:40` `checkIntent: runCheckIntent(…)` → `{ verdict: 'PASS' }` | survived |
| `scripts/deliver-auto.mjs:41` `tier: tierOfPaths(ev.changes)` → `{ reviewed: false, why: [] }` | survived |
| `scripts/autonomy-lib.mjs:113` tag comparison between listed step and step line → `() => true` | survived |
| `scripts/autonomy-lib.mjs:261` `{ recheck }` not passed to `liveCheckEligible` | survived |
| `scripts/autonomy-lib.mjs:310` `round > AUTO_MAX_ROUND` → `>=` | survived |
| `scripts/autonomy.mjs:65` `recheck: args.recheck` dropped | survived |
| `scripts/autonomy.mjs:63` `runCheckIntent(found.branch)` → `{ verdict: 'PASS' }` | survived |
| `scripts/autonomy.mjs:63` `tierOfPaths(ev.changes)` → never Reviewed | survived |
| `scripts/autonomy-io.mjs:31` `reviewedAt` → the current time | survived |
| `scripts/autonomy-io.mjs:33` changed paths → `[]` | survived |
| `scripts/autonomy-io.mjs:34` content diff → empty | survived |
| `scripts/check-intent.mjs:173` by-auto evidence branch → `if (false)` | survived |
| `scripts/check-intent.mjs:178` `reviewedAt` → the current time | survived |
| `scripts/check-intent.mjs:179` `changes` → `[]` | survived |
| `scripts/intent-check-lib.mjs:305` `metadata` not passed to `deliveredProblem` | survived |
| `scripts/deliver-push.mjs:50` not-on-`main` check → `if (false)` | survived |
| `scripts/deliver-push.mjs:54` `fetchOrigin(root)` → `{ ok: true }` | survived |
| `scripts/deliver-push.mjs:55` failed fetch ignored | survived |
| `scripts/deliver-push.mjs:64` dirty intent folder ignored | survived |
| `scripts/deliver-push.mjs:74` unbooked merge in the batch ignored | survived |
| `scripts/deliver-push.mjs:106` `origin/main` not merged first → `if (false)` | survived |
| `scripts/deliver-push.mjs:165` staged changes ignored by the undo | survived |
| `scripts/deliver-push.mjs:182` no verify after the undo | survived |
| `scripts/main-sync.mjs:266` `loc ? readOr(reviewFile) : null` → `readOr(reviewFile)` | survived |
| `scripts/drain-lib.mjs:79` `kind === 'delivered'` → `false` | survived |
| `scripts/inbox-io.mjs:99` `pushPending` filter → `false` | survived |
| `scripts/inbox-io.mjs:100` `owedReads` → `[]` | survived |
| `scripts/queue-lib.mjs:158` row without `autonomy` | survived |
| `scripts/scan-lib.mjs:42` `{ autonomy }` not passed to `deliveredProblem` | survived |
| `scripts/sdlc-scan.mjs:64` `deliveredBy` → `null` | survived |
| `scripts/sdlc-scan.mjs:69` `autonomy: meta.autonomy` dropped | survived |
| `scripts/sdlc-scan.mjs:100` `revertedTier` never read | survived |
| `tools/orchestrator/actions.mjs:53` Lower without a known person | survived |
| `tools/orchestrator/actions.mjs:153` Lower while a session runs | survived |
| `tools/orchestrator/actions.mjs:47` commit message without the level | survived |
| `tools/orchestrator/session-routes.mjs:43` level not passed to `autoLaunch` | survived |
| `tools/orchestrator/state.mjs:122` level not passed to `autoLaunch` | survived |
| `tools/orchestrator/state.mjs:122` row without `autonomy` | survived |

**Survived, kill optional** (a second guard catches it, or only wording changes)

| Mutant (file:line, change) | Result |
| --- | --- |
| `scripts/autonomy-lib.mjs:257` level state ignored (the missing stamp still refuses) | survived |
| `scripts/autonomy-lib.mjs:348` `by-agent` dropped from the comment text | survived |
| `scripts/deliver-auto.mjs:42` `people` dropped (`check:intent` also checks it) | survived |
| `scripts/autonomy.mjs:65` `people` dropped | survived |
| `scripts/deliver-push.mjs:48` run-from-a-worktree check | survived |
| `scripts/deliver-push.mjs:52` failed `whoami` ignored | survived |
| `scripts/deliver-push.mjs:130` fallback restore after a failed abort | survived |
| `scripts/deliver-push.mjs:150` revert failure without a conflict ignored | survived |
| `scripts/deliver-push.mjs:178` final record write (the conflict path writes the same text) | survived |

**Killed (113), by group**

| Mutants | Killed by |
| --- | --- |
| level parsing, step checks, tier sources, each delivery condition, history cut | `autonomy-lib.test.mjs` |
| by-auto evidence rules, `delivered:` level and person | `intent-check-autonomy.test.mjs` |
| `--auto`: gate skipped, verdict, predates, unbooked, fetches, pushes, cleans up, sampling kind | `deliver-auto.test.mjs` |
| `--push`: owed read, empty batch, no verify, stop not cleared, no cleanup, held batch | `deliver-auto.test.mjs` |
| `--undo`: already on origin, twice, bookkeeping kept, other conflicts, no abort | `deliver-auto.test.mjs`, `deliver-batch-lib.test.mjs` |
| flags, `planSteps` | `deliver-lib.test.mjs` |
| `record-live-check`, `lower` | `autonomy.test.mjs` |
| stops, drain, claim, inbox, scan | their `*-lib.test.mjs` files |
| orchestrator writes and routes | `orchestrator-lib.test.mjs`, `server.test.mjs` |

## Verified myself vs. taken on trust

**Verified myself**
- `npm run verify`: exit 0. 181 test files, 3017 passed, 2 skipped; 17 lint warnings, 0 errors.
- `npm run check:intent`: exit 0, output above.
- Merge `f1fe919a`: test counts are the sum of both sides. Merge base / one parent / other parent / merge:
  - `scan-lib.test` 40 / 46 / 42 / 48
  - `stops-lib.test` 5 / 8 / 6 / 9
  - `inbox-lib.test` 21 / 27 / 30 / 36
  - Line counts of `check-intent.mjs`, `sdlc-scan.mjs`, `stops-lib.mjs` and `scan-lib.test.mjs` add up exactly. `inbox-lib.test.mjs` is one line short, which is the removed `void io;`.
- Line counts in Progress: `autonomy-lib` 399; `intent-check-lib` 482 to 460; `deliver.mjs` 376, then 386; `deliver.test.mjs` 901.
- Correct behaviour, run with the real scripts in throwaway repositories:
  - a by-auto live check passes `check:intent` and then auto-delivers;
  - one re-run step instead of two is refused;
  - `REVIEW-POLICY.md` in the diff under an `attested` header is refused by both `check` and `--auto`;
  - `--push` merges a moved `origin/main`, verifies and pushes both;
  - a red verify at `--push` pushes nothing;
  - undo works without a recorded read, and leaves an unrelated dirty file alone.
- The worktree is clean at `47b757cb`. I mutated tracked files for pass 4 and restored each from a copy; the harness compared the text afterwards, and `git status --short` is empty. No commit, push, gate or change to the real `metadata.yml` was made.

**Coordinator, re-run**
- `npm run verify`: exit 0, test files 181 passed (181), tests 3017 passed | 2 skipped (3019), lint 17 warnings. The same as the reviewer's.
- `npm run check:intent`: PASS, the same text as above.
- The 47 surviving mutants, in the same two runs of the full suite (46 together, then `check-intent.mjs:173`): both green, so all still survive. The files were restored from copies and the worktree is clean.
- F1, F2, F5, F7, F8 and F9, and the correct cases above, with the reviewer's scripts in throwaway repositories: the same results.
- After an undo, the rebase of plan G1 keeps the work and `git push` accepts the branch without force. The second reading had expected a rejected push; that objection is dropped.
- Not repeated: the 113 killed mutants, and F10, F12 and F14.

**Taken on trust**
- `af55d841`, described to me as a clean update merge. `check:intent` counts it as an update from `main`; I did not re-derive its tree.
- The maintainer's words quoted in the intent's `metadata.yml`.
