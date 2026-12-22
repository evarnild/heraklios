<!-- generated-by: heraklios/review@0.4.0 -->
# §126 review, round 3 — The behind and conflict advice agrees everywhere, and never asks for a rebase a push cannot follow

**What changed.** One small module decides what to do with a branch that is behind `main`, and every tool and skill uses its words. Since round 2, each phrase has one meaning, the implementer's one permitted merge is written everywhere it is needed, and every text of the route says to `git add` before verify.

**Verdict.** rework — the first reader found nothing to rework; the second reading found two gaps in the new merge route that need your decision (F1, F5).

**You.** Answer F1, F5 and F6 together: `126 a by hand` takes the recommendation, `126 b` ships as it is with a follow-up intent. This was the third and last round of this run.

verdict: rework
tier: reviewed
reviewed-commit: 2bbc0f0e
round: 3
sampled: no
run: auto
live-check: owed
diff-read: not-needed

(`diff-read`: twelve hunks touch Reviewed paths, slightly over the policy's "about ten". They repeat one route and one exception, all are quoted below, and tests pin their sentences.)

## Findings

F9, F10, F11 and F14 are resolved as decided. "126 yes" is done in the five places it names and no wider: each keeps "never forced, never `main`, never another branch". F2 to F4 are notes. F1 was a note too, until the second reading asked for a change; F5 and F6 come from the second reading.

**F1 · MEDIUM** `.claude/skills/auto/SKILL.md:122,204,216-217` — after a red verify, the next `/auto <id>` can commit the merge that was left open.
- F14 leaves a red merge in place, with its files staged. In a throwaway repository, `npm run update-branch -- 8` then said `skipped: in progress: merge` and exited 0. `/auto` step 5 item 1a says to go on after a skip.
- The run then commits `metadata.yml`. In a second throwaway repository, `git add meta` and `git commit -m "…round 2 starts"` made a two-parent commit that held the unverified resolution. `git commit -- meta` refused.
- The harm is limited. It takes your new `/auto <id>` after a report that says verify is red. Nothing reaches `main`, and the next round runs `verify` and finds the red.
- A second `merge main into <id>` in that state also stops safely: `git merge` says the merge is not concluded.
- The second reading found a shorter way to the same harm: `/auto` step 1 item 4 commits "auto run resumed" on the branch and pushes it before any update check. So a merge known to be red reaches `origin/<branch>` under a bookkeeping subject. Reproduced by the coordinator: `git add meta` and `git commit` exit 0 with two parents.

Blocks: no

Needs decision (F1, F5 and F6 together; the texts are `/auto`, `/drain`, `/sessions`, and `CLAUDE.md:211` for F5):
a) by hand, now: while a merge is open in the worktree, `/auto` and `/drain` write and commit nothing there, and say so until it is finished green or aborted on your word (F1); `merge main into <id>` launches nothing while an agent the coordinator launched still works in that worktree, it waits until that agent ends (F5); once the merge is pushed, the coordinator clears the stop, so `/drain` goes on too (F6). Each sentence pinned by a test, then a fresh review of that change only · b) ship as it is, and write the three as a follow-up intent
Recommend a: these are three sentences in text this intent adds, and the route is meant for the moment when something has already gone wrong. With b, nothing reaches `main` by mistake either, so b is safe if you prefer to deliver now.

**F2 · LOW** `tools/orchestrator/orchestrator-lib.mjs:236` — the implementer brief says "Never merge, rebase or record a gate". It now also lists the push "after the merge a maintainer asked for with `merge main into <id>`".
- Not harmful. The button starts the plan's subtasks and is not a launch for that phrase. The brief still forbids the merge, and the push limits are unchanged.
- If a maintainer typed the phrase into that session, the likely result is an agent that asks or stops. No reading lets it merge without the phrase, force a push or push `main`.
- The words are there because "126 yes" asked for them.

Blocks: no
Worth a look (no change needed).

