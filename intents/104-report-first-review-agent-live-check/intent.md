<!-- generated-by: heraklios/intent@0.1.5 -->
# §104 — The owner approves from a review report and an agent-run live check, and rarely reads the diff

**Type:** feature
**Originator:** the owner (2026-12-18), in the coordinator session: "I want
to limit the number of code reviews I have to do. Ideally, I would like to
look a synthetic review report and very rarely need to look at the code. I
would also like to evaluate whether you can do the live check by yourself and
do it by yourself when you can. If some steps of the live check cannot be done
by you, you should do the steps by yourself as much as you can and then only
ask me when you need me. Then show the results of the live check that I can
then approve."
**Source:** that message. Related: §29 (counting live checks), §28 (the
live-check rule), §31 (who records a gate).

## Problem

Two owner tasks sit between a finished review and a merge, and both take the
owner's time on almost every intent.

**1. Reading the diff.** The owner reads the code whenever the verdict is
`escalate`, and after merge when a change is sampled.

- Of the 67 `review.md` files on `main`, 23 have `verdict: escalate`. Of the
  37 with `run: auto`, 8 do (§54, §60, §64, §65, §71, §81, §90, §94).
- Three things send a change there (`REVIEW-POLICY.md` → "Tiers"): the path
  table (§54 touched the save format; skill and policy changes such as §60
  and §71 are always Reviewed), `review_tier:` in the intent (§81), and any
  HIGH finding, even one that rework then fixed: "any CRITICAL/HIGH finding
  … escalates to Reviewed", and "nothing lowers a tier automatically". §64's
  report says it: "Round 1's HIGH set it, and a tier is never lowered. On
  its own, the path table gives Attested". §65's says the same.
- Sampling adds diff reads after merge: "Every fifth attested manual change,
  and every third attested auto-run change … gets a full diff read after
  merge."
- What the owner gets from a diff read is not written down anywhere. No
  review records what the read found, so there is no way to tell which reads
  caught something the report missed and which were a chore.

**2. Running the live check.** The owner runs the game (or a session, a
script, the orchestrator) by hand for almost every change.

- 46 of the 67 reviews say `live-check: owed`; 26 of the 37 auto-run reviews
  do. Each is a stop where an `/auto` run waits for the owner
  (`auto · r<n> · live check owed`).
