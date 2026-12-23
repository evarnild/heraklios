<!-- generated-by: heraklios/review@0.4.0 -->
# Round 2 (history) — A delivery that records the live check finishes its cleanup without a second run

**What changed.** `npm run deliver` pushes the intent's branch through `push-branch` before the merge, and again before `git branch -d` when the branch is already in `main`, so a `--live-checked` delivery finishes in one run.

**Verdict.** rework — 1 finding needs rework, 0 of them your decision.

**You.** Nothing to decide: F1 is one missing test, which the auto run gives to the implementer. Round 3 is the last round.

- verdict: rework
- tier: attested
- reviewed-commit: 913d5cf4
- round: 2
- sampled: no
- run: auto
- live-check: not-needed
- diff-read: not-needed

## Findings

Round 1's F1, F2 and F3 are fixed. The code does what the plan says in every delivery I ran. What is missing is one proof.

**F1 · MEDIUM** `scripts/deliver-cleanup.mjs:96` — no test proves that a branch with nothing to push is left alone. Mutant P3a (push whenever `origin/<b>` exists) now survives the full suite.
- The plan lists this mutant as a target that a test must fail. Step 2 says the push happens only when `origin/<b>` "differs from `<b>`".
- In round 1, two tests of `deliver.test.mjs` killed it, by accident: they run `--cleanup` after the local branch is gone. The new "in `main`" check returns first in that case, so they no longer reach the line.
- The mutant does harm. I ran both versions on an intent another computer holds, with nothing to push. Today's code delivers it, exit 0. With P3a it stops: `STOPPED push-branch refused: §8 is held by …`, exit 1.
- Today's code is right. Only the test is missing.

Blocks: yes
Needs rework: add one case to `deliver-branch-push.test.mjs`. Deliver a branch that equals `origin/<b>` and needs no new live-check commit. Expect exit 0, `done remove`, and no `push-branch` in the output. In my sandbox that output has no such line on today's code, and has `done push-branch up to date` with P3a. Giving the intent another holder in the same case also pins the behaviour above.

**F2 · MEDIUM** `scripts/deliver-cleanup.mjs:132` — `deliver <id> --cleanup` deletes the local branch and `origin/<b>` when the merge is only on the local `main`.
- The state: a delivery merged locally, then stopped at `verify` or at the push of `main`. Then someone runs `--cleanup`.
- After a red verify, the next `deliver <id>` stops for good: `the branch for §8 does not exist and main has no merged: record for it`. The work is then only on the unpushed local `main`. Nothing is lost while that merge stays.
- This is older than the change. `main`'s scripts do the same for a branch with no unpushed commit. For a `--live-checked` delivery they refused, but only because of the bug this intent fixes. That accidental guard is now gone.
- It follows the decision "F1 a" and §112 B17, which both say "in `main`", not "in `origin/main`". No report text and no skill advises `--cleanup` in that state.

Blocks: no
Worth a look (no change needed). It deserves its own fix intent: `--cleanup` should refuse until `origin/main` holds the branch. Changing line 132 alone would not be enough, because `-d` also accepts a fully pushed branch.

**F3 · LOW** `scripts/deliver.mjs:257` — `--dry-run --cleanup` on an unmerged branch with an unpushed commit says "would push `<b>` first". Since the rework, the real `--cleanup` refuses and pushes nothing.
The dry run already ignored `--cleanup` on `main`'s scripts: it lists the merge, verify and push steps too. It changes nothing.

Blocks: no
Worth a look (no change needed).

**F4 · LOW** `scripts/deliver-lib.mjs:401` — round 1's F4 to F6 still stand, as accepted.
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
  - `removeBranches` pushes, then runs `branch -d`, then deletes the remote branch. **New in this round:** it pushes only a branch already in `main` (decision "F1 a").
  - `branchPushDryNote` says what a dry run would push.
- `scripts/deliver.mjs` — pushes after the live-check step, prints the dry-run lines, and explains both pushes in the header (steps 2, 4, 5). **New in this round:** the session log gets only the first line of what is left.
- `scripts/deliver-branch-push.test.mjs` (new) — eight end-to-end cases on two clones and a bare origin. **New in this round:** the unmerged `--cleanup` case and the missing assertions.
- `scripts/deliver-lib.test.mjs` — unit tests for the two pure functions, one of them new.
- `intents/127-…/` — plan answers and progress, the round 1 report, and the run fields.