**F3 · LOW** `CLAUDE.md:214-217` — "A spawned session … never merges" sits beside the spawned brief, which now says to merge `main` on the owner's merge notice (`scripts/session-lib.mjs:375`).
- The brief is the more specific text and needs your word. At worst a session asks you first.
- The brief's push list names `merge main into <id>`, while a session in its worktree acts on the merge notice. The notice's own line does name the push.

Blocks: no
Worth a look (no change needed).

**F4 · LOW** Three leftovers that change nothing a tool prints.
- `scripts/inbox-io.test.mjs:95` and `scripts/inbox-lib.test.mjs:42` still say "rebase" in their test titles.
- `intents/README.md:155` says "the implementer never pushes". It is older than this intent, in a paragraph about claim records.
- Round 2's F13 stands. After the route was followed and pushed, the inbox still said "merge main into 8, then `/drain`" until the run resumed. Repeating the merge does nothing by then.

Blocks: no
Worth a look (no change needed).

**F5 · MEDIUM** `.claude/skills/auto/SKILL.md:122,208-217`, `.claude/skills/drain/SKILL.md:117-127`, `.claude/skills/sessions/SKILL.md:32-75`, `CLAUDE.md:211` — nothing stops the launch while another launched agent works in the same worktree (second reading).
- The only guard is "if a session holds the worktree". A launched implementer is not a session (`CLAUDE.md`, "A launched implementer is not a session"), so the guard does not see it.
- The inbox offers the phrase at that moment. Run by the coordinator on this branch's code, `inboxItems` for a running intent with a conflict lists `merge main into 5`.
- Two agents in one worktree can stage each other's files, or one can conclude the other's half-finished merge. The rule already exists for `update-branch` (`/auto` item 1a: "With no agent you launched working in the worktree"), not for this launch.

Blocks: no
Needs decision: with F1.

**F6 · LOW** the same three skills — "the run goes on with `/auto <id>` or `/drain`" is not true for `/drain` (second reading).
- No text says who clears `auto_stopped: update from main conflict`. `canMove` returns `false` for that stop, and the inbox goes on asking for the merge that is already done. Both reproduced by the coordinator. `/auto <id>` works. This is round 2's F13 seen from the drain.

Blocks: no
Needs decision: with F1.

## The change

- `scripts/behind-advice-lib.mjs` (new) — turns the answer of `update-branch --check` into one action: update, merge `main`, send the notice, by hand, or nothing (G1, F1 of round 1). This round it gains `git add`, `--no-edit` and one shared "resolve" wording (F14).
- `scripts/session-lib.mjs`, `scripts/sessions.mjs` — one behind line per action and review state. The spawned brief says merge, never rebase, and its push list names the requested merge ("126 yes").
- `scripts/inbox-lib.mjs`, `scripts/inbox-io.mjs` — inbox words from the same table (G3, G6).
- `scripts/main-sync-lib.mjs` — the delivery stop prints the merge route (G4, F5, F14).
- `scripts/stops-lib.mjs` — comment only.
- `.claude/skills/{auto,drain,sessions}/SKILL.md` — who merges, the held worktree, a red verify, and what the phrase does not do (F4, F10, F14).
- `.claude/agents/heraklios-implementer.md`, `.codex/agents/heraklios-implementer.toml`, `.claude/skills/spawn/SKILL.md` — the one exception to "never merges" (F9), and `/spawn`'s push list.
- `CLAUDE.md` — one meaning per phrase (F10) and the push list. `README.md` — inbox words and the push list. `REVIEW-POLICY.md` — the route's commands (F5, F14).
- `tools/orchestrator/orchestrator-lib.mjs` — the push list only.
- Tests: `behind-advice*`, `behind-route`, two clean hand-merge cases in `update-branch.test.mjs`, and updated pins. `behind-advice-docs` has 20 tests.

## Read before approving

