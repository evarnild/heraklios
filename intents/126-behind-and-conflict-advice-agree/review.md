<!-- generated-by: heraklios/review@0.4.0 -->
# §126 review, round 4 — The behind and conflict advice agrees everywhere, and never asks for a rebase a push cannot follow

**What changed.** The three rules of "126 a by hand" are in: nothing is written beside an open merge, a requested merge waits for a running agent, and a pushed merge clears the stop it answers. Sixteen text hunks and their tests changed; no script did.

**Verdict.** rework — one finding needs your decision (F7). The first reader found nothing to rework; the second reading found one stop that a merge clears too early.

**You.** Nothing open in the findings: F7 answered b on 2026-12-23 ("126 F7 b, draft the fix intent"), so nothing changes here and §138 holds the follow-up. The branch now conflicts with `main` in `scripts/sessions.mjs`: `merge main into 126` is yours to say, and a new round follows it.

verdict: rework
tier: reviewed
reviewed-commit: 034f0c65
round: 4
sampled: no
run: manual
live-check: owed
diff-read: not-needed

## Findings

This round reads only the change made by hand after round 3 (2bbc0f0e to 034f0c65), in three passes: F1, F2, F3 and F6 were found, fixed and seen closed inside the round. The numbers below continue from there.

**F7 · MEDIUM** `.claude/skills/auto/SKILL.md:126,222`, `.claude/skills/drain/SKILL.md:128`, `.claude/skills/sessions/SKILL.md:70` — a pushed merge can clear a stop that still waits for your answer (second reading).
- The sentence clears any stop once the merge makes an `attest` or `escalate` review past. The first reader took this as safe, because a question to you normally comes with a `rework` review. There is one exception.
- After an `attest`, you describe a defect in the live check and the implementer is resumed. It reports that the fix needs a spec change, so the run stops with `spec or plan amendment needed`. The review on file still says `attest`.
- If the branch also conflicts and you say `merge main into <id>`, the coordinator then clears that stop. The question leaves the inbox and `/drain` starts a new review of code that does not have the fix.
- The harm is limited: one wasted round, and a question that only the conversation remembers. Nothing unreviewed reaches `main`. It takes four rare things at once.

Blocks: no

Needs decision (with F4, F5 and F8, which are smaller cases of the same rule):
a) by hand, now: for a past review, clear only the stops that review led to (`live check owed`, `live check mismatch`, `escalate`, `ready for /deliver`, `ship dry-run blocked`); every other stop stays. Pinned by a test, then a fresh look at that sentence · b) ship as it is, and write a follow-up fix in which a tested command decides what a pushed merge clears, instead of a sentence in three skills
Recommend b: this sentence was corrected twice in this round, and each correction in words left another case open. A command with tests can cover all the stops at once, also when a session made the merge. Until then the worst outcome is a wasted round. → taken: b (§138, with F4, F5 and F8)

**F4 · LOW** `.claude/skills/auto/SKILL.md:62`, `.claude/skills/drain/SKILL.md:67` — the open-merge rule also stops on an update that a closed session left half done.
- §123 B9 lets `npm run update-branch` clean that up by itself, but `/auto` and `/drain` now stop before they reach it. The inbox shows nothing for it; only the run's own report names it.
- `update <id>` clears it. Nothing is lost.

Blocks: no
Worth a look (no change needed); for the follow-up.

**F5 · LOW** the route's texts — two states have no written way out.
- After a red merge, the inbox still says `merge main into <id>`. Repeating it fails at once: git answers "You have not concluded your merge" and exits 128 (reproduced by the coordinator). You use your own words to finish or abort it.
- After `send §<id> the merge notice`, a session does the merge and nobody clears the stop. `/auto <id>` goes on after a conflict stop; `/drain` does not.

Blocks: no
Worth a look (no change needed); for the follow-up.

**F8 · LOW** `/auto`'s row for `re-check mismatch` — if `main` is merged with a resolved conflict at that stop, the re-check compares old numbers with the merged tree and will probably mismatch again. A new session redoes the review instead (second reading).

Blocks: no
Worth a look (no change needed); for the follow-up.

Round 3's F2, F3 and F4 stand as they were: no change needed. A live-check approval recorded before a merge survives it; that is older than this intent and has its own (§137).

## The change

Since round 3:

