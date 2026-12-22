<!-- generated-by: heraklios/review@0.4.0 -->
# §123 review, round 4 (by hand) — The coordinator brings a clean, locally held intent branch up to date with main by merging main into it

**What changed.** Since round 3 (8377762): 095411a fixes round-3 F2 (step 8 lists `not clean`); d5bb20d merges `main` (§113, §125) into the branch (round-3 F1 a), five conflicts resolved by keeping both sides; 98d983c drops an import the merge left unused; 271fba8 is Progress. Against the new `main` the branch's own change is line for line what it was, bar the import lists and one blank line.

**Verdict.** escalate (after the decisions below) — the merge is sound (§123's acceptance still works under §113's sync, proved by a real sandbox delivery through a B3 carry; §125's DORA does not count update merges, B18). Round 4 said rework for F1, F3 and F4; F1 went to §126, F3 and F4 b were fixed by hand (see "Decisions applied after round 4").

**You.** The live check, still owed: steps 1-3 by an agent, step 4 yours, on 188ea28.

verdict: escalate
tier: reviewed
reviewed-commit: 188ea28
round: 4
sampled: no
run: manual
live-check: owed
diff-read: not-needed

## Findings

**F1 · MEDIUM** `.claude/skills/sessions/SKILL.md:34-38`, `scripts/session-lib.mjs:322-323`, `scripts/inbox-lib.mjs:153`, `scripts/main-sync-lib.mjs:221-226` — with `main` moved, the sessions view and the inbox still disagree, now in other cases than §113's live check saw (that case is fixed: every behind row carries `update-branch --check`, so a clean reviewed branch gets `update <id>`, or nothing under a run).
- A clean branch with no review: the inbox says `update <id>` (a merge); `npm run sessions` prints `Behind main (rebase before review)`, and the `/sessions` skill's step 3 tells the coordinator to send a rebase notice — against `CLAUDE.md:208` (§123 B21: clean branches are updated, a notice only for a conflict). B21 never listed `/sessions` among what it changes.
- A reviewed branch that conflicts: the inbox says `rebase <id>` (B19/B20 as specified); sessions says "deliver merges it as is; do not rebase"; delivery would stop at `merge`.
- §113's `conflictStop`, the inbox and the spawned brief (`session-lib.mjs:367`) advise `git rebase origin/main`; a rebased branch cannot be pushed afterwards (`push-branch` never forces, §112).
Needs decision: a) amend B19-B21 so the conflict advice everywhere is "merge `main` in the worktree, resolve, new round", and change `/sessions` step 3 and `behindLines` (a spec amendment; another round by hand) · b) leave §123 as specified and open a follow-up intent making the behind and conflict advice agree across §113's `conflictStop`, `/sessions`, `behindLines`, the inbox's conflict words and the spawned brief
Recommend b: §123 meets its spec; the contradiction spans §113, §115 and §123, and this branch is past its rounds.

**F2 · LOW** `scripts/sdlc-scan.mjs:152` — the report's `branchUpdates` is not tested end to end: J4 (`{ total: 0, byId: {} }`) survives the full suite. `updateMergeCounts` is unit-tested; the wiring is not.
Worth a look: in `sdlc-scan-dora.test.mjs`'s sandbox scan, assert `Branch updates from main: 1 (§<id>=1)` from one update merge.

**F3 · LOW** `scripts/dora-lib.mjs:19`, `scripts/update-branch-lib.mjs:102-103` — an update merge's subject pattern lives twice: §125's `UPDATE_RE` and §123's `updateSubjectRe()`, whose comment says "One home, the scan and check:intent import it". They match the same subjects today; if one changes alone, DORA's "not counted: … update-from-main merges" and "Branch updates from main" drift apart. The second reading: needs rework, mechanical.
Needs rework: `dora-lib.mjs` imports `updateSubjectRe` and sets `UPDATE_RE = updateSubjectRe()` (`update-branch-lib.mjs` imports only the pure `commitMessage`, so `dora-lib` stays pure); a mutant to `updateSubjectRe` should then also fail `dora-lib.test.mjs`.