1. `.claude/agents/heraklios-implementer.md:3` — the description no longer says "never merges" flatly; it points to rule 6. Pinned.
```diff
@@ -3 +3 @@ name: heraklios-implementer
-description: Implements one feature from an approved heraklios intent in an isolated git worktree — branches from main, writes engine tests, keeps tsc/vitest clean, updates the README, and commits early and often. Never pushes, merges, or touches main.
+description: Implements one feature from an approved heraklios intent in an isolated git worktree — branches from main, writes engine tests, keeps tsc/vitest clean, updates the README, and commits early and often. Never pushes or touches main, and merges only as rule 6 allows.
```
Second reading: agrees: it now points to rule 6, and "never touches main" stays.

2. `.claude/agents/heraklios-implementer.md:35-39` — F9's exception, with the push that round 1's F4 decided; "Do NOT merge" and the push limits stay in the same rule.
```diff
@@ -35 +35,5 @@ Rules:
-   (`REVIEW-POLICY.md` → "Merging"); an implementer never merges. In your intent folder
+   (`REVIEW-POLICY.md` → "Merging"); an implementer never merges, with one
+   exception: only when launched for the owner's `merge main into <id>`,
+   quoted in the brief, it merges `main` into the intent's own branch, in its
+   worktree, pushes that branch with `npm run push-branch -- <id>`, and does
+   nothing else. In your intent folder
```
Second reading: agrees: own branch and own worktree only; "Do NOT merge" and the push limits stay.

3. `.codex/agents/heraklios-implementer.toml:17` — the same sentence for Codex.
```diff
@@ -17 +17 @@ the maintainer's explicit request in the current conversation (REVIEW-POLICY.md
-"Merging"); an implementer never merges.
+"Merging"); an implementer never merges, with one exception: only when launched for the owner's `merge main into <id>`, quoted in the brief, it merges `main` into the intent's own branch, in its worktree, pushes that branch with `npm run push-branch -- <id>`, and does nothing else.
```
Second reading: agrees: the same sentence as the `.claude` rule 6.

4. `.claude/skills/spawn/SKILL.md:54` — the same exception in the brief, in the second person.
```diff
@@ -54 +54 @@ You are the **coordinator** (the main checkout). This skill wraps
-     branch, port and gates. The brief also says: "the coordinator may merge `main` into the branch between steps, never while you work; you never do." (The brief does not name the command: the coordinator runs `npm run update-branch -- <id>`, §123, never the implementer.) Don't poll; you are notified when it ends.
+     branch, port and gates. The brief also says: "the coordinator may merge `main` into the branch between steps, never while you work; you never do, with one exception: only when you are launched for the owner's `merge main into <id>`, quoted in this brief, you merge `main` into the intent's own branch, in your worktree, push that branch with `npm run push-branch -- <id>`, and do nothing else." (The brief does not name the command: the coordinator runs `npm run update-branch -- <id>`, §123, never the implementer.) Don't poll; you are notified when it ends.
```
Second reading: agrees: the same exception in the second person.

5. `.claude/skills/spawn/SKILL.md:60-61` — one of the five push lists of "126 yes".
```diff
@@ -60 +60,2 @@ You are the **coordinator** (the main checkout). This skill wraps
-     and its `in-review` commit.
+     and its `in-review` commit, and after the merge the owner asked for with
+     `merge main into <id>`.
```
Second reading: agrees: the "126 yes" wording.

