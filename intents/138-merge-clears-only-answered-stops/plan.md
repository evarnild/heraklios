<!-- generated-by: heraklios/build-plan@0.3.0 -->
# §138 plan — A pushed merge of main clears only the stop it answers, and a tested command decides it

Intent: [intent.md](intent.md)

Approved before any code exists. If the plan turns out wrong mid-execution,
stop, fix the plan, and re-approve — don't push through.

## Decisions

What you decide: Nothing open: approve or say what to change.

### Gaps

None. The intent left two points to the plan: the command's name and whether it writes (subtask 1: `npm run after-merge`, it only reads), and what happens at `re-check mismatch` (subtask 3: the stop stays, and once you clear it the run starts a new round).

### Weak points

- **It is planned on a branch that is still moving.** §126 is not merged and has another review ahead. Subtask 0 re-reads every line on the real base.
- **The command answers; an agent must still ask it.** A test pins where the skills call it, not that a coordinator does.
- **Two new phrases for you:** `finish the merge in <id>` and `abort the merge in <id>`. Today the inbox gives words that git refuses.
- **While an agent resolves a conflict, the inbox shows its merge as open.** The item says so. The skills already launch nothing while an agent works there.
- **`update from main red` is not cleared by a merge,** although a green merge does answer it. You clear it, as today: git cannot show that the check was green.

### Answers and amendments

None.

## Goal

After a merge of `main` is pushed, `npm run after-merge -- <id>` says from git alone whether it answers the branch's stop, so a question to you is never dropped, whoever made the merge. The inbox names a merge that is still open and gives words that work. The skills run the command and no longer describe the rule.

## Risks

- **Clearing too much.** The rule is a list of what may be cleared; everything else stays, an unknown reason too (T1).
- **A test that repeats the code.** T1's expected values are written out per reason, not computed, and it fails when `stops-lib.mjs` gains a reason the table lacks.
- **Two readings of "past".** The command uses `cleanUpdateMerge`, the function `deliver` uses, and T3 compares it with the dry run.
- **Reading a failure as a yes.** A git error, a missing review or an unreadable header gives `keep`, with the reason.
- **An open merge read as an update.** A half-done `update-branch` merge is told by its subject, as §123 B9 does.
- **The sentences are pinned as identical** in three skills; the pins move with the text.
- **Lint cap (17)** does not move. No game code, so the drift-machine class does not apply.

## Verified against the codebase

Re-read on §126's branch at `1e07ce7e` with `main` at `dbfd8908` merged in (that merge is not committed yet). `main` has none of §126's text.

- `scripts/stops-lib.mjs:11-55` — the lists of reasons; `:65-78` — `stopKind`, unknown is `red`; `:80` — `isKnownStop` (S1)
- `scripts/update-branch-io.mjs:24` — `run`, never throws; `:32` — `operationOf`, merge and its subject; `:64-90` — `readFacts` with `leftoverUpdate` and `sessionHeld`; `:197` — `cleanUpdateMerge` (S1, S2)
- `scripts/update-branch-lib.mjs:47` — an open merge that is no update is `skipped`, key `in-progress`; `:71` — a leftover update gives `restart: true`; `:101` — `updateSubjectRe` (S2)
- `scripts/deliver.mjs:145-165` — the first-parent commits after `reviewed-commit`, each merge judged by `cleanUpdateMerge` (S1)
- `scripts/intent-check-lib.mjs:365` — `parseReviewHeader` (S1)
- `scripts/branch-copy-io.mjs:88`, `:146` — `intentRefs`, `describeBranch`: whether the branch is ahead of origin (S1)
- `scripts/behind-advice-lib.mjs:20-56` — `BY_HAND_SKIPS`, `CASES`, `ACTIONS`, `behindAdvice`, `LINE_HEADS` (S2)
- `scripts/inbox-lib.mjs:11`, `:47`, `:118`, `:132`, `:139`, `:169-196` — ranks, words, `stopItem`, `runCovers`, `updateItem`, `inboxItems`; `:187` drops the branch item when the stop starts with `update from main` (S2)
- `scripts/inbox-io.mjs:41-71` — `checkedUpdate` and `checkRows`, which check only a branch that is behind (S2)
- `scripts/sessions.mjs:104-107`, `scripts/session-lib.mjs:334` — the behind lines, from the same checks (S2)
- `scripts/inbox-lib.test.mjs:211`, `scripts/behind-advice-lib.test.mjs:17` — `in-progress` pinned as a by-hand case (S2)
- `.claude/skills/auto/SKILL.md:62`, `:236`, `:447`; `drain/SKILL.md:67`; `sessions/SKILL.md:71` — the open-merge rule (S3)
- `.claude/skills/auto/SKILL.md:151`, `:247`; `drain/SKILL.md:136`; `sessions/SKILL.md:70` — "only starts the merge … clears `auto_stopped` when" (S3)
- `.claude/skills/auto/SKILL.md:131` — when a review is past; `:142` — the row for `re-check mismatch` (S3)
- `.claude/skills/drain/SKILL.md:75-80` — a pass starts from the queue and the sessions (S3)
- `scripts/behind-advice-docs.test.mjs:20-46` — `ONLY_STARTS`, `REVIEW_PAST`, `DRAIN_STOPPED`, `MERGE_OPEN`, `autoPlaces` (S3)
- `scripts/test-support/sandbox-git.mjs`, `two-clones.mjs` — throwaway repositories (S1, S2)