**F4 · LOW** `scripts/deliver.mjs:289-295`, `scripts/main-sync.mjs:150-153` (second reading) — a dry run neither fetches nor moves `main`, so an update merge whose P2 is on `origin/main` but not yet on local `main` (an update made on the other computer) shows WOULD STOP `not a clean merge of main` in `--dry-run`, while the real run, after `syncMain`'s fast-forward, accepts it. The reverse (a dry run accepts, the real run blocks) cannot happen.
Needs decision: a) the dry run checks P2 against `origin/main` when `main` is behind it · b) the deliver skill says a dry run's update verdict is against local `main` as last fetched
Recommend b: the error is on the safe side and the real run decides.

Not a finding, for delivery: d5bb20d is a hand-resolved merge on the first-parent line; B14 rightly refuses it as "not a clean merge", so `reviewed-commit` is 271fba8 (after it). The merge's subject is not `§123: update from main (`, so B18's count and the `check:intent` note leave it out, as they should for a maintainer's merge.

Round-3 findings: F1 a closed by d5bb20d; F2 closed by 095411a (N1 and N8 now killed); F3 (wording mutants N2-N4) not taken.

## Decisions applied after round 4 (eric@new-lenovo, 2026-12-22: "123 F1 b F4 b F3 by hand")

- **F1 → b:** §123 stays as specified; the follow-up is §126 ("The behind and conflict advice agrees everywhere, and never asks for a rebase a push cannot follow"), accepted, plan approved, blocked by §123.
- **F3, by hand (9d81982):** `scripts/dora-lib.mjs` imports `updateSubjectRe` from `update-branch-lib.mjs` and sets `UPDATE_RE = updateSubjectRe()`; the docstring names the DORA count. Mutant (`update from main` → `update from mainX` inside `updateSubjectRe`): killed by `dora-lib.test.mjs` (1 failed).
- **F4 → b (23c1a5b):** `.claude/skills/deliver/SKILL.md` step 5 says a dry run judges an update merge against local `main` as last fetched; the skill is 0.1.2.
- **F2:** not taken (worth a look).
- **Coordinator, re-run** on 188ea28: `npm run verify` exit 0, 173 files, 2729 passed, 2 skipped, 17 warnings (cap 17); `check:intent` FAIL only on the owed live check, 43 files, 1801 lines outside `intents/`. `reviewed-commit` moves to 188ea28 (after the hand-resolved merge d5bb20d, which B14 rightly refuses as not clean).

## The change

