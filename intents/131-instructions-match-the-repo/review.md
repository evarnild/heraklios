<!-- generated-by: heraklios/review@0.4.1 -->
# §131 review, round 3 — The agent instructions match the repo and each other

**What changed.** `main` (with §126) was merged into the branch, on your "merge main into 131", and one conflicting sentence was resolved. The rest of the intent is word for word what round 2 reviewed.

**Verdict.** escalate — no finding needs rework; Reviewed tier: read `## Read before approving`, then approve.

**You.** Read `## Read before approving` before you deliver; only its first passage is new since round 2. Nothing to answer, and no live check.

verdict: escalate
tier: reviewed
reviewed-commit: 4471f59c
round: 3
sampled: yes
run: auto
live-check: not-needed
diff-read: not-needed

The tier comes from input 1, the paths: the merge resolution edits `.claude/agents/heraklios-implementer.md`.

## Findings

Round 1's F6 and F7 stay as they were, no change needed.

**F1 · LOW** Worth a look (no change needed here): two sentences on `main` say "never merges" without §126's exception, `CLAUDE.md:216-219` about a spawned session and the orchestrator's implementer brief (`orchestrator-lib.mjs:236`). Both came with §126 and are not among §131's points. A session might hesitate at your merge notice; nothing is loosened. A small follow-up could say "never merges into `main`".

## The change

- `.claude/agents/heraklios-implementer.md:3` — the description keeps §131's push sentence and §126's merge limit.
- `scripts/behind-advice-docs.test.mjs:139` — expects that sentence instead of §126's older one.
- Everything else in the merge is `main` as delivered, merged by git.

### `.claude/agents/heraklios-implementer.md`

```diff
@@ -3 +3 @@
-description: Implements one feature from an approved heraklios intent in an isolated git worktree — branches from main, writes engine tests, keeps tsc/vitest clean, updates the README, and commits early and often. Never pushes or touches main, and merges only as rule 6 allows.
+description: Implements one feature from an approved heraklios intent in an isolated git worktree — branches from main, writes engine tests, keeps tsc/vitest clean, updates the README, and commits early and often. Pushes only the intent's own branch, through `npm run push-branch`; never touches main, and merges only as rule 6 allows.
```
New in round 3: the merge keeps both rules, the one push (§131) and "merges only as rule 6 allows" (§126). Neither older wording would be true now. Two tests hold it. Second reading: agrees; it loses no limit of either side.

```diff
@@ -28,3 +28,3 @@
-5. Update `README.md`: move the implemented item out of "Known
-   simplifications" and document the new behavior in place, per the README's
-   existing style for finished features.
+5. Document new or changed behavior in `README.md`, in its existing style. If
+   the work implements an item listed under "Known simplifications", move that
+   bullet out and document the new behavior in place.
```
A bullet moves out of "Known simplifications" only when the work implements a listed item. Second reading: agrees.

### `.claude/agents/heraklios-reviewer.md`

```diff
@@ -24,3 +24,3 @@
-- **Only if the branch is checked out in a different worktree** do you need
-  `git checkout --detach feat/<slug>` — a plain `git checkout feat/<slug>`
-  fails while another worktree holds it.
+- **If the branch is checked out in a different worktree**, review it there: run
+  your commands in that worktree and check out nothing. Never detach the main
+  checkout; another session may be working in it.
```
Review the branch where it is checked out; never detach the main checkout. Second reading: objection, round 1's F6; no change asked.

```diff
@@ -85,2 +85 @@
-`tsc` that exits 0 without type-checking anything. This has produced a bogus
-"clean" on this project more than once (`docs/runbook.md` §4). Always use the project's
+`tsc` that exits 0 without type-checking anything (`docs/runbook.md` §4). Always use the project's
```
Drops an incident; the rule and its reason stay. Second reading: agrees.

```diff
@@ -98 +97 @@
-1. **The diff against the rulebook.** `git diff main...feat/<slug>`, checked
+1. **The diff against the rulebook.** `git diff main...<branch>`, checked
```
Branch prefixes vary by type. Second reading: agrees.

