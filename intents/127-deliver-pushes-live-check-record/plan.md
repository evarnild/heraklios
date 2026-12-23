<!-- generated-by: heraklios/build-plan@0.3.0 -->
# §127 plan — A delivery that records the live check finishes its cleanup without a second run

Intent: [intent.md](intent.md)

Approved before any code exists. If the plan turns out wrong mid-execution,
stop, fix the plan, and re-approve — don't push through.

## Decisions

What you decide: Answer G1-G5 (or say all recommended), then `plan_approved`.

### Gaps

**G1. How the live-check commit stops blocking `git branch -d`** (Outcome 1; S2, S3)
a) push the branch to `origin/<b>` through `push-branch`'s own script (`runPushBranch`, as spawn and hold already do), whenever `origin/<b>` exists and is a strict ancestor of `<b>`, at two points: in `beforeMerge` right after the live-check step, and in `cleanup` just before `git branch -d` (this covers a resumed run). `branch -d` and B17's order stay as they are · b) the same push, in `cleanup` only · c) delete `origin/<b>` first (B17's tip-in-`main` guard, then `fetch --prune`), so `branch -d` falls back to comparing with `HEAD`. No push, but B17's specified order ("after `git branch -d`") is reversed · d) `git branch --unset-upstream <b>`, then `-d`
Recommend a: §112 B3 says the coordinator runs `push-branch` "after every commit it makes on an intent branch", and deliver's live-check commit is one. Running push-branch.mjs itself keeps every one of its checks (holder, branch name, never `main`, never forced); git's own upstream check on `-d` stays in force rather than being sidestepped, as c and d do; the other computer sees `live_checked:` even if the delivery then stops at verify; and the one run finishes. → taken: a

**G2. A failed branch push before the merge** (S2)
a) `rejected` or `refused` stops at `push-branch` before the preconditions and the merge, so `main` is untouched and a re-run resumes. `origin not reached` is a `note` and the run goes on, as B4 says; the `main` push will most likely stop at `push`, and the re-run's `cleanup` push (G1 a) then finishes the job · b) every failure stops · c) no failure stops; `cleanup` reports what is left
Recommend a: it follows §112 B4 word for word ("`rejected` or `refused` stops the caller … `origin not reached` does not stop anything"), stops while `main` is still untouched, and meets the constraint that "origin not reached" must not leave things worse than today. → taken: a

**G3. What `remove` says when it cannot delete the branch** (Outcome 2; S3)
a) If the push just before `-d` fails, `remove` ends `LEFT`, not `STOPPED`: the worktree and evidence are removed, `<b>` and `origin/<b>` are both kept, and the report names a safe next command (`npm run deliver -- <id> --cleanup` once origin is reachable, plus push-branch's own "Look first" lines when it was rejected). Any other `branch -d` refusal stays a `STOPPED remove`, but its text drops git's `hint:` lines and any `branch -D`, and adds `git log --oneline main..<b>`, `git branch -vv --list <b>` and `npm run deliver -- <id> --cleanup` · b) both cases `STOPPED`, with the safe text · c) both `LEFT`
Recommend a: by that point `main` is merged and pushed, so what remains is leftovers, and `LEFT` is how the report already shows leftovers (B17, §109). An unexplained refusal of `-d` is a surprise worth a stop. No text ever names `-D`. → taken: a

**G4. Does the dry run report the branch push?** (S4)
a) yes: a `note push-branch` line says "would push <b> to origin/<b> (push-branch) after recording the live check", or, when `origin/<b>` is already behind, "(n commits origin/<b> lacks)"; the `remove` line says "would push <b> first" when that applies · b) no
Recommend a: the dry run already names deliver's other remote write ("would delete origin/<b>", B17). → taken: a

**G5. Docs** (S5)
a) Only deliver.mjs's header comment changes; no skill and no policy change · b) also add one sentence to `.claude/skills/deliver/SKILL.md`
Recommend a: REVIEW-POLICY "Merging" already lets the coordinator push the branch through push-branch, and the skill's "deleted/skipped/LEFT" sentence stays true. b would raise the tier to Reviewed for a sentence. → taken: a

### Weak points

- The plan relies on git's `branch -d` rule: compare with the upstream when its ref exists, otherwise with `HEAD` (git 2.47 here). The failing-first test pins this on the machine that runs it.
- The window between start's fetch and the branch push is not closed, like §112 F12. A push that loses that race is `rejected` and handled (G2, G3).
- Under G1 a, the push also carries any other unpushed commit on the branch, not only the live-check one (for example a review commit nobody pushed). Every such commit is the intent's own and already passed rule 1.
- The real GitHub path (credentials, GCM) is not exercised. It is push-branch.mjs, unchanged; the tests use a bare origin.