- The whole branch (`git diff main...HEAD`): 42 files outside `intents/`, 1793 lines (round 3: 1791; the 2 are 095411a's assertions).
- 095411a: `auto/SKILL.md:350` "its `conflict`, `not clean` or `red` stops the run"; `update-rules-docs.test.mjs:79-80` asserts `not clean` inside `step(7)` and `step(8)`.
- d5bb20d, merge of fcd033a (`main` = `origin/main`), each conflict resolved keeping both sides: `deliver/SKILL.md` (§113's "When `main` moved…" paragraph, then §123's B15 sentences); `check-intent.mjs` (both import sets, §123's `updates from main` note and §113's shared-files check); `scan-lib.mjs` (both imports, §123's two exports, §125's `foundProblem`); `scan-lib.test.mjs` (both describe blocks); `sdlc-scan.mjs` (both import sets; the `report` holds `dora` and `outcome.branchUpdates`). `deliver.mjs` merged without a conflict: `beforeMerge` has §123's `commits` and `acceptedUpdateLines` with §113's `branchBehindNote`.
- 98d983c: drops `parseCatFileBatch` from `check-intent.mjs` (§113 replaced its use with `measureRef`; `main-sync.mjs:28` imports it for itself).

## Read before approving

1. `scripts/check-intent.mjs:17-23` (conflict, after 98d983c):
```
 import { checkChange, formatResult, parseArgs, parseBranch, parseMetadata, parseReviewHeader } from './intent-check-lib.mjs';
+import { lintCapOf, sharedFilesCheck } from './main-sync-lib.mjs';
+import { measureRef } from './main-sync.mjs';
+import { budgetVerdict, checkBudget, countLines, isBudgeted } from './size-budget-lib.mjs';
+import { countUpdateMerges } from './update-branch-lib.mjs';
```
Both sides' checks run (J2 and J3 killed). Second reading: agrees (`measureRef` at :119; `lintCapOf`/`sharedFilesCheck` at :179-185; `countUpdateMerges` at :167-172 only adds a note when n > 0, never FAIL or ROUTE, B18).

2. `scripts/scan-lib.mjs:4-15` (conflict):
```
import { deliveredProblem, diffReadNeeded, foundProblem, GATE_FIELDS, holderProblem, parseGate, parseReviewHeader } from './intent-check-lib.mjs';
import { countUpdateMerges, updateSubjectRe } from './update-branch-lib.mjs';
...
export const outcomeChanges = (log) => log.filter((c) => !/^Plan[:\s]/i.test(c.subject) && !updateSubjectRe().test(c.subject));
```
Second reading: agrees (`foundProblem` used at :44; the test file resolved the same way).

3. `scripts/sdlc-scan.mjs:21` (conflict):
```
-import { artefactOrigins, gateShares, metadataProblems, qualityByRun, parseReviewFields, qualityByTier, sampledReads, sampleDueCommand } from './scan-lib.mjs';
+import { outcomeChanges, updateMergeCounts, artefactOrigins, gateShares, metadataProblems, qualityByRun, parseReviewFields, qualityByTier, sampledReads, sampleDueCommand } from './scan-lib.mjs';
```
The scan prints `Branch updates from main: 0` and `## DORA … not counted: 0 Merge origin/main, 0 update-from-main merges`. Second reading: agrees (`report.outcome.branchUpdates` :152, `report.dora` :159; the Branch updates line prints before `doraLines`, keeping DORA last). `branchUpdates` untested: F2.

4. `scripts/scan-lib.test.mjs:2` (conflict):
```
+import { outcomeChanges, updateMergeCounts, artefactOrigins, gateShares, metadataProblems, qualityByRun, parseReviewFields, qualityByTier, runOf, sampledReads, sampleDue, sampleDueCommand, unionReviews } from './scan-lib.mjs';
```

5. `.claude/skills/deliver/SKILL.md:62-81` (conflict): §113's "When `main` moved on the other computer (§113) …" unchanged, then the §112 B17 line with §123's B15 sentences ("A branch the coordinator updated from `main` (`npm run update-branch`) after its review (§123) delivers as reviewed: … `accepted after reviewed-commit: <hash> update from main (clean merge of <p2>)` … `<hash> merge (not a clean merge of main: <why>)`; neither is worked around."). Second reading: agrees — §113's covers a behind branch merged as reviewed, §123's the update merges already on it; §113's `merge` stop is the branch-into-`main` merge, B15's stop is at `preconditions`.

6. `scripts/deliver.mjs:289-295` (merged without a conflict):
```
  const { result, checkIntent, commits } = evaluatePreconditions(root, loc, true);
  if (!result.ok) throw new Stop('preconditions', ...);
  for (const l of acceptedUpdateLines(commits)) say('note', 'update', l);
  say('done', 'preconditions', `hold (check:intent ${checkIntent.verdict})`);
  const behind = branchBehindNote(root, loc.branch);
  if (behind) say('note', 'merge', behind); // B4: a behind branch is merged as reviewed, never rebased
```
`syncMain` (§113 B1-B3) runs in `checkStart`, before `evaluatePreconditions`, so `p2BringsNothing` compares against the `main` after the fast-forward or carry: B14's "the `main` being delivered to". Second reading: agrees for a real run; the dry run: F4.

## Live check

Owed by rule 3; steps unchanged from round 3 (none of them delivers, so the merge does not change them). Run them on the branch's head after F3 (or on 271fba8 if nothing changes), in a disposable clone in a temp dir, push URL `DISABLED`, after `npm ci`:
1. [agent] Commit on intent A's branch (with a worktree on it); move `main` by a commit that changes `package-lock.json`; `npm run update-branch -- <A>` from the clone's main checkout. Expect `updated <old>..<new> (main <h>, +1 commits from main)`, a real `npm ci` in the worktree, a two-parent tip, and `npm run sessions` showing A `0 behind`.
2. [agent] `HERAKLIOS_UPDATE_VERIFY='node -e "process.exit(1)"'` on a fresh behind branch whose `main` changes the lock. Expect exit 5 and `red`, the tip unchanged, `git status --porcelain` empty and no `MERGE_HEAD`, `npm ls` exit 0.
3. [agent] Make `main` conflict with intent B's branch. Expect `npm run update-branch -- <B> --check` exit 4 with `would conflict: <path>`, and `npm run inbox` listing `rebase <B>` with `conflict in <path>`; record what `npm run sessions`' Behind line says for B beside it (F1).
4. [owner only: an interactive coordinator session in auto mode, its permission check, a push to a local bare origin] Expect `/auto <A>` to run `npm run update-branch` at the round start with no denial and its `push-branch` to reach the bare origin; `/auto <B>` to stop with `update from main conflict`, and `npm run inbox` to say `rebase B, then /drain`.
- result: pass pending owner — run on 8b68c0f by a fresh `heraklios-live-checker` in a disposable clone (push URL disabled, then a local bare origin).
  1. [agent] pass — `§901 updated a0b88d3..a6f0f08 (main 12b6686, +1 commits from main)`, two-parent tip, a real `npm ci`, `npm run sessions` 0 behind.
  2. [agent] pass — exit 5 `red`, tip unchanged, clean, no `MERGE_HEAD`, `npm ls` exit 0. **Coordinator, re-run:** the same.
  3. [agent] pass — `--check` exit 4 `would conflict: lc-shared.txt`, no ref moved; inbox `rebase 902` with `conflict in lc-shared.txt`; the sessions Behind line beside it says `Behind main (rebase before review): …§902 (-2)…`, no conflict mention (F1, now §126). **Coordinator, re-run:** the same `--check` output.
  4. [owner only] open — instructions on the page and in `live-check/result.md`.
- Page (private): https://claude.ai/artifact/M351YcEmHzCXHwVwDcBG1a · copy: [live-check/result.md](live-check/result.md)

## Not checked

- A real `npm ci` and `npm run verify` inside the update (seams only), and AC11: the live check.
- An update merge whose P2 holds a never-pushed local `Merge §X:` delivery (§113 stops such a carry).
- §113's `pushWithRetry` and `recheckBeforeResume` after an update merge (neither re-evaluates rule 1; probed only by the sandbox run's one push).
- Carried: R5 (`--no-messages` with renames); `merge-tree` against a `.gitattributes` driver; B9's abort with later hand edits; the inbox's coverage proxy after a run ends.
- e2e: no `src/scenes`, `src/ui`, `src/main.ts`, `e2e`, `index.html`, `vite.config.ts` or `.claude/settings.json` path changed.

