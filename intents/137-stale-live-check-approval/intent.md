<!-- generated-by: heraklios/intent@0.1.8 -->
# §137 — A live-check approval stops counting when the change it approved changes

**Type:** fix
**Originator:** the reviewer of §126 (round 4); the maintainer asked for the intent ("draft the intent for stale live-check approvals")
**Source:** §126's fourth review, 2026-12-22, seen in a throwaway repository

## Problem

`live_checked:` means "I read the live-check result, did the owner-only steps, and approve it" (`REVIEW-POLICY.md` → "Live checks"). Once it is recorded, it counts for whatever the branch holds later. If the change is reworked after the approval and reviewed again with `live-check: owed`, `check:intent` passes and `npm run deliver` merges, although nobody approved a live check of the new code. No text tells anyone to clear the old approval.

It depends on someone remembering. Of the 60 delivered intents with a recorded approval, five had a change outside `intents/` after it:

- §33, §35 and §37: the approval was cleared by hand and given again;
- §50: two reworks of the `/auto` skill followed the approval, which stayed;
- §73: test fixtures were moved after the approval, which stayed; the next review said it "still covers it".

A second fault hides behind it: with an old approval in place, `npm run deliver -- <id> --live-checked "<words>"` skips recording the new one without saying so (`scripts/deliver.mjs:286` records only when nothing is recorded), and the inbox and the orchestrator show nothing to approve.

## Outcome

- An approval counts only for the code it was given on. If a commit that needs a review comes after it, a review that says `live-check: owed` has no approval: `check:intent` fails and says that the approval is older than the change, and `npm run deliver` stops for the same reason.
- What does not make an approval old: the commits `REVIEW-POLICY.md` → "Merging" rule 1 already accepts after a review (the intent's own records, the KonMari commits it lists, a clean update from `main`).
- A new approval can be given in every usual way (the maintainer's words in the conversation, `--live-checked`, the orchestrator's button), and the inbox asks for it.
- `/auto` and `/review` say what happens to an approval when a new round starts.

## Constraints

- The approval stays a maintainer's. No agent or script decides that an old one still covers new code.
- All forms of `live_checked:` stay valid, also the old ones with a date only. A date cannot be ordered against commits of the same day, so the order comes from git, not from the text.
- Merged intents are not checked again.
- §116 (in review) changes the same places: it adds approvals written `by-auto`, and an undone delivery already empties `live_checked:` (its A3). This fix must hold for `by-auto` approvals too. Related, not a prerequisite.
- §126 makes a resolved merge conflict start a new round; that is a common way into this fault.

## Type-specific questions

### Fix
- **What broke:** expected: an owed live check blocks the merge until its result is approved. Observed: an approval of earlier code satisfies it.
- **Since when:** §28 (`aee3d7a5`), which added the check: it asks only whether the field is empty (`scripts/intent-check-lib.mjs:322`, `checkLiveCheck`).
- **Impact:** maintainers. Changed game or kit code can reach `main` without the live check its review asked for. No game or save is touched by the fault itself, and no harm from §50 or §73 is known.
- **Reproduction:** in a throwaway repository: a branch with an `attest` review, `live-check: owed` and `live_checked:` recorded; commit a code change; write round 2's `review.md` for it, again `attest` and `owed`; run `npm run deliver -- <id> --dry-run`. It says `preconditions hold (check:intent PASS)`.
- **The test that will fail first:** a git-backed test of `check:intent` with exactly that history; it expects a failure naming the old approval, and passes today. A second one: `--live-checked` on such a branch must record the new words.

## The maintainer's decision

**Q1. A small later change, such as §73's moved test fixtures: does it need a new approval?**
a) yes, always; the new review may say which steps the change cannot affect, so that only the others are run again, but you approve again · b) no, if the review says with a reason that the old approval still covers it
Recommend a: with b an agent decides that your approval covers code you did not see. It costs you one message, in about one delivery out of twelve so far. → taken: a

- 2026-12-22T22:53Z eric@new-lenovo: "accept 137, 137 a, /auto 137" — Q1 a.

## Assumptions I made

- **Fix, not feature:** the policy already says what an approval means; the check does not hold it.
- **Whether the old approval is emptied at the start of a round or only no longer counted** is for the plan. Emptying it, as was done by hand in §33, §35 and §37, would make every reader see it at once.
- **Reviewed tier,** because the policy and the skills change; the path table decides.
- **The counts** come from the branches' commits before each merge, read on 2026-12-22.