### Answers and amendments

- 2026-12-22T14:11Z eric@new-lenovo: "127 all recommended" — G1 a, G2 a, G3 a, G4 a, G5 a.
- 2026-12-22T21:27Z eric@new-lenovo: "/auto 127 F1 a" (review round 1, F1 a):
  - F1: before `git branch -d`, `removeBranches` pushes only when `<b>` is already in `main` (`git merge-base --is-ancestor <b> main`), so `--cleanup` on an unmerged branch refuses as it did before. This narrows G1's second point by one clause. A test covers a pushed, unmerged branch with an unpushed commit.

## Goal

`npm run deliver -- <id> --live-checked "<words>"` on a branch pushed by push-branch ends with `remove` done in one run: worktree, local branch, `origin/<b>` and evidence folders all gone. The live-check commit reaches `origin/<b>` through push-branch, so `git branch -d` is never refused for it. A push that cannot be made stops before the merge or ends `LEFT` after it, naming a safe next command. Nothing is forced, and no text names `git branch -D`. A branch with no `origin/<b>` behaves exactly as today.

## Risks

- **Tests that pass whatever the code does.** Every existing B17 test pushes with `git push -q origin <b>`, with no upstream (`scripts/deliver.test.mjs:811`). That is why the bug got through. The new tests push with `push-branch.mjs`, which sets the upstream as in production, and each mutation below has a test that fails.
- **Fall-through.** A failed push must return or throw, never fall through to `git branch -d`. The `LEFT` path returns before `-d`.
- **Unpushed-branch regression.** A never-pushed branch must not be pushed and then deleted. The push condition requires `origin/<b>` to exist.
- **Exit-code mapping.** push-branch exits 1 for both `rejected` and `refused` (`push-branch-lib.mjs:10`); 3 is `origin not reached`; any other status (including null, killed) must be treated as a stop, never as success.
- **Stale line citations.** Subtask 0 re-reads them. `deliver.mjs`, `deliver-cleanup.mjs` and `deliver-lib.mjs` all stay under 500 lines, so there is no budget line.
- **Lint cap.** No new warnings; `--max-warnings` is not raised.

## Verified against the codebase

Re-read on `main` at `fbdf7d43`.

- `scripts/deliver.mjs:13-14` — "It never forces, resets, deletes with -D …" header (S5)
- `scripts/deliver.mjs:91-92` — start stops via `remoteStartProblem` when origin/<b> has commits local lacks (S2, tests)
- `scripts/deliver.mjs:173-182` — `recordLiveCheck` commits `§<id>: live check recorded (on ${me}'s word)` in the worktree, pushes nothing (S2)
- `scripts/deliver.mjs:250-255` — `dryRun`; the `remove` line's extra is `remoteDryNote` (S4)
- `scripts/deliver.mjs:280-296` — `beforeMerge`: review-only preconditions, record (286-288), full preconditions (289), merge (S2)
- `scripts/deliver.mjs:318-326` — `execute` → `cleanup`; `LEFT`/`done remove` (S3)
- `scripts/deliver-cleanup.mjs:14` — already imports `PROMPT_FREE_ENV` from push-branch-lib (S3)
- `scripts/deliver-cleanup.mjs:66-68` — `remoteDryNote` (S4)
- `scripts/deliver-cleanup.mjs:71-85` — `removeRemoteBranch`: `fetch -q --prune`, delete only if tip in main, never forced (S3)
- `scripts/deliver-cleanup.mjs:99-106` — `git branch -d`; on failure `throw new Stop('remove', \`git branch -d ${loc.branch} refused: ${errText(e)}\`)`, which carries git's `-D` hint (S3)
- `scripts/deliver-cleanup.mjs:107-113` — remote, evidence, `left` joined (S3)
- `scripts/deliver-lib.mjs:9-17` — `STEPS`, seven ids; no new step id is added (S1, S2)
- `scripts/deliver-lib.mjs:374-381` — `remoteRemoveVerdict` texts (S1, as a model)
- `scripts/push-branch-lib.mjs:10` — `EXIT = { ok: 0, rejected: 1, refused: 1, unreachable: 3 }` (S1)
- `scripts/push-branch-lib.mjs:43-65` — `classifyPush`: `pushed`/`up to date`, `rejected` with "Look first: git fetch origin / git log <b>..origin/<b>", `origin not reached` (S1)
- `scripts/push-branch.mjs:93-108` — refuses with no local branch, holder elsewhere, not the intent's branch, no origin; `--set-upstream` when none (S2, S3)
- `scripts/branch-copy-io.mjs:256-258` — `runPushBranch(root, id)`: push-branch.mjs as a child, spawnSync result (S2, S3)
- `scripts/spawn-intent.mjs:131-137`, `scripts/hold.mjs:100-102` — existing callers of `runPushBranch` and how they read its status (S2)
- `scripts/test-support/two-clones.mjs:45,70` — `run(cwd, script, args, env)`, `makeTwoClones(prefix)` (tests)
- `scripts/test-support/sandbox-git.mjs:16-32` — `sandboxGit(root)` (tests)
- `scripts/deliver-update.test.mjs:18-50` — setup pattern for a deliver test on two clones (tests)
- `scripts/claim.test.mjs:87-92` — `hook(dir, name, body)` writing a `#!/bin/sh` hook (tests)
- `scripts/deliver.test.mjs:811,820-825` — B17 tests push without upstream; "skipped origin/<b>" for a never-pushed branch (tests)
- `intents/112-pushed-intent-branches/spec.md:62-80` — B3 (coordinator pushes after every commit on an intent branch) and B4 (rejected/refused stop; origin not reached does not) (S2)
- `intents/112-pushed-intent-branches/spec.md:188-196,210` — B17; `--delete` only in deliver's remove step for a tip in `main` (S3)
- `REVIEW-POLICY.md:216-221` — "Merging": the push-branch exception for the coordinator (S2, G5)