- `.claude/skills/auto/SKILL.md` — the open-merge rule (step 1, step 5 item 1a, step 9), when a review is past (step 1), the launch that waits and the stops a merge clears (resume row, step 5 item 1a), and the dry run allowed for the resume check.
- `.claude/skills/drain/SKILL.md`, `.claude/skills/sessions/SKILL.md` — the same rules, and how the drain ends beside an open merge.
- `CLAUDE.md` — the launch waits for a running agent.
- `scripts/behind-advice-docs.test.mjs` — 26 tests now; six are new and pin the sentences.

The rest of the branch is as round 3 describes it (`review-history.md`): one module, `scripts/behind-advice-lib.mjs`, gives the words, and the sessions view, the inbox, the delivery stop, the spawned brief and the skills use them.

## Read before approving

All 22 text hunks of the branch on the Reviewed paths and in two files that say what an agent may do. Thirteen are new or changed since round 3.

1. `.claude/agents/heraklios-implementer.md` — the description points to rule 6.
```diff
@@ -3 +3 @@ name: heraklios-implementer
-description: Implements one feature from an approved heraklios intent in an isolated git worktree — branches from main, writes engine tests, keeps tsc/vitest clean, updates the README, and commits early and often. Never pushes, merges, or touches main.
+description: Implements one feature from an approved heraklios intent in an isolated git worktree — branches from main, writes engine tests, keeps tsc/vitest clean, updates the README, and commits early and often. Never pushes or touches main, and merges only as rule 6 allows.
```
Second reading: not changed since round 3 (agrees there).

2. `.claude/agents/heraklios-implementer.md` — the one exception to "never merges".
```diff
@@ -35 +35,5 @@ Rules:
-   (`REVIEW-POLICY.md` → "Merging"); an implementer never merges. In your intent folder
+   (`REVIEW-POLICY.md` → "Merging"); an implementer never merges, with one
+   exception: only when launched for the owner's `merge main into <id>`,
+   quoted in the brief, it merges `main` into the intent's own branch, in its
+   worktree, pushes that branch with `npm run push-branch -- <id>`, and does
+   nothing else. In your intent folder
```
Second reading: not changed since round 3 (agrees there).