## Where this goes

- **New modules:**
  - `scripts/after-merge-lib.mjs`: decides, from facts, whether a pushed merge of `main` clears a stop. Pure.
  - `scripts/after-merge-io.mjs`: reads those facts of one intent from git. Read-only.
  - `scripts/after-merge.mjs`: the command line.
- **Modules touched:** `behind-advice-lib.mjs`, `inbox-lib.mjs`, `inbox-io.mjs`, `update-branch-lib.mjs` (the open-merge case), `package.json`, the three skills, `CLAUDE.md`, `README.md`, `docs/runbook.md`.
- **Why there:** a rule has one home (6); decisions are pure and tested without git (15); the three files hold one job each (12). Not in `update-branch`, whose job is to make a merge.
- **Budget lines:** none.

## Subtasks

0. **Re-read.** On the branch's base (with §126 merged), re-read every entry under "Verified against
   the codebase". Note a moved line in `## Progress`; a changed meaning stops
   (`spec or plan amendment needed`). Note whether §116, §129 or §139 have merged; keep their text.
1. **The command.** `npm run after-merge -- <id>`, from the main checkout. It writes nothing; the coordinator writes and commits `auto_stopped`, as today.
   - `afterMerge(facts)` returns `{ result, stop, why }`:

     | Stop | Result |
     | --- | --- |
     | none | `nothing` |
     | any, while a merge is open, the branch is not pushed, or a fact could not be read | `keep`, naming that |
     | `update from main conflict` | `clear` when the branch no longer conflicts with `main`, else `keep` |
     | `live check owed`, `live check mismatch`, `escalate…`, `ready for /deliver` (and `/ship`), `ship dry-run blocked` | `clear` when the review on file is past, else `keep` |
     | every other reason, known or not | `keep` |

   - The review is past when its verdict is `attest` or `escalate` and a merge after its `reviewed-commit`, on the first-parent line, is not a clean update (`cleanUpdateMerge`). A `reviewed-commit` that is not an ancestor of the branch cannot be judged: `keep`.
   - It also tells whether the branch took a merge of `main` after the commit `§<id>: review round <auto_round> starts`: `yes`, `no`, or `unknown` when that commit is not found.
   - Output, one line each: `after-merge: §<id> clear: <stop> (<why>)`, or `keep: …`, or `nothing to clear`; then `merge since round <n> started: <yes|no|unknown>`. Exit 0 for `clear` and `nothing`, 3 for `keep`, 1 for a refusal.
   - `package.json` script, a `CLAUDE.md` command line.
2. **The inbox names an open merge** (F4, F5).
   - `updateDecision` marks its result when a merge is open: `openMerge: 'update'` for a leftover of `update-branch`, `'other'` for any other, with `held` when a session holds the worktree. `checkRows` also checks a branch that is not behind when its stop starts with `update from main` or a merge is open.
   - `behindAdvice` gains one action, `open-merge`, before the by-hand case. Words: `finish the merge in <id>, or abort the merge in <id>`; for a held worktree `finish or abort the merge in §<id>'s session`; for a leftover update `update <id>`, which cleans it up. Its line head joins `LINE_HEADS`. Other operations (rebase, cherry-pick, revert) stay by hand.
   - In the inbox an open merge replaces the stop's own item, whatever the stop is, and is listed also when a run covers the intent. Its stop text is `a merge of main is open in the worktree`, or `an update from main was left half done`.
   - `update from main conflict` with no open merge and no conflict left says `/drain`, not `merge main into <id>`.