## Where this goes

- **Modules touched:** `scripts/deliver-lib.mjs` (pure verdicts), `scripts/deliver-cleanup.mjs` (the git half: the push helper, the call before `-d`, the dry note), `scripts/deliver.mjs` (the call after the live-check step, the dry-run line, the header).
- **New modules:** `scripts/deliver-branch-push.test.mjs`: end-to-end deliver runs where the branch was pushed by push-branch (with upstream), on `makeTwoClones`.
- **Why there:** principle 15. The decisions (exit code to stop, note or left; the refusal text) are pure functions in deliver-lib beside `remoteRemoveVerdict`. Git and child processes stay in deliver-cleanup, which already owns B17 and the remove step. deliver.mjs only wires the call in. The push goes through `runPushBranch`, not a raw `git push`, so §112 B1's checks apply unchanged.
- **Budget lines:** none (each file stays under 500).

## Subtasks

0. **Re-read.** On the branch's base, re-read every entry under "Verified against the codebase". Note a moved line in `## Progress`; a changed meaning stops (`spec or plan amendment needed`).
1. **Pure verdicts** (`deliver-lib.mjs`). `branchPushVerdict({ status, output, branch, id, at })`, where `at` is `'merge' | 'remove'`: status 0 gives `{kind:'done', text}` with push-branch's line minus its `push-branch: ` prefix. Status 3 gives `note` at merge ("origin not reached; the remove step pushes it") and `left` at remove ("kept <b> and origin/<b>: origin not reached" / "when origin is reachable, run: npm run deliver -- <id> --cleanup"). Any other status gives `stop` at merge (push-branch's text + "Nothing was merged. Clear the cause, then re-run: npm run deliver -- <id>") and `left` at remove (its text + "then run: npm run deliver -- <id> --cleanup") *(G2, G3)*. `branchDeleteRefusal({ branch, id, gitText })` drops lines matching `/^hint:/` or `/branch -D/` and appends the three safe commands *(G3)*. Unit tests in `deliver-lib.test.mjs`.
2. **Push after the live-check step** (`deliver-cleanup.mjs` + `deliver.mjs`). Export `pushBranchIfBehind(root, loc)`. It returns null unless `refs/remotes/origin/<b>` exists, differs from `<b>`, and is an ancestor of `<b>`; otherwise it returns `runPushBranch(root, id)`'s `{status, output}`. In `beforeMerge`, after the live-check `if` (line 288) and before the full preconditions, call it and apply `branchPushVerdict(at:'merge')`: `say('done'|'note', 'push-branch', …)` or `throw new Stop('push-branch', …)` *(G1, G2)*.
3. **Push before `branch -d`, and the refusal text** (`deliver-cleanup.mjs` `cleanup`). After the worktree removal, call `pushBranchIfBehind`. On `left`, skip `-d` and the remote delete, still run `removeEvidence`, and return `{ text, left }` *(G3)*. Replace the `Stop('remove', …errText(e))` text with `branchDeleteRefusal`.
4. **Dry run** (`deliver.mjs` `dryRun`, `deliver-cleanup.mjs`). Add `branchPushDryNote(root, loc, pending)`: a `note push-branch` line, and "; would push <b> first" in the `remove` extra, when applicable *(G4)*.
5. **Header** (`deliver.mjs:13-14`). Say that it pushes the intent branch only through push-branch, before the merge and before `branch -d` *(G5)*.