## Earlier rounds

- r3: rework — F1 decided a (merge `main` in) and F2 fixed by hand (eric@new-lenovo, "123 F2 by hand, F1 a"); F3 not taken.
- r2: rework — F1 decided a (eric@new-lenovo, "123 f1 a"); F3 and F4 taken; F2 left.
- r1: rework — F1 a and F4 a decided (eric@new-lenovo, "123 F1 a F4 a"); F2, F3, F5-F9 reworked; F10 left.

---
Evidence: what the verdict rests on.

## Passes

| # | Pass | Result |
| --- | --- | --- |
| 1 | Intent and plan match | pass — 095411a is round-3 F2's fix; d5bb20d is F1 a; nothing new in scope |
| 2 | Type check | FAIL only on the owed live check |
| 3 | Rulebook fidelity | not applicable (development kit) |
| 4 | Tests prove the rule | 12 mutants: 10 killed, 2 survived (J4: F2; J5 equivalent) |
| 5 | Boundary and conventions | pass — scripts and docs only |
| 6 | Numbers in prose | pass — Progress reproduced: 173 files, 2729 passed, 2 skipped, lint 17, check:intent only the live check |
| 7 | Safety | pass — no force, rebase or reset added; `update-branch-io` and the agent files untouched by the merge |
| 8 | Guardrails and hygiene | pass — lint 17 (cap 17); all four commits carry the trailers |
| 9 | Documentation | F1, F3, F4 |
| 10 | Branch hygiene | HEAD 271fba8 = `origin/feat/123-…`; 30 ahead, 0 behind `main`; `main` = `origin/main` = fcd033a, untouched |

