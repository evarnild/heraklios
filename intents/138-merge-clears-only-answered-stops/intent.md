<!-- generated-by: heraklios/intent@0.1.8 -->
# §138 — A pushed merge of main clears only the stop it answers, and a tested command decides it

**Type:** fix
**Originator:** the owner, choosing the follow-up over a change by hand ("126 F7 b, draft the fix intent")
**Source:** `intents/126-behind-and-conflict-advice-agree/review.md` → round 4, F7, with F4, F5 and F8 (on §126's branch until it is merged)

## Problem

After the owner's `merge main into <id>` is done and pushed, the coordinator
clears the branch's `auto_stopped` when the merge answers it. Which stops that
covers is one sentence, written in three skills (`/auto`, `/drain`,
`/sessions`). It clears any stop once the merge makes an `attest` or `escalate`
review past.

That can lose a question to the owner (F7). After an `attest`, the live check
shows a defect, the implementer reports that the fix needs a spec change, and
the run stops with `spec or plan amendment needed`. The review on file still
says `attest`. If `main` is then merged into the branch, the stop is cleared:
the question leaves the inbox, and `/drain` starts a review of code without the
fix.

The sentence was corrected twice in §126's round 4, and each correction left
another case open. Three smaller cases of the same rule are open too:

- **F4:** `/auto` and `/drain` stop beside any open merge, also one that a
  closed `update-branch` left half done, which `update-branch` can clean up by
  itself (§123 B9). The inbox shows nothing for it.
- **F5:** after a red merge the inbox still says `merge main into <id>`, but
  git refuses to start it again (exit 128). And after
  `send §<id> the merge notice`, nobody clears the stop, so `/drain` does not
  go on.
- **F8:** a merge with a resolved conflict at the stop `re-check mismatch`
  leads to a second mismatch, because the old numbers are compared with the
  merged tree.

## Outcome

- For every stop reason in `scripts/stops-lib.mjs`, a tested command says
  whether a pushed merge of `main` clears it. A stop that waits for the owner's
  answer is never cleared, whatever the review on file says.
- The answer is the same whether an agent or a session made the merge.
- For a merge that is still open in a worktree, the inbox names it and gives
  words that work: finish it, or abort it.
- The three skills name the command and no longer describe the rule.

## Constraints

- Kit tooling, no game rule and no live game behaviour.
- The command never merges, resets, aborts an owner's merge or pushes. A
  conflict resolution and an abort stay the owner's request.
- An unknown stop reason stays (as `stopKind` reads it: the owner must look).
- §126's words (`merge main into <id>`, `send §<id> the merge notice`) and
  §123's clean update keep their meaning. Sentences pinned as identical across
  files stay identical.
- Hard prerequisite: §126, whose branch holds the sentence this replaces.

## Type-specific questions

### Fix
- **What broke:** a pushed merge clears a stop that still waits for the owner's answer.
- **Since when:** §126, round 4 (the sentence); not on `main` until §126 is merged.
- **Impact:** whoever runs a drain. Rare: four things must happen together. It costs a wasted review round and a question that only the conversation remembers. Nothing unreviewed reaches `main`, and no game or save is touched.
- **Reproduction:** a sandbox repo; an intent branch whose `review.md` says `attest`, with `auto_stopped: spec or plan amendment needed`, in conflict with `main`. Merge `main`, resolve, push, then follow `/auto`'s row for `update from main conflict`: it clears the stop.
- **The test that will fail first:** a table test over every reason in `stops-lib.mjs`, with a current and a past review, which expects `spec or plan amendment needed` to stay with a past `attest`.

## Assumptions I made

- **F4, F5 and F8 belong here.** They are cases of the same rule, and F7's question named them for this follow-up.
- **"Command" means a script with a pure, tested decision,** as `npm run update-branch -- --check` is. Its name and whether it writes the cleared stop itself are for the plan.
- **For F8,** the expected behaviour is a new round, as after any resolved conflict past a review; the plan settles it.
- **`follows_up: 126`,** since that change wrote the sentence.
- **§128's own open points (its F7 to F10) are not included:** they concern the mutant command.
