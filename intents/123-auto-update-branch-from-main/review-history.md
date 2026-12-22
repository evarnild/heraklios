<!-- generated-by: heraklios/review@0.4.0 -->
# Round 3 (history) — The coordinator brings a clean, locally held intent branch up to date with main by merging main into it

**What changed.** Round 2's rework (a77d9fc): `/auto` §10's brief bullet no longer names `update-branch`, and the coordinator's own rule is a paragraph after the list (F1 a), pinned by a docs test; step 7 lists `not clean` as a stop (F4); `/spawn` quotes the brief's sentence (F3).

**Verdict.** rework — the reviewer's verdict was escalate (round 2's findings closed; the new test kills the mutant it was written for), but the second reading objects to step 8 (F2: `not clean` missing), a one-word mechanical fix; round 3 was the last, so the run is out of rounds. Separately, since §125 merged, the branch conflicts with `main` (F1).

**You.** Say how F2 is fixed (for example "123 F2 by hand") and how `main` comes in (F1: a merge of `main` into the branch, resolved, as for §111 and §113); the round after that is by hand. Then the live check, still owed.

- verdict: rework
- tier: reviewed
- reviewed-commit: 8377762
- round: 3
- sampled: no
- run: auto
- live-check: owed
- diff-read: not-needed

## Findings

**F1 · MEDIUM** `scripts/scan-lib.mjs:4`, `scripts/sdlc-scan.mjs:17` — the branch conflicts with `main`: `git merge-tree --write-tree main HEAD` exits 1 with CONFLICT in `scan-lib.mjs` (the import line and the exports after it) and `sdlc-scan.mjs` (the import line and the `report` object). §125 (a493ad7, merged 10:31) touched the same lines; round 3 started 10:38. The resolution is mechanical: keep both import lists (`foundProblem`; `outcomeChanges` and `updateMergeCounts`) and both report fields (`dora`; `outcome.branchUpdates`). `/auto` cannot do it (B11, B13 leave conflicts to the maintainer), `main` has no `update-branch` script, and `deliver --dry-run` does not run merge-tree, so the real merge would stop on it. Not a defect of the change.
Needs decision: a) merge `main` into the branch and resolve as above (no rebase; the merge moves past `reviewed-commit`, so a round by hand follows, which also checks that §125's DORA section does not count update merges as changes, B18) · b) rebase the branch onto `main` (rewrites the branch; the same round by hand)
Recommend a: as done for §111 and §113; the branch's own B14 accepts the merge.

**F2 · LOW** `.claude/skills/auto/SKILL.md:350` (step 8; reviewer and second reading) — "its `conflict` or `red` stops the run with the same reasons" leaves out `not clean`, which B11 makes a stop and which step 5 item 1a (`:207`) and now step 7 (`:321`) list; next to them, step 8 reads as letting `not clean` go on to the dry run. Behaviour is unchanged (both defer to 1a). The second reading objects: needs rework, B11 decides the fix.
Needs rework: "its `conflict`, `not clean` or `red` stops the run with the same reasons"; optionally assert `not clean` inside `step(7)` and `step(8)`.

**F3 · LOW** `scripts/update-rules-docs.test.mjs` — the rework's positive wording is not pinned: N1 (drop `not clean` from step 7), N2 (drop the parenthetical from §10's bullet), N3 (drop `/spawn`'s quoted sentence) and N4 (put `npm run update-branch` inside `/spawn`'s quoted brief) survive. AC10 as written is met.
Worth a look: assert §10's list contains "never while you work; you never do" and `/spawn`'s quoted sentence does not contain `update-branch`.

Round-2 findings: F1 a closed (bullet, paragraph and test; K1 and K3 killed, K2 passes as intended); F3 closed; F4 closed at step 7, step 8 lags (F2); F2 (R5, `--no-messages`) left, `update-branch-io.mjs` untouched. Round 1: all closed in round 2.

