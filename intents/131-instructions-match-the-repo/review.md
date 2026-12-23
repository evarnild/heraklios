<!-- generated-by: heraklios/review@0.4.1 -->
# §131 review, round 2 — The agent instructions match the repo and each other

**What changed.** Round 1's five fixes: the last two copies of the old text are corrected, `AGENTS.md` points Codex to `CLAUDE.md` for a skill's limits, and the tests hold the push and claim limits.

**Verdict.** escalate — no finding needs rework; Reviewed tier: read `## Read before approving`, then approve.

**You.** Read `## Read before approving` before you deliver. Nothing to answer, and no live check. The tidy-up step found nothing to change.

verdict: escalate
tier: reviewed
reviewed-commit: 1db90246
round: 2
sampled: yes
run: auto
live-check: not-needed
diff-read: not-needed

The tier comes from input 1, the paths: files under `.claude/agents/**` and `.claude/skills/**`. This round's changes touch none of them.

## Findings

Round 1's F1 to F5 are closed. F6 and F7 stay as they were: worth a look, no change needed.

**F1 · LOW** Worth a look (no change needed): three slips in round 1's report, which change nothing in it.
- "Two code comments" is three, all in `agent.ts`.
- "No other test reads these texts" is too wide: `stops-lib.test.mjs` reads `/auto`'s skill. It passes.
- The search for repeats left out `docs/research/`, `plan-history.md` and the other intents' folders.

## The change

Since round 1, outside `intents/`:
- `src/engine/agent.ts` — "two interfaces" is "three", in a comment.
- `scripts/deliver-lib.mjs` — the step is printed as `bookkeeping commit`, without `(metadata.yml)`. The branch's only change to running code.
- `AGENTS.md` — a skill's limits are those it and `CLAUDE.md` state.
- `scripts/instruction-refs-docs.test.mjs` — one new test and four new assertions.

The rest of the branch is as in round 1 (`review-history.md`).

## Read before approving

The 13 changed places on Reviewed paths, and the two in `AGENTS.md`, which carry push and gate rules.

### `.claude/agents/heraklios-implementer.md`

```diff
@@ -3 +3 @@
-description: Implements one feature from an approved heraklios intent in an isolated git worktree — branches from main, writes engine tests, keeps tsc/vitest clean, updates the README, and commits early and often. Never pushes, merges, or touches main.
+description: Implements one feature from an approved heraklios intent in an isolated git worktree — branches from main, writes engine tests, keeps tsc/vitest clean, updates the README, and commits early and often. Pushes only the intent's own branch, through `npm run push-branch`; never merges or touches main.
```
The description names the one push the agent makes; it matches its rule 6. Second reading: agrees.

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
@@ -116 +116 @@
-(spec B13, amended). The reason text is the one the stop wrote (step 9); an
+(spec B13). The reason text is the one the stop wrote (step 9); an
```
The spec's B13 holds its own amendment. Second reading: agrees.

```diff
@@ -208 +208 @@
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

Both second readings were done by fresh reviewers who had not seen the reports. This round's one also read the hunks in `agent.ts` and `deliver-lib.mjs`, and agrees with all three.

## Live check

- not needed: no path on the policy's list, `agent.ts` runs the same code, and a test holds the one changed printed line.

## Not checked

- Whether an agent obeys the new sentences; a doc test cannot show that.
- Whether Codex reads `AGENTS.md` and the skills as meant. No Codex session was run.
- Conflicts with the open branches of §116, §126 and §129, which change some of the same files.

## Earlier rounds

- r1: rework — F1 to F5 fixed; F6 and F7 needed no change

---

Evidence: what the verdict rests on.

## Passes

| # | Pass | Result |
| --- | --- | --- |
| 1 | Intent match | pass; the printed step is outside the plan's file list, but inside outcome 1 |
| 2 | Type check | pass |
| 3 | Rulebook fidelity | pass; no rule code |
| 4 | Tests prove the rule | pass; every line of the rework has a test that fails without it |
| 5 | Boundary and conventions | pass; comments only in `src/engine` |
| 6 | Numbers in prose | pass |
| 7 | Documentation | pass |
| 8 | Guardrails | pass; 17 warnings, cap 17, no new dependency |
| 9 | Footguns | pass; none apply |
| 10 | Architecture | pass |

## Type check

```
type-check: PASS (intent 131, fix)
  note:  12 file(s), 246 line(s) changed outside intents/.
```

## Mutants

Text mutants, run in a throwaway copy against the seven doc-test files, not with `npm run mutant`.

| Mutant | Result |
| --- | --- |
| M6c "the three interfaces" becomes "both interfaces", `agent.ts` | survived, accepted: a new wording, not the old claim |
| M11, M14, M16, M24 and N1 to N5 | survived, accepted in round 1 |
| M6 "two separate interfaces" back in `CLAUDE.md`; M6b "two interfaces" back in `agent.ts` | killed by `neither file defers computer players to later` |
| M20 callers dropped; M21 "once, without force" dropped; M23 the claim reduced | killed by `names the one push with its four limits` |
| M22 the skills' limit dropped; M22b "and `CLAUDE.md`" dropped; M22c the coordinator remark dropped | killed by `names no short list of skills` |
| M25 the old step label back | killed by `the step npm run deliver prints does not say it holds metadata.yml` |
| Round 1's other killed ones | killed again |

## Verified myself vs. taken on trust

- Reviewer, ran: `check:intent`, `tsc`, `eslint` on the changed code files, 16 single test files (all that import or run `deliver`, the orchestrator's and the doc tests), and 34 text mutants. One `deliver-sync` test was marked failed in a run that the reviewer's own time limit cut off; it passed alone and in a complete run.
- **Coordinator, re-run** — `npm run verify` at 1db90246: exit 0, 184 files, 2971 tests passed, 2 skipped, 17 warnings. The reviewer had not run it.
- **Coordinator, re-run** — `npm run check:intent`: PASS, the text above.
- **Coordinator, re-run** — M6, M20, M21 and M22, which the rework says it kills: all killed, by the tests named above.
- On trust: the implementer's failing-first quotes.

## KonMari check

`konmari.md`: outcome: nothing to tidy. The step made no commit except its record (2b00e3de).

- **Coordinator, re-run:** `git diff 84eeb155..2b00e3de` holds only `konmari.md`, so the code is the code of the `npm run verify` above (2971 passed, 17 warnings). That run was not repeated.
- **Coordinator, re-run:** `npm run check:intent`: PASS.
- No killed mutant to re-apply and no commit for a reviewer to read: no script or test changed.
- It proposes one refactor for later: a shared helper module for the seven doc-test files, once §116, §126 and §129 are merged.
