<!-- generated-by: heraklios/intent@0.1.5 -->
# §107 — Orchestrator: no live-check button when the report asks for a diff read

**Type:** fix
**Originator:** the coordinator, while running §104; the owner asked for the intent
**Source:** §104's `tools/orchestrator/orchestrator-lib.mjs` → `reviewStep`

## Problem

When a review says `verdict: escalate` with `diff-read: needed` and also
`live-check: owed`, the orchestrator page shows only "Read the diff (the report
asks for it)", with no gate button. Reading the diff leaves no record, so the
step never moves on, and the owner can never press "Record live_checked" for
that intent from the page: they have to record it in a terminal.

## Outcome

- For that review, the page offers the live-check approval with its
  `live_checked` button, and still says that the report asks for a diff read
  first.
- Once `live_checked` is recorded, the next step is the ship, as for an attest.
- A test in `tools/orchestrator/orchestrator-lib.test.mjs` covers escalate +
  `diff-read: needed` + live check owed, before and after `live_checked`.

## Constraints

- Only the orchestrator's next-step text and gate; the review policy, `/auto`
  and `check:intent` are unchanged. A gate button is still the owner writing the
  gate (`CLAUDE.md`, the orchestrator).
- No new metadata field to record a diff read, unless the plan shows the step
  cannot be told apart without one (then it is a decision for the owner).

## Type-specific questions

### Fix
- **What broke:** `reviewStep` returns `owner('Read the diff (the report asks for it)')`
  before it looks at `live-check`, and that step has no gate.
- **Since when:** §104 (on its branch, not merged yet), which added `diff-read:`.
- **Impact:** an owner using the page for an intent whose report asks for a diff
  read and owes a live check. No game, save or record is harmed; the gate can
  still be written by hand.
- **Reproduction:** `nextStep` with `reviewHeader` `{ verdict: 'escalate',
  'diff-read': 'needed — x', 'live-check': 'owed' }` and an empty `live_checked`.
- **The test that will fail first:** that call in `orchestrator-lib.test.mjs`
  expecting `gate: 'live_checked'`.

## Assumptions I made

- `follows_up: 104` and `blocked_by: 104`: the code it fixes exists only on
  §104's branch.
- The fix folds the diff read into the live-check step's text, since the owner
  reads the diff and approves the live check in the same sitting.
