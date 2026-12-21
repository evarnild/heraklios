<!-- generated-by: heraklios/build-plan@0.2.0 -->
# §115 plan — A drain coordinator carries every open intent as far as it can, and gathers what needs the owner in one place

Intent: [intent.md](intent.md) · Spec: [spec.md](spec.md)

Approved before any code exists. If the plan turns out wrong mid-execution,
stop, fix the plan, and re-approve — don't push through.

## Goal

Add a `/drain` coordinator skill that runs `/auto`'s steps for every intent that can move:
- at most five runs, with one heavy step at a time;
- event-driven by agent reports;
- ending with one inbox of what waits on the owner.

The decisions are pure and tested in new script libraries. The inbox is one generated source (`npm run inbox`) shown at the end of a pass, in `npm run sessions` and on the orchestrator page. What `/drain` authorises (spec B3, I1) is written into the gate rule's three homes in the same words.

## Risks

- **Widening an authorisation by accident.** The spec's B3 is narrow:
  - only the intents accepted at the message, or the named subset;
  - `auto_authorized` and `plan_approved` only;
  - that run only.

  The README, CLAUDE.md, sdlc.md and the skill must say exactly that. The second reading checks the four side by side.
- **Drift from the orchestrator's stop split.** `NEEDS_ANSWER`, `BY_HAND` and `BLOCKER_STOPS` live in `tools/orchestrator/orchestrator-lib.mjs:229-240`. If `scripts/drain-lib.mjs` keeps its own copy, the two will drift. Move the lists to one script module, `scripts/stops-lib.mjs`, and import it in both places. `orchestrator-lib.mjs` already imports from `scripts/` (`blockedText`, from queue-lib).
- **Tests that pass whatever the code does.** Every rank and branch in `canMove`, `nextLaunches` and `inboxItems` gets a fixture that fails if the branch is flipped. Mutants are listed in Tests.
- **Stale line citations.** Re-read at `bac5148`. The implementer re-checks them before editing.
- **The lint cap (17).** New functions are 80 lines or fewer, and `orchestrator-lib.mjs` (295 lines) loses lines when the lists move out. Never raise the cap.
- **sessions.mjs reading the queue.** `npm run sessions` today reads worktrees, not the queue. The inbox needs the queue's entries. Call the queue's collector (`scripts/queue.mjs`'s `collectEntries`, exported for this) in-process, not through a child process, so `sessions` stays fast.
- **`check:intent`'s metadata parser and the `/drain` comment.** `auto_authorized: 2026-12-20 by-agent    # owner: "/drain"`: the `#` comment must be stripped as it is for the other gates. A test pins it (AC2).

## Verified against the codebase

Re-read on `main` at `bac5148`.

- `.claude/skills/auto/SKILL.md`: step 0 preconditions, step 1 resume table, step 5 cap, step 9 stops. The drain skill points to these and does not copy them.
- `tools/orchestrator/orchestrator-lib.mjs`:
  - `:229-236`: `NEEDS_ANSWER`;
  - `:238`: `BY_HAND = ['out of rounds']`;
  - `:240`: `BLOCKER_STOPS`;
  - `:242`: `startsWithAny`;
  - `:255`: `autoLaunch(autoStopped, id)`;
  - `:166-172`: `waitingOnOwner`, which sorts rows;
  - `:183`: `blockedRow`, which uses queue-lib's `blockedText`.
- `tools/orchestrator/state.mjs:75-103`: `loadState` runs `queue.mjs --json` and `sessions.mjs --json` through the injected runner (`scriptCall`, `runJson` at `:14-28`) and returns `{ root, intents, worktrees, problems }`.
- `tools/orchestrator/public/app.js:148-153`: `renderState`, whose "waiting" list is the intents with `next.owner === 'owner'` or `session === 'needs you'`, in `#waiting-list`.
- `scripts/queue-lib.mjs:138`: `queueData(entries, { knownIds })`, the `--json` groups, each entry with `id, slug, title, type, status, gates, auto, source, merged, blocked_by, blocked_by_open`. `:102` `blockedText` and `:71` `blockerReport`.
- `scripts/queue.mjs:58-80`: `collectEntries()`, from main's and the branches' `metadata.yml`, not exported today.
- `scripts/sessions.mjs:60-71`: `printTable`, the table, then "Behind main (rebase before review)", then "Ready for /review", then the event log line. `:78-82`: `--json`.
- `scripts/intent-check-lib.mjs`:
  - `:92`: `GATE_RE = /^(\d{4}-\d{2}-\d{2})( by-agent)?$/`;
  - `:102`: `parseGate`;
  - `:116`: `AUTO_FIELDS`;
  - `:124-135`: `parseAuto`.
- `intents/README.md:124-136`: the `/auto <id>` bullet in "Who edits what".
- `CLAUDE.md:81-94`: the `/auto <id>` paragraph in "How work flows". `:176`: the coordinator's "main moved, rebase" notices.
- `sdlc.md`: the `/auto` section. The implementer greps it for "/auto" and adds `/drain` beside it.

## Where this goes

- **Modules touched:**
  - `tools/orchestrator/orchestrator-lib.mjs` imports the stop lists;
  - `tools/orchestrator/state.mjs` adds `inbox` to the state, via `inbox.mjs --json` through the runner;
  - `tools/orchestrator/public/app.js` renders the inbox in the "Waiting on you" panel;
  - `scripts/queue.mjs` exports `collectEntries`;
  - `scripts/sessions.mjs` adds the "Waiting on you" section;
  - `package.json` adds the `inbox` script;
  - `intents/README.md`, `CLAUDE.md` and `sdlc.md` say what `/drain` authorises.
- **New modules:**
  - `scripts/stops-lib.mjs`: the stop-reason lists, `stopKind(autoStopped)` → `none | needs-answer | spec-gate | live-check | diff-read | by-hand | blocker | ready | red`, and `parseAutoColumn(text)` for the queue's `auto · r<n> · <reason>`;
  - `scripts/drain-lib.mjs`: `canMove`, `drainScope` and `nextLaunches` (spec B2, B3, B7);
  - `scripts/inbox-lib.mjs`: `inboxItems(entries, { covered, reviewLinks })` (ranked items with answer words) and `formatInbox(items)` (B8);
  - `scripts/inbox.mjs`: the CLI (`--json`). It reads the entries through `collectEntries`, and each live-check stop's evidence link from that intent's `review.md`;
  - tests for each: `stops-lib.test.mjs`, `drain-lib.test.mjs`, `inbox-lib.test.mjs`;
  - `.claude/skills/drain/SKILL.md`: the skill.
- **Why there:** `docs/architecture.md`. Process tooling lives in `scripts/` as tested pure libraries plus thin CLIs, the pattern of queue and sessions. The orchestrator wraps scripts and holds no rule of its own (CLAUDE.md, §52). The skill is glue that calls them.
- **Budget lines:** `server.test.mjs` is 543 lines and gains about 15:

budget: tools/orchestrator/server.test.mjs +20: the state endpoint's inbox test

## Subtasks

1. **`stops-lib.mjs`** (B5).
   - Move `NEEDS_ANSWER`, `BY_HAND` and `BLOCKER_STOPS` out of `orchestrator-lib.mjs` and import them back. Behaviour is unchanged, and orchestrator-lib's tests stay green untouched.
   - Add `stopKind` and `parseAutoColumn`, with tests for every reason the auto skill writes.
2. **`drain-lib.mjs`** (B2, B3, B7, AC1 to AC3).
   - `canMove(entry, { heldBy, namedIds })`: accepted and unmerged, no open blocker, a stop kind of `none`, `blocker` with nothing open, or `ready`, not held by a session the drain did not start, and in `namedIds` if any are given.
   - `drainScope(entries, namedIds)`: the accepted, unmerged intents (or the named subset), as the list of ids to record `auto_authorized` for.
   - `nextLaunches(movable, { openRuns, heavyRunning, limit: 5 })`: which runs start now, blockers first (an intent that another open intent lists in `blocked_by`), then by id. It never exceeds the limit, and returns `heavyAllowed: false` while a heavy step runs.
3. **`inbox-lib.mjs`, `inbox.mjs` and the `package.json` script** (B8, AC4).
   - `inboxItems` maps each waiting entry to `{ id, title, stop, answer, rank, link? }`:
     - answer words per stop kind: "`spec accepted <id>`", "answer in review.md, then `/drain`", "`live check approved, /deliver <id>`", "`/deliver <id>`", "say how to continue §<id> by hand", "`rebase <id>`", "say `/drain` or `/auto <id>`";
     - ranks in B8's order. Deliveries are ordered blockers first, then by id.
   - `formatInbox` gives the text, and `--json` prints `inboxItems`' result.
   - "Behind main" items come from the sessions rows (`behind > 0`), passed in.
4. **`sessions.mjs`** (B9, AC5): after "Ready for /review", print "Waiting on you" from `formatInbox(inboxItems(collectEntries(), …))`, omitting the section when it is empty. `--json` gains an `inbox` field.
5. **The orchestrator** (B9, AC5):
   - `loadState` runs `inbox.mjs --json` in the same `Promise.all` and returns `inbox`;
   - `renderState` shows it in the "Waiting on you" panel as a table (intent, stop, what to say, link), replacing today's filter, with "Nothing waits on you." when it is empty;
   - add a test in `server.test.mjs` that `/api/state` carries the runner's inbox.
6. **The authorisation text** (B3, B4, I1, AC7).
   - Amend `intents/README.md`'s `/auto <id>` bullet with one sentence, the same in `CLAUDE.md:84` and in `sdlc.md`: "The owner's `/drain` (or `/drain <id> …`) message is the same request for each intent whose `intent_accepted` is recorded and which is not merged at that message (narrowed to the ids the message names, if any): `auto_authorized` and `plan_approved`, that run only, recorded as `# owner: "<the message>"`. An intent accepted later needs a new `/drain`."
   - Add a check-intent test with that comment form (AC2).
7. **`.claude/skills/drain/SKILL.md`** (B1 to B12, AC6). Keep it short, and point to `/auto`'s steps instead of copying them.
   - Precondition, as `/auto` step 0.
   - Start: run `drainScope`, write and commit `auto_authorized` per intent (on `main` or the branch, as `/auto` step 1), and report the ids.
   - The pass: queue and sessions JSON, `canMove`, `nextLaunches`. For each launch, run `/auto`'s next step for that intent.
   - Heavy steps one at a time (B7, I4). Each agent brief names the heavy step it may run.
   - Event-driven waiting: no polling and no timer.
   - The one-message answer rule (B6). After a merge (B10): start what it unblocked, re-spawn a fresh branch with no commits, and list "`rebase <id>`".
   - The end conditions (B11): print `npm run inbox`.
   - No ledger file (B12).
   - The safety rules of `/auto` step 10, unchanged.
   - Add `/drain` to `CLAUDE.md`'s skill list in "How work flows".
8. **Docs check.** Update `sdlc.md`'s flow, plus the README's "Commands" or "How work flows" line for `npm run inbox`.

## Tests

The mutant to run follows each behavioural line, after the →.

- **`stops-lib.test.mjs`:** every reason string in `.claude/skills/auto/SKILL.md` step 9 and the resume table maps to its kind. A test greps the skill for `auto_stopped: <reason>` and fails on an unmapped one. → Removing `'critical finding'` from `NEEDS_ANSWER` fails.
- **`drain-lib.test.mjs`:**
  - `canMove`: one fixture per rule in AC1, each flipped. → Changing `blocked_by_open.length === 0` to `true` fails the open-blocker fixture. Treating `live check owed` as movable fails.
  - `drainScope`: draft, merged, done and deferred entries are excluded, and named ids narrow the result. → Dropping the merged check fails.
  - `nextLaunches`: with 4 open runs and 3 movable entries, exactly 1 starts. A blocker of another open intent starts before a lower id. While a heavy step runs, `heavyAllowed` is false. → A limit off by one, or ordering by id only, fails.
- **`inbox-lib.test.mjs`:**
  - One entry per stop kind gives its answer words and rank.
  - A fixture where §120 blocks §121 and both are `ready for /deliver` lists §120 first, even though a lower id waits elsewhere.
  - An empty list gives "Nothing waits on you."
  - The text and `--json` agree.
  → Swapping two ranks, or ordering deliveries by id only, fails.
- **`sessions` formatter:** "Waiting on you" appears after "Ready for /review" when there are items, and not at all when there are none.
- **`server.test.mjs`:** `/api/state` includes `inbox`, from the injected runner's output. → Dropping the field fails.
- **`check-intent.test.mjs`:** `auto_authorized: 2026-12-20 by-agent    # owner: "/drain"` parses as recorded.
- **orchestrator-lib's existing `autoLaunch` tests stay unchanged** after the move. They are the proof that the move changed no behaviour.
- **Coordinator mutants for the review:**
  - `canMove` accepting `NEEDS_ANSWER`;
  - `nextLaunches` with `limit` 6;
  - `inboxItems`' delivery order by id only;
  - `drainScope` without the merged filter;
  - `stopKind` mapping `escalate, owner reads the diff` to `none`.

## Validation

- `npm run verify` green, lint ≤ 17.
- `npm run check:intent` PASS, apart from the owed live check.
- `npm run e2e`: not needed. No `src/ui`, `src/scenes` or `e2e` path changes. The orchestrator page is not in e2e.
- Live check, owed because the "Not checked" list has page rendering and a real `/drain` pass. It follows spec AC8, in a disposable clone with probe intents:
  - `npm run inbox`;
  - `npm run sessions`;
  - the orchestrator page panel, on a non-default port;
  - a dry `/drain` start on a probe that records `auto_authorized` with the `/drain` comment and stops at the spec stop. No implementer, no push, no merge.

## Assumptions I made

- **The stop lists move to `scripts/stops-lib.mjs`** instead of being duplicated. This is the only change to orchestrator behaviour code, and its tests prove it unchanged.
- **The page's "Waiting on you" panel switches to the inbox.** It keeps its place on the page, and today's filter goes. The intent table below it is unchanged.
- **The inbox reads entries in-process** (`collectEntries` exported) in `sessions.mjs` and `inbox.mjs`. The orchestrator reads it as a child process, like the queue, to keep its injected-runner pattern.
- **The drain skill is prose plus the tested libraries.** There is no `drain.mjs` runner script, because the loop needs the coordinator's agents and conversation, which a script cannot hold.
- **The `server.test.mjs` budget line** stands in case the test file grows past its ceiling. If it doesn't, the implementer drops it.

## Progress

<!-- The implementer appends here, one entry per phase: date, commits, what
shipped, test counts, anything that diverged from the plan. Nothing above
this line is the implementer's to edit. -->

### 2026-12-20: subtasks 1 to 8

Commits: 9e9ed8b (1), 2c459e1 (2), a3b8186 (3), 90fc037 (4), a735dbc (5), b392fbc (6), 744dbbd (7), 8d24ec2 (8).

Shipped: `scripts/stops-lib.mjs` (the stop lists moved out of orchestrator-lib, `stopKind`, `parseAutoColumn`); `scripts/drain-lib.mjs`; `scripts/inbox-lib.mjs`, `inbox-io.mjs`, `inbox.mjs` and `npm run inbox`; the "Waiting on you" section of `npm run sessions`; the orchestrator state's `inbox` and the page panel; the authorisation sentence in `intents/README.md`, `CLAUDE.md`, `sdlc.md` and the skill; `.claude/skills/drain/SKILL.md`; README.

Tests: `npm run verify` green, 140 files, 2179 passed, 2 skipped; lint within its cap (17). New test files: stops-lib, drain-lib, inbox-lib, inbox-io; plus one intent-check-lib test and the server test's inbox assertion.

Divergences from the plan:
- `collectEntries` is not exported from `queue.mjs` (importing a script runs it). The git half moved to `scripts/queue-io.mjs` (`queueIo(root)`), which queue.mjs, inbox-io.mjs and sessions.mjs share.
- `npm run sessions -- --json` keeps its array shape (the orchestrator and its tests read it), so it gains no `inbox` field; the inbox is `inbox.mjs --json`.
- The AC2 comment-form test is in `intent-check-lib.test.mjs` (where `parseMetadata` and `parseAuto` are tested), not `check-intent.test.mjs`.
- `inboxItems` takes `{ behind, reviewLinks }`, no `covered`: an intent counts as covered when its `auto` column shows `auto_authorized`. `blockers` is an option of `nextLaunches` (from `blockerIds`).
- `server.test.mjs` and `concurrency.test.mjs` fakes now answer `inbox.mjs`; the state test's expected call list gains it. No assertion of `orchestrator-lib.test.mjs` changed.
- Answer words: `live check approved <id>, then /deliver <id>`, `read the diff, then /auto <id>` and `say the cause is cleared, then /drain` are mine where the plan listed none or a shorter form.
- Two full-verify runs failed once each on a git-sandbox `beforeAll` timeout (queue.test, deliver.test) under load from another worktree; both files pass alone and the rerun was green.


### Round 1 rework (2026-12-21)

Commits: the rework commit and "split inboxItems" on `feat/115-drain-coordinator`, on the owner's "/auto 115 all suggested".

- **F1:** `inbox-io.loadInbox` computes `behind` itself (`git rev-list --count <branch>..main` per open intent, through the pure `behindRows` in `inbox-lib.mjs`); the `closed` session filter is gone and `sessions.mjs` calls `loadInbox(root)`. `inbox.mjs` now uses the main checkout like `sessions.mjs`.
- **F2:** `canMove` never moves `blocked_by record broken` (`isBrokenRecord` in `stops-lib.mjs`); the inbox lists it with "fix `blocked_by` in §<id>'s metadata.yml, then `/drain`" (rank 2).
- **F3:** `canMove(entry, { dryRun, mainTip })`: a ready intent moves when it has no dry run this drain or `main` moved since; otherwise it stays in the inbox as a delivery. SKILL.md steps 2, 3 and 4 say so.
- **F4:** "(narrowed to the ids the message names, if any)" in the four copies.
- **F5:** `gateClearsStop`: `spec drafted` with `spec_accepted`, `live check owed` with `live_checked` move and leave the inbox. The queue JSON gains `live_checked` (boolean).
- **F6:** `reviewPageLink` takes the last http(s) URL inside `## Live check` (tests: `Evidence page (private): ...`, `page: ...`, a link outside the section).
- **F7:** the inbox adds `accept <id>` for drafts without `intent_accepted` (rank 7) and `answer the session for §<id>` for sessions in `needs you` (rank 2); `loadInbox` reads the hook event log for it.
- **F8:** M2 and M11 killed.
- README "Drain and the inbox" updated.

Mutants (full suite each, restored by copy, `git status --short` clean):
- M2 (`drain-lib.mjs` draft guard dropped): killed by drain-lib.test "does not move a draft that already has intent_accepted recorded (M2 ...)", and two inbox-lib tests.
- M11 (`rest[0]`): killed by stops-lib.test "parseAutoColumn > reads the queue column".
- record broken moves (`isBrokenRecord` line removed): killed by drain-lib.test "does not move a broken blocked_by record ...".
- `loadInbox` without behind: killed by inbox-io.test "loadInbox > lists a rebase item for a branch behind main ...".

Divergences: the `needs you` and draft items are placed by me (rank 2 and 7). A new warning (`inboxItems` complexity) was removed by splitting it, so the lint cap stays 17.

### Round-2 rework (2026-12-21)

Commit 9cc50b9 (`§115: round-2 rework: SKILL heldBy, README order, loadInbox sandbox test (X9, X10)`).
- **G1:** `.claude/skills/drain/SKILL.md` step 2 names `options.heldBy` (from `npm run sessions -- --json`) and writes `dryRun` as `{ [id]: main's tip at that intent's dry run }`.
- **N1:** README "Drain and the inbox" gives the order as `scripts/inbox-lib.mjs` ranks it (sessions in `needs you` with the answers that unblock a run, drafts with the uncovered accepted intents).
- **N2:** `scripts/inbox-io.test.mjs` adds a test in the sandbox repo: a hook-log line (a `Notification` event for a `wt7` worktree on `adjust/7-probe`) puts §7 in `needs you`, and intent 8's review.md exists only on `main`, so its link comes from the fallback.
- Mutants (full suite each, restored by copy, `git status --short` clean): X9 (`sessions: []`) and X10 (the `main:` fallback removed) both killed by inbox-io.test "loadInbox > lists a session in needs you from the hook log, and a link found only on main". M2 killed by drain-lib.test (M2: the draft guard) and two inbox-lib tests; M11 by stops-lib.test "parseAutoColumn > reads the queue column"; BROKEN by drain-lib.test "does not move a broken blocked_by record ... (F2)"; NOBEHIND by inbox-io.test "lists a rebase item for a branch behind main ...".