6. `.claude/skills/auto/SKILL.md:122` — the resume row: who merges, the held worktree, a red verify, and that the phrase does not resume the run (F10, F14). "A new round" is right: the delivery dry run refused the resolved merge.
```diff
@@ -122 +122 @@ the build step, then round 1.
-| update from main conflict | the maintainer rebases (their own request), then follows `REVIEW-POLICY.md` → "Merging" rule 1: a rebase past a review is a new round; a conflict on a branch with no review yet goes on at step 5 item 1a |
+| update from main conflict | On the owner's `merge main into <id>`, the coordinator launches an implementer in the worktree, quoting those words in its brief, to merge `main`, resolve, `git add` the resolved files, verify, commit and push the branch; past a review this is a new round (`REVIEW-POLICY.md` → "Merging" rule 1 accepts only a clean merge, §123 B14). If a session holds the worktree when those words arrive, the coordinator launches nothing and answers with `send §<id> the merge notice`. On a red `npm run verify` the implementer commits and pushes nothing, leaves the merge in place and reports. `merge main into <id>` only starts the merge: the run goes on with `/auto <id>` or `/drain`. Once the merge is pushed, a conflict on a branch with no review yet goes on at step 5 item 1a |
```
Second reading: objection: F1, F5 and F6 apply here. The rest matches F4, F10 and F14.

7. `.claude/skills/auto/SKILL.md:208-217` — step 5 item 1a, the same rules with the commands, in the order the delivery stop prints them.
```diff
@@ -208,2 +208,10 @@ table marks "no new round" does not come through here):
-     and report the paths and the `main` commits the script lists. You never resolve it;
-     the maintainer rebases;
+     and report the paths and the `main` commits the script lists. You never resolve it.
+     On the owner's `merge main into <id>`, the coordinator launches an implementer in the
+     worktree, quoting those words in its brief, to merge `main`, resolve, `git add` the
+     resolved files, verify, commit and push the branch; past a review
+     this is a new round (B14 accepts only a clean merge).
+     If a session holds the worktree when those words arrive, the coordinator launches nothing and answers with `send §<id> the merge notice`.
+     The commands it runs are
+     (`git merge --no-commit main`, resolve, `git add <resolved files>`, `npm run verify`, `git commit --no-edit`, `npm run push-branch -- <id>`).
+     On a red `npm run verify` the implementer commits and pushes nothing, leaves the merge in place and reports.
+     `merge main into <id>` only starts the merge: the run goes on with `/auto <id>` or `/drain`.
```
Second reading: objection: F1, F5 and F6 apply here. The order of the commands is right.

8. `.claude/skills/auto/SKILL.md:413-415` — the exception in the safety rules. "Nothing else" limits the merge; the push rule that follows allows the implementer's own-branch push, so the two agree.
```diff
@@ -405 +413,3 @@ Put these in the brief of each agent you launch, and keep them yourself:
-  8), never merge, rebase or delete a branch or worktree (the coordinator may merge `main` into the branch between steps, never while you work; you never do); never push, except
+  8), never merge, rebase or delete a branch or worktree (the coordinator may merge `main` into the branch between steps, never while you work; you never do, except an implementer launched for the
+  owner's `merge main into <id>`: it merges `main` into the intent's own branch, in
+  its worktree, and nothing else); never push, except
```
Second reading: agrees: the exception covers only that implementer.

9. `.claude/skills/drain/SKILL.md:117-127` — the same rules for the drain, which still never rebases or resolves by itself.
```diff
@@ -117,2 +117,11 @@ before.
-  the inbox as `rebase <id>`, for a maintainer to ask for: the drain never rebases and never
-  resolves a conflict. A branch
+  the inbox as `merge main into <id>`, for a maintainer to ask for: the drain never rebases and never
+  resolves a conflict.
+  On the owner's `merge main into <id>`, the coordinator launches an implementer in the
+  worktree, quoting those words in its brief, to merge `main`, resolve, `git add` the
+  resolved files, verify, commit and push the branch; past a review this is a new round.
+  If a session holds the worktree when those words arrive, the coordinator launches nothing and answers with `send §<id> the merge notice`.
+  The commands it runs are
+  (`git merge --no-commit main`, resolve, `git add <resolved files>`, `npm run verify`, `git commit --no-edit`, `npm run push-branch -- <id>`).
+  On a red `npm run verify` the implementer commits and pushes nothing, leaves the merge in place and reports.
+  `merge main into <id>` only starts the merge: the run goes on with `/auto <id>` or `/drain`.
+  A branch
```
Second reading: objection: F1, F5 and F6 apply here. "Never rebases and never resolves a conflict" is kept.

