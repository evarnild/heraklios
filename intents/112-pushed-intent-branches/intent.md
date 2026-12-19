<!-- generated-by: heraklios/intent@0.1.5 -->
# §112 — Intent branches are pushed while in progress, and queue, sessions and the orchestrator show the other computer's work

**Type:** feature
**Originator:** the owner (see §110)
**Source:** split from the first draft of §110 (owner: "Should we already create the sub intents? if yes, create all of them now", 2026-12-19)

## Problem

Intent branches are never pushed (every agent brief says "never push"), so an
intent's status, gates and `auto_*` fields, which live in `metadata.yml` on its
branch, exist only on the computer working on it. The other computer's
`npm run queue`, `npm run sessions` and orchestrator cannot see it, and the other
person can `/spawn` or `/auto` the same intent.

## Outcome

- An intent's branch is pushed to GitHub when it is spawned and after each
  coordinator write (round start, review, stop, live-check result) and each
  implementer phase, never forced.
- `npm run queue`, `npm run sessions` and the orchestrator read remote intent
  branches after a fetch, and show for each intent its holder and whether it is
  worked on here or on the other computer (no session details from the other machine).
- `/spawn`, `/auto` and the orchestrator refuse an intent held by the other
  person, saying who holds it and how to hand it over (§110).
- The safety rules in `CLAUDE.md`, `/auto` step 10 and the agent files change
  from "never push" to "push only the intent's own branch, never forced, never
  `main`", and the auto-mode rules are checked against it.
- Delivery deletes the remote branch as well as the local one.

## Constraints

- `main` is still pushed only by `npm run deliver` (and §111's claim).
- No forced push, ever; a rejected branch push stops and reports.
- The session log stays local and never committed.

## Type-specific questions

### Feature
- **Users:** both co-owners and their agents.
- **Rulebook basis:** digital-only.
- **Known simplification it removes:** none.
- **Decided with the owner (2026-12-19), for the whole §110–§113 set:**
  co-owners (either may record any gate and deliver; each intent names its
  holder, who approves its gates by default, the other on request); intent
  branches are pushed to GitHub while in progress; drafting an intent claims its
  id by committing and pushing its folder to `main` at once.
- **Open design questions (for the spec):**
  - Who pushes (the coordinator only, or also the implementer), and when exactly.
  - What a stale remote branch is (worked on elsewhere and abandoned) and who may take it over.
  - How the orchestrator's buttons behave for an intent on the other computer.

## Assumptions I made

- Both co-owners have push access to the repository.