## Type check

```
type-check: FAIL (intent 123, feature)
  error: A live check is owed and not recorded. Do the steps in intents/123-auto-update-branch-from-main/review.md → ## Live check, then set live_checked: <stamp> in intents/123-auto-update-branch-from-main/metadata.yml.
  note:  42 file(s), 1793 line(s) changed outside intents/.
```
The live check is the only error. **Coordinator, re-run**: the same.

## Mutants

Each: copy backup, string replacement (CRLF kept), changed confirmed, full `vitest run` in the foreground one at a time, restored by copy.

| Mutant | Change | Result | Killing test |
| --- | --- | --- | --- |
| R2 `update-branch-io.mjs:204` | `p2BringsNothing` returns true | killed (7) | deliver-update "blocks a local commit and its revert…", "…only in whitespace", update-branch "is false for a commit that brings a file main lacks", others |
| R3 `update-branch-io.mjs:219` | `p2AddsNothing = false` | killed (1) | deliver-update "accepts when the rebased copy keeps the tree main has…" |
| M6 `update-branch-io.mjs:19` | drop `'started'` | killed (1) | update-branch "a session that has only started holds it" |
| J1 `deliver.mjs:291` | drop the real run's `acceptedUpdateLines` report | killed (1) | deliver-update "delivers a branch updated after its review, and says so in the dry run" |
| J2 `check-intent.mjs:183` | drop §113's `shared.errors` | killed (1) | deliver-sync "check:intent fails a branch that raises the lint cap…" |
| J3 `check-intent.mjs:171` | drop the `updates from main` note | killed (1) | check-intent "prints updates from main: <n>…" |
| J4 `sdlc-scan.mjs:152` | `branchUpdates: { total: 0, byId: {} }` | **survived** (F2) | none |
| J5 `sdlc-scan.mjs:92` | bypass `outcomeChanges` (Plan filter only) | survived, equivalent | none needed: `main`'s first-parent log never holds an update merge |
| J6 `deliver.mjs:140` | drop `--first-parent` in `commitsAfter` | killed (2) | deliver-update "delivers a branch updated…", "accepts when the rebased copy…" |
| J7 `dora-lib.mjs:17` | `DELIVERY_RE = /§(\d+):/` | killed (5) | dora-lib "counts Merge § subjects on any parent line…", others |
| N8 `auto/SKILL.md:350` | drop `not clean` from step 8 | killed (1) | update-rules-docs "names it in each of the three steps" |
| N1 `auto/SKILL.md:321` | drop `not clean` from step 7 | killed (1) | same |

## Verified myself vs. taken on trust