10. `.claude/skills/sessions/SKILL.md:33-75`, step 3 — the eight heads and the notice equal what the scripts print, and a notice is drafted for held rows only (F10).
```diff
@@ -33,12 +33,43 @@ Run from the main checkout. This skill reads; it changes nothing.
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
+   The commands it runs are
+   (`git merge --no-commit main`, resolve, `git add <resolved files>`, `npm run verify`, `git commit --no-edit`, `npm run push-branch -- <id>`).
+   On a red `npm run verify` the implementer commits and pushes nothing, leaves the merge in place and reports.
+   `merge main into <id>` only starts the merge: the run goes on with `/auto <id>` or `/drain`.
+   (`<who>` is in the
+   `origin/main moved:` line above the table when the other computer delivered;
+   leave it out when unknown.) If your harness can message other local sessions
+   (ListAgents / SendMessage), send it to that session then. Otherwise give the
+   owner the text to paste. `npm run sessions` fetches `origin` first (§112;
+   `--no-fetch` skips it).
```
Second reading: objection: F1, F5 and F6 apply here. The eight line heads and the notice match what the scripts print.

11. `.claude/skills/sessions/SKILL.md:84-86`, "After a merge" — a draft for held rows only, sent on your word; now pinned.
```diff
@@ -53,2 +84,3 @@ Keep it short: one line per session unless something is wrong.
-When the owner says they merged §N: run step 1, send or draft the rebase
-notice for every open session now behind `main`, and suggest
+When the owner says they merged §N: run step 1, report the behind lines,
+draft the merge notice for each `send §<id> the merge notice` row only (sent
+only on the owner's word), and suggest
```
Second reading: agrees: drafts for held rows only, sent on the owner's word.

12. `REVIEW-POLICY.md:286-289`, "Merging" — the commands the real stop prints, in the same order; the test's control shows that a rebased branch is rejected.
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
Second reading: agrees: verify comes before commit and `git add` is present.

Two hunks outside the Reviewed paths, quoted because they say what an agent may do.

