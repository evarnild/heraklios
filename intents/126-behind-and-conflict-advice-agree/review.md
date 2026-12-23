<!-- generated-by: heraklios/review@0.4.1 -->
# §126 review, round 5 — The behind and conflict advice agrees everywhere, and never asks for a rebase a push cannot follow

**What changed.** `main` (with §127 and §128) was merged into the branch, on your "yes for the merges", and one conflict in `scripts/sessions.mjs` was resolved by hand. The intent's own change is word for word what round 4 reviewed.

**Verdict.** escalate — no finding needs rework; Reviewed tier: read `## Read before approving`, then approve.

**You.** The live check passed; judge its step 6 on the page linked under `## Live check`, then approve and deliver.

verdict: escalate
tier: reviewed
reviewed-commit: b6987fae
round: 5
sampled: no
run: manual
live-check: owed
diff-read: not-needed

## Findings

Round 4's F7, with F4, F5 and F8, was answered b: the text ships as it is and §138 holds the follow-up. The two notes below are new, and both come from §126's and §128's rules meeting.

**F1 · LOW** `.claude/skills/auto/SKILL.md:62` against `:89-111`, `.claude/skills/drain/SKILL.md:67` — two rules both claim to come first when a run starts.
- §126 says: beside an open merge write nothing, stop and say so. §128 says: before any other step, look for a left mutant and restore it. No text covers both at once, and `merge main into <id>` is launched with no look for a mutant.
- Nothing wrong can be committed: in a throwaway repository verify refused and named the restore command, the restore left the merge open, and git refused a one-file commit beside it. The cost is one wasted launch, or a report that does not name the mutant.

Blocks: no
Worth a look (no change needed); for §138, which rewrites this rule in the same places.

**F2 · LOW** `.claude/skills/auto/SKILL.md:141` with `:151` and `:247` — the stop `mutant left in worktree, was: update from main conflict` hides the conflict stop from the rule that clears it.
- After the merge is pushed the stop stays, the inbox asks again for a merge that is done, and `/drain` does not go on; `/auto <id>` does. The reverse exists too: with a past review, `mutant left in worktree, was: decision needed` is cleared, which is round 4's F7 in a new form.
- It needs a refused or failed restore together with a conflict.

Blocks: no
Worth a look (no change needed); §138's plan covers both, and its test table should hold one `was:` reason.

## The change

- `scripts/sessions.mjs` — the one file resolved by hand. It holds every line of both sides: §126's one check per run for the behind lines and the inbox, and §128's line about a left mutant, printed between the behind lines and "Ready for /review".
- Everything else in the merge is git's own result, and the branch's own change is identical before and after it (911 added and removed lines compared).

## Read before approving

Round 4's 22 hunks, unchanged; only line numbers moved in `/auto`, `/drain` and `CLAUDE.md`. No Reviewed hunk is new in this round, so the second readings of rounds 3 and 4 stand. Where one says "objection", the finding it names is round 4's, and §138 holds it.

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

The resolution (an Attested path), against `main`:
```diff
-import { loadInbox } from './inbox-io.mjs';
+import { behindChecks, loadInbox } from './inbox-io.mjs';
-  const behind = behindLines(rows);
-  if (behind.length) console.log(`\n${behind.join('\n')}`);
+  // §126: one check per run, for the behind lines and the inbox below them.
+  const checks = behindChecks(root);
+  const checkOf = new Map(checks.map((c) => [String(c.id), c.update]));
+  const lines = behindLines(rows.map((r) => (r.kind === 'worktree' ? { ...r, check: checkOf.get(String(r.id)) } : r)));
+  if (lines.length) console.log(`\n${lines.join('\n')}`);
   const mutants = mutantLines(rows);
   if (mutants.length) console.log(`\n${mutants.join('\n')}`);
-  const waiting = waitingSection(loadInbox(root));
+  const waiting = waitingSection(loadInbox(root, { behind: checks }));
```

## Live check

