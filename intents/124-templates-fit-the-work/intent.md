<!-- generated-by: heraklios/intent@0.1.5 -->
# §124 — The intent, spec and plan templates fit the work as it is done now

**Type:** feature
**Originator:** the owner, after the coordinator's read of the whole history ("do you think the templates for intent, spec and plan are still good looking at the whole history?")
**Source:** this conversation (2026-12-21); evidence below

## Problem

`intents/_templates/{intent,spec,plan}.md` were written for game-rule work
(§26) and have barely changed since. The work has moved on:

- **Most recent intents are kit tooling, not game rules.** From about §100
  nearly every intent changes `scripts/`, skills and policy. The spec's
  "Sources that apply" (rulebook, Known simplifications) and its
  Non-functional block (save format, undo boundaries, AI harness) do not
  apply to them. What does apply is not asked, so reviews rediscover it:
  git safety (no push/force/reset; tests confined to a temp dir: §112's
  incident, §111 round 1 MEDIUM-3), the size budget and lint cap, and the
  sentences that must stay identical across several documents (§110 F1,
  `gate-forms-docs.test.mjs`).
- **Sections the skills now write have no home in the templates.** The
  spec's question round ("Open questions", options and a recommendation;
  answered as "all recommended"), the plan's "Spec gaps" (7 plans stopped on
  them, §116 and §123 among them), amendments after acceptance (18 specs,
  each recorded its own way) and "Weak points". Each draft places and words
  them differently, so a maintainer hunts for where a decision was recorded.
- **Specs and plans have grown long** (recent specs 330-460 lines, plans
  400-730), and nothing at the top tells a maintainer what they are being
  asked to decide. The plan's "Verified against the codebase" is the largest
  and the fastest to go stale (§123's plan needs a subtask to re-read every
  citation before building).
- **The plan's "Validation" still says "Manual browser check"**, which the
  live check (§104: a fresh checker agent, owner-only steps, an evidence
  page) has replaced.

What holds up and should stay: the intent's Problem / Outcome / Constraints
and per-type questions; the plan's Risks, "Where this goes" (§61) and the
Tests table with its "fails if mutated" column.

## Outcome

- A spec and a plan start with a short block of what the maintainer decides
  (open questions or spec gaps, each with options and a recommendation, and
  later the answers and amendments, with who said what), in one fixed place
  and form that the skills write and `/auto`'s stops point to.
- The spec template offers a game-rule and a tooling form of "Sources" and
  "Non-functional"; the tooling one asks for git safety, size/lint, and
  identical-sentence documents.
- The plan's "Verified against the codebase" is bounded to what the subtasks
  cite, and "Validation" names the live-check steps (or "not owed", with the
  reason) instead of a manual browser check.
- `/intent`, `/spec` and `/build-plan` follow the new templates (their stamp
  versions bumped), and a test fails if a template and its skill disagree on
  the required headings.

## Constraints

- Templates and skills only; no game code, no `src/` change. Existing
  intents are not rewritten: old specs and plans stay valid as written
  (`check:intent` and `/review` must not start failing on them).
- `/auto` and `/drain` stop reasons, gates and `metadata.yml` fields do not
  change.
- `gate-forms-docs.test.mjs`'s identical sentences stay untouched.
- The user-level `new-sdlc-project` kit carries its own copies of these
  templates; whether it follows is a question for the spec, not assumed.

## Type-specific questions

### Feature
- **Users:** maintainers reading and approving specs and plans; the drafting
  skills and agents that write them; reviewers that check against them.
- **Rulebook basis:** digital-only — no print rule.
- **Known simplification it removes:** none.
- **Open design questions:**
  1. One template with a game/tooling switch, or two spec templates?
  2. Where the decisions block lives (top of the file, or a fixed heading
     near the top), and whether answers are written into it or into an
     "Amendments" heading at the end.
  3. How "Verified against the codebase" is bounded: a line cap, "only what a
     subtask cites", or moved into the implementer's subtask 0.
  4. Should the intent template change at all (e.g. a "who decides" line, or
     `blocked_by` prompts), or stay as is?
  5. Whether a size guideline (target lines) goes into the templates, and
     whether anything checks it.
  6. Does the `new-sdlc-project` kit follow in the same intent, or later?

## Assumptions I made

- Feature, not adjustment: it touches three templates, three skills and a
  new test, past an adjustment's 5 files / 60 lines.
- Reviewed tier is likely by the path table (it touches `.claude/skills/**`);
  left empty for the table to decide.
- Related to §111, which also edits `.claude/skills/intent/SKILL.md` (to
  0.1.6); not a blocker, but whichever merges second rebases its skill edit.
- The counts above come from a grep over `intents/` on main at 0bf8b0d
  (113 verdicts: 57 attest, 30 escalate, 26 rework), not a full read of
  every artefact.
