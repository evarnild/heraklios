<!-- generated-by: heraklios/review@0.4.0 -->
# §127 review, round 3 — A delivery that records the live check finishes its cleanup without a second run

**What changed.** `npm run deliver` pushes the intent's branch through `push-branch` before the merge, and again before `git branch -d` when the branch is already in `main`, so a `--live-checked` delivery finishes in one run.

**Verdict.** attest — no finding needs rework; approve if you agree (Attested tier: this report is the review).

**You.** Read this report, then say `/deliver 127`. No live check is owed. A full read of the diff after the merge is due (`sampled: yes`).

verdict: attest
tier: attested
reviewed-commit: b3480fc9
round: 3
sampled: yes
run: auto
live-check: not-needed
diff-read: not-needed

## Findings

Round 2's F1 is fixed: the new test fails when a branch with nothing to push is pushed anyway. Nothing new was found. The three notes below are round 2's F2 to F4, which still stand because no script changed.

**F1 · MEDIUM** `scripts/deliver-cleanup.mjs:132` — `deliver <id> --cleanup` deletes the local branch and `origin/<b>` when the merge is only on the local `main`.
- This happens when a delivery merged, then stopped at `verify` or at the push of `main`, and someone runs `--cleanup`. The work is then only on the unpushed local `main`.
- It is older than this change for a fully pushed branch. For a `--live-checked` delivery, the bug fixed here used to block it by accident.
- It follows the decision "F1 a" and §112 B17, which both say "in `main`". No report text or skill advises `--cleanup` in that state.

Blocks: no
Worth a look (no change needed). It deserves its own fix intent.

**F2 · LOW** `scripts/deliver.mjs:257` — `--dry-run --cleanup` on an unmerged branch with an unpushed commit says "would push `<b>` first", but the real `--cleanup` refuses and pushes nothing. The dry run changes nothing.

Blocks: no
Worth a look (no change needed).

**F3 · LOW** `scripts/deliver-lib.mjs:401` — three limits accepted in rounds 1 and 2.
- A maintainer who does not hold the intent stops at `push-branch` when there is a live check to record. After `npm run hold`, a re-run finishes.
- When the other computer really pushed during the delivery, the advised `--cleanup` stops at `start`. Both branches are kept.
- `README.md` and `CLAUDE.md` do not say that `deliver` pushes the intent branch (G5 a).

Blocks: no
Worth a look (no change needed).

## The change

- `scripts/deliver-lib.mjs` — two pure functions (plan step 1; G2, G3).
  - `branchPushVerdict` turns `push-branch`'s exit status into done, note, stop or left.
  - `branchDeleteRefusal` writes the text for a refused `git branch -d`, with safe commands and no `-D`.
- `scripts/deliver-cleanup.mjs` — the git half (steps 2 to 4; G1, G3, G4).
  - `pushBranchIfBehind` runs `push-branch` when `origin/<b>` exists and is strictly behind.
  - `removeBranches` pushes a branch that is already in `main`, then runs `branch -d`, then deletes the remote branch.
  - `branchPushDryNote` says what a dry run would push.
- `scripts/deliver.mjs` — pushes after the live-check step, prints the dry-run lines, keeps the session log to one line per event, and explains both pushes in the header (steps 2, 4, 5).
- `scripts/deliver-branch-push.test.mjs` (new) — nine end-to-end cases on two clones and a bare origin. **New in this round:** a branch equal to `origin/<b>`, held by another maintainer, is delivered without any push.
- `scripts/deliver-lib.test.mjs` — unit tests for the two pure functions.
- `intents/127-…/` — plan answers and progress, the earlier reports and the run fields.

## Read before approving

None is required: no file in the diff is on a Reviewed path, and the run has no HIGH or CRITICAL finding. For reference, this round's only code change, `scripts/deliver-branch-push.test.mjs:202-211`:

```js
  it('leaves a branch with nothing to push alone, also for an intent another person holds', () => {
    const s = setup({ holder: 'anna@her-laptop', liveChecked: '2026-10-01' });
    expect(s.local()).toBe(s.origin(`refs/heads/${BRANCH}`));
    const r = s.deliver();
    expect(r.status, text(r)).toBe(0);
    expect(r.stdout).toMatch(/done\s+remove/);
    expect(r.stdout).not.toContain('push-branch');
    expect(s.local()).toBeNull();
    expect(s.origin(`refs/heads/${BRANCH}`)).toBeNull();
  });
```

It proves what round 2 asked for, for the right reason. With P3a it fails with `STOPPED push-branch refused: §8 is held by …`, the harm round 2 described.

