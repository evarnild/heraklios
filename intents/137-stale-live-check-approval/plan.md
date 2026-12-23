<!-- generated-by: heraklios/build-plan@0.3.0 -->
# §137 plan — A live-check approval stops counting when the change it approved changes

Intent: [intent.md](intent.md)

Approved before any code exists. If the plan turns out wrong mid-execution,
stop, fix the plan, and re-approve — don't push through.

## Decisions

What you decide: nothing open: approve or say what to change.

### Gaps

None.

### Weak points

- It is planned on §116's branch, which is still in review. §116 already treats an approval as missing after an undone delivery, in `check:intent` and in `deliver`; this fix joins it there. If §116's last review moves that code, subtask 0 finds it.
- Someone who tries a rework by hand and approves it before its review has to approve again after the review (§33 went that way). The policy's order is review, live check, approval; one message is the price.
- Between a rework and the next round's start, the queue, the inbox and the orchestrator still show the old approval as recorded, because they read the field and not git. `check:intent` and `deliver` already refuse it then.

### Answers and amendments

None. (The intent's Q1: a, a later change always needs a new approval.)

## Goal

`check:intent` and `npm run deliver` count a live-check approval only while the
code it was given on is still the branch's code, and a new approval replaces an
old one in every usual way.

## The rule

1. **What an approval covers.** The approval was given in commit C, the last one on the
   branch's first-parent line that changed the `live_checked:` line. It approves the
   live-check result of the review that `review.md` held at C, so it covers that review's
   `reviewed-commit`. With no `review.md` at C it covers C itself.
2. **When it is old.** When a commit after the covered one is not accepted by
   `REVIEW-POLICY.md` → "Merging" rule 1 (the same function: the intent's records,
   the KonMari commits `konmari.md` lists, a clean update from `main`), or when the covered
   commit is no longer an ancestor of the branch (a rebase).
3. **Then** it counts as not recorded, whatever its form (`by-auto` too).

This also catches an approval recorded after a change but given on evidence from
before it (§126's review, round 4): its `review.md` still names the old commit.

## Risks

- **An approval that is wrongly called old** would block good deliveries. The accepted commits get a test each, and the rule is run over the delivered intents since §104 (S5).
- **The opposite, a silent pass:** a git command that fails must not read as "still counts". An unreadable history counts as old, with that reason.
- **Two functions that decide the same thing.** The commit rule is not copied: `deliver.mjs`'s walk and `commitAccepted` are shared.
- **An uncommitted approval** in a worktree is not in git. Run in that worktree, `check:intent` takes a changed line as given now; the branch form, which `deliver` uses, already refuses uncommitted records.
- **Lint and size:** `deliver.mjs` and `deliver-lib.mjs` are at 410 and 407 lines on §116's branch; the new code goes in its own module.

## Verified against the codebase

Re-read on `main` at `bf448ae0`.

- `scripts/intent-check-lib.mjs:320-332` — `checkLiveCheck`: any non-empty `live_checked` satisfies an owed check (S2)
- `scripts/deliver-lib.mjs:100-129` — `commitAccepted`, not exported (S1)
- `scripts/deliver-lib.mjs:236-238` — `markLiveChecked` replaces the whole line (S3)
- `scripts/deliver.mjs:286` — records the words only when nothing is recorded (S3)
- `scripts/drain-lib.mjs:56-58`, `scripts/queue-lib.mjs:155`, `tools/orchestrator/orchestrator-lib.mjs:78, 125` — read the field alone; an emptied field makes them ask again (S4)
- `.claude/skills/auto/SKILL.md` step 5 item 2 — the round-start commit, which already clears `auto_stopped` (S4)
- `.claude/skills/review/SKILL.md` step 4, "`live-check:`" and `.claude/skills/live-check/SKILL.md` sections 0 and 6 (S4)
- `REVIEW-POLICY.md:198-213` — "Who records it" and "Enforced"; `:257` — "Merging" rule 3 (S4)

On §116's branch at `2d5bae64`:

- `scripts/check-intent.mjs` — `undoneApproval`, `judged` (a blank `live_checked`) and its note (S2)
- `scripts/deliver.mjs:139` — `liveCheckRecorded: … && !staleAutoLiveCheck(…) && !liveCheckUndone(…)` (S3)
- `scripts/deliver.mjs:160-174` — `commitsAfter(root, rc, branch)`, private (S1)
- `scripts/main-story.mjs` — `liveCheckUndone`, `withoutUndoneLiveCheck` (S2)
- `scripts/deliver-lowered.test.mjs:1-60`, `scripts/test-support/auto-world.mjs` — throwaway repositories with an owed check and `--live-checked` (S1, S3)

## Where this goes

- **Modules touched:** `check-intent.mjs`, `deliver.mjs` (its walk moves out), `deliver-lib.mjs` (exports `commitAccepted`), `update-branch-io.mjs` (takes `commitsAfter`, beside `cleanUpdateMerge` which it uses), the four texts of S4.
- **New modules:** `scripts/live-approval.mjs`: which commit a `live_checked:` approval covers, and why it no longer counts, or null.
- **Why there:** the git half of one record's meaning, like `main-story.mjs`; `intent-check-lib.mjs` stays pure and gets the judged record as today.
- **Budget lines:** none.

## Subtasks

0. **Re-read.** On the branch's base (after §116), re-read every entry under "Verified
   against the codebase". Note a moved line in `## Progress`; a changed meaning stops
   (`spec or plan amendment needed`).
1. **The rule.** `live-approval.mjs` with `approvalProblem(root, ref, dir)`: null, or the reason
   with the covered commit and the first commit that made it old. `commitsAfter` and
   `commitAccepted` shared, their behaviour unchanged.
2. **`check:intent`.** The failing test first. `judged` is blank for an old approval too, and a note
   says "live_checked approves <hash>, and <hash> changed the code since: it counts as not
   recorded". The error stays the ordinary "owed and not recorded".
3. **`deliver`.** `liveCheckRecorded` is false for an old approval, so `--live-checked "<words>"`
   replaces it, and the step list, the dry run and the stop name the reason.
4. **The texts.**
   - `/auto` step 5 item 2: the round-start commit also empties `live_checked:` when it holds an approval (its words stay in git), so everything that reads the field asks again.
   - `/review` step 4: the same for a round by hand, in the `review.md` commit; and, after an earlier approval, `## Live check` lists only the steps the change can affect and names the others in one line, "Not run again: steps 2, 4 (round 1): <why the change cannot affect them>".
   - `/live-check`: the approval asked for covers both kinds of steps, and the message says which were not run again.
   - `REVIEW-POLICY.md` "Who records it", "Enforced" and rule 3: an approval counts for the code it was given on; what makes it old, by reference to rule 1.
   - versions of the three skills, after what the base has.
5. **Over the history.** A scratch script, not committed, runs the rule on the branch tip of each
   delivered intent since §104 with a recorded approval, and lists every one called old, with the
   commit. Each is explained in `## Progress`; one that is wrong is a defect in S1.

## Tests

`scripts/live-approval.test.mjs`, in throwaway repositories (S1 to S3):

- **Fails first:** review `attest` and `owed`, approval, code commit, round 2 again `attest` and `owed`: `check:intent` fails and names both commits. Today it passes.
- **Fails first:** the same with `--live-checked "new words"`: the new words are recorded and it delivers.
- An approval recorded after the code change, with round 1's `review.md` still in place, then round 2: old.
- Still counts after each of: a `review.md`, `review-history.md` or `metadata.yml` commit, a `live-check/` file, a KonMari commit `konmari.md` lists, a clean update from `main`, a second review of the same code.
- Old after: a KonMari-looking commit `konmari.md` does not list, a resolved (not clean) merge, a rebase, an edit of `plan.md`.
- `by-auto`, a person's stamp, `by-agent` and a bare date behave alike. A history git cannot read is old.
- `live-check: not-needed` with an old approval passes.
- The texts of S4: the round-start sentence in `/auto` and `/review`, pinned in the docs test nearest to them.

Mutants the review can expect killed: the covered commit taken as C although `review.md`
exists; the ancestor test dropped; the konmari list ignored; a failed git call read as
"counts"; `deliver` without the new condition; `check:intent` without it.

## Validation

- `npm run verify` green
- `npm run check:intent` PASS or ROUTE (Reviewed paths: the policy and `.claude/skills/**`)
- `npm run e2e`: not called for
- Live check: not owed — every behaviour is a script's answer on a real git repository, which the tests build

## Assumptions I made

- **`blocked_by: 116`.** The intent asks that the fix hold for `by-auto` approvals, which only §116 has, and both decide in the same lines whether an approval counts.
- **Emptying the field is not taking back a gate:** the approval no longer counts at that point, and git keeps it. §116 does the same after an undone delivery (its A3).
- **An edit of `plan.md` makes an approval old,** because rule 1 already asks for a new review then. One list for both is worth more than the rare extra message.

## Progress

<!-- The implementer appends here, one entry per phase: date, commits, what
shipped, test counts, anything that diverged from the plan. Nothing above
this line is the implementer's to edit. -->