## The change

The whole branch (`git diff main...HEAD`: 48 files, +2116 −64): `npm run update-branch` (`scripts/update-branch{,-lib,-io}.mjs`) merges `main` into an intent branch, never rebasing (`--no-ff --no-commit`, `npm run verify`, commit only when green, abort on red); `deliver` accepts a clean update merge along the first-parent line (B14, `REVIEW-POLICY.md` rule 1, `deliver-lib`/`deliver.mjs`, `p2BringsNothing`); the inbox's `rebase <id>` line, the scan's branch-update count, `stops-lib`'s two new stops; the authorisation sentence in four files (B21); the update at `/auto` steps 5, 7 and 8, `/drain`'s "merges `main` per B10, never rebases", `/konmari`'s first-parent log.

Round 3's rework (a77d9fc): `auto/SKILL.md:321` (step 7 lists `not clean`), `:405` (the §10 bullet without the command), `:419` (the "Not for a brief, your own rule" paragraph); `spawn/SKILL.md:54` (the quoted brief); `update-rules-docs.test.mjs:29-39` (the §10 test); `plan.md` (Progress; the "123 f1 a" amendment, e4de3ea).

## Read before approving

1. `.claude/skills/auto/SKILL.md:405` (round-2 F1 a):
```
-  8), never merge, rebase or delete a branch or worktree (`npm run update-branch` at steps 5, 7 and 8 is yours alone, never an agent's, and never while an agent works in the worktree); never push, except
+  8), never merge, rebase or delete a branch or worktree (the coordinator may merge `main` into the branch between steps, never while you work; you never do); never push, except
```
The amendment's words; a brief copied from §10 no longer names the command. Second reading: agrees (AC10; B13's rule unchanged; the same sentence B21 gives `/spawn`).

2. `.claude/skills/auto/SKILL.md:419` (new):
```
+Not for a brief, your own rule: `npm run update-branch` at steps 5, 7 and 8 is yours alone, never an agent's, and never while an agent works in the worktree.
```
Second reading: agrees (after the list, as the amendment says; B10's three points; B13's rule).

3. `.claude/skills/auto/SKILL.md:321` (round-2 F4):
```
-branch, and a `conflict` or `red` stops the run before it spends the check. Then run
+branch, and a `conflict`, `not clean` or `red` stops the run before it spends the check. Then run
```
Second reading: agrees (B11); objection on step 8 at `:350`, LOW, needs rework: F2.