The set-up hides nothing:
- The second line checks that both branches are equal before the delivery.
- `git push -u` is needed because `push-branch` refuses another holder's intent. It sets the same upstream.
- I also ran the case without the other holder. It passes on today's code. With P3a it fails on the `not.toContain('push-branch')` line, so the proof does not depend on the holder refusal.

## Live check

- not needed — the diff touches only `scripts/**` and `intents/**`, so rules 1 and 2 do not apply. Rule 3 does not either: every changed behaviour is git against a bare origin, which the tests exercise end to end. The credential path is `push-branch.mjs`, unchanged.

## Not checked

- A real push to GitHub from inside `deliver` (credentials, network). Only bare local origins were used.
- `push-branch` killed, or reaching its 60 s cap, inside a delivery. The null status is unit-tested only.
- Git versions other than this machine's.
- A push from the other computer in the short time between the last fetch and the remote delete. §112 F12 records that window as open; this change does not widen it.
- A holder that changes between the merge and the remove step.
- A session or editor holding the worktree open while the push at `remove` fails.
- The orchestrator's Ship button with the new report lines.
- This intent's own delivery starts with `main`'s old scripts, so it does not get the fix. If a commit on this branch is not pushed when `/deliver 127` starts, `remove` stops as the intent describes. Run `npm run push-branch -- 127` after the last commit.
- Two open branches also change `deliver`. A trial merge with §128 is clean. With §116 it conflicts in `scripts/deliver-lib.test.mjs`, for whichever merges second. I did not test either combination.
- `npm run e2e`: not called for. No `src/` or `e2e/` path changed.

## Earlier rounds

- r2: rework — F1 fixed (P3a killed), F2 to F4 accepted as they are (now F1 to F3)
- r1: rework — F1 decided a (the maintainer) and fixed, F2 fixed (M19, M23, M24, M33, M34 killed), F3 fixed, F4 to F6 accepted as they are

---
Evidence: what the verdict rests on.

## Passes

The three scripts and `deliver-lib.test.mjs` are unchanged since round 2 (913d5cf4). For those lines I carried over round 2's reading in passes 1, 5, 7, 9 and 10. The new test case, the progress entry and the update merge were read fresh.

| # | Pass | Result |
| --- | --- | --- |
| 1 | Intent and plan match | pass — the rework is the one test round 2 asked for, no unplanned scope; the rest carried over |
| 2 | Type check | pass |
| 3 | Rulebook fidelity | not run — kit tooling, no game rule |
| 4 | Tests prove the rule | pass — P3a is killed; the six survivors are equivalent or accepted |
| 5 | Engine/presentation boundary and conventions | pass — no `src/` file touched (carried over) |
| 6 | Numbers in prose | pass — the new progress entry's counts (9, 75, 40) and its four killed mutants reproduce |
| 7 | Documentation | pass — the header comment is accurate; the rest is F3, as decided in G5 a (carried over) |
| 8 | Guardrails and hygiene | pass — 17 warnings at the cap of 17, cap not raised, no dependency added |
| 9 | Repository-specific footguns | pass — no drift, AI or map code; a failed push returns before `-d` (carried over) |
| 10 | Architecture | pass — principles 12 and 15 hold: pure verdicts in the lib, git in `deliver-cleanup` (carried over) |

Tier: Attested by the path table (`scripts/**`). `review_tier:` is empty and no finding raises it.

**`main`'s 15 new commits** touch only `intents/69-…` and `intents/137-…`. Nothing the code relies on changed. §137's approved plan will make old live-check approvals stop counting. As I read its rule, the approval in the new test case still counts, because only a `review.md` commit follows it.

## Type check

```
type-check: PASS (intent 127, fix)
  note:  5 file(s), 427 line(s) changed outside intents/.
  note:  updates from main: 3
```

Exit 0.

## Mutants

14 mutants run this round: 8 killed, 6 survived. Each ran against `deliver-branch-push` (BP), `deliver-lib` (LIB) and `deliver.test.mjs` (DT), 124 tests, all green without a mutant.

Another 30 killed mutants are carried over from round 2, because the scripts are identical and no assertion was removed. The survivors do not need a new full-suite run: round 2 ran the full suite on the same scripts, and only BP gained a test since.

