<!-- generated-by: heraklios/review@0.4.0 -->
# Round 1 (history) — The behind and conflict advice agrees everywhere, and never asks for a rebase a push cannot follow

**What changed.** One small module now decides what to do with a branch that is behind `main`; the sessions view, the inbox, the delivery stop, the spawned brief and the skills all use its words, and none of them asks for a rebase any more.

**Verdict.** rework — 5 findings need rework, 4 of them your decision.

**You.** Answer F1, F3, F4 and F5 below, then `/auto 126` (for example "126 all recommended /auto 126").

- verdict: rework
- tier: reviewed
- reviewed-commit: 390b105e
- round: 1
- sampled: no
- run: auto
- live-check: owed
- diff-read: not-needed

## Findings

**F1 · MEDIUM** `scripts/behind-advice-lib.mjs:15-20`, `scripts/inbox-lib.mjs:132,151`, `.claude/skills/sessions/SKILL.md` step 3 — the branches `update-branch` skips still get two different answers. For origin ahead, diverged, a merge in progress or a prior merge, `npm run sessions` prints `Behind main (update <id>)` while the inbox, in the same output, says `update §<id> by hand: <reason>`. The skill then says an `update <id>` row "is brought up to date by a merge", which is false for these and for a dirty worktree. A session-held worktree with uncommitted edits also lands on `update <id>`, because `dirty` is tested before `session` (`scripts/update-branch-lib.mjs:44-46`). Found by the reviewer (as a note) and by the second reading (as an objection to hunk 4).
Needs decision:
a) give `behindAdvice` a by-hand row, with its own line head and the inbox's words, so both surfaces read it from one place; the skill describes that row and says a dirty worktree is skipped until it is clean · b) keep the code, and correct only the skill's sentence (update-branch merges it, or names why it cannot)
Recommend a: the intent's Outcome is that every surface names the same next action, and G1 chose one home for the words; b documents the disagreement instead of removing it. It adds a row to the plan's table, so it is yours to say. → taken: a

**F2 · MEDIUM** `scripts/behind-advice-docs.test.mjs:23-28` — `/auto` step 5 item 1a is not pinned. Putting "the maintainer rebases" back at `.claude/skills/auto/SKILL.md:209` (M9) leaves the whole suite green, because the resume-table row alone satisfies the test. The plan's mutation check says that putting `rebase` back in any text fails a test.
Needs rework: in T4, assert the step 5 item 1a sentence itself as well as the resume row, and forbid the un-backticked rebase wording (`maintainer rebases`, `rebase notice`, `rebase <id>`) in every file of that loop. Must kill M9.

**F3 · LOW** `CLAUDE.md:210` — it says a merge notice is sent "only for a conflict". The approved G6 and the `/sessions` skill also send one for a branch a session holds. The plan's subtask 3 dictated the sentence, so the plan contradicts itself. Second reading's objection to hunk 6.
Needs decision:
a) "sends a merge notice only for a conflict or a branch a session holds, on the owner's word" · b) keep it
Recommend a: it is what G6 decided and what the skill does. → taken: a

**F4 · LOW** `.claude/skills/auto/SKILL.md:122,209` — after an `update from main conflict` stop nobody is named to do the merge. The usual case has no session in the worktree, an implementer launched by `/auto` is told never to merge, and the coordinator "never resolves it". So `merge main into <id>` typed to the coordinator has no defined effect. Second reading, extra objection A.
Needs decision:
a) on the owner's `merge main into <id>`, the coordinator launches an implementer in the worktree to merge `main`, resolve, verify and push the branch, and the result is reviewed (a new round past a review) · b) the owner, or a session they open in the worktree on the merge notice, does it; the skill says so
Recommend a: it is what has been done on that request so far (§111, §113, §116, §123), and the request already is the owner's word. → taken: a

**F5 · LOW** `scripts/behind-advice-lib.mjs:6,10`, `REVIEW-POLICY.md` → "Merging" — the delivery stop and the policy say commit, then verify; the merge notice and the spawned brief say verify, then commit. Both end in the same pushed merge. Second reading.
Needs decision:
a) verify, then commit, everywhere, as `update-branch` does · b) commit, then verify, everywhere · c) leave both
Recommend a: a red verify is then found before the merge is committed. A clean `git merge main` commits by itself, so the texts should say `git merge --no-commit main`, or that the commit step applies to a conflict only. → taken: a

**F6 · LOW** `.claude/skills/auto/SKILL.md:84-85`, `.claude/skills/live-check/SKILL.md:34-35`, `intents/README.md:209` — "rebase it first" survives for a branch cut before §110. No open branch on `origin` is that old, so it is dead in practice.
Worth a look.

**F7 · LOW** `scripts/session-lib.mjs:323` — a worktree whose intent is on neither `main` nor `origin` now gets no behind line. The inbox is silent for it too, so the surfaces agree. It needs a spawn whose push did not reach `origin`.
Worth a look.