```diff
@@ -106,2 +105,2 @@
-   value thing you do, and this project's repeated failure mode
-   (plan-history.md §6.6, §6.9, §15.6). **Enumerate mutations from `git diff` — one per
+   value thing you do: tests that pass whatever the code does are a repeated
+   failure mode here. **Enumerate mutations from `git diff` — one per
```
Tests that pass whatever the code does stay the reason; the citations go. Second reading: agrees.

```diff
@@ -109,3 +108,2 @@
-   does.** §15.6 shipped a self-review that mutation-tested the feature
-   thoroughly and missed two surviving mutants on lines the same diff had
-   changed. For each: revert it with `npm run mutant` (above), which runs the
+   does.** A list written from memory misses lines the same diff changed.
+   For each: revert it with `npm run mutant` (above), which runs the
```
Drops an incident; "one mutation per changed line" and its reason stay. Second reading: agrees.

```diff
@@ -116,2 +114,2 @@
-   test comments should be ones you can reproduce. Stale measurements have
-   been a finding twice.
+   test comments should be ones you can reproduce. A stale measurement is
+   a finding.
```
"A finding twice" becomes the rule itself. Second reading: agrees.

### `.claude/skills/auto/SKILL.md`

```diff
@@ -55 +55 @@
-  runs (`CLAUDE.md`, "about five"; B11 said three, now five). If a sixth would open, stop (B11).
+  runs (`CLAUDE.md`, "about five"). If a sixth would open, stop (B11).
```
Drops a remark about an older limit; five and the stop stay. Second reading: agrees.

```diff
@@ -118 +118 @@
-(spec B13, amended). The reason text is the one the stop wrote (step 9); an
+(spec B13). The reason text is the one the stop wrote (step 9); an
```
The spec's B13 holds its own amendment. Second reading: agrees.

```diff
@@ -212 +212 @@
-rules (step 9). Wait for it; you are notified when it ends. Do not poll.
+rules (step 10). Wait for it; you are notified when it ends. Do not poll.
```
The safety rules are step 10. Second reading: agrees.

### `.claude/skills/deliver/SKILL.md`

```diff
@@ -19 +19,3 @@
-§47: the queue is generated, so the bookkeeping commit holds `metadata.yml` only).
+§47: the queue is generated). The bookkeeping commit holds `metadata.yml` and,
+when delivery changes them, the lint cap, the size baseline and the `sampled:`
+line (§113 B8, B9).
```
Names everything that can join the bookkeeping commit. Second reading: agrees.

### `.claude/skills/drain/SKILL.md`

```diff
@@ -52,2 +52 @@
-computer, on the explicit request of the maintainer taking it over). An unheld intent, or one held by `me`, moves as
-before.
+computer, on the explicit request of the maintainer taking it over). An unheld intent, or one held by `me`, moves.
```
Drops "as before". Second reading: agrees.

### `AGENTS.md`

```diff
@@ -13,2 +13,3 @@
-  `.claude/skills/*/SKILL.md` (`intent`, `review`, `grid`) are plain markdown
-  and apply to Codex sessions too.
+  `.claude/skills/*/SKILL.md` are plain markdown and apply to Codex sessions
+  too, each within the limits it and `CLAUDE.md` state (some are for the
+  coordinator only).
```
Changed in round 2 (F5): `/review` and `/sessions` do not fully state their own limits, `CLAUDE.md` does. Second reading: agrees; it tried the sentence on all 12 skills.