4. `.claude/skills/spawn/SKILL.md:54` (round-2 F3):
```
-     branch, port and gates. The brief also says the coordinator may merge `main` into the branch between steps, never while you work; you never do. (The brief does not name the command: ...
+     branch, port and gates. The brief also says: "the coordinator may merge `main` into the branch between steps, never while you work; you never do." (The brief does not name the command: ...
```
Second reading: agrees (B21's `/spawn` sentence, word for word; the command only in the coordinator-side aside).

5. `scripts/update-rules-docs.test.mjs:29-39` (new):
```
    const section = t.slice(start, t.indexOf('\n## 11.'));
    const list = section.slice(section.indexOf('\n- '), section.indexOf('\n\nNot for a brief'));
    expect(list.length).toBeGreaterThan(200);
    expect(list).not.toContain('update-branch');
    expect(section).toContain('update-branch');
```
Second reading: agrees — it reads exactly §10's list and fails closed when the heading, the first bullet or the marker moves (the `> 200` check or `not.toContain` fails; `read()` normalises CRLF); one gap, cosmetic: a bullet added after the "Not for a brief" sentence would not be read.

6. Unchanged since round 2, where the second reading agreed: `scripts/update-branch-io.mjs:199-205, :219` (`p2BringsNothing`), `REVIEW-POLICY.md:244-247`, the KonMari stamps (0.1.2), and round 1's list (`auto/SKILL.md:30`, `:121-122`, `:198-211`, `:349-350`; drain, deliver and konmari lines; `REVIEW-POLICY.md:218`).

## Live check

Owed by rule 3, unchanged from rounds 1 and 2: a real `npm ci` inside the update (tested only through the `HERAKLIOS_UPDATE_NPM_CI` seam) and AC11 (a real coordinator in auto mode). Run it on the branch after F1 is resolved, in a disposable clone in a temp dir, push URL `DISABLED`, after `npm ci`:
1. [agent] Commit on intent A's branch (with a worktree on it); move `main` by a commit that changes `package-lock.json`; `npm run update-branch -- <A>` from the clone's main checkout. Expect `updated <old>..<new> (main <h>, +1 commits from main)`, a real `npm ci` in the worktree, a two-parent tip, and `npm run sessions` showing A `0 behind`.
2. [agent] `HERAKLIOS_UPDATE_VERIFY='node -e "process.exit(1)"'` on a fresh behind branch whose `main` changes the lock. Expect exit 5 and `red`, the tip unchanged, `git status --porcelain` empty and no `MERGE_HEAD`, `npm ls` exit 0.
3. [agent] Make `main` conflict with intent B's branch. Expect `npm run update-branch -- <B> --check` exit 4 with `would conflict: <path>`, and `npm run inbox` listing `rebase <B>` with `conflict in <path>`.
4. [owner only: an interactive coordinator session in auto mode, its permission check, a push to a local bare origin] Expect `/auto <A>` to run `npm run update-branch` at the round start with no denial and its `push-branch` to reach the bare origin; `/auto <B>` to stop with `update from main conflict`, and `npm run inbox` to say `rebase B, then /drain`.

## Not checked

- A real `npm ci` and `npm run verify` inside the update (seams only), and AC11: the live check.
- Whether §125's DORA metrics (`dora-lib.mjs`) count update merges (B18): §125 landed after this branch's base, and the two have never been merged together (F1).
- Whether git prints messages in a rebased case with renames (round-2 F2; R5 not re-run); the direction is safe.
- `merge-tree` from the main checkout against `git merge` in a worktree with a committed `.gitattributes` driver (carried).
- B9's abort when a leftover update merge also has later hand edits (carried).
- The inbox's coverage proxy after a run's session has ended (carried).
- Who pushed to origin (origin's tip equals HEAD; the reflog cannot tell `push-branch` from a raw push), on trust.
- e2e: no `src/scenes`, `src/ui`, `src/main.ts` or `e2e` path changed.

## Earlier rounds

- r2: rework — F1 decided a (eric@new-lenovo, "123 f1 a"); F3 and F4 taken; F2 left.
- r1: rework — F1 a and F4 a decided (eric@new-lenovo, "123 F1 a F4 a"); F2, F3, F5-F9 reworked; F10 left.

---
Evidence: what the verdict rests on.

## Passes

| # | Pass | Result |
| --- | --- | --- |
| 1 | Intent and plan match | pass — the rework is the "123 f1 a" amendment word for word; the spec needs no change |
| 2 | Type check | FAIL only on the owed live check |
| 3 | Rulebook fidelity | not applicable (development kit) |
| 4 | Tests prove the rule | 9 mutants: 5 killed, 4 survived (N1-N4, docs wording, F3); K2 passes by design |
| 5 | Boundary and conventions | pass (docs and a test only) |
| 6 | Numbers in prose | pass — the Progress entry's kill claim reproduced (K1) |
| 7 | Safety (B6, B13, AC4) | pass — no brief text in §10 or `/spawn` names the command; the agent files are unchanged |
| 8 | Guardrails and hygiene | pass — lint 17 (cap 17); a77d9fc and 8377762 carry the trailers |
| 9 | Documentation | F2, F3 |
| 10 | Branch hygiene | HEAD 8377762 equals `origin/feat/123-…`; `main` at 60fa2f8, untouched; 33 behind `main` and **conflicts** (F1) |

## Type check

```
type-check: FAIL (intent 123, feature)
  error: A live check is owed and not recorded. Do the steps in intents/123-auto-update-branch-from-main/review.md → ## Live check, then set live_checked: <stamp> in intents/123-auto-update-branch-from-main/metadata.yml.
  note:  42 file(s), 1791 line(s) changed outside intents/.
```
The live check is the only error (round 2: 1777 lines; the 14 more are the rework's skill, spawn and test lines). **Coordinator, re-run**: the same.

## Mutants

Each: backed up by copy, patched (CRLF kept), confirmed changed, full `vitest run` in the foreground, restored by copy.

| Mutant | Change | Result | Killing test |
| --- | --- | --- | --- |
| K1 `auto/SKILL.md:405` | the command named inside the brief bullet | killed (1 failed) | update-rules-docs "the list under "The safety rules in every brief" does not name update-branch" |
| K3 `auto/SKILL.md:415` | "never runs update-branch" added to the last bullet | killed (1 failed) | same |
| K2 `auto/SKILL.md:419` | a second `update-branch --check` in the paragraph after the list | passes (2610), as intended | none (correct) |
| K5 `auto/SKILL.md:419` | the command dropped from the own-rule paragraph | killed (1 failed) | same test, `expect(section).toContain('update-branch')` |
| R7 (r2) `auto/SKILL.md:320` | drop "first" from step 7 | killed | update-rules-docs "names it in each of the three steps" |
| N1 `auto/SKILL.md:321` | drop `not clean` | survived (F3) | none |
| N2 `auto/SKILL.md:405` | drop "(the coordinator may merge `main` … you never do)" | survived (F3) | none |
| N3 `spawn/SKILL.md:54` | drop the quoted brief sentence | survived (F3) | none |
| N4 `spawn/SKILL.md:54` | `npm run update-branch` inside the quoted brief | survived (F3) | none |

Round 2's other killed mutants (M6, R1-R4, R6, R8) are on files the rework did not touch; not re-run. The reviewer disclosed a harness incident: its first N1 and N2 runs overlapped and are void; `auto/SKILL.md` was restored and checked against `HEAD` by `git hash-object`, and both re-run one at a time.

## Verified myself vs. taken on trust

- **Verified myself (reviewer):** HEAD 8377762 (nothing checked out); origin's tip equals HEAD; 24 ahead, 33 behind `main`; the merge-tree conflict (F1), §125's merge timed before round 3; `main` has no `update-branch` script and its `deliver --dry-run` runs no merge-tree; a77d9fc and e4de3ea against the amendment and B10, B11, B13, B21; `npm run verify` exit 0, 169 files, 2610 passed, 2 skipped, 17 warnings; `check:intent` as above; the 9 mutants; clean status at the end.
- **Coordinator, re-run:** `npm run verify` exit 0, 169 files, 2610 passed, 2 skipped, 17 warnings; `check:intent` FAIL only on the live check, 42 files, 1791 lines; K1 killed by the §10 test alone (1 failed); N1 survives (2610 passed); `git merge-tree --write-tree main HEAD` exits 1. Restored by copy, status clean. All match the reviewer.
- **Second reading (fresh `heraklios-reviewer`, hunks, spec and plan only):** hunks 1, 2, 4 and 5 agree; hunk 3 agrees, with the objection on step 8 (F2).
- **Taken on trust:** that the origin pushes were made by `push-branch`; round 2's results for files the rework did not touch; round 2's second reading of the unchanged hunks.

# Round 2 (history) — The coordinator brings a clean, locally held intent branch up to date with main by merging main into it

**What changed.** The round-1 rework: B14's case for a rebased `main` is the exact check "`git merge-tree --write-tree main P2` exits 0 and prints `main^{tree}`", failing closed (F1 a, F2, F3); the KonMari agent stamps are 0.1.2 (F4 a); the step-7 update is in step 7 (F5); M6 has a test (F6); the spawn brief, the inbox temp guard and the conflict-report id are fixed (F7-F9).

**Verdict.** rework — every round-1 finding is closed and `p2BringsNothing` held under every probe, but F1 needs your decision: `/auto` §10, the rules copied into every agent brief, names `npm run update-branch`.

**You.** Answer F1 (for example "123 F1 a"); the implementer then makes the move and round 3 runs.

- verdict: rework
- tier: reviewed
- reviewed-commit: 98d0cc9
- round: 2
- sampled: no
- run: auto
- live-check: owed
- diff-read: not-needed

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

# Round 1 (history) — The coordinator brings a clean, locally held intent branch up to date with main by merging main into it

**What changed.** A new `npm run update-branch -- <id>` merges `main` into an intent branch (merge without committing, verify, commit or abort); `deliver` accepts such a merge after `reviewed-commit`; stops, the inbox, the scan, `check:intent`, the policy and five skills describe and use it.

**Verdict.** rework — the clean-merge test can accept content `main` lacks (F1, HIGH), plus 7 findings to rework, 2 of them your decision.

**You.** Answer F1 and F4 (for example "123 F1 a F4 a"); the implementer then reworks, and round 2 runs.

- verdict: rework
- tier: reviewed
- reviewed-commit: cab0eda
- round: 1
- sampled: no
- run: auto
- live-check: owed
- diff-read: not-needed

## Findings

**F1 · HIGH** `scripts/update-branch-io.mjs:207-209`, `REVIEW-POLICY.md:244-247` (B14, G1 b) — the patch-equivalence path accepts a merge that brings unreviewed content into `main`. `git cherry` checks each commit of `main..P2` alone: a local commit and its revert, both rebased by §113 B3, leave P2 = the old commit, `cleanUpdateMerge` returns `{"clean":true}`, and delivering puts the reverted line back on `main` (reproduced by the reviewer, `s123/g1attack.mjs`). The second reading found a second route independently: a patch-id ignores whitespace, so a P2 whose content differs from `main` only in whitespace also passes (reproduced in a scratch repo).
Needs decision:
a) replace the cherry rule with an exact check: `git merge-tree --write-tree main P2` must equal `main^{tree}` (P2 brings nothing `main` lacks); amend B14, plan G1, `REVIEW-POLICY.md` rule 1 and `README.md`; test the revert and whitespace cases · b) drop G1 b, back to G1 a: block whenever P2 is not an ancestor of `main`, recorded under Weak points · c) keep it, and record both cases under Weak points
Recommend a: it keeps G1's benefit, costs one `merge-tree`, and is exact (the reviewer's `s123/g1fix.sh`: the rebased case `yes`, the revert case `no`).

