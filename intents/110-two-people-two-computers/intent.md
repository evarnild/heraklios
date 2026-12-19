<!-- generated-by: heraklios/intent@0.1.5 -->
# §110 — Two co-owners: each person, gate and delivery is named, and each intent has a holder

**Type:** feature
**Originator:** the owner: "what do we need to change to the AI sdlc to allow 2 persons to work in parallel on 2 different computers on the project"
**Source:** conversation, 2026-12-19; split into §110 (this, the foundation), §111, §112 and §113 on the owner's request

## Problem

The kit has one person in it: `intents/README.md` ("Who edits what"),
`REVIEW-POLICY.md`, `CLAUDE.md`, `sdlc.md` and the `/auto`, `/deliver`,
`/live-check` skills say "the owner" records `intent_accepted`,
`spec_accepted`, `live_checked` and asks for a delivery. With two co-owners on
two computers nothing says *which* person accepted, approved or delivered (a
`<date> by-agent` gate names no one; a bare date is "the owner's"), nobody
"holds" an intent, so both can take it, and the live-check evidence page is
private to the session that made it, so the other co-owner cannot see what they
would approve.

## Outcome

- A committed list of the maintainers (each with a short handle and their git
  identity) is the one place a person is named.
- Every gate, `auto_authorized` and delivery records which maintainer gave it,
  in a form `check:intent` reads and checks against the list.
- Each intent records its holder; the docs and skills say who may record which
  gate (either co-owner; the holder by default) and what an agent does when the
  person in the conversation is not the holder.
- A co-owner who is asked to approve a live check can see its evidence (the spec
  says how: sharing the page, or committing a copy of `result.md` and the key
  screenshots with the review).
- One person alone works as today, with their handle filled in once.

## Constraints

- A gate still needs a person's words in the current conversation; an agent
  never takes another agent's message, or the other person's, as approval.
- The flat `metadata.yml` format (no YAML dependency, `scripts/intent-check-lib.mjs`)
  stays; existing intents' bare-date gates stay valid as "the original owner's".
- No personal data beyond what git already records (name and email in commits);
  the list may use handles only.

## Type-specific questions

### Feature
- **Users:** the project's two co-owners.
- **Rulebook basis:** digital-only — the development process, not the game.
- **Known simplification it removes:** none.
- **Decided with the owner (2026-12-19), for the whole §110–§113 set:**
  co-owners (either may record any gate and deliver; each intent names its
  holder, who approves its gates by default, the other on request); intent
  branches are pushed to GitHub while in progress; drafting an intent claims its
  id by committing and pushing its folder to `main` at once.
- **Open design questions (for the spec):**
  - The list's file and shape; handle vs git identity; what a bare date means after this.
  - The gate line's form (`<date> <handle>`, `<date> by-agent for <handle>`) and the migration of today's lines.
  - Where `holder:` lives (on `main` or the branch; §111 and §112 depend on the answer), how it is handed over, and what `/auto`, `/spawn` and the orchestrator do with an intent the other person holds.
  - How the approving co-owner sees live-check evidence.
  - `heraklios-stable`: whose job.

## Assumptions I made

- Two co-owners with equal rights, not roles (the owner's answer).
- This is the foundation: §111 (ids), §112 (pushed branches) and §113
  (delivery with a moving `main`) are blocked by it, because each names the
  holder or the person.