```diff
@@ -31,4 +32,14 @@
-- Merge into `main`, push, delete a branch or remove a worktree only when the
-  owner explicitly asks for that action in the current conversation, and only
-  after the preconditions in `REVIEW-POLICY.md` → "Merging". Never record
-  `live_checked:` in an intent's `metadata.yml`; that gate is the owner's.
+- The rules for merges, pushes, branches, worktrees and gates are `CLAUDE.md` →
+  "How work flows", for Codex as for Claude. Merge into `main`, push, delete a
+  branch or remove a worktree only when a maintainer explicitly asks for that
+  action in the current conversation, and only after the preconditions in
+  `REVIEW-POLICY.md` → "Merging". Two pushes need no separate request:
+  - the intent's own branch through `npm run push-branch -- <id>`, by the
+    callers `CLAUDE.md` names: never forced, never `main`, never another
+    branch, never a raw `git push`;
+  - the `/intent` claim: asking for `/intent` is the request to commit the new
+    intent's folder on `main` and push `main` once, without force, under
+    `npm run claim`'s checks.
+- A gate in an intent's `metadata.yml`, `live_checked:` included, is recorded
+  only on a maintainer's request in the current conversation, never by a
+  subagent.
```
Merges, pushes and gates follow `CLAUDE.md`, with the four push limits and the claim. Second reading: agrees.

The second reading of the new passage was done by a fresh reviewer who had not seen the reports; it also read the changed test line, and agrees with both. The other answers are from rounds 1 and 2, on the same text.

## Live check

- not needed: the resolution is one line of text and one test line. The code that came with §126 had its own live check.

## Not checked

- Whether an agent obeys the sentences, and whether Codex reads them as meant.
- Conflicts with the open branches of §116 and §129.

## Earlier rounds

- r2: escalate — no finding needed rework
- r1: rework — F1 to F5 fixed; F6 and F7 needed no change

---

Evidence: what the verdict rests on.

## Passes

| # | Pass | Result |
| --- | --- | --- |
| 1 | Intent match | pass; you asked for the merge, and only its resolution was added |
| 2 | Type check | pass |
| 3 | Rulebook fidelity | pass; no rule code |
| 4 | Tests prove the rule | pass; two tests hold the merged line |
| 5 | Boundary and conventions | pass |
| 6 | Numbers in prose | pass |
| 7 | Documentation | pass; F1 is about text already on `main` |
| 8 | Guardrails | pass; cap 17 unchanged, no new dependency |
| 9 | Footguns | pass; none apply |
| 10 | Architecture | pass |

## Type check

```
type-check: PASS (intent 131, fix)
  note:  13 file(s), 248 line(s) changed outside intents/.
```

## Mutants

40 text mutants in a throwaway copy, against the eight doc-test files, not with `npm run mutant`.

| Mutant | Result |
| --- | --- |
| M6c, M11, M14, M24 and N1 to N5 | survived, accepted in earlier rounds |
| D1 the description loses "merges only as rule 6 allows"; D2 loses "never touches main"; D3 §131's wording back; D4 `main`'s wording back | killed by `the implementer definitions and the /spawn brief carry the one exception, no wider (F9)` |
| D5 "through `npm run push-branch`" dropped | killed by the same test and by point 6's |
| M16 the description loses its merge and `main` limits | killed; survived in rounds 1 and 2 |
| Round 2's other killed ones | killed again |

## Verified myself vs. taken on trust

- Reviewer, ran: the merge again in a scratch clone (the only differences are the two above), `check:intent`, `tsc`, `eslint` on the changed code files, 15 single test files, and the 40 mutants.
- **Coordinator, re-run** — `npm run verify` at 353d5c77, which adds only `metadata.yml` to the reviewed commit: exit 0, 188 files, 3034 tests passed, 2 skipped, 17 warnings. The implementer's own green run was before the merge was committed, so the record did not count it.
- **Coordinator, re-run** — a first run at the same commit was red: `fetches by default` in `deliver-sync.test.mjs` hit its 60 s limit while other test runs were going on beside it (3033 passed, 1 failed). Its group passed alone in 28 s, and the run above is a complete new one.
- **Coordinator, re-run** — `npm run check:intent`: PASS, the text above.
- **Coordinator, re-run** — M6, M20, M21 and M22 were re-run in round 2; the lines they change are the same.

## KonMari check

`konmari.md` (2b00e3de): outcome: nothing to tidy. The step was not run again: since that record the branch has no commit of its own outside `intents/`, only the merge of `main`.

- **Coordinator, re-run:** `git log --no-merges --first-parent 2b00e3de..HEAD` outside `intents/` is empty.
- The merge itself is covered by this round and by the `npm run verify` above.
