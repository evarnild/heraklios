<!-- generated-by: heraklios/intent@0.1.8 -->
# §128 — The coordinator's re-check skips a verify the reviewer's run already covers, and an interrupted mutant run leaves nothing behind

**Type:** feature
**Originator:** the owner, after asking why verify runs both in the reviewer and in the coordinator ("skip the npm run verify from the coordinator after review if there is no risk")
**Source:** none (conversation, 2026-12-22); the mutant part added on the owner's "add it to 128"

## Problem

Each `/auto` review round runs `npm run verify` three times on what is
usually the same tree: the implementer before `in-review`, the reviewer
(`/review`), and the coordinator's re-check (`/auto` step 6, spec §50 B6)
before it writes `review.md`. Verify is the longest step of a round (a few
minutes, and growing with ~180 test files of sandbox git work), it is a
heavy step that `/drain` runs one at a time across every intent, and this
machine is short on memory. When the reviewer ran verify on exactly the
commit under review and nothing has touched the worktree since, the
coordinator's run repeats it and has, so far, never disagreed with it.

The re-check exists because a reviewer's "verify green, N files, M tests"
is a claim in an agent's text, not evidence the coordinator saw. What
caught real defects is the comparison of counts and the mutant re-runs,
and a worktree left changed by a mutant. Skipping the coordinator's verify
must not give those up.

A mutant run (reviewer, coordinator re-check, KonMari check) edits the real
source file in the intent's worktree: back up by copy to a scratch folder,
apply a one-line change, run the suite, restore by copy. If the run is
interrupted between apply and restore (a memory kill, as on §123; a closed
session; a timeout; a scratch cleanup that also loses the backup), the
mutant stays in the worktree and nothing records that it is there. A resumed
`/auto` then runs verify or a reading over broken code (the §123 second
reading saw a mutant), `npm run sessions` shows an unexplained dirty file,
and only habit (commits add named paths) keeps it out of a commit. Each agent
also writes its own ad-hoc bash for the cycle.

## Outcome

- In a review round where "no risk" holds (defined by the spec), the
  coordinator's re-check does not run `npm run verify`; `review.md`'s
  "Verified myself" says it was skipped and names the evidence it relied on
  instead. Where it does not hold, the re-check runs verify as today.
- `npm run check:intent`, every surviving mutant, every mutant a rework
  claims to kill, the count comparison and the `re-check mismatch` stop are
  unchanged.
- The skip decision is checkable by someone else from the record, not from
  the reviewer's word alone.
- A mutant left in a worktree by an interrupted run is detected, and named
  with its file, by the next `/auto` resume, `npm run sessions` and
  `npm run deliver` (which refuses to go on while one is in place), and one
  tested command restores it and checks the file against the hash it had
  before; the backup survives a scratch-folder cleanup.
- Reviewer, coordinator and KonMari check run mutants through the same
  tested code, not hand-written bash.

## Constraints

- Kit tooling: the `/auto` skill (step 6), `REVIEW-POLICY.md` if it names
  the re-check, and `/drain`'s heavy-step rule must say the same thing; a
  skill or policy change is Reviewed tier.
- "No risk" may not rest only on the reviewer's report text (spec §50 B6's
  reason for the re-check). Evidence written by a tool (for example a record
  that verify itself writes, with the tree it ran on and its counts) is
  acceptable; an agent's quote is not.
- At least these keep verify: a commit or merge after the reviewer's run
  (including an `update-branch` merge or a rework), a worktree that is not
  clean after the mutant runs, a tree that differs from the one verify ran
  on, a red or missing run, a `package-lock.json` change.
- The KonMari step's own verify (`/konmari` step 6) and `update-branch`'s
  verify are out of scope unless the spec decides otherwise.
- Git safety and the safety rules of `/auto` step 10 are unchanged:
  restoring is by copy, never `git checkout --`, and the mutant record and
  backup live under `.git/` (never committed, never pushed).
- Memory: a mutant run stays one at a time; a design that needs a second
  checkout with its own `npm ci` per run must say what it costs.

## Type-specific questions

### Feature
- **Users:** the maintainers (shorter rounds, fewer heavy steps in a drain); the coordinator, reviewer and implementer agents.
- **Rulebook basis:** kit tooling, no rule.
- **Known simplification it removes:** none.
- **Open design questions:**
  1. What evidence decides "no risk": a record written by `npm run verify`
     (tree hash, exit code, file, test and warning counts, in `.git/`, never
     committed), the reviewer's text plus `git` facts, or something else?
  2. Is the decision a tested function (a script the coordinator runs and
     whose answer it pastes), or a rule in the skill's text?
  3. Does the same skip apply to the reviewer when the implementer's record
     covers the same tree, or only to the coordinator?
  4. Does the skip count toward the sampling or the scan, and does
     `review.md` need a new header field for it?
  5. Should the KonMari re-check or `update-branch` reuse the same record?
  6. Mutants: a record and backup in `.git/` with a tested
     apply/test/restore command (recommended in conversation), or runs in a
     disposable checkout that never touches the worktree?
  7. What does a resume do with a mutant it finds: restore it by itself, or
     stop and ask the maintainer?

## Assumptions I made

- Type feature, not adjustment: the "no risk" definition is a design choice,
  it touches several skills and probably a script, and it may exceed the
  adjustment limits (≤5 files, ≤60 lines).
- "Verify" means the full `npm run verify` (build, lint, test); the cheap
  `check:intent` stays in every re-check.
- The three-run count and the "has never disagreed" claim come from this
  session's rounds, not from a measured history; the spec can ask for one.
- The two parts share one design point (a record under `.git/` written by a
  tool), which is why they are one intent.
- No `blocked_by`: §116 also edits the `/auto` skill and the policy, so the
  two may conflict in text, but neither needs the other merged first.