- owed: rule 3. The "Not checked" item is the whole route in a full clone, with its real `verify`. Rules 1 and 2 do not apply.
- setup, in a new folder `T` inside the evidence folder (`<worktrees>/live-checks/126-r5/`). **Not in the OS temp folder: two guard tests fail there and step 3's verify goes red.** `W` is the worktree of §126, `H` the tip of its branch when the check starts (the reviewed commit plus report commits). The only `origin` is a bare repository inside `T`. The `deliver` and `push-branch` runs below act on that sandbox only. The checker's "never deliver, never push" rule is about the real repository, and the brief must say so.
  - `git clone --bare --single-branch -b fix/126-behind-and-conflict-advice-agree "$W" "$T/origin.git"`, then in it `git remote remove origin` and `git branch -m main`. Check that `git rev-parse main` is `H`.
  - `git clone "$T/origin.git" "$T/repo"`. In it, copy `user.name`, `user.email` and `heraklios.computer` from `git -C "$W" config <key>` (keep the values out of the evidence), then `npm ci`. Every command below runs in `$T/repo` unless it says otherwise.
  - On `main`, add `intents/901-probe/`, `902-probe/` and `903-probe/`, each with a one-line `intent.md` and a `metadata.yml` of: `id: <n>`, `slug: probe`, `type: adjustment`, `status: accepted`, `title: Probe <n>`, `intent_accepted: 2026-10-01`, `live_checked:`, `merged:`. Commit, then `git push origin main`.
  - `npm run spawn -- 901 --no-install`, and the same for 902. The worktrees are `$T/heraklios-wt/901-probe` and `902-probe`.
  - In 901's worktree, commit a new `docs/probe-901.md`.
  - In 902's worktree, commit a new `docs/probe-902.md` and `status: in-review`. Then, in a second commit, add `intents/902-probe/review.md` with the lines `verdict: attest`, `tier: automated`, `reviewed-commit: <902's first commit>`, `round: 1`, `sampled: no`, `run: manual`, `live-check: not-needed`, and the sections `## Findings` (None) and `## Type check` (PASS).
  - `npm run push-branch -- 901` and `npm run push-branch -- 902`. Both must print `pushed` or `up to date`: step 2 relies on 902 being on `origin`. Then on `main` commit a different `docs/probe-902.md` with the subject `§900: main work`, and `git push origin main`.
- steps:
  1. [agent] `npm run sessions -- --no-fetch`, then `npm run inbox -- --no-fetch` — you should see: `Behind main (update <id>): §901 (-2)` and `Behind main, reviewed, conflicts (merge main into <id>, then /review: a new round): §902 (-1)`. There is no line about a left mutant. The inbox says `update 901` and `merge main into 902` with `conflict in docs/probe-902.md`. The word `rebase` is in neither output.
  2. [agent] `npm run deliver -- 902` — you should see: exit 1, `STOPPED merge`, `docs/probe-902.md`, `§900`, and in this order `git merge --no-commit main`, `(resolve docs/probe-902.md, then git add the resolved files)`, `npm run verify`, `git commit --no-edit`, `npm run push-branch -- 902`, then `/review adjust/902-probe`. There is no `push-branch` step line, because the setup already pushed the branch (§127 pushes only what `origin` lacks). `git rev-parse main origin/main origin/adjust/902-probe` is the same before and after.
  3. [agent] In 902's worktree: `npm ci`; `git merge --no-commit main`; write one line into `docs/probe-902.md`; `git add docs/probe-902.md`; `npm run verify`; `git commit --no-edit`; `npm run push-branch -- 902` — you should see: the merge stops on the conflict, verify exits 0 before anything is committed, no editor opens, the new commit has two parents, and `push-branch` prints `pushed` and exits 0.
  4. [agent] In `$T/repo`: `npm run deliver -- 902 --dry-run` — you should see: `WOULD STOP preconditions unreviewed-changes`, naming the merge as `not a clean merge of main: its parents conflict`. There is no `push-branch` note, because step 3 pushed, and no `WOULD STOP start`.
  5. [agent] `npm run spawn -- 903 --no-install`, then read `$T/heraklios-wt/903-probe/CLAUDE.local.md` — you should see: "On the owner's merge notice", then `git merge --no-commit main`, "never a rebase", `git add`, `npm run verify`, `git commit --no-edit` and `npm run push-branch -- 903` in that order. The push list ends with "after the merge the owner asked for with `merge main into 903`". There is no `git rebase`.
  6. [agent, owner judges] Put `.claude/skills/sessions/SKILL.md` step 3 and "After a merge" beside step 1's output — you should see: each printed line is in the skill, and the skill says what to do for it. Nothing is sent for `update`. No notice is drafted for the conflict row; your `merge main into <id>` launches an implementer. A held row gets a draft, sent only on your word.
