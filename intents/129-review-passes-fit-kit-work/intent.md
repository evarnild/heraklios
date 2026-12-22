<!-- generated-by: heraklios/intent@0.1.8 -->
# §129 — The review passes find what escapes today: rules worded differently in several files, tests that pass whatever the code does, kit footguns and merges of main

**Type:** feature
**Originator:** the owner, after a survey of every review report ("review all the review passes and make some proposals for improvement")
**Source:** the survey of 89 `review.md`/`review-history.md` on `main` (212 rounds) and the 12 fix intents with `follows_up:`, 2026-12-22 (in conversation; not committed)

## Problem

The ten passes of `REVIEW-POLICY.md` → "Passes" were written for game
changes. Most work is now kit tooling (`scripts/`, `.claude/skills/`), and
the survey shows the passes no longer fit it:

- Four passes almost never find anything: pass 2 (type check) had no real
  finding in ~170 rows (it is pasted `check:intent` output); pass 3
  (rulebook) 2, and not run in 43 of the last 48 reviews; pass 5 (engine
  boundary) 3; pass 9 (footguns) 4, none of them a listed footgun.
- Reviewers invent the passes that are missing ("Safety", "Branch
  hygiene", "Merges cleanly with main" in §111, §112, §123); one of them
  caught §123's HIGH.
- The defects that escaped review fall into kinds no pass owns:
  - the same rule worded differently across skills, policy, `CLAUDE.md`
    and `.codex/` (escapes §121, §126; findings §109 F1, §110 R3-1, §112 F10,
    §123 F2, §124 F1);
  - tests whose setup does not reach the path the way real use does
    (escape §127, pushed without an upstream; §119 HIGH; §112 F1 HIGH);
  - merges of `main` into a branch (§111 dropped tests, F27; §113 F11);
  - stale hashes and line citations after `main` moved (§61 H3, §111 F29);
  - known LOW findings shipped and later fixed (§37 ← §35, §48 ← §45).
- Pass 4 (mutants) and the second reading find most HIGHs (5-6 and 2-3 of
  11); kit safety code at the Attested tier gets no second reading.

## Outcome

- Every kind of escape listed above has a pass or a check that owns it,
  named in `REVIEW-POLICY.md`, run by `/review` and the reviewer agent, and
  pinned by a doc test so the passes and the skill cannot drift apart.
- A review of a kit-only change no longer writes "not run" rows for passes
  that cannot apply; a game change still gets the rulebook, boundary and
  game-footgun checks.
- A known LOW finding or a surviving mutant cannot ship without either a fix
  or a follow-up intent named in `review.md`.

## Constraints

- Changing `REVIEW-POLICY.md` and the skills is Reviewed tier.
- `/grid` and `sdlc:scan` read pass names and verdicts from `review.md`:
  renamed or merged passes must keep old reports readable.
- The same wording across the policy, `/review`, `/auto`, the reviewer and
  KonMari agents (Claude and Codex), `sdlc.md` and `intents/README.md`.
- Costs: memory is short and verify already runs three times a round; a new
  check that runs the suite must say what it costs. A grep-based check is
  preferred to an agent's judgement where it can do the job.
- Out of scope: the sampled read (§130), the coordinator's verify (§128).

## Type-specific questions

### Feature
- **Users:** the reviewer agent, the coordinator, the second reader, the maintainers reading reports.
- **Rulebook basis:** kit tooling, no rule.
- **Known simplification it removes:** none.
- **Open design questions:**
  1. A "same rule, several files" check: a script the reviewer runs (grep
     each changed rule sentence's key phrases across the kit's text files,
     list disagreements), or a reading instruction in pass 7?
  2. Pass 4: how does a reviewer check that a test's setup reaches the path
     as real use does (a checklist per fixture kind: upstream, worktree,
     sandbox origin, game phase), and is it a finding kind of its own?
  3. A kit footgun list in pass 9 (push/force safety, git outside a sandbox,
     interruption and resume, branches with an upstream, Windows CRLF,
     signals and `shell` spawning) beside the game list?
  4. Fold pass 2 into the report header, and passes 3 and 5 (and the game
     half of 9) into one pass that runs only when game paths change?
  5. A merge check whenever the branch took `main`: test counts before and
     after, test files that lost cases, citations and hashes re-checked
     (pass 6 widened to citations and "since §N" claims)?
  6. A LOW or surviving mutant ships only with a fix or a named follow-up:
     a check in `check:intent`/deliver, or a reviewer rule?
  7. The second reading on Attested kit changes to `scripts/` that push,
     delete or merge: which paths, and does it change the tier table?

## Assumptions I made

- The survey's counts are good to about ±10% (heuristic parse); the spec
  re-reads the cited findings rather than the counts.
- The scan's "branch updates from main: 0" and "fixes naming no cause: 12"
  were checked and are correct, so no scan fix is part of this.
- No `blocked_by`: §116 and §128 edit the same skills and policy; text
  conflicts are expected, neither needs to merge first.
