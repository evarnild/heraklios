<!-- generated-by: heraklios/intent@0.1.5 -->
# §115 — A drain coordinator carries every open intent as far as it can, and gathers what needs the owner in one place

**Type:** feature
**Originator:** the owner (2026-12-20): "imagine I would like to have a
coordinator that build all open intents as far as it can, what should I do?"
**Source:** that conversation. The coordinator proposed splitting the work into
this intent (the loop, with today's gates) and §116 (autonomy levels). The
owner said yes.

## Problem

`/auto <id>` carries **one** intent until its next stop. With several open
intents, the owner has to dispatch each one by hand:

- **The owner starts every run.** They run `/auto` per intent, re-run it after
  each stop is cleared, and track which intents are blocked by which
  (§111–§113 wait on §110).
- **Nothing reacts when a blocker merges.** When §110 merges, nothing starts
  §111–§113 or tells the open worktrees that main moved. The coordinator does
  that only when told to.
- **The stops are scattered.** What waits on the owner (spec acceptance, a
  "Needs decision:" finding, a live check to approve, a `/deliver` to ask for)
  is spread over `npm run queue`'s `auto · …` column, each run's report and
  the orchestrator page. There is no single list of "answer these, in this
  order".

Today the queue shows the effect: six intents in flight, and only §93 could
move without the owner. Each of the others waits on an answer the owner has
no single place to find.

## Outcome

- **One command keeps every intent moving.** A coordinator-only drain
  (`/drain`, an orchestrator button, or both: the spec decides) works through
  the queue in a loop:
  - it starts or resumes `/auto` for every accepted intent whose
    `blocked_by` blockers are all merged and whose stop needs no answer;
  - it keeps the five-session limit and runs heavy steps (e2e, live checks,
    mutation passes) one at a time;
  - after a merge, it sends "main moved, rebase" and starts the intents that
    merge unblocked.
- **It changes no gate.** It never records a gate, merges, pushes or removes
  a worktree on its own. `/auto`'s stops and the "Merging" rule apply
  unchanged. Every intent ends at the stop `/auto` would reach.
- **One inbox.** When nothing more can move, the drain reports every stop
  waiting on the owner in one list: intent, stop, what answer moves it, and
  in what order to answer (blockers first, ready deliveries in a safe merge
  order). The owner can answer several at once, for example "spec accepted
  114, deliver 109 and 107", within today's rule that a request names each
  gate or delivery.
- **The loop ends.** It stops when nothing can move, when the owner
  interrupts, or on any stop `/auto` treats as a red it cannot trace. A run
  that is not converging is still caught by `/auto`'s round cap (§69 may
  change the cap; this intent takes it as given).

## Constraints

- `intents/README.md` → "Who edits what" and `REVIEW-POLICY.md` → "Merging"
  hold unchanged. Starting a drain authorises nothing.
- **Open (spec decides):** whether the owner's drain request also counts as
  `/auto <id>` (`auto_authorized`, and so `plan_approved`) for intents that
  have never had a run. The safe default is that it does not: the drain
  resumes only intents with `auto_authorized` already set, and lists the
  rest in the inbox as "say `/auto <id>`".
- The machine limits that hold today: about five sessions at once, heavy
  steps staggered (`CLAUDE.md` → "Parallel sessions").
- The orchestrator's rules hold if it gets a button: an agent never presses
  it, its confirm says what the click means, and it listens on 127.0.0.1 only.
- Touches `.claude/skills/**` and probably `tools/orchestrator/**` and
  `CLAUDE.md`/`sdlc.md`. Skills are Reviewed tier.

## Type-specific questions

### Feature
- **Users:** the owner, through the coordinator session or the orchestrator.
- **Rulebook basis:** digital-only. This is the development process, not the game.
- **Known simplification it removes:** none.
- **Open design questions:**
  - Its form: a `/drain` skill (with `/loop` or `ScheduleWakeup` pacing), an
    orchestrator button, or the skill first and the button later.
  - Whether a first-time `/auto` needs the owner's per-intent words (see
    Constraints), and whether one message can authorise several ("/auto 111
    112 113" already works).
  - The inbox: printed at the end of each pass, a section in
    `npm run sessions`, the orchestrator page, or all three from one
    generated source (as the queue is).
  - How it runs `/auto` for several intents at once: background agents from
    the coordinator, or headless SDK sessions as the orchestrator launches
    them. A sixth open session is a stop today.
  - How it waits: the wake-up interval, and what ends the loop.
  - How the coordinator's own context holds up over a long drain (the
    report of each run, not its transcript).

## Assumptions I made

- The drain lives in the main checkout's coordinator, the only place
  `/auto`, `/review` and `/spawn` may run.
- Delivery stays owner-asked here. Automatic delivery and automatic
  live-check approval are §116, which builds on this intent.
- No `blocked_by`: this works with today's single-owner gates. §110–§113
  change gate lines and delivery for two co-owners, and the drain should read
  stops through `npm run queue -- --json` and `/auto`, not parse gate lines
  itself, so it does not depend on their form. Listed in links.
- §69 (five rounds, no-progress stop) is related but not a prerequisite.