- The rule forbids the agent doing it: "An agent's browser run is evidence,
  not the gate. … That never fills `live_checked:`: the point is a check by
  someone other than the model that wrote and reviewed the code"
  (`REVIEW-POLICY.md` → "Live checks"), repeated in `CLAUDE.md` and
  `intents/README.md` ("An agent's own browser run or a passing `npm run e2e`
  is never the check").
- Much of what the steps ask can already be done by an agent: the e2e suite
  drives the real game through canvas clicks and `window.__heraklios`
  (`CLAUDE.md` → "Commands"), and this session has a browser it can drive,
  screenshot and record. But the policy gives it no way to do the steps, so
  every step falls to the owner, including the ones that need nothing of
  them.
- Some steps may still need the owner: judging how something looks or
  feels, an interactive Claude Code session's hooks, a button only the owner
  may press (the orchestrator's gate and Auto buttons, which "an agent never
  presses"). Which steps those are has never been worked out.
- The gate comments on the recorded live checks all say it passed
  ("live checked", "all steps pass"). Whether any owner live check found a
  defect first and sent the change back is not recorded (that is §29's
  question), so there is no evidence yet of what an owner run catches that an
  agent run would not.

## Outcome

- **The owner approves from the report.** For most intents that reach
  `attest` or `escalate`, the owner decides to merge from `review.md` alone;
  the report says why no diff read is needed, or names the few hunks (file
  and lines) the owner must look at and why. When the owner must read the
  whole diff is written in `REVIEW-POLICY.md`, by cause, and is rarer than
  today. A reviewer can check this against the rules: replaying the policy
  on the 37 auto-run reviews on `main` gives fewer than today's 8 full diff
  reads, and the spec states the target.
- **The agent runs the live check.** When a live check is owed, the agent
  does every step it can (dev server, test-mode shortcut, clicks, what it
  should see), keeps evidence of each (screenshots, a recording, the e2e run,
  logs), and asks the owner only for the steps it cannot do, each named with
  why. The owner gets one live-check result to approve: each step, who did
  it, what was seen, the evidence, and a pass or fail.
- **The owner still holds the gate.** `live_checked:` and the merge stay the
  owner's decisions. `live_checked:` now means "I approved this result",
  with any owner-only steps done, and `REVIEW-POLICY.md`, `CLAUDE.md`,
  `intents/README.md`, `sdlc.md` and the `/review`, `/auto` and `/deliver`
  skills all say the same thing about it.

## Constraints

- **The owner's gates stay the owner's.** `intents/README.md` → "Who edits
  what": an agent records a gate only "on your request in the current
  conversation", and "A subagent … never records a gate". This intent changes
  what the owner looks at before approving, not who approves.
- **Independence.** The current rule exists so that the live check is done
  "by someone other than the model that wrote and reviewed the code". The
  spec must say what replaces that safeguard, or why the owner's approval of
  the evidence is enough.
- **Against rubber-stamping** (`REVIEW-POLICY.md`) must keep working: if
  fewer diff reads and agent live checks let more defects through, the
  numbers have to show it. Follow-up fixes per tier are already counted
  (`follows_up:`); §29 is the place that counts live checks. This intent may
  depend on, absorb or reshape §29; the spec decides.
- **The change is itself Reviewed.** It edits `REVIEW-POLICY.md` and
  `.claude/skills/**` (and possibly `.claude/agents/**`), all Reviewed in the
  path table, so its own review escalates and the owner reads its diff under
  today's rules.
- **Machine limits.** The coordinator "staggers heavy steps (e2e, mutation
  passes)" because of memory (`CLAUDE.md` → "Parallel sessions"). An agent
  live check is another heavy browser run and has to fit that.
- **Out of scope:** the game's rules and code; the orchestrator's buttons
  (an agent still never presses Auto or a gate button); merging, which stays
  `/deliver` on the owner's request.

## Type-specific questions

### Feature
- **Users:** the owner, approving intents; `/review`, `/auto` and the
  reviewer agent, which write the report and would run the live check.
- **Rulebook basis:** digital-only — process, no print rule.
- **Known simplification it removes:** none.
- **Open design questions:**
  - **Which diff reads go.** Should a HIGH finding that rework fixed (with a
    test that kills the mutant) still escalate, or only one left open or
    "Needs decision:"? Do the Reviewed paths (save format, undo, rule tables,
    `map.ts`, `REVIEW-POLICY.md`, skills and agents, `.claude/settings.json`)
    keep a full read, get a targeted read of named hunks, or a report-only
    approval? Does post-merge sampling stay, change rate, or become an
    agent-run audit?
  - **What makes a report enough.** What must a "synthetic" report add so it
    can be approved without the code: a plain summary of what changed by
    file, the risky hunks quoted inline, a second independent reviewer (the
    `.codex/agents/` reviewer, or a fresh agent that sees only the spec and
    the diff), a confidence statement?
  - **Which live-check steps an agent can do.** A classification of step
    kinds (game in the browser, map editor, orchestrator page, a script, a
    real `npm ci`, Claude Code hooks in a live session, visual or feel
    judgement) into "agent does it", "agent does it, owner looks at the
    evidence" and "owner only". Is this evaluated once in the spec, per
    intent in `/review`, or both? The owner asked to "evaluate whether you
    can do the live check", so the spec should record that evaluation,
    ideally by trying it on a real owed live check.
  - **Who runs it and when.** `/review` (the reviewer agent, read-only today),
    the coordinator after the review, a separate agent that did not write or
    review the code? Before or after KonMari? Does `/auto` stop only once, at
    "live check ready for approval", and continue on approval?
  - **What the owner receives.** Where the result lives (a `## Live check`
    section of `review.md`, a separate file, a published page with the
    screenshots and recording), how screenshots are kept (committed, or a
    scratch folder), and what the owner's approval words are.
  - **The smoke-suite exception.** Does "When the smoke suite stands in" stay
    as a separate rule, or fold into the new agent check?
  - **Failure.** A failed agent step is a finding; does it send `/auto` back
    to rework automatically, like a review finding?
  - **§29.** Absorb §29's counting, depend on it, or leave it separate?

## Assumptions I made

- **Type is feature.** It changes the policy and several skills, and has many
  design questions; it is far over an adjustment's size.
- **One intent, not two.** The owner named two things; they share one
  question (what the owner needs to see before approving) and the same
  files, so they are drafted together. The spec can split them if they
  diverge.
- **The owner still records `live_checked:` and still merges.** "Show the
  results of the live check that I can then approve" reads as approval of
  the agent's result, not as handing the gate to the agent.
- **`review_tier:` is left empty.** The path table already makes this
  Reviewed (`REVIEW-POLICY.md`, `.claude/skills/**`).
- **No `blocked_by`.** §29 is related, not a prerequisite; nothing in the
  queue has to merge first.
- **The counts are from the `review.md` headers on `main` at `d62476b`**
  (2026-12-18, after refreshing from GitHub): `verdict:`, `run:` and
  `live-check:` lines, the current round only.
- **Renumbered from §92.** This intent was first drafted as §92 on a local
  `main` that was 402 commits behind GitHub, where §92 is
  `92-readme-start-instructions`. It was moved to §104 unchanged in substance.
- **I could not tell whether any owner live check or diff read ever found a
  defect**; nothing records it. The problem says so instead of guessing.
