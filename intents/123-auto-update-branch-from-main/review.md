<!-- generated-by: heraklios/review@0.4.0 -->
# §123 review, round 3 — The coordinator brings a clean, locally held intent branch up to date with main by merging main into it

**What changed.** Round 2's rework (a77d9fc): `/auto` §10's brief bullet no longer names `update-branch`, and the coordinator's own rule is a paragraph after the list (F1 a), pinned by a docs test; step 7 lists `not clean` as a stop (F4); `/spawn` quotes the brief's sentence (F3).

**Verdict.** rework — the reviewer's verdict was escalate (round 2's findings closed; the new test kills the mutant it was written for), but the second reading objects to step 8 (F2: `not clean` missing), a one-word mechanical fix; round 3 was the last, so the run is out of rounds. Separately, since §125 merged, the branch conflicts with `main` (F1).

**You.** Say how F2 is fixed (for example "123 F2 by hand") and how `main` comes in (F1: a merge of `main` into the branch, resolved, as for §111 and §113); the round after that is by hand. Then the live check, still owed.

verdict: rework
tier: reviewed
reviewed-commit: 8377762
round: 3
sampled: no
run: auto
live-check: owed
diff-read: not-needed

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