## Tests

**Failing-first** (`deliver-branch-push.test.mjs`, written first, red on `main`). A reviewed branch with `live-check: owed`, pushed by `run(repo, 'push-branch.mjs', [id])` so the upstream is set. `deliver <id> --live-checked "ok"` exits 0; it reports `done push-branch` before `merge` and `done remove`, and no `STOPPED`; `<b>` is gone locally and from origin; origin's `main` contains the live-check commit. On `main` today this run stops at `remove` with git's `-D` hint.

**Negative and edge cases** (same file):
- **Rejected before the merge:** a `pre-receive` hook in the bare origin declines `refs/heads/feat/*` and allows `main`. The run gives `STOPPED push-branch`; local and origin `main` are unchanged; the live-check commit stays on the local branch. With the hook removed, a re-run does not re-record the live check and finishes with `done remove`.
- **Origin unreachable:** `remote set-url --push origin <missing>` (fetch still works, as at `deliver.test.mjs:660`). The run shows `note push-branch … origin not reached`, then `STOPPED push` (main), and the branch is kept. With the URL restored, the re-run's cleanup pushes the branch, deletes it and `origin/<b>`, and ends `done remove` in that one run.
- **Push fails at remove:** run 1 as in the unreachable case. Run 2 has the URL restored and the hook declining `feat/*`. It pushes `main`, then ends `LEFT remove` with exit 0; `<b>` and `origin/<b>` are kept, the worktree is gone, and "Left for you" names `npm run deliver -- <id> --cleanup`. Run 3, with the hook removed and `--cleanup`, ends `done remove`.
- **Other `-d` refusal:** set the upstream to an origin branch that lacks the commits (`git push origin <older>:refs/heads/elsewhere`, `branch --set-upstream-to=origin/elsewhere`). The run gives `STOPPED remove` with `git log --oneline main..<b>` and `--cleanup`.
- **`branch -D` never appears:** every case above asserts that `out(r)` does not match `/branch -D/`.
- **Never-pushed branch** with `--live-checked`: no `push-branch` line, `skipped origin/<b>`, origin never gets `<b>` (the constraint).
- **Dry run:** `--dry-run --live-checked ok` on a pushed branch prints `would push`, and origin and branch are unchanged.