3. **The skills.**
   - In the four places of the "only starts the merge" sentence: "`merge main into <id>` only starts the merge: once the merge is pushed, whoever made it, the coordinator runs `npm run after-merge -- <id>` and empties `auto_stopped` only when it says `clear` (its own commit on the branch, then `npm run push-branch -- <id>`); the run then goes on with `/auto <id>` or `/drain` as its stop allows." The conditions go.
   - `/auto` step 1 (a resume with a stop recorded) and `/drain` step 2 item 1 (each covered intent with a stop and a worktree) run it too. This is what lets a drain go on after a session made the merge.
   - The open-merge rule gains one exception in its five places: a merge that `update-branch` left half done (its message starts `§<id>: update from main (`) is cleaned up by `npm run update-branch -- <id>`, and the run goes on.
   - The owner's words: `finish the merge in <id>` launches an implementer as `merge main into <id>` does, starting from the open merge; `abort the merge in <id>` is the request for the coordinator to run `git merge --abort` in that worktree, once. Neither while an agent works there or a session holds it.
   - Row `re-check mismatch`: when the command says `merge since round <n> started: yes`, the answer is **a new round**, not the re-check of old numbers. The stop itself stays until the maintainer clears it.
   - `README.md` (the inbox words), `docs/runbook.md` (an open merge: the two phrases), the next free patch versions of the three skills.
4. **Close.** Run the command on two real branches, read-only, and quote the output in `## Progress`; `status: in-review`.

## Tests

| # | Behaviour | Test | Mutation it catches |
| --- | --- | --- | --- |
| T1 | the table (**fails first**) | `after-merge-lib.test.mjs`: every reason of `stops-lib.mjs`, with a current and a past review, against a written-out list; `spec or plan amendment needed` stays with a past `attest`; a reason missing from the list fails the test; an unknown reason stays | clear by "review is past" alone; default to `clear` |
| T2 | guards | the same: open merge, not pushed, unreadable header, no review, verdict `rework`, each `keep` with its own reason | drop any one guard |
| T3 | the facts | `after-merge.test.mjs`, two throwaway clones and real merges: a resolved conflict after an `attest` (F7's case keeps the stop, `live check owed` is cleared); a clean update keeps both; the same results when the merge was made in the other clone and fetched; `deliver --dry-run` names the merge exactly when the command says past | read `reviewed-commit` from `main`; follow all parents |
| T4 | F8's line | the same: a merge before and after the round-start commit, and no such commit | compare with the reviewed commit |
| T5 | writes nothing | the same: refs, index, status and origin are equal before and after; exit codes 0, 3, 1 | — |
| T6 | F5, open merge | `inbox-lib.test.mjs` and `behind-advice-lib.test.mjs`: a red merge at `update from main conflict` gives the two phrases and no `merge main into`; held; leftover; a rebase stays by hand; a conflict that is gone says `/drain` | keep the stop's own item; swap `update` and `other` |
| T7 | F4 in git | `inbox-io` or `update-branch.test.mjs`, sandbox: a real leftover update and a real open merge, each listed; `update-branch` cleans the first and refuses the second | read any merge as a leftover |
| T8 | the texts | `behind-advice-docs.test.mjs`: the new sentence in its four places and the old conditions nowhere; the exception in its five; the two phrases have one meaning; the `re-check mismatch` row; both skills run the command on a resume | leave one place on the old rule |

T8 reads the real files with whitespace collapsed. Each test is seen to fail on the old code or text first; quote that in `## Progress`.

## Validation

- `npm run verify` green, lint warnings at or under the cap
- `npm run check:intent` PASS (or ROUTE with a reason recorded in review.md)
- `npm run e2e`: not called for, no path under `src/` or `e2e/`
- Live check: owed (rule 3: the inbox and the command over this repository's real branches). In a disposable clone outside the system's temporary folder, with its push URL set to `DISABLED`:
  1. `agent` — run `npm run after-merge -- <id>` for each open intent with a stop; note the output, and that status and refs are the same after.
  2. `agent` — start `git merge --no-commit main` in an intent's worktree with a conflict, then `npm run inbox`: the item names the open merge and both phrases. After `git merge --abort` it says `merge main into <id>` again.
  3. `agent` — finish that merge in a second clone, push to a local bare copy, fetch, and run the command: `update from main conflict` is cleared; with `auto_stopped: decision needed` written instead, it is kept.

## Assumptions I made

- **"A stop that waits for the owner's answer"** means the stops that carry a question: `NEEDS_ANSWER`, `spec drafted` and `out of rounds`. A stop that waits for an approval of code that has since changed (`live check owed`, `escalate`, `ready for /deliver`) is cleared when the review is past: the new round asks again.
- **`re-check mismatch` stays until you clear it.** A merge does not explain why two runs disagreed.
- **An open merge is never cleaned up on a guess.** Only a message in `update-branch`'s own form counts as its leftover.
- **Hard prerequisite:** §126 only, already in `blocked_by`.

## Progress

<!-- The implementer appends here, one entry per phase: date, commits, what
shipped, test counts, anything that diverged from the plan. Nothing above
this line is the implementer's to edit. -->
