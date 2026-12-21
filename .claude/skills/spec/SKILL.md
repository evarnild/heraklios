---
name: spec
description: Draft or revise the spec (intents/<id>-<slug>/spec.md) for an accepted heraklios feature intent, stamped as made by this skill. Use after intent_accepted is recorded on a feature, or when a review sends its spec back. Invoke as /spec <id>.
metadata:
  owner: evarnild
  version: 0.2.0
  scope: repository
  status: experimental
  review-tier: reviewed
---

# /spec — draft and validate a feature's spec

Follow `intents/README.md` → "Drafting an artefact" for everything the three
drafting skills share. This file adds only what is the spec's own.

Stamp: `<!-- generated-by: heraklios/spec@0.2.0 -->` as the first line of
`spec.md`.

## 1. Check the preconditions, and stop if one fails

Read `intents/<id>-*/metadata.yml`. Stop and say which is missing if:

- `type` is not `feature` (a fix or refactor has no spec; use `/build-plan`;
  an adjustment or experiment has neither);
- `intent_accepted` is not recorded.

Then run `npm run claim -- <id> --status`. On `unclaimed`, warn that the
folder is not on `origin/main` yet (the other computer may take the id) and go
on: it is a warning, not a refusal.

## 2. Read first

- the intent: Outcome, Constraints, open design questions, the owner's
  decisions;
- `intents/_templates/spec.md`;
- the `docs/research/` passages for any rule involved: the transcription,
  and the French original where the transcription may be damaged (start at
  `docs/research/README.md`);
- `README.md` "Known simplifications", and `plan-history.md` for the topic;
- the code the behaviour touches, on current `main`;
- for a kit-tooling spec: the policy and doc sections it amends, the scripts
  and the readers of the records it touches.

## 3. Questions

Ask only about the intent's open design questions that the intent and these
sources leave open. Write the round into `## Decisions` (the template's form):
each question as **Q<n>** with its B or AC, the options `a) … · b) …`, and a
`Recommend <letter>: <reason>` line in one line; lines that depend on a
question are marked *(Q<n>)* and written as if the recommendation is taken.
Answers are recorded as one bullet under `### Answers and amendments`, the
Recommend line gaining `→ taken: <letter>`; a non-recommended answer edits its
*(Q<n>)* lines before the gate is recorded. Otherwise decide, and list the
decision under Assumptions.

## 4. Write `spec.md` from the template

Start with a "Written against `main` at `<hash>`" line, then these headings, in
this order, as `intents/_templates/spec.md` has them:

- `## Decisions`: the "What you decide" line, `### Open questions`,
  `### Weak points`, `### Answers and amendments` ("None" when empty);
- `## Sources that apply`: keep one of the two blocks, game rule or kit tooling;
- `## Behaviour`: numbered observable rules, **B1, B2, ...**;
- `## Interpretations`: every ambiguous passage and the reading chosen, each to
  become a code comment at its implementation site;
- `## Acceptance criteria`: **AC1, AC2, ...**, each naming the test, scenario or
  manual check that proves it;
- `## Non-functional`: keep one of the two blocks, game rule (engine/presentation
  split, save format, undo boundaries, AI/harness) or kit tooling (git safety,
  records others read, size and lint, same words in several files, skill versions);
- `## Out of scope`;
- `## Assumptions I made`.

## 5. Validate

- `## Decisions` comes first, and every question in it has options and a
  Recommend line;
- every open design question of the intent is answered in a B or an
  Assumption;
- every AC names its proof;
- every claim about code was re-read at the recorded commit;
- every rule quote is at the source's wording.

## 6. Report

If the spec found a hard prerequisite (this intent cannot be built correctly
until another is merged), add it to `blocked_by:` in `metadata.yml` as
`<id>    <reason>` (not a gate; related work stays in `links:`) and say so here.
Name the folder, the weak points, and the next step: "accept by setting
`spec_accepted: <stamp>` in metadata.yml, or say yes".
