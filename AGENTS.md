# Codex Instructions

This repository has existing Claude Code guidance. Use it as shared project
context, but keep Claude-specific files and Codex-specific files separate.

## Shared Project Context

- Read `CLAUDE.md` for the project overview, architecture, and coding
  conventions.
- Treat `npm run queue` as the queue/status overview (it is generated from
  each intent's `metadata.yml`; nobody edits it); each item's detail lives in `intents/<id>-<slug>/` (see `intents/README.md`).
- Apply `REVIEW-POLICY.md` when reviewing; the procedures in
  `.claude/skills/*/SKILL.md` are plain markdown and apply to Codex sessions
  too, each within the limits it and `CLAUDE.md` state (some are for the
  coordinator only).
- Do not edit `OVERVIEW.md` unless the user explicitly asks for an
  overview update.

## Ownership Boundaries

- Do not modify `.claude/` or remove `.claude/worktrees/`; those are Claude
  Code-owned.
- Do not assume Claude's local worktrees or unpushed branches are visible from
  this checkout.
- Before starting implementation work, check `git status`, `git branch`, and
  `git worktree list`.
- Use a Codex-created branch/worktree for Codex work when work may overlap with
  Claude Code.
- Parallel sessions (`npm run spawn`, `npm run sessions`) are described in
  `CLAUDE.md` → "Parallel sessions". A worktree under `../heraklios-wt/` belongs to
  the session its `CLAUDE.local.md` names; don't work in it from elsewhere.
- The rules for merges, pushes, branches, worktrees and gates are `CLAUDE.md` →
  "How work flows", for Codex as for Claude. Merge into `main`, push, delete a
  branch or remove a worktree only when a maintainer explicitly asks for that
  action in the current conversation, and only after the preconditions in
  `REVIEW-POLICY.md` → "Merging". Two pushes need no separate request:
  - the intent's own branch through `npm run push-branch -- <id>`, by the
    callers `CLAUDE.md` names: never forced, never `main`, never another
    branch, never a raw `git push`;
  - the `/intent` claim: asking for `/intent` is the request to commit the new
    intent's folder on `main` and push `main` once, without force, under
    `npm run claim`'s checks.
- A gate in an intent's `metadata.yml`, `live_checked:` included, is recorded
  only on a maintainer's request in the current conversation, never by a
  subagent.

## Verification

- Use `npm run verify` (build + lint + test) and `npm run check:intent` for
  final verification. Do not raise the lint warning cap in `package.json`.
- Do not use bare `npx tsc --noEmit` as final proof; `docs/runbook.md` documents a
  false-green failure mode when `node_modules` is missing.
- If a worktree lacks dependencies, prefer installing dependencies in that
  worktree instead of junctioning `node_modules`.

## Implementation Conventions

- Rule logic belongs in `src/engine/` or `src/data/` with focused tests.
- Phaser/DOM presentation belongs in `src/scenes/` or `src/ui/`.
- `GameState` is mutated in place; push to `engine/history.ts` before any new
  undoable mutation.
- A die roll or phase change is an undo/redo boundary.
- If `GameState` shape changes, update save/load code and tests, including
  `SAVE_VERSION` when needed.
- Ambiguous rulebook interpretations should be recorded in a code comment at
  the implementation site.
