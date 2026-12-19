<!-- generated-by: heraklios/build-plan@0.2.0 -->
# §107 plan — Orchestrator: no live-check button when the report asks for a diff read

Intent: [intent.md](intent.md)

Approved before any code exists. If the plan turns out wrong mid-execution,
stop, fix the plan, and re-approve — don't push through.

## Goal

When a review is `escalate` with `diff-read: needed` and `live-check: owed`, and
`live_checked` is not recorded, the orchestrator's next step is the owner's,
says the diff read comes first, and carries the `live_checked` gate, so the page
shows the Record button. With `live_checked` recorded, the next step is the ship.

## Risks

- **A test that passes whatever the code does:** the test asserts the whole
  step object (text, owner, gate), and one case per branch.
- **Changing §104's pinned behaviour:** `orchestrator-lib.test.mjs:140-146`
  asserts today's buggy step. That assertion is the one this fix changes; no
  other existing assertion changes.
- The page (`public/app.js`) draws a gate button from `gate` alone: confirm no
  text match on the step string there.
- The lint warning cap stays as it is.

## Verified against the codebase

Re-read on `main` at `499d689`.

- `tools/orchestrator/orchestrator-lib.mjs:102-114` — `reviewStep`: `escalate` with `diffReadNeeded(reviewHeader)` returns `owner('Read the diff (the report asks for it)')` (line 109, no gate) before the `live-check` test at line 111.
- `tools/orchestrator/orchestrator-lib.mjs:99` — `owner(step, gate)`.
- `tools/orchestrator/orchestrator-lib.test.mjs:140-146` — "escalate with diff-read: needed: the owner reads the diff first, even with a live check owed", expecting the gateless step.
- `tools/orchestrator/orchestrator-lib.test.mjs:116-160` — the neighbouring escalate / attest cases, which stay as they are.
- `tools/orchestrator/public/app.js` — no use of the step strings (grep for "Read the diff" finds only the lib and its test).

## Where this goes

- **Modules touched:** `tools/orchestrator/orchestrator-lib.mjs` (`reviewStep`), `tools/orchestrator/orchestrator-lib.test.mjs`.
- **New modules:** none.
- **Why there:** the next-step logic is the orchestrator's tested lib; the page stays untested glue.
- **Budget lines:** none.

## Subtasks

1. **Failing-first test.** Change the case at `orchestrator-lib.test.mjs:140` to
   expect `{ step: 'Read the diff (the report asks for it), then approve the
   live-check result and record it', owner: 'owner', gate: 'live_checked' }`; add
   a case with `live_checked` recorded expecting `Ship (dry-run first)`, and keep a
   case with `live-check: not-needed` expecting the gateless "Read the diff (the
   report asks for it)". Commit (red).
2. **Fix.** In `reviewStep`, for `escalate` with `diff-read: needed`: if a live
   check is owed and `live_checked` is not recorded, return the step above with the
   `live_checked` gate; if it is recorded, fall through to the ship; otherwise
   (no live check owed) keep the gateless diff-read step. Update the §104 B7
   comment. Commit (green).
3. Set `status: in-review`, append `## Progress`.

## Tests

- Failing first: subtask 1's changed case.
- Mutants that must be killed: dropping the gate (the gate assertion); testing
  `live-check` before `diffReadNeeded` so the text loses "Read the diff" (the
  text assertion); dropping the `recorded(metadata, 'live_checked')` test (the
  recorded case expects the ship); removing the not-needed branch (the gateless
  case).

## Validation

- `npm run verify` green, lint warnings unchanged.
- `npm run check:intent` PASS.
- No e2e (no path under `src/`), no live check owed by path (`tools/` only); the
  review decides from "Not checked".

## Assumptions I made