**F8 · LOW** `scripts/session-lib.mjs:372` — the brief says a clean hand merge keeps a committed review. True (the reviewer tried it in a throwaway repo, and `cleanUpdateMerge` reads no commit message), but no test covers a hand merge.
Worth a look.

## The change

- `scripts/behind-advice-lib.mjs` (new) — a first-match table from `update-branch --check`'s answer to one next action (update, merge `main`, send the merge notice, or nothing), with the words, line heads, conflict commands and notice (plan G1, subtask 1).
- `scripts/session-lib.mjs`, `scripts/sessions.mjs` — the behind lines are grouped by that action; the spawned brief says `git merge main`, never a rebase (subtasks 1, 2).
- `scripts/inbox-lib.mjs`, `scripts/inbox-io.mjs` — inbox words come from the same table; kinds `merge-main` and `merge-notice` replace `rebase` (G3, G6).
- `scripts/main-sync-lib.mjs` — the delivery stop on a conflict lists the merge commands (G4).
- `scripts/stops-lib.mjs` — comment only.
- `.claude/skills/{auto,drain,sessions}/SKILL.md`, `CLAUDE.md`, `REVIEW-POLICY.md`, `README.md` — the same words (subtask 3).
- Tests: `behind-advice`, `behind-advice-lib`, `behind-advice-docs`, `behind-route` (a real-git route with a rebase control that is rejected); pins updated in the existing suites (T1-T5).

## Read before approving

1. `.claude/skills/auto/SKILL.md`, the resume row. A resolved conflict fails §123 B14 (`cleanUpdateMerge` needs a clean merge-tree), so "a new round" is right. Second reading: agrees.
```diff
@@ -122 +122 @@
-| update from main conflict | the maintainer rebases (their own request), then follows `REVIEW-POLICY.md` → "Merging" rule 1: a rebase past a review is a new round; a conflict on a branch with no review yet goes on at step 5 item 1a |
+| update from main conflict | the maintainer asks for `merge main into <id>` (their own request); past a review, the resolved merge is a new round (`REVIEW-POLICY.md` → "Merging" rule 1 accepts only a clean merge, §123 B14); a conflict on a branch with no review yet goes on at step 5 item 1a |
```

2. `.claude/skills/auto/SKILL.md`, step 5 item 1a. The same rule; unpinned (F2). Second reading: agrees; names no one to do the merge (F4).
```diff
@@ -209 +209,2 @@
-     the maintainer rebases;
+     the maintainer asks for `merge main into <id>`; past a review, the resolved merge is a
+     new round (B14 accepts only a clean merge);
```

3. `.claude/skills/drain/SKILL.md`. Matches the inbox's words; the drain still never rebases. Second reading: agrees.
```diff
@@ -117 +117 @@
-  the inbox as `rebase <id>`, for a maintainer to ask for: the drain never rebases and never
+  the inbox as `merge main into <id>`, for a maintainer to ask for: the drain never rebases and never
```

4. `.claude/skills/sessions/SKILL.md`, step 3. The six heads equal `LINE_HEADS` and the notice equals `NOTICE` (T4). Second reading: objects to "Send nothing for an `update <id>` row: it is brought up to date by a merge", false for skipped branches (F1).
```diff
@@ -33,12 +33,26 @@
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
+
+   Send nothing for an `update <id>` row: it is brought up to date by a merge
+   (`npm run update-branch -- <id>`), at a run's next update point or on the
+   owner's "update <id>". For a `merge main into <id>` or a
+   `send §<id> the merge notice` row only, draft the merge notice:
+
+   > main moved (§<merged id> delivered by <who>). Merge `main` into `<branch>`
+   > (`git merge main`, never a rebase), resolve any conflict, `npm run verify`,
+   > commit, then `npm run push-branch -- <id>`.
+
+   Send it only on the owner's word (`send §<id> the merge notice`, or
+   `merge main into <id>`), never by yourself. (`<who>` is in the
+   `origin/main moved:` line above the table when the other computer delivered;
+   leave it out when unknown.) If your harness can message other local sessions
+   (ListAgents / SendMessage), send it to that session then. Otherwise give the
+   owner the text to paste. `npm run sessions` fetches `origin` first (§112;
+   `--no-fetch` skips it).
```

5. `.claude/skills/sessions/SKILL.md`, "After a merge". Drafts only for the merge rows, sent on the owner's word (G7). Second reading: agrees.
```diff
@@ -53,2 +67,3 @@
-When the owner says they merged §N: run step 1, send or draft the rebase
-notice for every open session now behind `main`, and suggest
+When the owner says they merged §N: run step 1, report the behind lines,
+draft the merge notice for each `merge main into <id>` or
+`send §<id> the merge notice` row (sent only on the owner's word), and suggest
```

