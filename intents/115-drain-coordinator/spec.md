<!-- generated-by: heraklios/spec@0.1.0 -->
# §115 spec — A drain coordinator carries every open intent as far as it can, and gathers what needs the owner in one place

Accepted intent: [intent.md](intent.md)
Written against `main` at `231a498`.

The owner settled the intent's open design questions in the spec's question round (2026-12-20):

- **Form:** "/drain skill first". An orchestrator button is a later intent.
- **First /auto:** "Yes, all accepted". Starting a drain counts as `/auto <id>` for every accepted intent, including those that have never had a run.
- **Inbox:** "One generated source". It is shown at the end of each pass, in `npm run sessions`, and on the orchestrator page.
- **Runs:** "Background agents". The coordinator runs each intent's `/auto` steps itself and launches the agents in the background, as today.

## Sources that apply

| Source | What it settles |
| --- | --- |
| `.claude/skills/auto/SKILL.md` | One intent from acceptance to "ready: `/deliver <id>`". Its steps, its stops (step 9), its resume table (step 1) and its round cap (step 5). The drain runs these steps unchanged. |
| `intents/README.md` → "Who edits what", the `/auto <id>` bullet | "Your `/auto <id>` message … is a request to record that intent's `plan_approved`, and no other gate … It covers that one intent and that run … It is not a standing instruction." B3 extends who may make that request, for a drain only. |
| `REVIEW-POLICY.md` → "Merging" | Merges, pushes, branch deletions and worktree removals happen only on the owner's explicit request. Unchanged. |
| `CLAUDE.md` → "Parallel sessions" | "Keep it to about five intent sessions (or launched implementers) at once", and "The coordinator staggers heavy steps (e2e, mutation passes)". |
| `tools/orchestrator/orchestrator-lib.mjs:229` `NEEDS_ANSWER` | The stop reasons that need an answer, which a bare Auto click refuses. The drain uses the same split (B5). |
| `scripts/queue-lib.mjs:138` `queueData` | `npm run queue -- --json`: each intent's id, status, gates, `auto` column (`auto · r<n> · <reason>`), `blocked_by` and `blocked_by_open`. This is the drain's and the inbox's input. |
| `scripts/sessions.mjs:61-69` | The table, then "Behind main (rebase before review)" and "Ready for /review". The inbox section goes after these. |

## Behaviour

### The drain

- **B1 — `/drain` is a coordinator skill.** `.claude/skills/drain/SKILL.md` runs only in the main checkout, on `main`, with the same precondition as `/auto` step 0. `/drain` covers every intent the drain may take (B3). `/drain <id> <id> …` limits it to the named intents.
- **B2 — A pass.** Each pass reads `npm run queue -- --json` and `npm run sessions -- --json`, then decides for each intent in the queue's "in flight" and "queued" groups whether it can move. An intent moves when all of these hold:
  - it is accepted (`intent_accepted` recorded) and not merged;
  - every `blocked_by` blocker is merged (`blocked_by_open` is empty);
  - its `auto_stopped` is empty, or names a stop that needs no answer (B5);
  - no session the drain did not start holds its worktree.

  The drain starts or resumes `/auto` for each intent that can move, following `/auto`'s steps exactly: its stops, its resume table, its three-round cap, its KonMari step and its live-check step.

### What the owner's `/drain` authorises

- **B3 — `/drain` is `/auto <id>` for each accepted intent.** The owner's `/drain` message, in the coordinator conversation, is a request to record `auto_authorized` and `plan_approved` for each intent that meets all of these at the time of the message:
  - `intent_accepted` is recorded;
  - it is not merged;
  - it is among the named ids, if the message names any.

  `/auto` records `auto_authorized` and `plan_approved`, and no other gate.
  - The drain records `auto_authorized: <date> by-agent    # owner: "/drain"` (the message as written) on each such intent, when its run starts or resumes.
  - The start-of-drain report lists every id it covers.
  - An intent accepted after the message is not covered: a new `/drain` covers it.
  - Like `/auto <id>`, the request covers that run only, and is not a standing instruction.