- afterwards: check that no `node_modules` in `T` is a link, then remove `T`. Keep the evidence files beside it.

result: pass pending owner

Run by a fresh live checker on 2026-12-23 at 121534e4, in a sandbox clone with its own `origin`. Page: https://claude.ai/artifact/J7NxjeJhjpmrzJxLq1yC2t (private). Copy: [`live-check/result.md`](live-check/result.md).

- Step 1 [agent]: pass. Both behind lines and both inbox answers as asked; `rebase` is in neither output. The word "mutant" appears once in each, in the title of the real intent §139, not as a line about a left mutant.
- Step 2 [agent]: pass. Exit 1 at `merge`, the file, `§900` and the commands in order; the three refs are the same before and after.
- Step 3 [agent]: pass. The merge stops on the conflict, `verify` is green before anything is committed (187 files, 3021 passed, 2 skipped), no editor opens, the commit has two parents, and the push is accepted.
- Step 4 [agent]: pass. `WOULD STOP preconditions unreviewed-changes`, "not a clean merge of main: its parents conflict".
- Step 5 [agent]: pass. The brief has the merge notice and its commands in order, "never a rebase", and the push sentence.
- Step 6 [agent, owner judges]: done, for you to judge. Both printed lines are in the `/sessions` skill word for word, with what to do for each; the sandbox has no held row, so that case is quoted from the skill only.
- Seen besides, not part of this change: `npm run sessions` also lists §902 under "Ready for /review" while its behind line says to merge `main` first; the inbox lists 901 and 902 twice (no run yet, and behind `main`).
- **Coordinator, re-run:** the setup and steps 1 and 2 in a second sandbox: the same output, apart from times, folder names and commit numbers.

## Not checked

- How a live coordinator session behaves with these texts, an open merge that meets a left mutant (F1) included. The texts were read and the commands tried in throwaway repositories.
- The whole route in a full clone with the real `npm run verify`. This is why the live check is owed.
- The branch's other known survivors (W-drop, D14, IO2, SE3), not run again: their lines did not change.
- `npm run e2e`: not called for. No `src/` or `e2e/` path changed.

## Earlier rounds