6. `CLAUDE.md`. The plan's own sentence. Second reading: objects, it leaves out the session-held case (F3).
```diff
@@ -210 +210 @@
-  `/auto`, brings clean branches up to date (`npm run update-branch`) and sends a rebase notice only for a conflict. A maintainer merges (or
+  `/auto`, brings clean branches up to date (`npm run update-branch`) and sends a merge notice (`merge main into <id>`) only for a conflict, on the owner's word. A maintainer merges (or
```

7. `REVIEW-POLICY.md` → "Merging". The commands are the ones the stop prints; a rebased branch is indeed rejected by `push-branch` (T5's control). Second reading: agrees; the order differs from the notice (F5).
```diff
@@ -286,3 +286,3 @@
-  commands to run in the worktree (`git fetch origin && git rebase
-  origin/main`, resolve, `npm run verify`, then `/review <branch>`: a new
-  round). The one conflict deliver settles itself is the shared counts:
+  commands to run in the worktree (`git merge main`, resolve, `git commit`,
+  `npm run verify`, `npm run push-branch -- <id>`, then `/review <branch>`: a new
+  round; never a rebase, which `push-branch` cannot follow). The one conflict deliver settles itself is the shared counts:
```

## Live check

- owed: rule 3 (what the real commands print and whether the route pushes). Not run yet: it follows an approving round.
- steps, in a disposable clone of the branch with a bare origin beside it and the real push URL disabled; every intent pushed with `npm run push-branch`; intent B has a committed attest review:
  1. [agent] `npm run sessions -- --no-fetch` and `npm run inbox` — you should see: `update A` and `merge main into B` in both, the reviewed-conflict line for B, and no `rebase` advice.
  2. [agent] `npm run deliver -- B` — you should see: a stop at `merge` listing the merge commands; `main` and `origin` unchanged.
  3. [agent] follow those commands in B's worktree — you should see: `push-branch` prints `pushed`, exit 0.
  4. [agent] `npm run deliver -- B --dry-run` — you should see: a stop naming a merge that is not a clean merge of `main`.
  5. [agent] `npm run spawn -- C` — you should see: C's `CLAUDE.local.md` says `git merge main`, never a rebase.
  6. [agent, owner judges] read the `/sessions` skill against step 1's output — you should see: a notice is drafted, and held until your word.

## Not checked

- Whether a live coordinator session really holds the merge notice until the owner's word (skill text, pinned only by a doc test).
- The orchestrator page's inbox panel with the kinds `merge-main` and `merge-notice`: no code there matches the old `rebase` kind, but the page was not opened.
- The implementer's failing-first count ("10 failed, 4 passed"): not reproduced.
- `npm run e2e`: not called for (no `src/scenes`, `src/ui`, `src/main.ts` or `e2e` path).

---
Evidence: what the verdict rests on.

## Passes

| # | Pass | Result |
| --- | --- | --- |
| 1 | Intent and plan match | findings (F1, F3, F4) |
| 2 | Type check | pass |
| 3 | Rulebook fidelity | not run: no rule touched |
| 4 | Tests prove the rule | findings (F2; F8 a note) |
| 5 | Boundary and conventions | pass |
| 6 | Numbers in prose | pass |
| 7 | Documentation | findings (F3, F5; F6 a note) |
| 8 | Guardrails and hygiene | pass |
| 9 | Footguns | pass |
| 10 | Architecture | pass (the by-hand words' second home is F1) |

## Type check

```
type-check: PASS (intent 126, fix)
  note:  23 file(s), 573 line(s) changed outside intents/.
  note:  updates from main: 1
```

## Mutants

| Mutant | Result |
| --- | --- |
| M9 `.claude/skills/auto/SKILL.md:209`: "the maintainer rebases" put back | survived (F2) |
| M1 swap the conflict and catch-all rows of the table | killed (13 tests) |
| M2 `git merge main` → `git rebase main` in the conflict commands | killed (6) |
| M3 the brief says rebase | killed (3) |
| M4 drop the "new round" clause for a reviewed conflict | killed (5) |
| M5 `behindLines` keeps rows with no check | killed (2) |
| M6 `sessions.mjs` passes no check | killed (2) |
| M7 the inbox's notice branch disabled | killed (1) |
| M8 no id filled in the stop's commands | killed (5) |

## Verified myself vs. taken on trust

- **Coordinator, re-run** — `npm run verify` at 390b105e: exit 0, 180 files, 2824 passed, 2 skipped, lint 17 warnings (the cap). Same numbers as the reviewer.
- **Coordinator, re-run** — `npm run check:intent`: PASS (above).
- **Coordinator, re-run** — M9: survived, 180 files, 2824 passed. Same result as the reviewer; restored by copy, worktree clean.
- **Coordinator** — the code behind F1, F3 and F4 read again: the skip order in `UPDATE_REASONS`, `behindAdvice`'s table, the inbox's `BY_HAND_SKIPS`, `/auto` step 10.
- Reviewer: the whole diff against the plan; mutants M1-M8; a hand merge in a throwaway repo; no open branch on `origin` older than §110.
- On trust: M1-M8's results (the reviewer's runs), the implementer's per-file test counts.