## Read before approving

None is required: no file in the diff is on a Reviewed path, and the run has no HIGH or CRITICAL finding. For reference, the hunk that fixes round 1's F1, `scripts/deliver-cleanup.mjs:130-138`:

```js
function removeBranches(root, id, loc, parts) {
  const b = loc.branch;
  const inMain = gitOk(root, 'merge-base', '--is-ancestor', `refs/heads/${b}`, 'main');
  const pushed = inMain ? pushBranchIfBehind(root, loc) : null;
  if (pushed) {
    const v = branchPushVerdict({ ...pushed, branch: b, id, at: 'remove' });
    parts.push(v.text);
    if (v.kind === 'left') return v.left;
  }
```

An unmerged branch is no longer pushed, so `git branch -d` still refuses it. Mutant N1 (drop the condition) is killed. A missing local branch makes the check false, so nothing is pushed.

## Live check

- not needed — the diff touches only `scripts/**` and `intents/**`, so rules 1 and 2 do not apply. Rule 3 does not either: every changed behaviour is git against a bare origin, which the tests and my sandbox runs exercise. The credential path is `push-branch.mjs`, unchanged.

## Not checked

- A real push to GitHub from inside `deliver` (credentials, network). Only bare local origins were used.
- `push-branch` killed, or reaching its 60 s cap, inside a delivery. The null status is unit-tested only.
- Git versions other than this machine's.
- A push from the other computer in the short time between the last fetch and the remote delete. §112 F12 records that window as open; this change does not widen it.
- A holder that changes between the merge and the remove step.
- A session or editor holding the worktree open while the push at `remove` fails.
- The orchestrator's Ship button with the new report lines.
- `npm run e2e`: not called for. No `src/` or `e2e/` path changed (confirmed).

## Earlier rounds

- r1: rework — F1 decided a (the maintainer) and fixed, F2 fixed (M19, M23, M24, M33, M34 killed), F3 fixed, F4 to F6 accepted as they are

---
Evidence: what the verdict rests on.

## Passes

| # | Pass | Result |
| --- | --- | --- |
| 1 | Intent and plan match | pass — both outcomes hold, the rework is what "F1 a" says, no unplanned scope |
| 2 | Type check | pass |
| 3 | Rulebook fidelity | not run — kit tooling, no game rule |
| 4 | Tests prove the rule | findings (1): F1 |
| 5 | Engine/presentation boundary and conventions | pass — no `src/` file touched; one log event is one line again |
| 6 | Numbers in prose | pass — the rework entry's test counts (8, 75, 40, 31, 9) and its failing-first output reproduce |
| 7 | Documentation | pass — the header comment is accurate; the rest is F4, as decided in G5 a |
| 8 | Guardrails and hygiene | pass — 17 warnings at the cap of 17, cap not raised, no dependency added |
| 9 | Repository-specific footguns | pass — no drift, AI or map code; a failed push returns before `-d` |
| 10 | Architecture | pass — principles 12 and 15 hold: pure verdicts in the lib, git in `deliver-cleanup` |

Tier: Attested by the path table (`scripts/**`). `review_tier:` is empty and no finding raises it.

## Type check

```
type-check: PASS (intent 127, fix)
  note:  5 file(s), 407 line(s) changed outside intents/.
  note:  updates from main: 2
```

Exit 0.

## Mutants

42 mutants: 35 killed, 7 survived. Each ran against `deliver-branch-push` (BP) and `deliver-lib` (LIB) tests. The seven survivors then ran over the full suite: N4, N5, P4, M12 and M21 together, then M22, then P3a. Each run gave 2805 passed, 2 skipped. N = new this round, P = the plan's targets, M = round 1's.