- **Verified myself (reviewer):** HEAD 271fba8 (nothing checked out); `git show --cc d5bb20d` and per-file diffs against both parents; the branch's own lines against the new `main` identical to those against the old base bar imports, one blank line and Progress; `npm run verify` exit 0, 173 files, 2729 passed, 2 skipped, 17 warnings; `check:intent` as above; `node scripts/sdlc-scan.mjs` prints both sections; the branch's `deliver --dry-run` from the main checkout stops on the committed `rework` verdict, changing nothing; a sandbox real delivery through a B3 carry (two clones and a bare origin in the OS temp dir, cleaned up): `carried 1 local commit(s) over origin/main`, `accepted after reviewed-commit: … update from main (clean merge of …)`, merge, verify, bookkeeping, push, exit 0; the 12 mutants; DORA's patterns, §113's `syncMain`, `carryLocal`, `conflictStop`, `behindLines`, the inbox's `updateItem`, `push-branch`'s refusal to force.
- **Coordinator, re-run:** `npm run verify` exit 0, 173 files, 2729 passed, 2 skipped, 17 warnings; `check:intent` FAIL only on the live check, 42 files, 1793 lines; J4 survives (2729 passed); J1 killed by "delivers a branch updated after its review, and says so in the dry run" alone. A first batch was stopped for low memory during J4; `sdlc-scan.mjs` was restored from its backup (checked against HEAD), and the steps were re-run one at a time. Status clean. All match the reviewer.
- **Second reading (fresh `heraklios-reviewer`, hunks, spec and plan only):** hunks 1-5 agree; hunk 6 agrees for a real run, with F4 on the dry run; on `dora-lib.mjs`/`update-branch-lib.mjs`, B18 met, with F3 (needs rework).
- **Taken on trust:** that the origin pushes were made by `push-branch`; round 2's and 3's second readings of unchanged hunks; "kept both sides" checked against both parents, not replayed.

## KonMari check

`konmari.md`: `outcome: kept`, base 22a4e02. Tidied: 6e9abd73 (`update-branch-io.mjs` reuses `session-io.mjs`'s `withMessageFile`), 68ffae41 (`updateMessage` passes its `Run:` line to `commitMessage` as the note), d1d36667 (the left-over update merge is matched by `updateSubjectRe`), 8b5c36ef (`cleanUpdateMerge` reads its merge-tree through `mergeTreeOf`). Record 606a3f5b. No refactor intent proposed.

- **Coordinator, re-run:** `npm run verify` exit 0, 173 files, 2729 passed, 2 skipped, 17 warnings (cap 17): test count unchanged, warnings unchanged. `check:intent` FAIL only on the owed live check, 43 files, 1784 lines (was 1801).
- **Coordinator, re-run:** the killed mutants on the files the tidy-up changed, full suite, one at a time, restored by copy (both files equal HEAD after): R2 (`p2BringsNothing` returns true) killed, 11 failed, incl. update-branch "is false when the merge conflicts (exit 1)"; R3 (`p2AddsNothing = false`) killed by deliver-update "accepts when the rebased copy keeps the tree main has…"; M6 (drop `'started'`) killed by update-branch "a session that has only started holds it"; F3's mutant (`update from main` → `update from mainX` in `updateSubjectRe`) killed, 9 failed, incl. update-branch "a left-over update merge is aborted and redone".
- No baselined file changed; `scripts/size-baseline.json` untouched. No e2e path.
- **Reviewer's read** (fresh `heraklios-reviewer`, the KonMari commits only): all four agree, within the reach (every line is §123's own), no behaviour change — `updateMessage`'s old and new output byte-identical over 20 cases; `updateSubjectRe(id)` anchored so §1 never matches §12; `mergeTreeOf` keeps exit 1 = conflict and an unreadable result not clean. No test, dependency or `eslint-disable` changed; principles 5-12 hold. One LOW: `konmari.md:8` says "same temp file", though the folder prefix is now `ship-msg-` (no tool reads either prefix). Left as is.