- **B4 — The rest stays the owner's.** As under `/auto`, these are never recorded or done without the owner's words naming them:
  - `intent_accepted`, `spec_accepted` and `live_checked`;
  - every merge, push, branch deletion, worktree removal and rebase of an intent branch.

  A feature's run still stops once for `spec_accepted`. The drain resumes nothing past a stop that needs an answer.

### Stops

- **B5 — Stops that need no answer, and stops that do.**
  - The drain resumes, by itself, the stops a bare Auto click may resume (`CLAUDE.md` → "Parallel sessions", the orchestrator paragraph):
    - no run yet, or a closed session;
    - `blocked by <n>` once every blocker is merged;
    - `ready for /deliver`, once per drain and again after `main` moves (it re-runs the dry run); otherwise it waits in the inbox as a delivery (F3);
    - `spec drafted` once `spec_accepted` is recorded, and `live check owed` once `live_checked` is recorded, however the gate was recorded (an orchestrator button included) (F5);
    - a stop whose cause the owner says is cleared.
  - These stay in the inbox (B8) until the owner answers in the conversation:
    - every stop in `NEEDS_ANSWER`;
    - `spec drafted` and `live check owed`, until the owner's gate words arrive or the gate is recorded;
    - `blocked_by record broken`, until the owner says the record is fixed ("fix `blocked_by` in §<id>'s metadata.yml, then `/drain`") (F2);
    - `escalate, owner reads the diff`;
    - `out of rounds`, which continues by hand.
- **B6 — The owner's answers in one message.** One message may answer several stops, provided it names each gate or delivery as today, for example "spec accepted 114, live check approved 108, /deliver 109". The drain records each gate the message names, under each one's own rule:
  - a gate with `by-agent` and the words quoted;
  - a `/deliver <id>` run as the `/deliver` skill runs it, one at a time.

  Then the next pass starts. Words that name no id authorise nothing.

### Concurrency and waiting

- **B7 — Several runs at once, heavy steps one at a time.**
  - The drain keeps at most five open runs, counting `/auto` runs and sessions it did not start. The sixth intent waits for the next pass and is not a stop.
  - It launches implementers, reviewers, KonMari and live checkers as background agents, and keeps heavy steps to one at a time across all runs: `npm run verify` and the mutant re-checks, `npm run e2e`, a live check, a trace or build the plan names. A heavy step that would overlap waits for the one running.
  - The drain never polls. A background agent's completion notification starts the next step of that run.
- **B8 — The inbox, one generated source.** A new `npm run inbox` lists every intent waiting on the owner, generated from the same metadata as the queue (`scripts/inbox-lib.mjs`, tested). It prints, per intent:
  - the id and title;
  - the stop;
  - the answer that moves it, as words to type (for example "`spec accepted 115`", "answer F2 in review.md, then `/drain`", "`/deliver 109`", "`/auto 111` after §110 merges");
  - for a live check, the evidence page link if `review.md` has one: the last http(s) URL inside its `## Live check` section (F6).

  It lists the items in this order:
  1. intents that block another open intent;
  2. answers that unblock a run: questions, decisions, amendments and diff reads;
  3. `spec_accepted`;
  4. live-check approvals;
  5. `out of rounds`;
  6. deliveries, in a safe merge order: blockers before the intents they block, then by id.

  It also lists drafts waiting for `intent_accepted` ("`accept <id>`") and sessions in `needs you` ("answer the session for §<id>"), with rank 2 for `needs you` (F7), and accepted intents the drain does not cover, with "say `/drain` or `/auto <id>`". `npm run inbox -- --json` gives the same data.
- **B9 — Where the inbox shows.**
  - The drain prints it at the end of each pass that leaves nothing to move.
  - `npm run sessions` adds a "Waiting on you" section after "Ready for /review", built from the same library.
  - The orchestrator page shows it in a panel, read through `npm run inbox -- --json`.

  None of the three keeps its own copy.
