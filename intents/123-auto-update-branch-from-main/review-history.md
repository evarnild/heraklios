<!-- generated-by: heraklios/review@0.4.0 -->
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