| Mutant | Result |
| --- | --- |
| P3a `deliver-cleanup.mjs:96` condition reduced to "origin/<b> exists" | survived — rework kills it (F1) |
| N4 `deliver.mjs:370` log detail without the `complete` default | survived — a word in the session log, older than this change; accepted |
| N5 `deliver-cleanup.mjs:132` compare with `origin/main`, not `main` | survived — differs only when `main` is not pushed, which is F2's state; accepted |
| M12 `deliver.mjs:257` `pending` without `&& !merged` | survived — a dry-run line only; accepted in round 1 |
| P4 `deliver-cleanup.mjs:71` drop the ancestor check | survived — `start` stops this state first; accepted in round 1 |
| M21 `deliver-cleanup.mjs:69` drop the "local ref exists" check | survived — equivalent |
| M22 `deliver-cleanup.mjs:69` drop `!loc.branchExists` | survived — equivalent |
| N1 `deliver-cleanup.mjs:133` drop the "in `main`" condition | killed by BP refuses `--cleanup` |
| N2 `deliver-cleanup.mjs:133` condition inverted | killed by BP unreachable, `LEFT`, refuses `--cleanup` |
| N3 `deliver.mjs:370` whole `left` text in the log | killed by BP `LEFT` |
| N6 `deliver-lib.mjs:402` no next command at `remove` | killed by BP `LEFT`; LIB |
| N7 `deliver-lib.mjs:401` no "Nothing was merged" text | killed by BP rejected; LIB |
| M19 `deliver-lib.mjs:407` drop the `/branch -D/` filter | killed by LIB |
| M23 `deliver-cleanup.mjs:81` dry note without the "origin has it" check | killed by BP never pushed |
| M24 `deliver-cleanup.mjs:85` dry note always | killed by BP dry run |
| M33 `deliver-cleanup.mjs:165` `LEFT` skips `removeEvidence` | killed by BP `LEFT` |
| M34 `deliver-cleanup.mjs:137` `LEFT` also deletes the remote branch | killed by BP `LEFT` |
| P1 `deliver.mjs:304` drop the push before the merge | killed by BP one run, rejected, unreachable |
| P2 `deliver-cleanup.mjs:133` drop the push before `-d` | killed by BP unreachable, `LEFT` |
| P3b `deliver-cleanup.mjs:96` always push | killed by BP never pushed |
| P5 `deliver-lib.mjs:395` status 3 is a stop | killed by BP unreachable, `LEFT`; LIB |
| P6 `deliver-lib.mjs:394` status 1 goes on | killed by BP rejected, `LEFT`; LIB |
| P7 `deliver-cleanup.mjs:137` `LEFT` falls through to `-d` | killed by BP `LEFT` |
| P8 `deliver-lib.mjs:407` no hint stripping | killed by BP other refusal, refuses `--cleanup`; LIB |
| P9 `deliver.mjs:257` no dry note | killed by BP dry run |
| M10 `deliver.mjs:290` the stop is not thrown | killed by BP rejected |
| M11 `deliver.mjs:291` the report line is dropped | killed by BP one run, unreachable |
| M13 `deliver.mjs:259` no "would push first" | killed by BP dry run |
| M14 `deliver.mjs:266` no `note push-branch` | killed by BP dry run |
| M15 `deliver-lib.mjs:394` null status counts as done | killed by LIB |
| M16 `deliver-lib.mjs:395` null status counts as unreachable | killed by LIB |
| M17 `deliver-lib.mjs:391` prefix not stripped | killed by BP one run, rejected, `LEFT`; LIB |
| M18 `deliver-lib.mjs:391` no fallback text | killed by LIB |
| M20 `deliver-lib.mjs:407` drop the `hint:` filter | killed by BP other refusal; LIB |
| M25 `deliver-cleanup.mjs:84` "1 commits" | killed by BP dry run |
| M26 `deliver-cleanup.mjs:72` count reversed | killed by five BP tests |
| M27 `deliver-cleanup.mjs:136` push text not reported | killed by BP unreachable, `LEFT` |
| M28 `deliver-cleanup.mjs:143` git's raw refusal text | killed by BP other refusal, refuses `--cleanup` |
| M29 `deliver-cleanup.mjs:98` stderr dropped | killed by BP rejected, `LEFT` |
| M30 `deliver-cleanup.mjs:169` branch leftover not reported | killed by BP `LEFT` |
| M31 `deliver-cleanup.mjs:135` `at: 'merge'` at `remove` | killed by BP `LEFT` |
| M32 `deliver.mjs:289` `at: 'remove'` before the merge | killed by BP rejected, unreachable |

A rework must kill P3a (`deliver-cleanup.mjs:96`).

**Do the tests prove the fix?** Yes for the reported bug, the rejected, unreachable and `LEFT` paths, and the unmerged `--cleanup`. No for "nothing to push means no push" (F1).

## Verified myself vs. taken on trust

