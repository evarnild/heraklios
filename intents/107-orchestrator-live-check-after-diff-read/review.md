<!-- generated-by: heraklios/review@0.3.0 -->
# §107 review: Orchestrator: no live-check button when the report asks for a diff read

verdict: rework
tier: attested
reviewed-commit: db25a5ac500ed4def524ff44fad952f024d275dd
round: 1
sampled: no
run: auto
live-check: not-needed
diff-read: not-needed

- **Tier: Attested, by the path table** (`tools/orchestrator/**` falls with `scripts/**`); `review_tier:` empty; no HIGH or CRITICAL finding.
- **Verdict: `rework`:** finding 1 needed the owner's decision, and the owner answered in the conversation: **"107c"** (option c). Finding 2 is mechanical.
- `sampled: no` for a rework round (sampling applies to the approved round).

## The change

- `tools/orchestrator/orchestrator-lib.mjs:108-117` (`reviewStep`): an `escalate` with `diff-read: needed` and a live check owed and not recorded now returns "Read the diff (the report asks for it), then approve the live-check result and record it" with `gate: 'live_checked'`; recorded, it ships; with no live check owed, the gateless diff-read step stays. Intent outcomes 1 and 2.
- `tools/orchestrator/orchestrator-lib.test.mjs:140-159`: §104's pinned case changed to the gated step; two cases added (recorded: ship; `live-check: not-needed`: gateless). Outcome 3.
- `metadata.yml`, `plan.md`: status, `auto_round`, Progress.

## Passes

| # | Pass | Result |
| --- | --- | --- |
| 1 | Intent and plan match | findings (1) |
| 2 | Type check | pass |
| 3 | Rulebook fidelity | not run: orchestrator only |
| 4 | Tests prove the rule | findings (2) |
| 5 | Boundary and conventions | pass: logic in the tested lib; `public/app.js` unchanged |
| 6 | Numbers in prose | pass |
| 7 | Documentation | pass: `CLAUDE.md` and `/auto` still describe the stops and buttons accurately |
| 8 | Guardrails and hygiene | pass: lint 17 warnings, cap unchanged, no dependency |
| 9 | Footguns | not applicable |
| 10 | Architecture | pass |

## Type check

```
> heraklios@0.1.0 check:intent
> node scripts/check-intent.mjs

type-check: PASS (intent 107, fix)
  note:  2 file(s), 29 line(s) changed outside intents/.
```

## Findings

### MEDIUM

1. **Needs decision (answered: "107c"): `orchestrator-lib.mjs:112-114`: under `/auto`, the gated step appears before any live-check result exists.** `/auto` stops at `escalate, owner reads the diff` before step 7 runs the live check (`.claude/skills/auto/SKILL.md:97`; the Auto confirm at `orchestrator-lib.mjs:254`). At that stop the page now offers "…then approve the live-check result and record it" and a live Record `live_checked` button, and `gateAllowed` (`:69-71`) accepts it because the review says `owed`. The owner could record the gate with nothing to approve. The same early button already shows on the attest path with a live check owed (since §104). Options were (a) accept, (b) gateless when `auto_stopped` is an escalate, (c) offer the gate only once the current round's `## Live check` holds a `result:` line. **The owner chose (c).** The plan carries it as an amendment (owner decision, round 1).

### LOW

2. **Needs rework: `orchestrator-lib.mjs:115`: mutant M7 survives** (`reviewHeader['live-check'] !== 'owed'` → `=== 'not-needed'`, full suite green). No test covers `escalate` + `diff-read: needed` with no `live-check:` line. Add a case with `reviewHeader: { verdict: 'escalate', 'diff-read': 'needed — x' }` expecting `{ step: 'Read the diff (the report asks for it)', owner: 'owner' }`. (Nit: `if (readDiff && !liveOwed)`-style conditions read more simply.)

Mutants a rework is expected to kill: **M7**.

## Not checked

- The page was not run: `public/app.js:63-71` draws "Record <gate>" from `intent.next.gate`, `:127` prints `next.step`; read, not exercised.
- `actions.mjs` `writeGate` → `gateAllowed` read, not exercised.
- How `/auto` step 7 behaves if `live_checked` is already recorded when Auto is pressed at the escalate stop (bears on finding 1; option c removes the case).

## Live check

not needed: only `tools/orchestrator/orchestrator-lib.mjs` and its test; no rule-1 or rule-2 path; the button is driven by the `gate` field the tests pin.

## Verified myself vs. taken on trust

- **Reviewer, in the worktree:** HEAD `db25a5a`; not pushed; `npm run verify` exit 0, 128 files, 2031 passed, 2 skipped, lint 17 warnings; `check:intent` PASS (2 files, 29 lines); failing-first confirmed (1ffbcec's lib with the branch's tests: 2 failed); 11 mutants against the full suite: M1 (1 failed), M2 (3), M3 (1), M4 (2), M5 (1), M6 (1), M8 (1), M9 (1), M10 (3), M11 (5) killed, **M7 survived**; plan citations accurate at 499d689; restored by copy, `git status --short` clean.
- **Coordinator, re-run:** `npm run verify`: 128 files, 2031 passed, 2 skipped; lint 0 errors, 17 warnings. `npm run check:intent`: PASS, 2 files, 29 lines. **M7** (line 115, `!== 'owed'` → `=== 'not-needed'`): full suite 2031 passed, **survived**, as the reviewer found. Restored by copy; `git status --short` clean. All match the reviewer and the implementer.
- **Taken on trust:** nothing from the implementer.
