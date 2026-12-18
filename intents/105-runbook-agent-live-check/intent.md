<!-- generated-by: heraklios/intent@0.1.5 -->
# §105 — Runbook section 7: what the agent live check can and cannot do

**Type:** adjustment
**Originator:** the owner ("create the three intents"), from §104's trial live check
**Source:** `intents/104-report-first-review-agent-live-check/review.md` → `## Live check` → "What the trial showed about the live checker"; §104 plan subtask 8

## Problem

§104's plan meant the findings of its trial live check (run on §100) to land in
`docs/runbook.md` as a section 7. They could not: a commit to `docs/runbook.md`
after §104's reviewed commit would have blocked `/deliver`, and the three `/auto`
rounds were used. So the notes live only in §104's `review.md`, where the next
live checker will not look.

## Outcome

- `docs/runbook.md` has a section 7, "The agent live check (§104)", holding the
  trial's "could do", "could not, or only with effort", "process" and "time"
  notes, worded for the next live checker.
- `heraklios-live-checker`'s agent file (Claude and Codex) and the `/live-check`
  skill point to that section once, where they talk about driving the game.

## Constraints

- Docs only: no code, no test, no rule. Everything stated comes from §104's
  trial record; nothing new is claimed.
- Lands after §104 (it describes §104's live checker and edits its files).

## Type-specific questions

### Adjustment
- **Exactly what changes:** a new section 7 in `docs/runbook.md` (about 30
  lines, copied and tightened from §104's `review.md`), and one pointer line in
  each of `.claude/agents/heraklios-live-checker.md`,
  `.codex/agents/heraklios-live-checker.toml` and
  `.claude/skills/live-check/SKILL.md`.
- **Blast radius:** 4 files, about 35 lines, docs and agent prompts only.

## Assumptions I made

- An adjustment, not a fix: it moves documented knowledge, it repairs no behaviour.
- The pointers in the agent files count toward the 60 lines; if wording there
  grows, it stays a pointer, not a copy.
- Blocked by §104, since the files it points from exist only on §104's branch.
