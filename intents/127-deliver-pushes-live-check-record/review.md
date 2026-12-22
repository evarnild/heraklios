<!-- generated-by: heraklios/review@0.4.0 -->
# §127 review, round 1 — A delivery that records the live check finishes its cleanup without a second run

**What changed.** `npm run deliver` now pushes the intent's branch through `push-branch` before the merge and again before `git branch -d`, so a `--live-checked` delivery finishes in one run, and its stops no longer name `git branch -D`.

**Verdict.** rework — 3 findings need rework, 1 of them your decision.

**You.** Answer F1: `/auto 127 F1 a` takes the recommendation. F2 and F3 need nothing from you and go back to the implementer in the same rework.

verdict: rework
tier: attested
reviewed-commit: 7e87e6f9
round: 1
sampled: no
run: auto
live-check: not-needed
diff-read: not-needed

## Findings

**F1 · MEDIUM** `scripts/deliver-cleanup.mjs:129` — `deliver <id> --cleanup` on an **unmerged** branch now deletes the local branch, where it used to refuse.
`--cleanup` skips the merge steps and checks nowhere that the branch is in `main`; `git branch -d` was the only guard. `-d` accepts a branch that is merged into its upstream, and the new push makes that true just before `-d` runs.
- Sandbox: a pushed branch with one unpushed commit, no worktree, not merged, then `deliver 8 --cleanup`.
- `main`'s scripts: `STOPPED remove … not fully merged`, exit 1, nothing changed.
- This branch: `LEFT remove  pushed 75db54a..e6538da to origin/feat/8-t8; deleted branch feat/8-t8; LEFT origin/feat/8-t8 (its tip is not in main)`, exit 0.

No commit is lost, because `origin/<b>` holds them all. With a worktree present, spawn's `--remove` still refuses first. `deliver.test.mjs` pins the old refusal ("refuses --cleanup on a branch that is not merged, and keeps it"), but only for a branch that was never pushed.
Needs decision:
a) in `removeBranches`, push only when `<b>` is already in `main` (`git merge-base --is-ancestor <b> main`), and add a test for a pushed, unmerged branch with an unpushed commit · b) keep it as is, since origin holds the commits, and say so in the comment · c) make `--cleanup` refuse every unmerged branch before touching anything. This also closes an older case: a fully pushed, unmerged branch already loses its local copy on `main`'s scripts.
Recommend a: it restores the old refusal and narrows G1's condition by one clause. I tried it in a scratch copy: the unmerged case stops again with the new safe text, and a delivery whose first push failed still ends `done remove`. c goes beyond this fix.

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