- r4: rework — F7 decided b ("126 F7 b, draft the fix intent"): §138 holds it with F4, F5 and F8; no change here
- r3: rework — F1, F5 and F6 decided "126 a by hand", done in this round's change; F2, F3 and F4 left (Worth a look)
- r2: rework — F9 decided a, resolved in both definitions, `/spawn` and `/auto` step 10; F10 decided a, resolved in `CLAUDE.md`, `/sessions`, `/auto` and `/drain`; F11 fixed, all seven survivors are killed; F12's editor point fixed with `--no-edit`, the rest left (Worth a look); F13 left (Worth a look); F14 decided a, resolved in every text of the route; the push lists decided by "126 yes", done
- r1: rework — F1, F3, F4 and F5 decided a, resolved (F3's sentence was later replaced by F10); F2 fixed; F6 and F7 left (Worth a look); F8 resolved by two tests

---

Evidence: what the verdict rests on.

## Passes

| # | Pass | Result |
| --- | --- | --- |
| 1 | Intent and plan match | pass: the merge changed nothing of the intent's own |
| 2 | Type check | pass: FAIL only on the owed live check |
| 3 | Rulebook fidelity | not run: no rule touched |
| 4 | Tests prove the rule | pass: both halves of the resolved file are pinned |
| 5 | Boundary and conventions | pass |
| 6 | Numbers in prose | pass |
| 7 | Documentation | findings (F1, F2) |
| 8 | Guardrails and hygiene | pass: 17 warnings, cap 17, no dependency |
| 9 | Footguns | pass |
| 10 | Architecture | pass |

## Type check

`npm run check:intent` on b6987fae:

```text
type-check: FAIL (intent 126, fix)
  error: A live check is owed and not recorded. Do the steps in intents/126-behind-and-conflict-advice-agree/review.md → ## Live check, then set live_checked: <stamp> in intents/126-behind-and-conflict-advice-agree/metadata.yml.
  note:  28 file(s), 883 line(s) changed outside intents/.
  note:  updates from main: 3
```

Exit 1. The only error is the owed live check.

## Mutants

On the resolved lines of `scripts/sessions.mjs`, each alone over the full suite.

| Mutant | Result |
| --- | --- |
| R1 `:93` `mutant: mutantSummary(wt.path)` → `mutant: null` | killed by `sessions.test.mjs`, "names a mutant left in a worktree…" |
| R2 `:109` `if (mutants.length)` → `if (!mutants.length)` | killed by the same test |
| R3 `:106` `behindLines` without the check (`main`'s side of the conflict) | killed by `behind-route.test.mjs`, "…name the same action per behind branch", and one more |
| R4 `:107` `if (lines.length)` → `if (mutants.length)` | killed by the same test and three more |
| R5 `:113` `loadInbox(root, { behind: checks })` → `loadInbox(root)` | survived; harmless, and known from round 3 (SE2): the same output, the check only runs twice |

## Verified myself vs. taken on trust

- Reviewer, ran: `npm run verify` on b6987fae (exit 0: 187 files, 3018 tests passed and 2 skipped, 17 warnings), `npm run check:intent`, the five mutants, 14 single test files (296 tests), the merge against git's own result and both parents, and the states behind F1 and F2.
- **Coordinator, record** — npm run verify not re-run: covered: b6987fa tree b88a4f5, green, 187 files, 3020 tests, 17 warnings, 2026-12-23T09:53:03Z
- **Coordinator, re-run** — `npm run check:intent`: the text above.
- **Coordinator, re-run** — R5, the only survivor: it survives again.
- **Coordinator** — resolved the conflict, and checked by script that every added line quoted above is still in its file.
- On trust: rounds 1 to 4 for the branch's own change.

## KonMari check

The tidy-up is kept: f9b3068f (`scripts/behind-advice-lib.mjs`) and d4d30df6 (`scripts/main-sync-lib.mjs`). Record: `konmari.md`.

- **Coordinator, re-run:** `npm run verify` at 8ba0f39a: exit 0, 187 test files, 3018 passed, 2 skipped, lint 17 warnings. The same counts as the review.
- **Coordinator, re-run:** `npm run check:intent`: the owed live check is its only error.
- Mutants: this round's killed ones (R1 to R4) are all in `scripts/sessions.mjs`, which the tidy-up did not touch, so none is owed again.
- **Coordinator, re-run, besides:** the ten that rounds 2 and 3 killed on the moved lines (L2 to L7, MS1 and MS2 of both rounds). They ran in a throwaway copy of 8ba0f39a against their nearest test file, not with `npm run mutant` over the full suite. All ten made a test fail, with the copy green before.
- `npm run e2e`: no path calls for it. No baselined file changed.
- **Reviewer's read** of the KonMari commits only, by a fresh reviewer: keep. Within reach, and no difference in 1174 comparisons of `behindAdvice` and 193 of the conflict stop. One LOW note, no change needed: the comment at `scripts/behind-advice-lib.mjs:17` says "`UPDATE_REASONS` keys", but `no-own-commits` and `prior-merge` come from `updateDecision` (passed on to §138, which edits this file).