- **B10 — After a merge.** When a `/deliver` the owner asked for has merged, the next pass:
  - starts every intent the merge unblocked (B2);
  - lists every open intent branch now behind `main` in the inbox as "`rebase <id>`", for the owner to ask for, because rebasing a branch stays the owner's (B4).

  That is the "main moved, rebase" notice. A branch with no commits beyond `main`'s old tip (a fresh spawn) is re-spawned from the new `main` instead, which changes no work.
- **B11 — The loop ends.** The drain ends when any of these happens, with the inbox as its last output:
  - **Nothing can move:** no intent can move and no agent of the drain is running.
  - **The owner interrupts.**
  - **A red it cannot trace:** a `red verify` or `red check:intent` that `/auto` would stop on. That run stops with its reason, the drain starts nothing new, and it ends once the agents already running have finished.

  A run that does not converge is caught by `/auto`'s round cap, as given.
- **B12 — The coordinator's context.** For each finished agent, the drain keeps only its report. Each run's state is in its `metadata.yml` (`auto_round`, `auto_stopped`), as under `/auto`, so a new coordinator session resumes a drain with `/drain`. The drain writes no ledger file.

## Interpretations

- **I1 — "Yes, all accepted" (B3).** This is the scope of one `/drain` message: the intents accepted at that moment, the same scope `/auto 111 112 113` already has when written out. It is not a standing authorisation for future intents. It changes the `/auto <id>` rule in `intents/README.md` by one sentence. The plan amends that bullet, `CLAUDE.md`'s `/auto` paragraph and `sdlc.md`.
- **I2 — "Starts or resumes `/auto`" (B2).** The drain runs `/auto`'s steps itself. It does not type `/auto` or press the orchestrator's Auto button: an agent never presses it (CLAUDE.md).
- **I3 — "The main moved, rebase" notice (B10).** Today only the coordinator sends it, and a rebase is an owner-asked action (this conversation: "yes rebase 110"). The drain lists it in the inbox and does not rebase.
- **I4 — "One at a time" (B7)** covers the coordinator's own heavy runs and its agents' heavy runs together. A background agent's brief says which heavy step it may run, and the drain launches the next one only after that agent reports.

## Amendments

- **2026-12-21, round-1 decisions** (owner: "/auto 115 all suggested"): F2 (a broken `blocked_by` record waits in the inbox), F3 (`ready for /deliver` moves once per drain, and after `main` moves), F5 (a recorded gate clears its stop), F6 (the last URL in `## Live check`), F7 (`accept <id>` and `needs you` items). F4's wording is in the plan.

## Acceptance criteria

- **AC1 (B2, B5)** — unit tests in `scripts/drain-lib.test.mjs` for `canMove(entry, sessions, options)` over fixtures of queue entries:
  - an accepted intent with no stop moves;
  - one with an open blocker does not;
  - each `NEEDS_ANSWER` reason, `spec drafted`, `live check owed`, `escalate, owner reads the diff` and `out of rounds` does not;
  - `ready for /deliver` moves, to the dry run, once per drain and again after `main` moves, and otherwise does not (F3);
  - `blocked_by record broken` does not (F2);
  - `spec drafted` with `spec_accepted` recorded, and `live check owed` with `live_checked` recorded, move (F5);
  - a worktree held by a session the drain did not start does not;
  - an intent not named, when ids are given, does not;
  - a merged one does not.
- **AC2 (B3)** — unit test of `drainScope(entries, namedIds)`: exactly the accepted, unmerged intents (or the named subset). The skill text says each is recorded as `auto_authorized: <date> by-agent    # owner: "<the message>"`. `check:intent` accepts that form (a test in `scripts/check-intent.test.mjs` with `# owner: "/drain"`).
- **AC3 (B7)** — unit test of `nextLaunches(movable, openRuns, heavyRunning)`: never more than five open runs, never a second heavy step while one runs, and the order is blockers first, then by id.
- **AC4 (B8)** — unit tests in `scripts/inbox-lib.test.mjs`:
  - each stop kind maps to its answer words and its rank;
  - the order is as B8 lists it, including the delivery order (a blocker before the intent it blocks);
  - `--json` and the text come from one function;
  - the live-check link is the last http(s) URL in `## Live check`, with a test on §108's "Evidence page (private): https://…" form (F6);
  - a draft gives "`accept <id>`" and a `needs you` session its item (F7);
  - a recorded `spec_accepted` or `live_checked` drops its stop's item (F5), and `blocked_by record broken` has an item (F2).
