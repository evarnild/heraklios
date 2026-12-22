<!-- generated-by: heraklios/review@0.4.0 -->
# §123 review, round 2 — The coordinator brings a clean, locally held intent branch up to date with main by merging main into it

**What changed.** The round-1 rework: B14's case for a rebased `main` is the exact check "`git merge-tree --write-tree main P2` exits 0 and prints `main^{tree}`", failing closed (F1 a, F2, F3); the KonMari agent stamps are 0.1.2 (F4 a); the step-7 update is in step 7 (F5); M6 has a test (F6); the spawn brief, the inbox temp guard and the conflict-report id are fixed (F7-F9).

**Verdict.** rework — every round-1 finding is closed and `p2BringsNothing` held under every probe, but F1 needs your decision: `/auto` §10, the rules copied into every agent brief, names `npm run update-branch`.

**You.** Answer F1 (for example "123 F1 a"); the implementer then makes the move and round 3 runs.

verdict: rework
tier: reviewed
reviewed-commit: 98d0cc9
round: 2
sampled: no
run: auto
live-check: owed
diff-read: not-needed

## Findings

**F1 · MEDIUM** `.claude/skills/auto/SKILL.md:405` (B13, AC10) — §10, "The safety rules in every brief", opens "Put these in the brief of each agent you launch", and its first bullet now carries "(`npm run update-branch` at steps 5, 7 and 8 is yours alone, never an agent's, and never while an agent works in the worktree)". Every agent `/auto` launches (implementer, reviewer, KonMari, live checker) gets the command by name, and "is yours alone" reads as addressed to the agent: the pattern round-1 F7 fixed in `/spawn`. B13's letter holds (no brief allows it), and AC10's list (`.claude/agents/*`, `.codex/agents/*`, `roleLaunch`, `sessionBrief`) leaves §10 out, so no test catches it. The reviewer rated it LOW; the second reading objects, MEDIUM, needs rework; the severity is the second reading's.
Needs decision:
a) keep in the brief bullet only "never merge, rebase or delete a branch or worktree (the coordinator may merge `main` into the branch between steps, never while you work; you never do)", move "`npm run update-branch` at steps 5, 7 and 8 is yours alone" into a sentence after the list, outside what goes into a brief, and add a test in `update-rules-docs.test.mjs` that §10's brief bullets do not contain `update-branch` · b) leave it: B13 ("allows") is met and AC10's list does not cover §10
Recommend a: the same reading of AC10 round 1 applied to `/spawn`, for one line.

