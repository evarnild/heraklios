<!-- generated-by: heraklios/intent@0.1.8 -->
# §139 — A leftover mutant never hides an open question or overwrites an edit, and the mutant advice covers the cases it leaves out

**Type:** fix
**Originator:** the owner ("yes for the merges. draft the 128 follow-up")
**Source:** `intents/128-skip-redundant-coordinator-verify/review.md` → round 3, F7 to F10, with F4 and the C1 part of F5

## Problem

§128 lets an interrupted mutant run be found and undone. Its last review left
these cases open. None blocked the merge.

- **F7 (medium): a question for the owner can go to the implementer.** A
  round's `review.md` holds a "Needs decision:" finding, and the look for a left
  mutant just after it finds one that cannot be restored. The run stops with
  `mutant left in worktree` and no `was:`, because the decision stop was not
  written yet. Once the owner has settled the file, the run resumes by the rule
  for an empty `auto_stopped`, which relaunches the implementer with the
  findings, the open question among them. The same gap exists without a mutant,
  when a session closes at that moment.
- **F8 (low): an edit can be overwritten.** After a failed restore the record is
  in phase `restoring`, and the next `--restore` copies the backup whatever the
  file holds. If the owner edits the file and leaves the record, the next
  `/auto` or `/drain` restores over the edit. Only the runbook warns of it.
- **F9 (low): the runbook's test for a reused process id is weak.** `tasklist`
  shows only the program's name, so any other `node.exe` looks like the mutant run.
- **F10 (low): no advice for a mutant the command refuses,** because its line
  occurs twice or it needs two lines.
- **F4 (low): no text says how long a run takes.** It can pass two minutes, and
  a command tool that ends the call then leaves the mutant behind.

## Outcome

- After a stop for a left mutant, or a session that closed right after
  `review.md` was written, a run whose current report holds an unanswered
  "Needs decision:" finding stops with `decision needed`. It never relaunches
  the implementer with that question.
- `/auto` and `/drain` never overwrite a file edited after a failed restore:
  they stop and show the difference.
- The runbook tells a reused process id from a run in progress by more than the
  program's name.
- Every text that gives the mutant recipe says how long to allow, and what to do
  with a line that occurs twice or a mutant of two lines.
- Each changed sentence is pinned, and so is `/auto`'s "none given: write the
  earlier reason back and stop" (F5, C1), which nothing pins today.

## Constraints

- Kit tooling, no game rule. `npm run mutant` keeps its limits: one line, exactly
  one occurrence, a tracked and unmodified file (§128 B7).
- A restore that was cut off halfway still finishes by itself: that is why §128
  B9 copies over any content in this phase, and `scripts/mutant-lib.test.mjs`
  pins it. The fix narrows that rule, so the pinned case changes with it.
- Never `git checkout --`, and nothing but the command writes under `.git/heraklios/`.
- The recipe stays word for word the same in the seven files that carry it.
- §126, §116 and §129 change other sentences of the same skills and are open. The
  one that merges later adapts; none is a hard prerequisite.

## Type-specific questions

### Fix
- **What broke:** a resumed run can treat an open question as rework, and a second restore can discard an edit.
- **Since when:** §128 for F8 to F10 and for F7's mutant case. The closed-session half of F7 dates from §50's resume rule.
- **Impact:** whoever runs `/auto` or `/drain`. Rare, and it costs a wasted round or an edit made by hand. Nothing unreviewed reaches `main`, and no game or save is touched.
- **Reproduction:**
  - F7: a sandbox branch whose round 1 `review.md` has a "Needs decision:" finding, with an empty `auto_stopped`; follow `/auto` step 1.
  - F8: apply a mutant, make the restore fail (exit 4), edit the file, run `npm run mutant -- --restore`: the edit is gone.
- **The test that will fail first:** in the mutant command's tests, a record in phase `restoring` whose file holds an edit (not the mutant, the original or a half-copied original): `--restore` must refuse and leave the file alone. Today it copies over it.

## Assumptions I made

- **F4 and F5's C1 are included** because they concern the same sentences. F1, F2, F3, F6 and the rest of F5 are left out: the review judged them safe as they are.
- **F8 is fixed in the command,** not only in the skills' text, so a session that restores by hand is covered too.
- **A half-copied file can be told from an edit** (for example because it is the beginning of the backup). The plan settles how; if it cannot be told, the command refuses and shows the difference.
- **"Unanswered" means a "Needs decision:" finding whose `Recommend` line has no `→ taken:`,** the form in use today.
- **`follows_up: 128`,** which introduced four of the five cases.