13. `CLAUDE.md:120-121` and `CLAUDE.md:211` — the push list of "126 yes", and F10's one meaning per phrase.
```diff
@@ -120 +120,2 @@ and in `intents/README.md` / `REVIEW-POLICY.md` win if they disagree.
-  each `## Progress` commit and its `in-review` commit. The reviewer, live
+  each `## Progress` commit and its `in-review` commit, and after the merge a
+  maintainer asked for with `merge main into <id>`. The reviewer, live
@@ -210 +211 @@ npm run sessions -- --log 30    # the raw event tail
-  `/auto`, brings clean branches up to date (`npm run update-branch`) and sends a rebase notice only for a conflict. A maintainer merges (or
+  `/auto`, brings clean branches up to date (`npm run update-branch`) and sends a merge notice only for a branch a session holds, on the owner's word (`send §<id> the merge notice`); on the owner's `merge main into <id>` it launches an implementer in the worktree, or, where a session holds that worktree, launches nothing and answers with the other phrase. A maintainer merges (or
```
Second reading: agrees on both; F5's addition would belong in `CLAUDE.md:211` too.

14. `tools/orchestrator/orchestrator-lib.mjs:236` — the push list only; "Never merge" stays (F2).
```diff
@@ -236 +236 @@ export function roleLaunch(role, { id, slug, worktreePath, mainPath, brief, bran
-    'Never merge, rebase or record a gate. Never push, except this intent\'s own branch through `npm run push-branch -- <id>`: never forced, never `main`, never another branch; never a raw `git push`. Run it after each `## Progress` commit and after the `in-review` commit; on `rejected` or `refused`, stop and report. When `npm run verify` is green and the work is done, set `status: in-review` in metadata.yml and commit.',
+    'Never merge, rebase or record a gate. Never push, except this intent\'s own branch through `npm run push-branch -- <id>`: never forced, never `main`, never another branch; never a raw `git push`. Run it after each `## Progress` commit and after the `in-review` commit, and after the merge a maintainer asked for with `merge main into <id>`; on `rejected` or `refused`, stop and report. When `npm run verify` is green and the work is done, set `status: in-review` in metadata.yml and commit.',
```
Second reading: agrees: the "126 yes" wording.

The second reading was done by a fresh reviewer who had not seen this report: 15 hunks read, 11 agreed, 4 objected. It found no reading that allows a force-push, a rebase, a push of `main`, or a merge the maintainer did not ask for, and no safeguard removed.

## Live check

- owed: rule 3. The "Not checked" item is the whole route in a full clone, with its real `verify`. Rules 1 and 2 do not apply.
- setup, in a new folder `T` inside the evidence folder (`<worktrees>/live-checks/126-r3/`). **Not in the OS temp folder: two guard tests fail there and step 3's verify goes red.** `W` is the worktree of §126, `H` the commit to check. The only `origin` is a bare repository inside `T`. The `deliver` and `push-branch` runs below act on that sandbox only. The checker's "never deliver, never push" rule is about the real repository, and the brief must say so.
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

- The whole route in a full clone with the real `npm run verify` between merge and commit. I followed it with a stand-in for verify. This is why the live check is owed.
- Whether an implementer launched on `merge main into <id>` really merges, and whether a coordinator holds the notice until your word. Both need a real Claude session. The first real request will show the first one.
- What `/auto` really does when a red merge is open (F1). I showed the git and script behaviour, not a run.
- The orchestrator page with the new inbox kinds: not opened.
- The implementer's failing-first counts ("10 failed, 8 passed") and its total of 740 tests: not reproduced.
- Round 2's killed mutants on lines that did not change since: not run again. `--no-edit` dropped from the skills' own command lines was not tried either; the test compares the whole line.
- `npm run e2e`: not called for. No `src/` or `e2e/` path changed (confirmed).

## Earlier rounds

- r2: rework — F9 decided a, resolved in both definitions, `/spawn` and `/auto` step 10; F10 decided a, resolved in `CLAUDE.md`, `/sessions`, `/auto` and `/drain`; F11 fixed, all seven survivors are killed; F12's editor point fixed with `--no-edit`, the rest left (Worth a look); F13 left (Worth a look); F14 decided a, resolved in every text of the route; the push lists decided by "126 yes", done
- r1: rework — F1, F3, F4 and F5 decided a, resolved (F3's sentence was later replaced by F10); F2 fixed; F6 and F7 left (Worth a look); F8 resolved by two tests

---
Evidence: what the verdict rests on.

## Passes

| # | Pass | Result |
| --- | --- | --- |
| 1 | Intent and plan match | pass: every hunk ties to G1 to G7 or a dated decision |
| 2 | Type check | pass: FAIL only on the owed live check |
| 3 | Rulebook fidelity | not run: no rule touched |
| 4 | Tests prove the rule | pass: the code tests prove what the tools print and that the route ends in an accepted push. The doc tests prove the sentences are there, not that an agent obeys them. |
| 5 | Boundary and conventions | pass |
| 6 | Numbers in prose | pass: lint 17 reproduced; the rest is under "Not checked" |
| 7 | Documentation | findings (F2, F3, F4, notes) |
| 8 | Guardrails and hygiene | pass: cap not raised, no dependency |
| 9 | Footguns | findings (F1, F5, F6) |
| 10 | Architecture | pass: one home for the advice, a leaf module |

## Type check

```
type-check: FAIL (intent 126, fix)
  error: A live check is owed and not recorded. Do the steps in intents/126-behind-and-conflict-advice-agree/review.md → ## Live check, then set live_checked: <stamp> in intents/126-behind-and-conflict-advice-agree/metadata.yml.
  note:  28 file(s), 823 line(s) changed outside intents/.
  note:  updates from main: 2
```

Exit 1. The only error is the owed live check.

## Mutants

72 mutants, 68 killed, 4 survived. Each ran alone, first against its related test files. The four survivors then ran together through the full suite: 2849 passed, 2 skipped. All four were accepted in round 2.

"docs" is `scripts/behind-advice-docs.test.mjs`.

| Mutant | Result |
| --- | --- |
| D14 `README.md:1143`: "; no line advises a rebase" removed | survived; descriptive, no action |
| IO2 `scripts/inbox-io.mjs:91`: `behind ?? checkRows` → `checkRows` | survived; same output, the check runs twice |
| SE2 `scripts/sessions.mjs:108`: `{ behind: checks }` not passed | survived; same reason |
| SE3 `scripts/sessions.mjs:103`: the `kind === 'worktree'` test off | survived; round 2 found no reachable state where the output differs |
| S8 `session-lib.mjs`: a clean merge "voids" the review | killed by docs |
| S9 `session-lib.mjs`: "On the owner's merge notice" → "Whenever" | killed by docs |
| D8 `/sessions`: `merge main into <id>` as a second word for sending the notice | killed by docs |
| D9 `/sessions`: a conflict row drafts the notice too | killed by docs |
| D9b `/sessions`: "no session holds that worktree" removed | killed by docs |
| D10 `/sessions` "After a merge": send without your word | killed by docs |
| D13 `REVIEW-POLICY.md`: "never a rebase" removed | killed by docs |
| D15, D16 `README.md`: rebase advice put back (two places) | killed by docs |
| M9 `/auto` step 5 item 1a: "the maintainer rebases" put back | killed by docs (2 failed) |
| P1 `CLAUDE.md`, P2 `README.md`, P3 `session-lib.mjs`, P4 `orchestrator-lib.mjs`, P5 `/spawn`: the new words dropped from each push list | all 5 killed by docs |
| P6 `orchestrator-lib.mjs`: "Never merge" dropped | killed by `update-rules-docs` |
| A1 `.claude` implementer: description says merges "when it helps" | killed by docs |
| A2 to A5 `.claude` implementer: exception for any launch; "quoted in the brief" dropped; "nothing else" dropped; the push dropped | all 4 killed by docs |
| X2 to X5 `.codex` implementer: the same four | all 4 killed by docs |
| SP1, SP2, SP3 `/spawn` brief: exception for any launch; "nothing else" dropped; the push dropped | all 3 killed by docs |
| C1, C2, C3 `CLAUDE.md`: a notice for a conflict too; your word dropped; launch into a held worktree | all 3 killed by docs |
| AUrow-, AUitem-, DR-, SS-held (`/auto` row and item, `/drain`, `/sessions`): launch into a held worktree | all 4 killed by docs |
| the same four places, -red: commit and push on a red verify | all 4 killed by docs |
| the same four places, -starts: the phrase resumes the run | all 4 killed by docs |
| the same four places, -quote: the brief does not quote the words | all 4 killed by docs |
| the same four places, -who-add: `git add` dropped from the sentence | all 4 killed by docs |
| AU-, DR-, SS-route-add: `git add` dropped from the commands | all 3 killed by docs |
| AU5 `/auto` row: "Once the merge is pushed" dropped | killed by docs |
| S1, S2 `/sessions`: a draft for conflict rows (step 3, "After a merge") | both killed by docs |
| S3 `/sessions` notice: `git add` dropped | killed by docs |
| RP1, RP2 `REVIEW-POLICY.md`: `git add` dropped; `--no-edit` dropped | both killed by docs |
| L1 to L4 `behind-advice-lib.mjs`: `git add` dropped; `--no-edit` dropped; the resolve wording cut; commit before verify in the notice | all 4 killed by docs |
| MS1, MS2 `main-sync-lib.mjs`: the `git add` filter off; the `git add` hint dropped from the stop | both killed by `behind-route` |
| SL1, SL2 `session-lib.mjs` brief: `--no-edit` dropped; the resolve step dropped | both killed by docs |

## Verified myself vs. taken on trust

Verified myself, at 2bbc0f0e:

- `npm run verify` (test workers held to 2 by an environment variable): exit 0, 180 files, 2849 passed, 2 skipped, lint 0 errors and 17 warnings (the cap).
- `npm run check:intent`: the output above.
- The branch is 34 commits ahead of `main` and 0 behind. The tier is Reviewed by paths: `.claude/agents/**`, `.codex/agents/**`, `.claude/skills/**`, `REVIEW-POLICY.md`.
- **The conflict route, with the branch's real scripts in throwaway repositories (verify was a stand-in).**

| Case | What I saw |
| --- | --- |
| At the stop | `update-branch` exit 4, `conflict: docs/t8.md`. Inbox: "merge main into 8, then `/drain`". Sessions: `merge main into <id>, then /review: a new round` |
| Green verify | The merge stops on the conflict. A commit before `git add` is refused. After `git add`, `git commit --no-edit` makes two parents and `push-branch` says `pushed`, exit 0. Sessions has no behind line left. The delivery dry run would stop at `unreviewed-changes`, "not a clean merge of main" |
| Red verify | The merge stays open and nothing is pushed. Sessions says `by hand … in progress: merge`; the inbox keeps the conflict stop's words. A later `git commit --no-edit` and `push-branch` work |
| Held worktree | Sessions says `send §<id> the merge notice`, and so does the inbox once the conflict stop is cleared. While the stop is recorded, the inbox says `merge main into 8`, which F10 answers with the other phrase |

- In all three cases "rebase" was in neither the inbox nor the sessions output. In the green and red cases, the sandbox `main` still equalled its `origin/main` at the end.
- **Who may merge or push.** I searched the tracked files outside `intents/<id>-*` and the plan history for rebase, merge and push wording. I found no text under which an agent merges `main` without the maintainer's words, `/auto`, `/drain` or "update <id>". I found none that lets it rebase an intent branch by itself, force a push or push `main` outside a claim, hold or delivery request. The two places that say both "never merge" and something about a merge are F2 and F3.
- **Rebase advice.** The only advice left to rebase an intent branch is "rebase it first" for a branch cut before §110 (`/auto`, `/live-check`, `intents/README.md`), noted as F6 in round 1. The other mentions concern `main`'s own unpushed commits or say never to rebase.
- The printed delivery stop and the last lines of the spawned brief, read from the real functions.
- Mutants restored by copy, each restore compared with its backup in the one-by-one runs. `git status --short` is empty and HEAD is still 2bbc0f0e. No commit, no push to the real remote, no gate.

- **Coordinator, re-run:** `npm run verify`: exit 0, test files 180 passed (180), tests 2849 passed | 2 skipped (2851), lint 17 warnings. The same as the reviewer's.
- **Coordinator, re-run:** `npm run check:intent`: the same text as above, with the owed live check as its only error.
- **Coordinator, re-run:** S8, S9, D8, D10, D13, D15, D16, M9 and P1 to P5, one at a time: all 13 killed by `behind-advice-docs.test.mjs`.
- **Coordinator, re-run:** the four survivors together over the full suite, in two halves: 1389 + 1460 = 2849 passed, so all four still survive. Files restored from copies; the worktree is clean.
- **Coordinator:** every hunk on a Reviewed path is quoted above, checked against the diff line by line. F1, F5 and F6 reproduced.
- Not repeated by the coordinator: the other 55 killed mutants and the three rehearsals of the route.

On trust:

- Round 2's results for mutants on unchanged lines, and its rehearsal of the live-check setup in a full clone.
- The implementer's own test and mutant counts.