**F2 · LOW** `scripts/update-branch-io.mjs:201` — R5 (drop `--no-messages` from `p2BringsNothing`'s `merge-tree`) survives, probably equivalent: it can only make the check stricter (message lines make stdout differ from the tree, so it blocks), and `merge-tree --write-tree` printed no message even on an auto-merge of two hunks in one file; the second reading: by default it prints messages only on a conflict, which already exits 1.
Worth a look: a rebased-`main` test where `main`'s other commit touches the same file would pin the flag, if git ever prints there.

**F3 · LOW** `.claude/skills/spawn/SKILL.md:54` (round-1 F7) — "The brief also says the coordinator may merge `main` into the branch between steps, never while you work; you never do." switches "you" to the implementer inside coordinator text; the parenthetical after it names the command. Consistent with AC10 (the skill is coordinator text; B21's doc test requires it to name `update-branch`); the brief sentence itself does not.
Worth a look: quote the brief's words so "you" is plainly the implementer.

**F4 · LOW** `.claude/skills/auto/SKILL.md:319-321` (second reading) — "a `conflict` or `red` stops the run" leaves out `not clean`, which B11 also makes a stop; the text defers to step 5 item 1a, which handles it, so no behaviour changes.
Worth a look: "a `conflict`, `not clean` or `red`".

Round-1 findings, all closed: F1 a (the revert and whitespace tests block, and would have passed under `git cherry`; the rebased case is accepted), F2 and F3 (the `rev-list --merges` clause and `cherry` are gone; a non-zero exit blocks, R1 killed), F4 a (both stamps `heraklios/konmari@0.1.2`), F5 (asserted inside `step(7)`, R7 killed), F6 (M6 killed), F7 (see F3), F8 (`assertInTemp(repo)`), F9 (the id once, R8 killed), F10 (left; the three rework commits carry the trailers).

**Is `p2BringsNothing` exact?** The reviewer called the exported function on temp repos (`$TMPDIR/m123/edge.sh`): a rename, a mode change (+x), a deleted file, a binary change and a new file each give false (block); the same change as `main` by cherry-pick, an ancestor of `main`, an empty commit and a commit plus its revert (net nothing) give true. No `.gitattributes`; a custom `merge=` driver would act the same in this check and in deliver's own merge. The `exec = run` seam is a default parameter used only by the fail-closed test (production, `cleanUpdateMerge` then `deliver.mjs:164`, passes none); it is the only way to test "exit non-zero while stdout equals `main`'s tree".

## The change

Round 1's change plus the rework (`fd88e18..7f6a867`):
- `scripts/update-branch-io.mjs`: exported `p2BringsNothing(root, p2, exec)`; `cleanUpdateMerge` uses it in place of `git cherry` and the no-merge clause (B14, F1 a).
- `scripts/update-branch-lib.mjs`: `p2Equivalent` renamed `p2AddsNothing`; `conflictReport` prints the subject once (F9).
- `REVIEW-POLICY.md:246`, `README.md:1197-1199`: rule 1's G1 b wording is the exact tree check (B14, B21).
- `.claude/skills/auto/SKILL.md:319-321`: the update in step 7's live-check paragraph (B10.2, F5).
- `.claude/skills/spawn/SKILL.md:54`: the brief sentence no longer names the command (F7).
- `.claude/agents/heraklios-konmari.md:55`, `.codex/agents/heraklios-konmari.toml:32`: stamps 0.1.2 (F4 a).
- Tests: `deliver-update.test.mjs` (revert, whitespace), `update-branch.test.mjs` (five `p2BringsNothing` cases, the `started` session), `update-rules-docs.test.mjs` (step 7), `inbox-io.test.mjs` (temp guard), `update-branch-lib.test.mjs` (renamed field, id once).
- `spec.md` (B14 amended in place, Amendments) and `plan.md` (`## Amendments`, Progress): "123 F1 a F4 a".

## Read before approving

1. The round-1 HIGH fix, `scripts/update-branch-io.mjs:199-205`, `:219`:
```
/** Whether `git merge-tree --write-tree main <p2>` is clean with main's own tree. */
export function p2BringsNothing(root, p2, exec = run) {
  const m = exec(root, 'merge-tree', '--write-tree', '--no-messages', 'main', p2);
  if (m.code !== 0) return false;
  const main = exec(root, 'rev-parse', 'main^{tree}');
  return m.stdout === main.stdout; // a failed rev-parse prints nothing, never equal to a tree
}
...
  const p2AddsNothing = !p2InMain && p2BringsNothing(root, p2);
```
Second reading: agrees — `run` trims stdout in both calls, so both sides are bare OIDs; exact (a revert pair, a whitespace-only change, or a change `main` made and reverted while P2 carries it all give another tree); fails closed (a conflict exits 1, a bad ref or an old git exits non-zero, a failed rev-parse gives `''`; `--is-ancestor` on a bad ref is also false).

2. `REVIEW-POLICY.md:244-247`:
```
   inside the intent's folder than `konmari.md`. A second exception (§123): the commits are read along the branch's first-parent
   line (`git log --first-parent <reviewed-commit>..<branch>`), and a merge commit on it is accepted when it is a clean update from `main`: exactly two parents; its second parent is an ancestor of the `main` delivered to
   (or, for commits §113 rebased, `git merge-tree --write-tree main <p2>` exits 0 and prints `main`'s own tree: <p2> brings nothing `main` lacks); and `git merge-tree --write-tree <p1> <p2>` is clean with the merge's own tree.
   Any other merge commit, or any other commit, still blocks;
```
Second reading: agrees — B14's three conditions in order, read along the first-parent line, worded like the KonMari exception (B21).

3. `.claude/skills/auto/SKILL.md:319-321`:
```
**The live check (B8, §104 B23).** On `live-check: owed`, first run the update
from `main` of step 5, item 1a (§123 B10): the check then runs on the updated
branch, and a `conflict` or `red` stops the run before it spends the check. Then run
```
Second reading: agrees (B10.2, reuses item 1a, which handles every result), one LOW wording point: F4.

4. `.claude/skills/auto/SKILL.md:405`:
```
  8), never merge, rebase or delete a branch or worktree (`npm run update-branch` at steps 5, 7 and 8 is yours alone, never an agent's, and never while an agent works in the worktree); never push, except
```
Second reading: objection, MEDIUM, needs rework — a coordinator following §10 word for word puts `update-branch` into every brief; the tests check the agent files and `roleLaunch`/`sessionBrief`, not §10. That is F1.

5. `.claude/skills/spawn/SKILL.md:54`:
```
     branch, port and gates. The brief also says the coordinator may merge `main` into the branch between steps, never while you work; you never do. (The brief does not name the command: the coordinator runs `npm run update-branch -- <id>`, §123, never the implementer.) Don't poll; you are notified when it ends.
```
Second reading: agrees — the brief content is B21's; the parenthesis naming the command is marked as coordinator text and meets B13/AC10. "You never do" switches person, its meaning clear (F3).

6. The KonMari stamps, `.claude/agents/heraklios-konmari.md:55` and `.codex/agents/heraklios-konmari.toml:32`, read `heraklios/konmari@0.1.2`; `.claude/skills/konmari/SKILL.md:6` is 0.1.2 (F4 a). Second reading: agrees; no script outside the tests hard-codes `konmari@0.x`.

7. Unchanged since round 1, where the second reading agreed: `.claude/skills/auto/SKILL.md:30`, `:121-122`, `:198-211`, `:349-350`; `.claude/skills/drain/SKILL.md:28, 35, 87, 114-118`; `.claude/skills/deliver/SKILL.md:62`; `.claude/skills/konmari/SKILL.md:42, 68`; `REVIEW-POLICY.md:218`; the five skill versions (auto 0.3.2, drain 0.1.1, deliver 0.1.1, spawn 0.1.2, konmari 0.1.2).

## Live check

Owed by rule 3, unchanged from round 1: a real `npm ci` inside the update (tested only through the `HERAKLIOS_UPDATE_NPM_CI` seam) and AC11 (a real coordinator in auto mode). In a disposable clone in a temp dir, push URL `DISABLED`, after `npm ci`:
1. [agent] Commit on intent A's branch (with a worktree on it); move `main` by a commit that changes `package-lock.json`; `npm run update-branch -- <A>` from the clone's main checkout. Expect `updated <old>..<new> (main <h>, +1 commits from main)`, a real `npm ci` in the worktree, a two-parent tip, and `npm run sessions` showing A `0 behind`.
2. [agent] `HERAKLIOS_UPDATE_VERIFY='node -e "process.exit(1)"'` on a fresh behind branch whose `main` changes the lock. Expect exit 5 and `red`, the tip unchanged, `git status --porcelain` empty and no `MERGE_HEAD`, `npm ls` exit 0.
3. [agent] Make `main` conflict with intent B's branch. Expect `npm run update-branch -- <B> --check` exit 4 with `would conflict: <path>`, and `npm run inbox` listing `rebase <B>` with `conflict in <path>`.
4. [owner only: an interactive coordinator session in auto mode, its permission check, a push to a local bare origin] Expect `/auto <A>` to run `npm run update-branch` at the round start with no denial and its `push-branch` to reach the bare origin; `/auto <B>` to stop with `update from main conflict`, and `npm run inbox` to say `rebase B, then /drain`.

## Not checked

- A real `npm ci` and `npm run verify` inside the update (seams only), and AC11: the live check.
- Whether git prints messages in a rebased case with renames or directory renames (F2); the direction is safe.
- `merge-tree` from the main checkout against `git merge` in a worktree with a committed `.gitattributes` built-in driver (carried).
- B9's abort when a leftover update merge also has later hand edits (carried).
- The inbox's coverage proxy after a run's session has ended (carried).
- Who pushed to origin: the reflog cannot tell `push-branch` from a raw push (on trust).
- No test checks that the KonMari agent stamps match the skill version.
- e2e: no `src/`, `e2e/` or `src/ui/` path changed.

## Earlier rounds

- r1: rework — F1 a and F4 a decided (eric@new-lenovo, "123 F1 a F4 a"); F2, F3, F5-F9 reworked; F10 left. In `review-history.md`.

---
Evidence: what the verdict rests on.

## Passes

| # | Pass | Result |
| --- | --- | --- |
| 1 | Intent and plan match | pass — the rework matches the Amendments; B14 amended in place, the plan's Amendments above Progress, on the maintainer's words |
| 2 | Type check | FAIL only on the owed live check |
| 3 | Rulebook fidelity | not applicable (development kit) |
| 4 | Tests prove the rule | 10 mutants: 9 killed, 1 survived (R5, probably equivalent; F2) |
| 5 | Boundary and conventions | pass — the `exec` seam is test-only and minimal |
| 6 | Numbers in prose | pass — the Progress entry's claims checked |
| 7 | Safety (B6, B13, AC4) | pass for the code: `p2BringsNothing` exact and fails closed; no reset, rebase or push added. F1 on the docs |
| 8 | Guardrails and hygiene | pass (lint 17, cap 17) |
| 9 | Documentation | findings (F1, F3, F4) |
| 10 | Branch hygiene | pass — HEAD 98d0cc9 equals `origin/feat/123-…`; `main` untouched (c8d9ad9); 0 behind `main`, clean merge-tree |

## Type check

```
type-check: FAIL (intent 123, feature)
  error: A live check is owed and not recorded. Do the steps in intents/123-auto-update-branch-from-main/review.md → ## Live check, then set live_checked: <stamp> in intents/123-auto-update-branch-from-main/metadata.yml.
  note:  42 file(s), 1777 line(s) changed outside intents/.
```
The live check is the only error (it passed at cab0eda, before round 1's `review.md` said `live-check: owed`). **Coordinator, re-run**: the same.

## Mutants

Each: backed up by copy, mutated, confirmed changed, full `npx vitest run`, restored by copy, one at a time.

| Mutant | Change | Result | Killing test |
| --- | --- | --- | --- |
| R5 `update-branch-io.mjs:201` | drop `--no-messages` | survived (probably equivalent, stricter; F2) | none |
| M6 `update-branch-io.mjs:19` (r1) | drop `'started'` | killed | update-branch "a session that has only started holds it (F6, B2.3)" |
| R1 `update-branch-io.mjs:202` (replaces r1 M10) | drop `if (m.code !== 0) return false;` | killed | update-branch "is false when merge-tree exits non-zero even if it printed main's tree (fail closed, F3)" |
| R2 `update-branch-io.mjs:204` | `return true;` | killed (7 tests) | deliver-update "blocks a local commit and its revert…", "blocks a P2 that differs … only in whitespace", update-branch "is false for a commit that brings a file main lacks", among others |
| R3 `update-branch-io.mjs:219` | `p2AddsNothing = false` | killed | deliver-update "accepts when the rebased copy keeps the tree main has…" |
| R4 `update-branch-lib.mjs:145` | `if (!p2InMain)` | killed | update-branch-lib "accepts a second parent that adds nothing to main (G1 b)", deliver-update "accepts when the rebased copy…" |
| R6 `update-branch-io.mjs:203` | compare with `${p2}^{tree}` | killed (6 tests) | update-branch "is true for a commit main already contains", deliver-update "accepts when the rebased copy…" |
| R7 `.claude/skills/auto/SKILL.md:319` | drop "first" from the step-7 sentence | killed | update-rules-docs "names it in each of the three steps" |
| R8 `update-branch-lib.mjs:158` | drop the subject from the line | killed | update-branch-lib "names the main commits with their section ids", update-branch "exits 4 naming the paths…" |

Round-1 M10 (the `rev-list --merges` clause) no longer exists; R1 and R2 replace it. If F1 a is taken, round 3 checks that the new docs test fails when `update-branch` is put back into §10's brief bullet.

## Verified myself vs. taken on trust

- **Verified myself (reviewer):** HEAD 98d0cc9 (nothing checked out); the `git diff main...HEAD` stat, every rework hunk (`fd88e18..7f6a867`) and the Reviewed-path hunks; `npm run verify` exit 0, 169 files, 2609 passed, 2 skipped, 17 warnings; `check:intent` FAIL only on the live check, 42 files, 1777 lines; the 10 mutants; the `p2BringsNothing` probes; `merge-tree`'s message output on an auto-merge; trailers on def087c, 4d6d021, 7f6a867, 98d0cc9; HEAD equals origin, 0 behind `main`, clean merge-tree; `git status --short` empty at the end.
- **Coordinator, re-run:** `npm run verify` exit 0, 169 files, 2609 passed, 2 skipped, 17 warnings; `check:intent` FAIL only on the live check, 42 files, 1777 lines. R5 survives (2609 passed); R1 killed by "is false when merge-tree exits non-zero even if it printed main's tree" alone; R2 killed by the same 7 tests; M6 killed by "a session that has only started holds it" alone. Restored by copy (backup checked against HEAD), status clean. All match the reviewer and the implementer.
- **Second reading (fresh `heraklios-reviewer`, hunks, spec and plan only):** hunks 1, 2, 5 and 6 agree; hunk 3 agrees with a LOW wording point (F4); hunk 4 objects (F1).
- **Taken on trust:** that the origin pushes were made by `push-branch`; §112's `describeBranch` semantics; one run under load (R6) also failed the KonMari deliver test, probably a timeout, changing no result.