- `npm run verify` (`VITEST_MAX_WORKERS=3`): exit 0; 177 test files, 2805 passed, 2 skipped; lint 17 problems (0 errors, 17 warnings).
- `npm run check:intent`: PASS, exit 0.
- The update merge f4424572 has exactly the tree `git merge-tree` gives for its two parents.
- Round 1's F1, one scenario on three copies of the scripts (a pushed, unmerged branch, one unpushed commit, no worktree, `deliver 8 --cleanup`):

| Scripts | Result |
| --- | --- |
| `main` | `STOPPED remove`, exit 1, nothing changed; the text names `git branch -D` |
| round 1 | pushed the commit, deleted the local branch, exit 0 |
| this head | `STOPPED remove`, exit 1; local branch, its commit and `origin/<b>` unchanged; safe text |

- Other sandbox runs of this head (two clones, a bare origin, scripts copied out of the repository):

| State | Result |
| --- | --- |
| `--live-checked`, all reachable | every step done in one run; worktree and both branches gone |
| branch push rejected before the merge | stops, both `main`s unchanged; the re-run finishes |
| origin unreachable for both pushes | note, then stops at `push`; the re-run finishes |
| unreachable for the branch push only | `done remove` in one run |
| unreachable again at `remove` | `LEFT`, both branches kept; `--cleanup` finishes |
| rejected at `remove` | `LEFT`; a plain re-run says the same; `--cleanup` finishes; a second `--cleanup` is harmless |
| the other computer pushed before the start | stops at `start`, with and without `--cleanup`; nothing changed |
| the other computer pushes during verify, first push made | local branch deleted; its commit on `origin/<b>` is kept, `LEFT` |
| the other computer pushes during verify, first push failed | `LEFT`, both branches kept |
| the other computer deletes `origin/<b>` before the start | delivers; nothing is pushed back |
| the other computer deletes `origin/<b>` during verify, first push failed | the push puts it back, then `remove` deletes it; ends clean |
| branch checked out in another folder | recorded, pushed and removed there |
| detached worktree, `--live-checked` | stops at `live-check`; nothing changed |
| no worktree, or its folder deleted by hand | delivers |
| `feat/80-t8` and `feat/88-t8` beside `feat/8-t8`, each with an unpushed commit | neither is pushed or deleted |
| `--dry-run`, with `--live-checked` or `--cleanup` | refs, config, files and session log identical before and after |
| `main` behind `origin/main` | fast-forwarded first, then delivers |
| `origin/main` holds the pushed part, one local commit is not pushed, `--cleanup` | refuses; the commit is kept |
| `--cleanup`, unmerged, fully pushed | the local branch is deleted, `origin/<b>` kept; round 1 saw the same on `main`'s scripts |
| `--cleanup`, unmerged, worktree present | refused; nothing changed |
| `--cleanup`, merged only on the local `main` | both branches deleted (F2); compared with `main`'s scripts |

- No report from this head named `git branch -D`.
- Sampling forecast after `git fetch -q origin`: the 57th approved auto change, so `sampled: yes` would be due. This verdict is `rework`, so the header says `no`; recount in the approving round.
- Working tree: mutants were put in and restored by copy. The three scripts match their backups byte for byte, and `git status --short` is empty at 913d5cf4. In the real repository I ran only one `git fetch` and read-only git commands: nothing was committed, pushed, delivered or deleted.
- On trust: that `push-branch` works against GitHub, and the gate stamps in `metadata.yml`.
- **Coordinator, re-run:** `npm run verify`: exit 0, 177 test files, 2805 passed, 2 skipped, lint 17 warnings. The same as the reviewer's.
- **Coordinator, re-run:** `npm run check:intent`: PASS, exit 0, the same text as above.
- **Coordinator, re-run:** the seven survivors in three full suites (P3a; N4, N5, P4, M12 and M21 together; M22): 2805 passed, 2 skipped each time, so all seven still survive. P3a is F1.
- **Coordinator, re-run:** the mutants the rework says it kills, against the two test files: N1, M19, M23, M24, M33 and M34 are each killed by one test, the one the table names. Files restored from copies; the worktree is clean.
- **Coordinator:** not repeated: the sandbox runs and the other 29 killed mutants.

# Round 1 (history) — A delivery that records the live check finishes its cleanup without a second run

