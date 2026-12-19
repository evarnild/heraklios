<!-- generated-by: heraklios/intent@0.1.5 -->
# §110 — Two people work on the project in parallel, from two computers

**Type:** feature
**Originator:** the owner: "what do we need to change to the AI sdlc to allow 2 persons to work in parallel on 2 different computers on the project"
**Source:** none (conversation, 2026-12-19)

## Problem

The AI SDLC assumes one person on one machine. Run by a second person from
another computer, it breaks in these places (found by reading the kit on
2026-12-19):

1. **Ids collide.** `npm run queue -- --next-id` (`scripts/queue-lib.mjs`
   `nextId`) counts `plan-history.md`, `OVERVIEW.md` and the `intents/` folders
   on `main`, on *local* branches and on disk. An intent drafted on the other
   computer and not yet merged is invisible, so both people can draft §110.
2. **Work in progress is invisible.** Intent branches are never pushed:
   `metadata.yml` (status, gates, `auto_*`) lives on a local branch, so the other
   computer's `npm run queue`, `npm run sessions` and orchestrator cannot see
   what is being worked on, by whom, or where it stands. Two people can
   `/auto` the same intent.
3. **"The owner" is one person.** `intents/README.md` ("Who edits what"),
   `REVIEW-POLICY.md`, `CLAUDE.md`, `/auto`, `/deliver` and `/live-check` say
   "the owner" records `intent_accepted`, `spec_accepted`, `live_checked` and asks
   for delivery. Nothing records *which* person accepted or approved, nor who
   owns an intent. A gate written `by-agent` names no person.
4. **`main` moves under you.** Merges are local, then `deliver` pushes. It
   already stops when `origin/main` has commits `main` lacks, but nothing brings
   the local `main` up to date, refreshes the worktrees, or sends the "main
   moved, rebase" notice when the move came from the other computer.
5. **Local-only state.** The session log (`.git/heraklios-sessions.jsonl`), the
   live-check evidence folders, the orchestrator and the dev ports are per
   machine. That is fine for a machine's own work, but the counts behind
   sampling (`sdlc:scan --sample-due`, "every third approved auto change") and
   the size and lint caps are shared through `main`, and two people can each
   spend the same slack, or each think the next change is unsampled.
6. **Shared files edited by both.** `OVERVIEW.md` ("owner-edited"),
   `docs/sdlc-grid.md`, `package.json`'s lint cap and `scripts/size-baseline.json`
   are touched by intents from both sides, so concurrent deliveries conflict.

## Outcome

- Two people, each with their own clone, coordinator session and worktrees, can
  each carry intents from draft to delivery without colliding: no duplicate id,
  no intent taken by both, no gate recorded without saying by whom.
- From either computer, `npm run queue` (and the orchestrator) shows every open
  intent, including the other person's, with its status, gates and holder.
- Each gate and each delivery records which person gave it; the rules say which
  of the two may give it (co-owners: either, for any intent, with the intent's
  holder as the default approver).
- A delivery from one computer, then one from the other, both succeed without
  hand-repair, or the second stops with what to do; the shared counts (sampling,
  lint cap, size budget) stay correct.

## Constraints

- Merges into `main` stay local and are pushed by `npm run deliver`, never
  forced (the auto-mode rules forbid `git push --force`).
- Delivery and gates still need a person's words in the current conversation;
  a message from the other person's agent is never an approval.
- No hosted service beyond the GitHub remote the repo already uses; no new
  runtime dependency.
- The session log keeps holding no prompt text and is never committed.
- One person working alone keeps today's flow (the change must not add steps for
  them beyond a fetch).

## Type-specific questions

### Feature
- **Users:** the project's maintainers (two co-owners), each running a
  coordinator session and parallel intent sessions on their own computer.
- **Rulebook basis:** digital-only — no print rule; this is the development
  process, not the game.
- **Known simplification it removes:** none (process, not game).
- **Decided with the owner (2026-12-19):**
  - **Role: co-owners.** Both may record any gate and deliver. Each intent names
    its holder; the holder approves its gates by default, the other may on request.
  - **Branches are pushed.** Intent branches live on GitHub while in progress;
    queue, sessions and `next-id` read remote branches too. Delivery still
    merges locally and pushes `main`.
  - **Claim on main.** Drafting an intent commits and pushes its folder to
    `main` at once, reserving the id; starting work on it records who holds it.
- **Open design questions (for the spec):**
  - How a person is named in `metadata.yml` (git identity, a short handle in a
    committed list of maintainers) and in a `by-agent` gate line.
  - What "holding" an intent is (a `holder:` field on `main` or on the branch),
    how it is released or handed over, and what `/auto`, `/spawn` and the
    orchestrator do with an intent held by the other person.
  - When branches are pushed (spawn, every implementer commit, round
    boundaries) and whether the agent safety rules change from "never push" to
    "push only the intent's own branch, never forced".
  - How a "claim on main" push races: two pushes of the same id; the loser
    re-numbers before anything else references the id.
  - How `deliver` handles a moved `origin/main`: fetch and fast-forward the
    local `main`, re-run `verify`, and whether it may rebase or merge the intent
    branch itself.
  - How the shared counts stay right: sampling counted from `main` after a
    fetch; lint cap and size baseline changes serialised by delivery order.
  - What `OVERVIEW.md` and the grid become (generated, or edited by one person).
  - Whether `npm run sessions` shows the other computer's worktrees (from pushed
    branches) and what it can know about their sessions (nothing local).

## Assumptions I made

- Two people, not N: the design may generalise, but the spec checks two.
- Both have push access to the same GitHub repository; no fork-and-PR flow.
- Each person runs at most about five intent sessions on their own machine; the
  limit stays per machine.
- `heraklios-stable` stays one person's job (who, the spec says).
- The live-check evidence page stays private to whoever's session made it; the
  other co-owner approving a live check needs it shared with them, which this
  server cannot do (the owner shares it from claude.ai), so the spec must say
  how the approver sees the evidence.