**Mutation targets for review**, each with the test that fails:
- drop the `beforeMerge` call → the rejected-before-merge case (it would merge);
- drop the `cleanup` call → the unreachable re-run and the failing-first test (`-d` refused);
- condition reduced to "origin/<b> exists" or "always" → never-pushed branch (it gets pushed, then deleted);
- remove the ancestor check → start already stops; covered by `deliver.test.mjs` 132, unchanged;
- status 3 mapped to stop → the unreachable case (`STOPPED push-branch` instead of `STOPPED push`);
- status 1 mapped to go on → the rejected-before-merge case;
- `LEFT` path falls through to `-d` → push-fails-at-remove (`STOPPED remove`);
- hint stripping removed → the `branch -D` assertions and the `branchDeleteRefusal` unit test (input: the intent's quoted git message);
- dry note removed → the dry-run case.

**Unit tests** (`deliver-lib.test.mjs`): each status × `at` pair; null status gives a stop; `branchDeleteRefusal` keeps git's first line, drops every `hint:` line, and names `--cleanup`.

The existing `deliver.test.mjs` suite must stay green unchanged.

## Validation

- `npm run verify` green
- `npm run check:intent` PASS (or ROUTE with a reason recorded in review.md)
- `npm run e2e`: not called for (no `src/scenes/**`, `src/ui/**`, `src/main.ts` or `e2e/**`)
- Live check: not owed. The paths are `scripts/**` only, so rule 1 does not apply, and `.claude/settings.json` is untouched, so rule 2 does not either. For rule 3, every changed behaviour (the push, `branch -d`, the texts) is git run in a sandbox with a bare origin, which the tests exercise end to end; the credential path is push-branch.mjs, unchanged. The next real `--live-checked` delivery shows it again, but that is not a gate.

## Assumptions I made

- `makeTwoClones` gives a clone with `maintainers.yml` and `heraklios.computer`, so whoami and push-branch's holder check pass (`two-clones.mjs:81,106`). Subtask 0 confirms.
- The report id `push-branch` is a line id only, not a new `STEPS` entry, so §46's seven steps and `planSteps` stay as they are.
- A test origin's `pre-receive` hook stands in for a push that lost the race, since start's fetch makes a real race untestable in one process.
- No `blocked_by:`: §112, §113 and §123 are merged (`status: done`), and no other local or origin branch changes `scripts/deliver*.mjs`.

## Progress

<!-- The implementer appends here, one entry per phase: date, commits, what
shipped, test counts, anything that diverged from the plan. Nothing above
this line is the implementer's to edit. -->

### 2026-12-22 — subtasks 0-5, one pass

- **Commits:** `da857d78` failing-first test, `4c93284e` pure verdicts (1), `d83f41e9` push after the live-check step (2), `1048b05c` push before `branch -d` and the refusal text (3), `2f6ed718` dry run (4), `218aecdf` header (5).
- **Subtask 0:** `git diff fbdf7d43 HEAD` is empty outside `intents/`; no cited line moved.
- **Failing first** (`deliver-branch-push.test.mjs` on the unchanged scripts): 6 failed, 1 passed (the never-pushed branch, as expected). The first case printed the reported bug: `STOPPED  remove  git branch -d feat/8-t8 refused: warning: not deleting branch 'feat/8-t8' that is not yet merged to 'refs/remotes/origin/feat/8-t8', even though it is merged to HEAD ... hint: ... run 'git branch -D feat/8-t8'`.
- **Shipped:** `branchPushVerdict` and `branchDeleteRefusal` (deliver-lib); `pushBranchIfBehind` and `branchPushDryNote` (deliver-cleanup); the push before the merge and before `branch -d`; the header.
- **Tests (single files):** `deliver-branch-push` 7, `deliver-lib` 74, `deliver` 40, `deliver-sync` 31, `deliver-update` 9, all passed; the three existing end-to-end files are unchanged.
- **Lint:** `17 problems (0 errors, 17 warnings)`, the cap of 17, none in `scripts/deliver*`.
- **check:intent:** `type-check: PASS (intent 127, fix)`; `5 file(s), 370 line(s) changed outside intents/`.
- **Not run here:** the full `npm run verify` (the coordinator runs it; memory on this machine) and the plan's mutation targets (left to review).
- **Divergences:** `cleanup`'s branch half moved into a `removeBranches` helper (function length); the ancestor and behind-count test is one private `aheadOfOrigin`, shared by the push and the dry note; a successful push at remove appears in the `done remove` line. When `origin/<b>` is already behind and the live check is also pending, the dry note shows the count only.

### 2026-12-22 — rework after review round 1 (F1 to F3)

- **Commits:** `b8478e66` (F1, F2, F3), then this entry.
- **F1 (a):** `removeBranches` pushes only when `<b>` is in `main`. New sandbox test: `--cleanup` on a pushed, unmerged branch with one unpushed commit stops at `remove` with the safe text, exit 1; the local branch and `origin/<b>` are unchanged. It failed first (`deleted branch feat/8-t8`, exit 0). The test of a first push that failed still ends `done remove`.
- **F2:** the five assertions (M19, M23, M24, M33, M34). The sandbox hook now declines updates of `feat/*` and lets deletes through.
- **F3:** the `shipped` session event carries only the first line of `left`. Its assertion is in the `LEFT` test; the multi-line detail failed it first.
- **F4 to F6:** unchanged.
- **Mutants:** M19, M23, M24, M33, M34 and the new N1 (push without the "in `main`" condition) are all killed by `deliver-branch-push` and `deliver-lib`.
- **Tests (single files):** `deliver-branch-push` 8, `deliver-lib` 75, `deliver` 40, `deliver-sync` 31, `deliver-update` 9, all passed. ESLint on `scripts/deliver*.mjs` clean; `check:intent` PASS.
- **Not run here:** `npm run verify` and e2e (the coordinator's).
- **Divergences:** none.

### 2026-12-23 — rework after review round 2 (F1)

- `418aa6a8`: one case in `deliver-branch-push.test.mjs` (a branch equal to `origin/<b>`, no live check to record, held by another maintainer: delivers, no `push-branch` line, both branches gone). No script changed. P3a, P3b, N1 and M23 are killed. `deliver-branch-push` 9, `deliver-lib` 75, `deliver` 40 passed; ESLint clean on the test file. F2 to F4 unchanged.