**What changed.** `npm run deliver` now pushes the intent's branch through `push-branch` before the merge and again before `git branch -d`, so a `--live-checked` delivery finishes in one run, and its stops no longer name `git branch -D`.

**Verdict.** rework — 3 findings need rework, 1 of them your decision.

**You.** Nothing open: F1 is answered in `plan.md` → Answers and amendments.

- verdict: rework
- tier: attested
- reviewed-commit: 7e87e6f9
- round: 1
- sampled: no
- run: auto
- live-check: not-needed
- diff-read: not-needed

## Findings

**F1 · MEDIUM** `scripts/deliver-cleanup.mjs:129` — `deliver <id> --cleanup` on an **unmerged** branch now deletes the local branch, where it used to refuse.
`--cleanup` skips the merge steps and checks nowhere that the branch is in `main`; `git branch -d` was the only guard. `-d` accepts a branch that is merged into its upstream, and the new push makes that true just before `-d` runs.
- Sandbox: a pushed branch with one unpushed commit, no worktree, not merged, then `deliver 8 --cleanup`.
- `main`'s scripts: `STOPPED remove … not fully merged`, exit 1, nothing changed.
- This branch: `LEFT remove  pushed 75db54a..e6538da to origin/feat/8-t8; deleted branch feat/8-t8; LEFT origin/feat/8-t8 (its tip is not in main)`, exit 0.

No commit is lost, because `origin/<b>` holds them all. With a worktree present, spawn's `--remove` still refuses first. `deliver.test.mjs` pins the old refusal ("refuses --cleanup on a branch that is not merged, and keeps it"), but only for a branch that was never pushed.
Needs decision:
a) in `removeBranches`, push only when `<b>` is already in `main` (`git merge-base --is-ancestor <b> main`), and add a test for a pushed, unmerged branch with an unpushed commit · b) keep it as is, since origin holds the commits, and say so in the comment · c) make `--cleanup` refuse every unmerged branch before touching anything. This also closes an older case: a fully pushed, unmerged branch already loses its local copy on `main`'s scripts.
Recommend a: it restores the old refusal and narrows G1's condition by one clause. I tried it in a scratch copy: the unmerged case stops again with the new safe text, and a delivery whose first push failed still ends `done remove`. c goes beyond this fix. → taken: a

**F2 · MEDIUM** `scripts/deliver-branch-push.test.mjs`, `scripts/deliver-lib.test.mjs` — five behaviours the plan names are not proven: their mutants survive the full suite. The code is right today in the four I ran by hand or read; only the tests are missing.
Needs rework: add these assertions, each of which kills the named mutant.
- **M19** (`deliver-lib.mjs:407`): give `branchDeleteRefusal` a line that names `git branch -D` without a `hint:` prefix. Plan step 1 asks for both filters.
- **M23** (`deliver-cleanup.mjs:81`): `--dry-run --live-checked ok` on a never-pushed branch prints no `push-branch` line and no `would push`.
- **M24** (`deliver-cleanup.mjs:85`): `--dry-run` without `--live-checked` on a branch equal to `origin/<b>` prints no `push-branch` line.
- **M33** (`deliver-cleanup.mjs:162`): in the `LEFT` case, create `heraklios-wt/live-checks/8-r1` and expect it gone (plan step 3: "still run `removeEvidence`").
- **M34** (`deliver-cleanup.mjs:134`): let the sandbox hook decline updates of `feat/*` but allow deletes (`new` all zeros). The `LEFT` case then really proves that `origin/<b>` is kept; today the hook would also decline the delete.

**F3 · LOW** `scripts/deliver.mjs:370` — a rejected push at `remove` writes a multi-line `detail` into the session log, so one event prints as three lines in `npm run sessions -- --log`.
Seen in the sandbox: the `shipped` event is followed by loose `Look first:` and `git log fe` lines. `left` can now hold newlines. `session-lib.mjs:333` states the convention ("one event stays one log line"), and the stop path at `deliver.mjs:374` already keeps only the first line.
Needs rework: pass only the first line of `left` as the event detail, as line 374 does; the printed "Left for you" text stays whole. Assert it in the `LEFT` test.

**F4 · LOW** `scripts/deliver.mjs:290` — a maintainer who does not hold the intent can no longer deliver it with `--live-checked`.
`push-branch` refuses, so the run stops at `push-branch` before the merge, with the live-check commit already on the local branch. On `main`'s scripts the same run merged and stopped only at `remove`. After `npm run hold -- <id>`, a re-run finishes. With nothing to push, a non-holder still delivers. This follows G2 a ("refused stops"), and the stop text names `hold`. The dry run does not foresee it.
Worth a look.