3. `.claude/skills/auto/SKILL.md` — the dry run is also allowed for the new resume check; it changes nothing.
```diff
@@ -33 +33 @@ You never run `/deliver` or `npm run deliver` except `npm run deliver -- <id>
---dry-run` at step 8. A subagent never records a gate: you write the one gate
+--dry-run` at step 8 and for the resume check in step 1. A subagent never records a gate: you write the one gate
```
Second reading: agrees.

4. `.claude/skills/auto/SKILL.md` — "126 a", point F1: nothing is written beside an open merge.
```diff
@@ -61,0 +62,2 @@ this skill allows, in this conversation.
+While a merge is open in the intent's worktree (`git -C <worktree> rev-parse -q --verify MERGE_HEAD` prints a commit), `/auto` and `/drain` write and commit nothing there, not even a resume commit or a stop reason: they stop and say so, until the merge is finished on a green `npm run verify` or aborted on the owner's word.
+
```
Second reading: objection, now F4: it also stops on an update a closed session left half done.

5. `.claude/skills/auto/SKILL.md` — says when a review no longer covers the branch, so the next round is `auto_round` + 1 and the cap holds.
```diff
@@ -104 +106,3 @@ verdict is not `rework`, or no `review.md` exists for the round) the round's
-review is redone as the same round. An empty `auto_round` (a close before round 1) is round 0:
+review is redone as the same round.
+The `attest` or `escalate` review of round `auto_round` is past when `npm run deliver -- <id> --dry-run` names a merge after its `reviewed-commit` as `not a clean merge of main` (as after a resolved conflict; `REVIEW-POLICY.md` → "Merging" rule 1): the next round is then `auto_round` + 1, through the cap in step 5, item 1.
+An empty `auto_round` (a close before round 1) is round 0:
```
Second reading: agrees.

6. `.claude/skills/auto/SKILL.md` — the resume row: who merges, who waits, and which stops a pushed merge clears.
```diff
@@ -122 +126 @@ the build step, then round 1.
-| update from main conflict | the maintainer rebases (their own request), then follows `REVIEW-POLICY.md` → "Merging" rule 1: a rebase past a review is a new round; a conflict on a branch with no review yet goes on at step 5 item 1a |
+| update from main conflict | On the owner's `merge main into <id>`, the coordinator launches an implementer in the worktree, quoting those words in its brief, to merge `main`, resolve, `git add` the resolved files, verify, commit and push the branch; past a review this is a new round (`REVIEW-POLICY.md` → "Merging" rule 1 accepts only a clean merge, §123 B14). If a session holds the worktree when those words arrive, the coordinator launches nothing and answers with `send §<id> the merge notice`. `merge main into <id>` launches nothing while an agent the coordinator launched still works in that worktree: it waits until that agent ends. On a red `npm run verify` the implementer commits and pushes nothing, leaves the merge in place and reports. `merge main into <id>` only starts the merge: once the merge is pushed, the coordinator clears `auto_stopped` when it is `update from main conflict`, or when the merge makes the `attest` or `escalate` review of round `auto_round` past as `/auto` step 1 says (its own commit on the branch, then `npm run push-branch -- <id>`), and any other stop stays; the run then goes on with `/auto <id>` or `/drain` as its stop allows. Once the merge is pushed, a conflict on a branch with no review yet goes on at step 5 item 1a |
```
Second reading: objection, now F7, F5 and F8.

7. `.claude/skills/auto/SKILL.md` — a skipped update no longer goes on over an open merge.
```diff
@@ -206 +210,2 @@ table marks "no new round" does not come through here):
-   - `up to date` or `skipped: <reason>`: go on;
+   - `up to date` or `skipped: <reason>`: go on, except as follows.
+     While a merge is open in the intent's worktree (`git -C <worktree> rev-parse -q --verify MERGE_HEAD` prints a commit), `/auto` and `/drain` write and commit nothing there, not even a resume commit or a stop reason: they stop and say so, until the merge is finished on a green `npm run verify` or aborted on the owner's word.
```
Second reading: agrees.

8. `.claude/skills/auto/SKILL.md` — step 5 item 1a: the same rules with the commands.
```diff
@@ -208,2 +213,10 @@ table marks "no new round" does not come through here):
-     and report the paths and the `main` commits the script lists. You never resolve it;
-     the maintainer rebases;
+     and report the paths and the `main` commits the script lists. You never resolve it.
+     On the owner's `merge main into <id>`, the coordinator launches an implementer in the
+     worktree, quoting those words in its brief, to merge `main`, resolve, `git add` the
+     resolved files, verify, commit and push the branch; past a review
+     this is a new round (B14 accepts only a clean merge).
+     If a session holds the worktree when those words arrive, the coordinator launches nothing and answers with `send §<id> the merge notice`. `merge main into <id>` launches nothing while an agent the coordinator launched still works in that worktree: it waits until that agent ends.
+     The commands it runs are
+     (`git merge --no-commit main`, resolve, `git add <resolved files>`, `npm run verify`, `git commit --no-edit`, `npm run push-branch -- <id>`).
+     On a red `npm run verify` the implementer commits and pushes nothing, leaves the merge in place and reports.
+     `merge main into <id>` only starts the merge: once the merge is pushed, the coordinator clears `auto_stopped` when it is `update from main conflict`, or when the merge makes the `attest` or `escalate` review of round `auto_round` past as `/auto` step 1 says (its own commit on the branch, then `npm run push-branch -- <id>`), and any other stop stays; the run then goes on with `/auto <id>` or `/drain` as its stop allows.
```
Second reading: objection, now F7, F5 and F8. The order of the commands is right.

9. `.claude/skills/auto/SKILL.md` — no stop reason is written beside an open merge.
```diff
@@ -375 +388,3 @@ another branch, never a raw `git push`.
-On each stop, before you report:
+While a merge is open in the intent's worktree (`git -C <worktree> rev-parse -q --verify MERGE_HEAD` prints a commit), `/auto` and `/drain` write and commit nothing there, not even a resume commit or a stop reason: they stop and say so, until the merge is finished on a green `npm run verify` or aborted on the owner's word.
+
+Otherwise, on each stop, before you report:
```
Second reading: agrees.

10. `.claude/skills/auto/SKILL.md` — the exception in the safety rules, for that implementer only.
```diff
@@ -405 +420,3 @@ Put these in the brief of each agent you launch, and keep them yourself:
-  8), never merge, rebase or delete a branch or worktree (the coordinator may merge `main` into the branch between steps, never while you work; you never do); never push, except
+  8 and for the resume check in step 1), never merge, rebase or delete a branch or worktree (the coordinator may merge `main` into the branch between steps, never while you work; you never do, except an implementer launched for the
+  owner's `merge main into <id>`: it merges `main` into the intent's own branch, in
+  its worktree, and nothing else); never push, except
```
Second reading: agrees.

11. `.claude/skills/drain/SKILL.md` — the dry-run permission, as in 3.
```diff
@@ -37 +37 @@ recorded or done without a maintainer's words naming them:
-  `npm run deliver -- <id> --dry-run` at `/auto` step 8).
+  `npm run deliver -- <id> --dry-run` at `/auto` step 8 and for the resume check in its step 1).
```
Second reading: agrees.

12. `.claude/skills/drain/SKILL.md` — as in 4, and such an intent has stopped for this drain, so the loop can end.
```diff
@@ -66,0 +67 @@ before.
+   While a merge is open in the intent's worktree (`git -C <worktree> rev-parse -q --verify MERGE_HEAD` prints a commit), `/auto` and `/drain` write and commit nothing there, not even a resume commit or a stop reason: they stop and say so, until the merge is finished on a green `npm run verify` or aborted on the owner's word. For the drain, such an intent has stopped for this drain and is named in its last output, so the loop can end.
```
Second reading: objection, now F4.

13. `.claude/skills/drain/SKILL.md` — the same rules for the drain, which still never rebases or resolves by itself.
```diff
@@ -117,2 +118,12 @@ before.
-  the inbox as `rebase <id>`, for a maintainer to ask for: the drain never rebases and never
-  resolves a conflict. A branch
+  the inbox as `merge main into <id>`, for a maintainer to ask for: the drain never rebases and never
+  resolves a conflict.
+  On the owner's `merge main into <id>`, the coordinator launches an implementer in the
+  worktree, quoting those words in its brief, to merge `main`, resolve, `git add` the
+  resolved files, verify, commit and push the branch; past a review this is a new round.
+  If a session holds the worktree when those words arrive, the coordinator launches nothing and answers with `send §<id> the merge notice`.
+  `merge main into <id>` launches nothing while an agent the coordinator launched still works in that worktree: it waits until that agent ends.
+  The commands it runs are
+  (`git merge --no-commit main`, resolve, `git add <resolved files>`, `npm run verify`, `git commit --no-edit`, `npm run push-branch -- <id>`).
+  On a red `npm run verify` the implementer commits and pushes nothing, leaves the merge in place and reports.
+  `merge main into <id>` only starts the merge: once the merge is pushed, the coordinator clears `auto_stopped` when it is `update from main conflict`, or when the merge makes the `attest` or `escalate` review of round `auto_round` past as `/auto` step 1 says (its own commit on the branch, then `npm run push-branch -- <id>`), and any other stop stays; the run then goes on with `/auto <id>` or `/drain` as its stop allows.
+  A branch
```
Second reading: objection, now F7, F5 and F8.

14. `.claude/skills/sessions/SKILL.md` — step 3: the line heads, the notice, and the same rules.
```diff
@@ -33,12 +33,45 @@ Run from the main checkout. This skill reads; it changes nothing.
-   others rebase, so the cheap ones go first.
-3. **Behind main.** Two lines (§113): `Behind main (rebase before review)` is
-   for rows with no committed attest or escalate review (a rework verdict or no review). Write the rebase notice only for those:
-   *"main moved (§<merged id> delivered by <who>). Rebase `<branch>` on main
-   and re-run `npm run verify`."* (`<who>` is in the `origin/main moved:` line
-   above the table when the other computer delivered; leave it out when
-   unknown.) `Behind main, reviewed (deliver merges it as is; do not rebase)`
-   is for rows with a committed attest or escalate review: send nothing,
-   because a rebase would void the review. If your harness can message other
-   local sessions (ListAgents / SendMessage), send it to that session.
-   Otherwise give the owner the text to paste. `npm run sessions` fetches
-   `origin` first (§112; `--no-fetch` skips it).
+   others need an update, so the cheap ones go first.
+3. **Behind main.** One line per action and review state (§126; reviewed means
+   a committed attest or escalate review), printed as `npm run sessions` has them:
+   - `Behind main (update <id>)`
+   - `Behind main, reviewed (update <id>: keeps the review; deliver also merges it as is)`
+   - `Behind main, conflicts (merge main into <id>)`
+   - `Behind main, reviewed, conflicts (merge main into <id>, then /review: a new round)`
+   - `Behind main, held by a session (send §<id> the merge notice)`
+   - `Behind main, reviewed, held by a session (send §<id> the merge notice)`
+   - `Behind main, by hand (update §<id> by hand: <reason>)`
+   - `Behind main, reviewed, by hand (update §<id> by hand: <reason>)`
+
+   Send nothing for an `update <id>` row: `npm run update-branch -- <id>`
+   merges it, or names why it cannot, at a run's next update point or on the
+   owner's "update <id>". A worktree with uncommitted changes is skipped until
+   it is clean, even when a session holds it. For a `by hand` row send nothing:
+   report the reason it names, which the owner clears. For a `merge main into <id>`
+   row draft no notice: no session holds that worktree.
+   For a `send §<id> the merge notice` row only, draft the merge notice:
+
+   > main moved (§<merged id> delivered by <who>). Merge `main` into `<branch>`
+   > (`git merge --no-commit main`, never a rebase), resolve any conflict and
+   > `git add` the resolved files, `npm run verify`, `git commit --no-edit`,
+   > then `npm run push-branch -- <id>`.
+
+   Send it only on the owner's word (`send §<id> the merge notice`), never by
+   yourself.
+   On the owner's `merge main into <id>`, the coordinator launches an
+   implementer in the worktree, quoting those words in its brief, to merge
+   `main`, resolve, `git add` the resolved files, verify, commit and push
+   the branch; past a review this is a new round (that launch is the
+   coordinator's act on the request; this skill only reads).
+   If a session holds the worktree when those words arrive, the coordinator launches nothing and answers with `send §<id> the merge notice`.
+   `merge main into <id>` launches nothing while an agent the coordinator launched still works in that worktree: it waits until that agent ends.
+   The commands it runs are
+   (`git merge --no-commit main`, resolve, `git add <resolved files>`, `npm run verify`, `git commit --no-edit`, `npm run push-branch -- <id>`).
+   On a red `npm run verify` the implementer commits and pushes nothing, leaves the merge in place and reports.
+   `merge main into <id>` only starts the merge: once the merge is pushed, the coordinator clears `auto_stopped` when it is `update from main conflict`, or when the merge makes the `attest` or `escalate` review of round `auto_round` past as `/auto` step 1 says (its own commit on the branch, then `npm run push-branch -- <id>`), and any other stop stays; the run then goes on with `/auto <id>` or `/drain` as its stop allows.
+   While a merge is open in the intent's worktree (`git -C <worktree> rev-parse -q --verify MERGE_HEAD` prints a commit), `/auto` and `/drain` write and commit nothing there, not even a resume commit or a stop reason: they stop and say so, until the merge is finished on a green `npm run verify` or aborted on the owner's word.
+   (`<who>` is in the
+   `origin/main moved:` line above the table when the other computer delivered;
+   leave it out when unknown.) If your harness can message other local sessions
+   (ListAgents / SendMessage), send it to that session then. Otherwise give the
+   owner the text to paste. `npm run sessions` fetches `origin` first (§112;
+   `--no-fetch` skips it).
```
Second reading: objection, now F7, F5 and F8. The line heads and the notice match what the scripts print.

15. `.claude/skills/sessions/SKILL.md` — "After a merge": a draft for held rows only, sent on your word.
```diff
@@ -53,2 +86,3 @@ Keep it short: one line per session unless something is wrong.
-When the owner says they merged §N: run step 1, send or draft the rebase
-notice for every open session now behind `main`, and suggest
+When the owner says they merged §N: run step 1, report the behind lines,
+draft the merge notice for each `send §<id> the merge notice` row only (sent
+only on the owner's word), and suggest
```
Second reading: not changed since round 3 (agrees there).

16. `.claude/skills/spawn/SKILL.md` — the exception in the spawn brief.
```diff
@@ -54 +54 @@ You are the **coordinator** (the main checkout). This skill wraps
-     branch, port and gates. The brief also says: "the coordinator may merge `main` into the branch between steps, never while you work; you never do." (The brief does not name the command: the coordinator runs `npm run update-branch -- <id>`, §123, never the implementer.) Don't poll; you are notified when it ends.
+     branch, port and gates. The brief also says: "the coordinator may merge `main` into the branch between steps, never while you work; you never do, with one exception: only when you are launched for the owner's `merge main into <id>`, quoted in this brief, you merge `main` into the intent's own branch, in your worktree, push that branch with `npm run push-branch -- <id>`, and do nothing else." (The brief does not name the command: the coordinator runs `npm run update-branch -- <id>`, §123, never the implementer.) Don't poll; you are notified when it ends.
```
Second reading: not changed since round 3 (agrees there).

17. `.claude/skills/spawn/SKILL.md` — the push list of "126 yes".
```diff
@@ -60 +60,2 @@ You are the **coordinator** (the main checkout). This skill wraps
-     and its `in-review` commit.
+     and its `in-review` commit, and after the merge the owner asked for with
+     `merge main into <id>`.
```
Second reading: not changed since round 3 (agrees there).

18. `.codex/agents/heraklios-implementer.toml` — the exception for Codex.
```diff
@@ -17 +17 @@ the maintainer's explicit request in the current conversation (REVIEW-POLICY.md
-"Merging"); an implementer never merges.
+"Merging"); an implementer never merges, with one exception: only when launched for the owner's `merge main into <id>`, quoted in the brief, it merges `main` into the intent's own branch, in its worktree, pushes that branch with `npm run push-branch -- <id>`, and does nothing else.
```
Second reading: not changed since round 3 (agrees there).

19. `CLAUDE.md` — the push list of "126 yes" (not a Reviewed path; it says what an agent may do).
```diff
@@ -120 +120,2 @@ and in `intents/README.md` / `REVIEW-POLICY.md` win if they disagree.
-  each `## Progress` commit and its `in-review` commit. The reviewer, live
+  each `## Progress` commit and its `in-review` commit, and after the merge a
+  maintainer asked for with `merge main into <id>`. The reviewer, live
```
Second reading: not changed since round 3 (agrees there).

20. `CLAUDE.md` — one meaning per phrase, and the launch waits for a launched agent (not a Reviewed path).
```diff
@@ -210 +211 @@ npm run sessions -- --log 30    # the raw event tail
-  `/auto`, brings clean branches up to date (`npm run update-branch`) and sends a rebase notice only for a conflict. A maintainer merges (or
+  `/auto`, brings clean branches up to date (`npm run update-branch`) and sends a merge notice only for a branch a session holds, on the owner's word (`send §<id> the merge notice`); on the owner's `merge main into <id>` it launches an implementer in the worktree, or, where a session holds that worktree, launches nothing and answers with the other phrase. `merge main into <id>` launches nothing while an agent the coordinator launched still works in that worktree: it waits until that agent ends. A maintainer merges (or
```
Second reading: agrees.

21. `REVIEW-POLICY.md` — the commands the delivery stop prints, in the same order.
```diff
@@ -286,3 +286,4 @@ up to date before it merges anything:
-  commands to run in the worktree (`git fetch origin && git rebase
-  origin/main`, resolve, `npm run verify`, then `/review <branch>`: a new
-  round). The one conflict deliver settles itself is the shared counts:
+  commands to run in the worktree (`git merge --no-commit main`, resolve,
+  `git add <resolved files>`, `npm run verify`, `git commit --no-edit`,
+  `npm run push-branch -- <id>`, then `/review <branch>`: a new
+  round; never a rebase, which `push-branch` cannot follow). The one conflict deliver settles itself is the shared counts:
```
Second reading: not changed since round 3 (agrees there).

22. `tools/orchestrator/orchestrator-lib.mjs` — the push list only; "Never merge" stays (not a Reviewed path).
```diff
@@ -236 +236 @@ export function roleLaunch(role, { id, slug, worktreePath, mainPath, brief, bran
-    'Never merge, rebase or record a gate. Never push, except this intent\'s own branch through `npm run push-branch -- <id>`: never forced, never `main`, never another branch; never a raw `git push`. Run it after each `## Progress` commit and after the `in-review` commit; on `rejected` or `refused`, stop and report. When `npm run verify` is green and the work is done, set `status: in-review` in metadata.yml and commit.',
+    'Never merge, rebase or record a gate. Never push, except this intent\'s own branch through `npm run push-branch -- <id>`: never forced, never `main`, never another branch; never a raw `git push`. Run it after each `## Progress` commit and after the `in-review` commit, and after the merge a maintainer asked for with `merge main into <id>`; on `rejected` or `refused`, stop and report. When `npm run verify` is green and the work is done, set `status: in-review` in metadata.yml and commit.',
```
Second reading: not changed since round 3 (agrees there).

The second reading was done by a fresh reviewer who had not seen this report: 13 hunks read, 7 agreed, 6 objected with five points. It found no sentence that lets an agent merge, push, rebase or resolve something you did not ask for.

## Live check

- owed: rule 3. The "Not checked" item is the whole route in a full clone, with its real `verify`. Rules 1 and 2 do not apply.
- setup, in a new folder `T` inside the evidence folder (`<worktrees>/live-checks/126-r4/`). **Not in the OS temp folder: two guard tests fail there and step 3's verify goes red.** `W` is the worktree of §126, `H` the commit to check. The only `origin` is a bare repository inside `T`. The `deliver` and `push-branch` runs below act on that sandbox only. The checker's "never deliver, never push" rule is about the real repository, and the brief must say so.
  - `git clone --bare --single-branch -b fix/126-behind-and-conflict-advice-agree "$W" "$T/origin.git"`, then in it `git remote remove origin` and `git branch -m main`. Check that `git rev-parse main` is `H`.
  - `git clone "$T/origin.git" "$T/repo"`. In it, copy `user.name`, `user.email` and `heraklios.computer` from `git -C "$W" config <key>` (keep the values out of the evidence), then `npm ci`. Every command below runs in `$T/repo` unless it says otherwise.
  - On `main`, add `intents/901-probe/`, `902-probe/` and `903-probe/`, each with a one-line `intent.md` and a `metadata.yml` of: `id: <n>`, `slug: probe`, `type: adjustment`, `status: accepted`, `title: Probe <n>`, `intent_accepted: 2026-10-01`, `live_checked:`, `merged:`. Commit, then `git push origin main`.
  - `npm run spawn -- 901 --no-install`, and the same for 902. The worktrees are `$T/heraklios-wt/901-probe` and `902-probe`.
  - In 901's worktree, commit a new `docs/probe-901.md`.
  - In 902's worktree, commit a new `docs/probe-902.md` and `status: in-review`. Then, in a second commit, add `intents/902-probe/review.md` with the lines `verdict: attest`, `tier: automated`, `reviewed-commit: <902's first commit>`, `round: 1`, `sampled: no`, `run: manual`, `live-check: not-needed`, and the sections `## Findings` (None) and `## Type check` (PASS).
  - `npm run push-branch -- 901` and `npm run push-branch -- 902`. Then on `main` commit a different `docs/probe-902.md` with the subject `§900: main work`, and `git push origin main`.
- steps:
  1. [agent] `npm run sessions -- --no-fetch`, then `npm run inbox -- --no-fetch` — you should see: `Behind main (update <id>): §901 (-2)` and `Behind main, reviewed, conflicts (merge main into <id>, then /review: a new round): §902 (-1)`. The inbox says `update 901` and `merge main into 902` with `conflict in docs/probe-902.md`. The word `rebase` is in neither output.
  2. [agent] `npm run deliver -- 902` — you should see: exit 1, `STOPPED merge`, `docs/probe-902.md`, `§900`, and in this order `git merge --no-commit main`, `(resolve docs/probe-902.md, then git add the resolved files)`, `npm run verify`, `git commit --no-edit`, `npm run push-branch -- 902`, then `/review adjust/902-probe`. `git rev-parse main origin/main` is the same before and after.
  3. [agent] In 902's worktree: `npm ci`; `git merge --no-commit main`; write one line into `docs/probe-902.md`; `git add docs/probe-902.md`; `npm run verify`; `git commit --no-edit`; `npm run push-branch -- 902` — you should see: the merge stops on the conflict, verify exits 0 before anything is committed, no editor opens, the new commit has two parents, and `push-branch` prints `pushed` and exits 0.
  4. [agent] In `$T/repo`: `npm run deliver -- 902 --dry-run` — you should see: `WOULD STOP preconditions unreviewed-changes`, naming the merge as `not a clean merge of main: its parents conflict`.
  5. [agent] `npm run spawn -- 903 --no-install`, then read `$T/heraklios-wt/903-probe/CLAUDE.local.md` — you should see: "On the owner's merge notice", then `git merge --no-commit main`, "never a rebase", `git add`, `npm run verify`, `git commit --no-edit` and `npm run push-branch -- 903` in that order. The push list ends with "after the merge the owner asked for with `merge main into 903`". There is no `git rebase`.
  6. [agent, owner judges] Put `.claude/skills/sessions/SKILL.md` step 3 and "After a merge" beside step 1's output — you should see: each printed line is in the skill, and the skill says what to do for it. Nothing is sent for `update`. No notice is drafted for the conflict row; your `merge main into <id>` launches an implementer. A held row gets a draft, sent only on your word.
- afterwards: check that no `node_modules` in `T` is a link, then remove `T`.

## Not checked

- How a live coordinator session behaves with these texts. Both readers walked them on paper and in throwaway repositories.
- The whole route in a full clone with the real `npm run verify`. This is why the live check is owed.
- F7's case from start to end. The coordinator read the four texts and the stop list; no run was staged.
- A push that does not reach `origin`: "once the merge is pushed" then leaves the stop in place, and no text says who tries again.
- `npm run e2e`: not called for. No `src/` or `e2e/` path changed.

## Earlier rounds

- r3: rework — F1, F5 and F6 decided "126 a by hand", done in this round's change; F2, F3 and F4 left (Worth a look)
- r2: rework — F9 decided a, resolved in both definitions, `/spawn` and `/auto` step 10; F10 decided a, resolved in `CLAUDE.md`, `/sessions`, `/auto` and `/drain`; F11 fixed, all seven survivors are killed; F12's editor point fixed with `--no-edit`, the rest left (Worth a look); F13 left (Worth a look); F14 decided a, resolved in every text of the route; the push lists decided by "126 yes", done
- r1: rework — F1, F3, F4 and F5 decided a, resolved (F3's sentence was later replaced by F10); F2 fixed; F6 and F7 left (Worth a look); F8 resolved by two tests

---

Evidence: what the verdict rests on.

## Passes

| # | Pass | Result |
| --- | --- | --- |
| 1 | Intent and plan match | pass: the change is the three decided rules, each with a test |
| 2 | Type check | pass: FAIL only on the owed live check |
| 3 | Rulebook fidelity | not run: no rule touched |
| 4 | Tests prove the rule | pass: they prove the sentences are there, not that they are right together (F7 passes all 26) |
| 5 | Boundary and conventions | pass |
| 6 | Numbers in prose | pass: re-run by the coordinator |
| 7 | Documentation | findings (F5, F8, notes) |
| 8 | Guardrails and hygiene | pass: cap not raised, no dependency |
| 9 | Footguns | findings (F4, F7) |
| 10 | Architecture | pass: no script changed in this round |

## Type check

`npm run check:intent` on 9b6fa418:

```text
type-check: FAIL (intent 126, fix)
  error: A live check is owed and not recorded. Do the steps in intents/126-behind-and-conflict-advice-agree/review.md → ## Live check, then set live_checked: <stamp> in intents/126-behind-and-conflict-advice-agree/metadata.yml.
  note:  28 file(s), 883 line(s) changed outside intents/.
  note:  updates from main: 3
```

Exit 1. The only error is the owed live check.

## Mutants

55 mutants over the three passes, each alone against `scripts/behind-advice-docs.test.mjs`. 54 killed, 1 survived. Round 3's table for the rest of the branch is in `review-history.md`.

| Mutants | Result |
| --- | --- |
| W-drop `.claude/skills/auto/SKILL.md:390`: "Otherwise," dropped in step 9 | survived; harmless, the sentence above it still forbids the write |
| Open-merge sentence dropped or turned round: `/auto` (three places), `/drain`, `/sessions` | all 10 killed |
| "launches nothing while an agent works" dropped or turned round, five places | all 10 killed |
| "clears `auto_stopped`" dropped or turned round, four places | all 8 killed |
| The "past" sentence, the drain's ending and "except as follows" | all 6 killed |
| Conflict condition, "any other stop stays", "as its stop allows", four places each | all 12 killed |
| "of round `auto_round`" dropped; the step 1 exception dropped in three places | all 4 killed |
| The "past" condition dropped, four places | all 4 killed |

## Verified myself vs. taken on trust

Verified by the reviewers, at 281589e9, c816fd13 and 034f0c65:

- `MERGE_HEAD` in a linked worktree: set while a merge is conflicted or resolved but not committed, gone after an abort and after the commit.
- The delivery dry run after a resolved conflict names the merge as `not a clean merge of main`, for `attest` and `escalate`; a clean update merge is accepted; a `rework` review stops on its verdict.
- `canMove` and the inbox for nine stops, before and after the stop is cleared.

Re-run by the coordinator, on 9b6fa418 (034f0c65 with `main` merged in cleanly):

- **Coordinator, re-run:** `npm run verify`: exit 0, 180 test files passed, 2855 tests passed, 2 skipped, lint 0 errors and 17 warnings (the cap).
- **Coordinator, re-run:** `npm run check:intent`: the text above.
- **Coordinator, re-run:** 16 mutants one at a time (conflict condition, "past" condition and "any other stop stays" in four places each, "of round `auto_round`", the step 1 exception in three places): all 16 killed.
- **Coordinator, re-run:** the five known survivors of the branch together (W-drop and round 3's D14, IO2, SE2, SE3) over the full suite: 2855 passed, so all five still survive. Files restored from copies; the worktree is clean.
- **Coordinator:** the 22 hunks above are taken from the diff itself. The objections were checked against the texts, `scripts/stops-lib.mjs`, `canMove` and §123 B9; the second `git merge` over an open one was reproduced.

On trust:

- The other 39 killed mutants, and the reviewers' walk-throughs of each stop.
- The rest of the branch, reviewed at 2bbc0f0e.