- **AC5 (B9)** — `scripts/sessions.mjs` prints "Waiting on you" from `inbox-lib` (a test on the formatter). The orchestrator's state endpoint includes the inbox, tested in `tools/orchestrator/server.test.mjs` with the injected runner, and the page renders it. The page is glue, so its rendering is covered by the live check.
- **AC6 (B1, B4, B6, B10, B11, B12)** — the skill text (Reviewed tier, `## Read before approving`):
  - the precondition;
  - the authorisation sentence, matching the README amendment;
  - the list of what stays the owner's;
  - the one-message answer rule;
  - the after-merge behaviour;
  - the end conditions;
  - "no ledger file".

  The second reading checks the text against B1 to B12.
- **AC7 (I1)** — `intents/README.md` → "Who edits what", `CLAUDE.md` and `sdlc.md` say what `/drain` authorises, in the same words as the skill. A grep check in review names the three places.
- **AC8 (B5, B9)** — live check, `agent, owner judges`, in a disposable clone with probe intents:
  1. `npm run inbox` lists a spec stop, a live-check stop and a ready delivery, in B8's order, with their answer words.
  2. `npm run sessions` shows the same list under "Waiting on you".
  3. The orchestrator page shows the panel.
  4. A dry `/drain` pass, with a probe whose plan would be drafted, records `auto_authorized` with the `/drain` comment and stops at the spec stop. No implementer runs, and nothing is pushed or merged.

## Non-functional

- **Engine/presentation split:** not the game: `scripts/`, `tools/orchestrator/`, `.claude/skills/`, docs. The decisions (`canMove`, `drainScope`, `nextLaunches`, the inbox ranking) are pure and unit-tested. The skill and the page are glue.
- **Save format:** unchanged.
- **Undo boundaries:** none.
- **AI / harness:** not involved.
- **Tier:** Reviewed, because it touches `.claude/skills/**` and `intents/README.md`'s gate rule. A second reading is required.
- **Machine limits:** five open runs and one heavy step at a time (B7).

## Out of scope

- The orchestrator "Drain" button (owner: "skill first"). It is a later intent.
- Automatic delivery and automatic live-check approval (§116).
- Changing `/auto`'s steps, stops or round cap (§69 may change the cap).
- Rebasing intent branches automatically (B10, I3).
- Headless SDK sessions per intent (owner: "Background agents").
- Two co-owners. The drain reads stops through the queue and does not parse gate lines, so §110's gate forms change nothing here.

## Assumptions I made

- **Event-driven waiting, no timer** (intent question "How it waits"). Background agents re-invoke the coordinator when they finish, so a wake-up interval would only poll. When nothing is running and nothing can move, the drain ends (B11) and the owner's next message, with answers or `/drain`, starts the next one.
- **The sixth intent waits instead of stopping** (B7). Under the drain, the session limit is a scheduling limit, not an error. `/auto`'s "too many sessions" stop still applies to a single `/auto <id>`.
- **A red ends the drain** (B11), as the intent's Outcome says, but only after the running agents finish, so no agent is left without its coordinator.
- **The inbox's answer words** are the exact phrases the coordinator acts on today ("spec accepted <id>", "live check approved, /deliver <id>"), so the owner can copy them.
- **`out of rounds` stays in the inbox** until the owner says how to continue by hand. The drain never takes an intent by hand on its own.
- **The orchestrator panel** is read-only: no answer buttons. Its gate buttons already exist and are unchanged.