**F5 · LOW** `scripts/deliver-lib.mjs:401` — when the push at `remove` is rejected because the other computer really pushed, the advised `npm run deliver -- <id> --cleanup` stops at `start`.
That stop says to run `git merge --ff-only` "in the worktree", which is already removed, and a diverged branch cannot fast-forward. Nothing is lost and `main` is delivered; someone has to look, as the "Look first" lines say. The text is G3 a's own.
Worth a look.

**F6 · LOW** `README.md:1187`, `CLAUDE.md:116` — neither says that `deliver` now pushes the intent branch. `CLAUDE.md` still reads "Three callers push, nobody else". G5 a chose the header comment only.
Worth a look.

## The change

- `scripts/deliver-lib.mjs` — two pure functions (plan step 1; G2, G3).
  - `branchPushVerdict` turns `push-branch`'s exit status into done, note, stop or left, depending on whether it ran before the merge or at `remove`.
  - `branchDeleteRefusal` writes the text for a refused `git branch -d`, without git's hints and with three safe commands.
- `scripts/deliver-cleanup.mjs` — the git half.
  - `pushBranchIfBehind` runs `push-branch` only when `origin/<b>` exists and is strictly behind (step 2, G1).
  - `removeBranches` pushes first, then runs `branch -d`, then deletes the remote branch. A failed push keeps both branches and returns before `-d` (step 3, G3).
  - `branchPushDryNote` says what a dry run would push (step 4, G4).
- `scripts/deliver.mjs` — pushes after the live-check step and before the full preconditions; prints the dry-run lines; the header comment says when it pushes (steps 2, 4, 5).
- `scripts/deliver-branch-push.test.mjs` (new) — seven end-to-end deliveries of a branch pushed by `push-branch`, on two clones and a bare origin.
- `scripts/deliver-lib.test.mjs` — unit tests for the two pure functions.
- `intents/127-…/plan.md`, `metadata.yml` — the progress entry, status and run fields.

## Read before approving

Optional on the Attested tier. The hunk F1 is about, `scripts/deliver-cleanup.mjs:127-141`:

```js
function removeBranches(root, id, loc, parts) {
  const b = loc.branch;
  const pushed = pushBranchIfBehind(root, loc);
  if (pushed) {
    const v = branchPushVerdict({ ...pushed, branch: b, id, at: 'remove' });
    parts.push(v.text);
    if (v.kind === 'left') return v.left;
  }
  if (loc.branchExists && gitOk(root, 'show-ref', '--verify', '--quiet', `refs/heads/${b}`)) {
    try {
      git(root, 'branch', '-d', b);
```

It is right for a merged branch: a failed push returns before `-d` (mutant P7 is killed). For an unmerged branch, the push removes the reason `-d` would have refused.

## Live check

- not needed — the diff touches `scripts/**` and `intents/**` only, so rules 1 and 2 do not apply. Rule 3 does not either: every changed behaviour is git against a bare origin, which the tests and my sandbox runs exercise. The credential path is `push-branch.mjs`, unchanged.

## Not checked

- A real push to GitHub from inside `deliver` (credentials, network); only bare local origins were used.
- `push-branch` killed or hitting its 60 s cap inside a delivery. The null status is unit-tested only.
- Git versions other than this machine's. An older git prints the `-D` advice without `hint:`; the filter covers that, but no test does (F2, M19).
- A session or editor holding the worktree open during a `LEFT` push.
- The orchestrator's Ship button with the new report lines. I read that nothing in `tools/orchestrator` parses step ids, and did not run it.
- `npm run e2e`: not called for, no path in the diff needs it.

---
Evidence: what the verdict rests on.

## Passes