| Mutant | Result |
| --- | --- |
| N4b `deliver.mjs:370` log detail empty instead of `complete` | survived — a word in the session log, older than this change; accepted in round 2 |
| N5 `deliver-cleanup.mjs:132` compare with `origin/main`, not `main` | survived — differs only when `main` is not pushed, which is F1's state; accepted in round 2 |
| P4 `deliver-cleanup.mjs:71` drop the ancestor check | survived — `start` stops this state first; accepted in round 1 |
| M12 `deliver.mjs:257` `pending` without `&& !merged` | survived — a dry-run line only; accepted in round 1 |
| M21 `deliver-cleanup.mjs:69` drop the "local ref exists" check | survived — equivalent |
| M22 `deliver-cleanup.mjs:69` drop `!loc.branchExists` | survived — equivalent |
| P3a `deliver-cleanup.mjs:96` condition reduced to "origin/<b> exists" | killed by BP nothing to push (the new case), and by no other test in these files |
| P3b `deliver-cleanup.mjs:96` always push | killed by BP never pushed, BP nothing to push; DT skipped when origin has no such branch |
| P3c `deliver-cleanup.mjs:133` P3a at the remove step only | killed by BP nothing to push |
| N1 `deliver-cleanup.mjs:133` drop the "in `main`" condition | killed by BP refuses `--cleanup` |
| M23 `deliver-cleanup.mjs:81` dry note without the "origin has it" check | killed by BP never pushed |
| N4 `deliver.mjs:370` the `?? 'complete'` default removed | killed by DT records the live check, merges, … (the session event is not written) |
| P1 `deliver.mjs:304` drop the push before the merge | killed by BP one run, rejected, unreachable |
| P2 `deliver-cleanup.mjs:133` drop the push before `-d` | killed by BP unreachable, `LEFT` |
| N2, N3, N6, N7, M10, M11, M13 to M20, M24 to M34, P5 to P9 | killed in round 2, carried over (30; see `review-history.md`) |

Round 2 lists N4 as survived. That is true of the form N4b. Removing the default altogether is killed.

**Do the tests prove the fix?** Yes: the reported bug, the rejected, unreachable and `LEFT` paths, the unmerged `--cleanup`, and now "nothing to push means no push".

## Verified myself vs. taken on trust

- `npm run verify` (`VITEST_MAX_WORKERS=4`): exit 0; 177 test files, 2806 passed, 2 skipped; lint 17 problems (0 errors, 17 warnings). That is one test more than round 2.
- `npm run check:intent`: PASS, exit 0.
- Since 913d5cf4, `git diff` outside `intents/` shows one file: `scripts/deliver-branch-push.test.mjs`, 24 lines added and 4 removed. No existing assertion changed.
- The update merge ac9f01cc is clean: it has exactly the tree `git merge-tree` gives for its two parents, and its second parent is `main`'s head. It brought in none of this intent's files.
- Single files: `deliver-branch-push` 9, `deliver-lib` 75, `deliver` 40, all passed.
- Sampling after `git fetch -q origin`: the 57th approved auto change, every 3rd is due, so `sampled: yes`. Delivery recounts it on the merged `main`.
- **One mutant batch died without output**, for a reason I did not find, and left a mutated copy of `deliver-branch-push.test.mjs` in the worktree for about 12 minutes. I restored it from my copy and re-ran every mutant of that batch in small groups. No result above comes from the failed batch.
- I also ran `deliver-sync` and `deliver-update` once while a mutant was in place, so I do not count that run. Both files passed in the clean `verify`.
- Working tree: mutants were put in and restored by copy. The four files match their copies byte for byte, and `git status --short` is empty at b3480fc9. In the real repository I ran one `git fetch`, and `git merge-tree`, which writes loose objects only. Nothing was committed, pushed, delivered or deleted.
- Carried over from round 2, not repeated: its sandbox deliveries and the 30 killed mutants.
- **Coordinator, re-run:** `npm run verify`: exit 0, 177 test files, 2806 passed, 2 skipped, lint 17 warnings. The same as the reviewer's.
- **Coordinator, re-run:** `npm run check:intent`: PASS, the same text.
- **Coordinator, re-run:** the six survivors over the full suite, N4b, N5, P4, M12 and M21 together and M22 alone: 2806 passed each time, so all six still survive.
- **Coordinator, re-run:** P3a, P3b, N1 and M23 one at a time: all four killed, P3a by the new case only. Files restored from copies; the worktree is clean.
- **Coordinator:** the new test case and its set-up read line by line.
- On trust: that `push-branch` works against GitHub, and the gate stamps in `metadata.yml`.

## KonMari check

`konmari.md`: outcome: nothing to tidy. The step made no commit except its record (52d832bb).

- **Coordinator, re-run:** `git diff b3480fc9..52d832bb` outside `intents/` is empty, so the code is the code of the `npm run verify` above (2806 passed, lint 17 warnings). That run was not repeated.
- **Coordinator, re-run:** `npm run check:intent`: PASS.
- No killed mutant to re-apply and no commit for a reviewer to read: no script or test changed.