- With `diff-read: needed` and no live check owed, the step stays the gateless
  "Read the diff" as today: the owner then ships from the page (the ship
  button's own confirm), which is unchanged.

## Amendment (owner decision, round 1: "107c")

Round 1's finding 1: under `/auto` the run stops for the diff read *before* the
live check runs, so a gated step at that stop would let the owner record
`live_checked` with no result to approve. The owner chose option (c): **the
`live_checked` gate is offered only once the current round's `## Live check`
holds a `result:` line.** This replaces subtask 2's rule and adds subtasks 4 to 6.

- **Reading the result.** A pure helper `liveCheckResult(reviewText)` next to
  `parseReviewHeader` in `scripts/intent-check-lib.mjs`: in the current round only
  (the text before the first `# Round <n> (history)` heading), the `## Live check`
  section (up to the next `## ` heading), the first line `result: <value>`, with or
  without a leading `- `; returns `pass`, `fail`, `pass pending owner` or `null`.
- **The next step** (`reviewStep`, given the result): with a live check owed and
  `live_checked` not recorded:
  - no result yet: with `diff-read: needed` on an escalate, the gateless "Read the
    diff (the report asks for it); the live check runs next"; otherwise the agent's
    "Run the live check (/live-check)";
  - result `pass` or `pass pending owner`: the gated step, "Read the diff (the
    report asks for it), then approve the live-check result and record it" when the
    diff read is asked, else "Approve the live-check result, then record it";
  - result `fail`: the agent's "Rework the live-check finding, then /review again".
  `live_checked` recorded: the ship. No live check owed: as subtask 2.
- **The server agrees** (`gateAllowed`, `live_checked`): allowed only when the
  review says `owed` and the result is `pass` or `pass pending owner`; otherwise
  refused with a reason ("no live-check result yet" / "the live-check result is
  fail").
- **Wiring:** `tools/orchestrator/state.mjs` and `tools/orchestrator/actions.mjs`
  pass `liveCheckResult(review)` beside `parseReviewHeader(review)`.

4. Failing-first tests: `liveCheckResult` cases (no section, no result line, a
   bullet `- result: pass pending owner`, a result only in a `# Round 1 (history)`
   block → `null`, `fail`); `nextStep` and `gateAllowed` cases for each branch above;
   and round 1's finding 2 (escalate + `diff-read: needed` with no `live-check:`
   line → the gateless diff read). Commit (red).
5. Implement the helper, the step rules and the server check; wire state and
   actions. Commit (green).
6. Append `## Progress`.

Mutants that must be killed, besides M7: the history cut dropped (a result in a
history block counts); `fail` accepted by `gateAllowed`; the no-result branch
returning the gated step; the bullet prefix not accepted.

## Progress

<!-- The implementer appends here, one entry per phase: date, commits, what
shipped, test counts, anything that diverged from the plan. Nothing above
this line is the implementer's to edit. -->

### 2026-12-19 — phase 1 (all subtasks)

- Commits: c2b3733 1ffbcec (fix, then failing-first test; the test commit is the earlier one).
- Shipped: `reviewStep` returns, for escalate + `diff-read: needed` + live check owed and unrecorded, "Read the diff (the report asks for it), then approve the live-check result and record it" with the `live_checked` gate; recorded gives the ship; no live check owed keeps the gateless diff-read step. Test at `orchestrator-lib.test.mjs` changed plus two cases added.
- Tests: 2031 passed, 2 skipped (128 files); lint 17 warnings (unchanged); check:intent PASS.
- Mutants checked (all killed): dropping the gate, dropping the recorded test, removing the not-needed branch, live-check ahead of diff read.
- Divergence: none.

### 2026-12-19 — phase 2 (amendment 107c, subtasks 4 to 6)

- Commits: red tests first, then the green commit (see `git log`).
- Shipped: `liveCheckResult` in `scripts/intent-check-lib.mjs`; `reviewStep` and `gateAllowed` take `liveResult` (no result: gateless diff read "...; the live check runs next" for an escalate asking it, else the agent's "Run the live check (/live-check)"; `pass` / `pass pending owner`: the gated step; `fail`: the agent's rework step; recorded: ship); wired in `state.mjs` and `actions.mjs`. Round 1 finding 2 covered (escalate + `diff-read: needed`, no `live-check:` line: gateless diff read).
- Mutants killed: history cut dropped, bullet prefix not accepted, `fail` accepted by `gateAllowed`, no-result returning the gated step, M7. One equivalent mutant (`liveResult !== null` in place of the pass test) survives since `fail` is refused just before.
- Existing nextStep/gateAllowed/server tests were given a `liveResult` / a `## Live check` result, as the amendment changes their behaviour.
- Divergence: none.

### 2026-12-19 — round 2 (tests only)

- Commits: the tests commit after `66f0e0d` (see `git log`); no code change.
- Shipped: `server.test.mjs` (live_checked refused with no result and nothing written; `GET /api/state` offers the gate only with a `- result: pass`), `intent-check-lib.test.mjs` (a result under a `###` subheading), `orchestrator-lib.test.mjs` (`gateAllowed` with an empty header and `liveResult: 'pass'` is refused).
- Mutants, each against the full `npx vitest run`, each killed (1 failed): S1, S2, A1, L5, O1.
- Divergence: none.