| # | Pass | Result |
| --- | --- | --- |
| 1 | Intent and plan match | findings (1): F1, a side effect the plan did not foresee. Both outcomes hold; no unplanned scope |
| 2 | Type check | pass |
| 3 | Rulebook fidelity | not run — kit tooling, no game rule |
| 4 | Tests prove the rule | findings (1): F2. The failing-first test does fail on `main`'s scripts |
| 5 | Engine/presentation boundary and conventions | findings (1): F3. No `src/` file touched |
| 6 | Numbers in prose | pass — the progress entry's counts, the 6 failed / 1 passed and the 370 lines all reproduce |
| 7 | Documentation | F6, worth a look |
| 8 | Guardrails and hygiene | pass — 17 warnings at the cap of 17, cap not raised, no dependency added |
| 9 | Repository-specific footguns | pass — no drift, AI or map code; the failed push returns, no fall-through |
| 10 | Architecture | pass — principles 12 and 15 hold: pure verdicts in the lib, git in `deliver-cleanup`. Nit: `aheadOfOrigin` could use `counts()` from `branch-copy-io.mjs:106` |

Tier: Attested by the path table (`scripts/**`); `review_tier:` is empty; no CRITICAL or HIGH finding raises it. The plan's two claims (Attested, no live check) hold.

## Type check

```
type-check: PASS (intent 127, fix)
  note:  5 file(s), 370 line(s) changed outside intents/.
  note:  updates from main: 1
```

## Mutants

34 mutants: 25 killed, 9 survived. Each ran against `deliver-branch-push` and `deliver-lib` tests first; the 10 that survived there ran against the full suite, where one more was killed (P3a). P = the plan's targets, M = mine. BP = `deliver-branch-push.test.mjs`, LIB = `deliver-lib.test.mjs`.

| Mutant | Result |
| --- | --- |
| M19 `deliver-lib.mjs:407` drop the `/branch -D/` filter, keep `hint:` | survived — rework kills it (F2) |
| M23 `deliver-cleanup.mjs:81` dry note without the "origin has it" check | survived — rework kills it (F2) |
| M24 `deliver-cleanup.mjs:85` dry note always "after recording the live check" | survived — rework kills it (F2) |
| M33 `deliver-cleanup.mjs:162` `LEFT` returns before `removeEvidence` | survived — rework kills it (F2) |
| M34 `deliver-cleanup.mjs:134` `LEFT` also runs the remote delete | survived — rework kills it (F2) |
| M12 `deliver.mjs:257` `pending` without `&& !merged` | survived — a dry run with `--live-checked` on an already merged, unrecorded branch; accepted |
| P4 `deliver-cleanup.mjs:71` drop the ancestor check | survived — `start` already stops this state, so no sequential run reaches it. The plan credits `deliver.test.mjs` 132, which tests `start`, not this line; accepted |
| M21 `deliver-cleanup.mjs:69` drop the "local ref exists" check | survived — equivalent: `merge-base` then fails and also gives 0 |
| M22 `deliver-cleanup.mjs:69` drop `!loc.branchExists` | survived — equivalent: the ref check covers it |
| P1 `deliver.mjs:304` drop the push before the merge | killed by BP one run, rejected, unreachable |
| P2 `deliver-cleanup.mjs:129` drop the push before `-d` | killed by BP unreachable, `LEFT` (not by the one-run test, as the plan expected) |
| P3a `deliver-cleanup.mjs:96` condition "origin/<b> exists" | killed by `deliver.test.mjs`, two tests of the §112 B17 block, one of them "is LEFT with the exact command when origin refuses the delete" (full suite) |
| P3b `deliver-cleanup.mjs:96` always push | killed by BP never pushed |
| P5 `deliver-lib.mjs:395` status 3 is a stop | killed by BP unreachable, `LEFT`; LIB |
| P6 `deliver-lib.mjs:394` status 1 goes on | killed by BP rejected, `LEFT`; LIB |
| P7 `deliver-cleanup.mjs:134` `LEFT` falls through to `-d` | killed by BP `LEFT` |
| P8 `deliver-lib.mjs:407` no hint stripping | killed by BP other refusal; LIB |
| P9 `deliver.mjs:257` no dry note | killed by BP dry run |
| M10 `deliver.mjs:290` the stop is not thrown | killed by BP rejected |
| M11 `deliver.mjs:291` the report line is dropped | killed by BP one run, unreachable |
| M13 `deliver.mjs:259` no "would push first" | killed by BP dry run |
| M14 `deliver.mjs:266` no `note push-branch` | killed by BP dry run |
| M15 `deliver-lib.mjs:394` null status counts as done | killed by LIB |
| M16 `deliver-lib.mjs:395` null status counts as unreachable | killed by LIB |
| M17 `deliver-lib.mjs:391` prefix not stripped | killed by BP one run, rejected; LIB |
| M18 `deliver-lib.mjs:391` no fallback text | killed by LIB |
| M20 `deliver-lib.mjs:407` drop the `hint:` filter, keep `-D` | killed by BP other refusal; LIB |
| M25 `deliver-cleanup.mjs:84` "1 commits" | killed by BP dry run |
| M26 `deliver-cleanup.mjs:72` count reversed | killed by 5 tests, BP one run, rejected, unreachable among them |
| M27 `deliver-cleanup.mjs:133` push text not reported | killed by BP unreachable, `LEFT` |
| M28 `deliver-cleanup.mjs:140` git's raw refusal text | killed by BP other refusal |
| M29 `deliver-cleanup.mjs:98` stderr dropped | killed by BP rejected, `LEFT` |
| M30 `deliver-cleanup.mjs:166` branch leftover not reported | killed by BP `LEFT` |
| M31 `deliver-cleanup.mjs:132` `at: 'merge'` at `remove` | killed by BP `LEFT` |
| M32 `deliver.mjs:289` `at: 'remove'` before the merge | killed by BP rejected, unreachable |

