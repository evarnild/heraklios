<!-- generated-by: heraklios/review@0.4.0 -->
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