**F2 · MEDIUM** `scripts/update-branch-io.mjs:209` — M10 survives: the clause "no commit in `main..P2` is a merge" has no test, and `git cherry` lists no merge commits.
Needs rework: a test where `main..P2` holds a merge whose parents are each patch-equivalent to `main`, blocking with "is not in main" (or covering whatever F1's decision puts in its place).

**F3 · MEDIUM** `scripts/update-branch-io.mjs:210` (second reading) — `p2Equivalent` reads only stdout of `rev-list --merges` and `git cherry`; a failed command (exit 128, empty stdout) reads as "equivalent". A safety check fails open on an error.
Needs rework: require `code === 0` for both before `p2Equivalent` can be true (moot if F1 a removes them), with a test.

**F4 · LOW** `.claude/skills/{auto,drain,deliver,spawn,konmari}/SKILL.md:6` — the five versions are bumped (auto 0.3.2, drain 0.1.1, deliver 0.1.1, spawn 0.1.2, konmari 0.1.2), against the plan's Assumption "Skill `metadata.version` is not bumped, as §112 did not"; the coordinator's brief asked for the bumps. With the bump, `.claude/agents/heraklios-konmari.md:55` and `.codex/agents/heraklios-konmari.toml:32` still stamp `heraklios/konmari@0.1.1` (second reading).
Needs decision:
a) keep the bumps, amend the plan's Assumption, and move the two KonMari agent stamps to 0.1.2 · b) revert the five bumps, as the plan says
Recommend a: changed skill text carries a new version (§124's precedent); the plan's reason is not a rule.

**F5 · LOW** `.claude/skills/auto/SKILL.md:259-261` — B10.2's update "in step 7, after the KonMari step (5a), before `/live-check`" sits in 5a's preamble; step 7 has no update text, though `:30`, `:121` and `:407` say "step 7". An intent that skips 5a (adjustment, experiment, `konmari: skip`, pre-§61) and a `live check mismatch` resume reach `/live-check` without an update. Found by the reviewer and the second reading.
Needs rework: move it into step 7's "The live check" paragraph ("Before `/live-check`, run the update of step 5 item 1a"); assert it inside `step(7)` in `update-rules-docs.test.mjs`.

**F6 · LOW** `scripts/update-branch-io.mjs:19` — M6 survives: `started` among the states that hold a worktree has no test (the choice is right by B2.3).
Needs rework: a `SessionStart`-only event for the worktree asserting `skipped: session holds it`.

**F7 · LOW** `.claude/skills/spawn/SKILL.md:54` (second reading) — the implementer's brief names `npm run update-branch`; AC10 says no agent file or brief names it.
Needs rework: "the coordinator may merge `main` into the branch between steps, never while you work; you never do".

**F8 · LOW** `scripts/inbox-io.test.mjs:48` — this file's `git` helper has no temp guard, and `loadInbox` now runs `updateCheck` in its repo.
Needs rework: one `assertInTemp(repo)` line.

**F9 · LOW** `scripts/update-branch-lib.mjs:155-160` — `conflictReport` prints the id twice (`main abcdef1 §7 §7: change a`), pinned by `update-branch-lib.test.mjs:150-153`.
Worth a look.

**F10 · LOW** — 9 of the implementer's 10 commits (`7d7f73f`..`bbaac9b`) carry no attribution trailers. A fix would rewrite history and move `reviewed-commit`.
Worth a look (for briefs, not this branch).

## The change

- `scripts/update-branch-lib.mjs` (pure): the B2.1-B2.6 checks as an ordered table, exit codes, the commit message and subject, `parseMergeTree`, `mergeVerdict`, `conflictReport`.
- `scripts/update-branch-io.mjs`: the facts (holder, worktree, operation, session, origin, ahead/behind, prior merge, merge-tree), `--check`, the run (merge without committing, compare `write-tree`, `npm ci` on a lock change, verify, commit or abort with `npm ci` again), and `cleanUpdateMerge` for deliver.
- `scripts/update-branch.mjs`, `package.json`: the CLI and its refusals (a worktree, off `main`, git < 2.38, an unknown intent).
- `scripts/deliver.mjs` (+7) and `deliver-lib.mjs`: commits read along the first-parent line; a clean update merge accepted; "not a clean merge of main: <why>"; the dry run's accepted lines.
- `scripts/stops-lib.mjs`, `inbox-*.mjs`, `tools/orchestrator/state.mjs`: stops `update from main red` and `update from main conflict`; inbox items `update`, `rebase`, `update-by-hand`; the poll passes `--no-merge-check` (G2 a).
- `scripts/scan-lib.mjs`, `sdlc-scan.mjs`, `check-intent.mjs`: `Branch updates from main: <n>` and the `updates from main: <n>` note.
- `scripts/test-support/sandbox-git.mjs`: a git runner bound to one temp root.
- `REVIEW-POLICY.md`, `CLAUDE.md`, `sdlc.md`, `intents/README.md`, the auto, drain, deliver, spawn and konmari skills, `README.md`: the authorisation sentence (identical in four files), rule 1's first-parent reading, the update points.
- Tests: six new files and additions to eleven.

## Read before approving

1. `REVIEW-POLICY.md:218` — the second exception (§123): merging `main` into an intent's own branch through `npm run update-branch -- <id>` is not a merge into `main`. Second reading: agrees.
2. `REVIEW-POLICY.md:244-247` — rule 1 read along the first parent; a clean update merge (two parents; P2 in `main`, or the G1 b cherry rule; `merge-tree` clean with the merge's own tree). Second reading: agrees as written, with the G1 b caveat (F1).
3. `scripts/update-branch-io.mjs:203-219`, `cleanUpdateMerge`. Second reading: safe when P2 is in `main`; accepts whitespace differences on the G1 b path (F1); fails open on a git error (F3).
4. `.claude/skills/auto/SKILL.md:30`, `:121-122`, `:198-211`, `:351-352`, `:407`. Second reading: agrees.
5. `.claude/skills/auto/SKILL.md:259-261`. Second reading: objection, the update sits in 5a, not step 7 (F5).
6. `.claude/skills/drain/SKILL.md:28, 35, 87, 114-118`. Second reading: agrees.
7. `.claude/skills/deliver/SKILL.md:62`, `.claude/skills/konmari/SKILL.md:42,68`. Second reading: agrees.
8. `.claude/skills/spawn/SKILL.md:54`. Second reading: objection, names `update-branch` in a brief (F7).
9. The five skills' `:6` version lines. Second reading: objection, against the plan; the KonMari agent stamps lag (F4).

## Live check

owed by rule 3: a real `npm ci` inside the update (tested only through the `HERAKLIOS_UPDATE_NPM_CI` seam) and AC11 (a real coordinator in auto mode). Steps, in a disposable clone in a temp dir with its push URL set to `DISABLED`, after `npm ci`:
1. [agent] Commit on intent A's branch (worktree there), move `main` by a commit that changes `package-lock.json`, run `npm run update-branch -- <A>` from the clone's main checkout: `updated <old>..<new> (main <h>, +1 commits from main)`; a real `npm ci` ran in the worktree; the tip has two parents; `npm run sessions` shows A `0 behind`.
2. [agent] With `HERAKLIOS_UPDATE_VERIFY='node -e "process.exit(1)"'` on a fresh behind branch whose `main` changes the lock: exit 5, `red`, tip unchanged, `git status --porcelain` empty, no `MERGE_HEAD`, `npm ls` exits 0.
3. [agent] A conflicting `main` for intent B: `npm run update-branch -- <B> --check` exits 4 with `would conflict: <path>`; `npm run inbox` lists `rebase <B>` with `conflict in <path>`.
4. [owner only — an interactive coordinator session in auto mode, its permission check, a push to a local bare origin] `/auto <A>` runs `npm run update-branch` at the round start with no denial and its `push-branch` reaches the bare origin; `/auto <B>` stops with `update from main conflict`, and `npm run inbox` says `rebase B, then /drain`.

## Not checked

- A real `npm ci` and `npm run verify` inside the update (the seams), and AC11 (the live check).
- `git merge` in a worktree against `git merge-tree` from the main checkout with a committed `.gitattributes` built-in driver (`merge=union`); only an untracked one was tested (a disagreement fails safe, `not clean`).
- B9's abort when a leftover update merge also has later hand edits (`git merge --abort` may drop them).
- The inbox's coverage proxy after a run's session has ended.
- Origin push provenance: the reflog cannot tell `push-branch` from a raw push.
- e2e (no `src/` path).

## Earlier rounds

None.

---
Evidence: what the verdict rests on.

## Passes

| # | Pass | Result |
| --- | --- | --- |
| 1 | Intent and plan match | findings: F4 (the plan's Assumption), F5 (B10.2); the implementer's assumptions judged right (`started` holds, an operation reported as itself, the inbox coverage rule, the note only above 0) |
| 2 | Type check | pass |
| 3 | Rulebook fidelity | not applicable (development kit) |
| 4 | Tests prove the rule | findings: F2, F6; 24 mutants, 21 killed, 2 survived, 1 equivalent |
| 5 | Boundary and conventions | pass (`deliver.mjs` +7) |
| 6 | Numbers in prose | pass |
| 7 | Safety (B6, B13, AC4) | findings: F1, F3; no `reset`, `rebase` or `push` in `update-branch*.mjs`; commit only after green; abort on red with `npm ci` again |
| 8 | Guardrails and hygiene | pass (lint 17, cap 17); F8 |
| 9 | Documentation | findings: F5, F7 |
| 10 | Branch hygiene | finding: F10 |

Overlaps (`git merge-tree --write-tree`): `main` clean; §111 clean; §113 conflicts in the deliver skill, `check-intent.mjs`, `deliver-lib.mjs`, `deliver-lib.test.mjs`, `deliver.mjs`, `scan-lib.test.mjs`, `tools/orchestrator/state.mjs`; §125 conflicts in `scan-lib.mjs` and `sdlc-scan.mjs`.

## Type check

```
type-check: PASS (intent 123, feature)
  note:  40 file(s), 1690 line(s) changed outside intents/.
```

## Mutants

| Mutant | Result |
| --- | --- |
| M6 `update-branch-io.mjs:19` drop `'started'` | survived (F6) |
| M10 `update-branch-io.mjs:209` drop the `rev-list --merges` clause | survived (F2) |
| M23 `update-branch-io.mjs:211` initial `parsed.conflict` false | equivalent (an unreadable merge-tree still blocks through `treeEqual`) |
| M1-M5, M24 `update-branch-lib.mjs` (checks table, prior merge, second parent) | killed (update-branch-lib reason tests, mergeVerdict, update-branch) |
| M7-M9, M11-M13 `update-branch-io.mjs` (write-tree, `npm ci`, tree equality, cherry `+`, leftover merge) | killed (update-branch "not clean (B3)…", "B4…", deliver-update "hand-edited line", "not in main", "another merge in progress…") |
| M14 `deliver.mjs:161`, M15 `deliver-lib.mjs:116` | killed (deliver-update "delivers a branch updated after its review…", deliver-lib "a merge not marked clean is never accepted") |
| M16-M19 stops and inbox | killed (inbox-lib cases) |
| M20 `update-branch.mjs:29`, M21 `check-intent.mjs:175`, M22 `inbox-io.mjs:70` | killed (update-branch refusals, check-intent, inbox-io and inbox-update) |

## Verified myself vs. taken on trust

- **Reviewer:** HEAD cab0eda; the whole `git diff main...HEAD`; `npm run verify` exit 0, 169 files, 2601 passed, 2 skipped, lint 17; `check:intent` PASS (40 files, 1690 lines); 24 mutants on the full suite, restored by copy, `git status --short` clean; the F1 attack and the proposed fix in temp repos; `merge-tree` against `main`, §111, §113, §125; trailers per commit; the reflog of `origin/feat/123-…`; `--sample-due auto --exclude 123` prints `sampled: yes` (nth 54), not applicable to a rework.
- **Second reading:** the nine hunks above at cab0eda, given only the spec and plan; found F1's whitespace route, F3 and F7 independently.
- **Coordinator, re-run:** `npm run verify` exit 0, 169 files, 2601 passed, 2 skipped, lint 17; `npm run check:intent` PASS (40 files, 1690 lines); M6 and M10 on the full suite: both survive (2601 passed); `git status --short` clean. Matches the reviewer.
- **Taken on trust:** that the two origin pushes were `push-branch`; §112's `describeBranch` semantics.