If F1 is answered a, the coordinator should also re-run one new mutant: drop the "in `main`" condition at the push in `removeBranches`.

**Do the tests prove the fix?** Yes for the reported bug, the exit-status mapping and the `LEFT` path. No for the five behaviours in F2 and the unmerged case in F1.

## Verified myself vs. taken on trust

- `npm run verify`: exit 0; 177 test files, 2803 passed, 2 skipped; lint 17 problems (0 errors, 17 warnings).
- `npm run check:intent`: PASS, exit 0.
- Failing first: with `main`'s three scripts copied in, `deliver-branch-push.test.mjs` gave 6 failed, 1 passed, with the intent's `STOPPED remove … refused` message. Restored by copy.
- Regressions: `deliver` 40, `deliver-sync` 31, `deliver-update` 9, `deliver-lib` 74, `deliver-branch-push` 7, all passed; the first three files are not in the diff. The never-pushed test also passes on `main`'s scripts.
- The update merge cdf9ff5f has exactly the tree `git merge-tree` gives for its two parents.
- Sandbox runs (two clones, bare origin, scripts copied out of the repository; four of them also on `main`'s scripts):

| State | Result on this branch |
| --- | --- |
| origin unreachable before the merge only | note, then `done remove` in one run |
| unreachable before the merge and at `remove`, `main` pushed | `LEFT`, evidence removed, `--cleanup` finishes |
| the other computer pushes during verify, after a failed first push | `LEFT`, both branches kept; `--cleanup` stops at `start` (F5) |
| held by another computer, live check to record | stops before the merge; `hold`, then a re-run finishes (F4) |
| held by another computer, nothing to push | delivers |
| `--cleanup`, unmerged, unpushed commit | local branch deleted (F1) |
| `--cleanup`, unmerged, fully pushed | local branch deleted, the same on `main`'s scripts |
| `--cleanup`, unmerged, worktree present | refused, nothing changed |
| dry run: never pushed with `--live-checked`; equal branch without it | no push line in either |

- Sampling forecast, after one `git fetch -q origin`: 57th approved auto change, `sampled: yes` would be due. This verdict is `rework`, so the header says `no`; recount in the approving round.
- Working tree: mutants and `main`'s scripts were put in and restored by copy; `git status --short` is empty at 7e87e6f9. Nothing was committed or pushed, and neither `deliver` nor `push-branch` ran against the real repository.
- **Coordinator, re-run:** `npm run verify`: exit 0, 177 test files, 2803 passed, 2 skipped, lint 17 warnings. The same as the reviewer's.
- **Coordinator, re-run:** `npm run check:intent`: PASS, the same text as above.
- **Coordinator, re-run:** the nine survivors in two full suites (M19, M23, M24, M33, M12, M21 and P4 together, then M34 and M22): 2803 passed, 2 skipped each time, so all nine still survive. Files restored from copies; the worktree is clean.
- **Coordinator:** read F1's code path. `pushBranchIfBehind` runs before `git branch -d` with no check that the branch is in `main`. Not repeated: the sandbox runs and the 25 killed mutants.
- On trust: that `push-branch` works against GitHub, and the gate stamps in `metadata.yml`.
