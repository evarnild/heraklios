<!-- generated-by: heraklios/review@0.3.0 -->
# §107 review: Orchestrator: no live-check button when the report asks for a diff read

verdict: attest
tier: attested
reviewed-commit: 1bcd10e02a8602b6e601d1c537ef0ea9118d80e4
round: 3
sampled: no
run: auto
live-check: not-needed
diff-read: not-needed

- **Tier: Attested, by the path table** (`scripts/**`, `tools/orchestrator/**`); `review_tier:` empty; no HIGH or CRITICAL finding.
- **Verdict: `attest`.** Round 2's three findings are resolved by tests alone; S1, S2, A1, L5 and O1 are killed on the full suite; a re-read of the whole diff against `main` found nothing new.
- `sampled: no`: `npm run sdlc:scan -- --sample-due auto --exclude 107`: "nth approved auto change = 40, every 3, sampled: no".

## The change

- `scripts/intent-check-lib.mjs:321-338` `liveCheckResult(text)`: the current round only (before the first `# Round <n> (history)`), its `## Live check` section up to the next `## ` (so `###` subheadings stay inside), the first `result: pass|fail|pass pending owner`, with or without `- `; else null. The amendment's "Reading the result".
- `tools/orchestrator/orchestrator-lib.mjs:58-80` `liveCheckGate`, `gateAllowed`: `live_checked` only with `live-check: owed` and a result of `pass` or `pass pending owner`; otherwise refused ("no live-check result yet", "the live-check result is fail"). "The server agrees".
- `orchestrator-lib.mjs:110-129` `reviewStep`, `nextStep`: owed and unrecorded: no result → the gateless "Read the diff (the report asks for it); the live check runs next" for an escalate asking the diff read, else the agent's "Run the live check (/live-check)"; pass → the gated step (with the diff-read prefix when asked); fail → the agent's rework step. Recorded → the ship. Not owed with a diff read asked → the gateless diff-read step. Intent outcomes 1 and 2; "The next step".
- `tools/orchestrator/state.mjs:62`, `actions.mjs:87`: pass `liveCheckResult(review)` in. "Wiring".
- Tests: `intent-check-lib.test.mjs` (`liveCheckResult`, with a `###` subheading case), `orchestrator-lib.test.mjs` (`nextStep`, `gateAllowed`, an empty header plus `pass` refused), `server.test.mjs:309-333` (POST `live_checked` with no result → 409, nothing written; `GET /api/state` offers the gate with `- result: pass` and not without). Outcome 3; subtasks 4-6.
- `plan.md` (Amendment, Progress), `metadata.yml`.

## Resolutions (round 2)

1. **Finding 1 (S1, S2, A1): resolved.** Two `server.test.mjs` tests: "refuses live_checked when the review owes a live check but holds no result" (kills A1) and "GET /api/state offers the live_checked gate only with a live-check result" (kills S1, S2).
2. **Finding 2 (L5): resolved.** "reads a result under a subheading of the section" (`### Result`, then `- result: pass pending owner`).
3. **Finding 3 (O1): resolved.** `gateAllowed('live_checked', ctx({ reviewHeader: {}, liveResult: 'pass' })).ok === false`.

Rework bdf4cec touches only the three test files; 1084cfd only `plan.md` below the Progress marker; 1bcd10e only `metadata.yml`.

## Passes

| # | Pass | Result |
| --- | --- | --- |
| 1 | Intent and plan match | pass: subtasks 1-6 and the 107c amendment, nothing more |
| 2 | Type check | pass |
| 3 | Rulebook fidelity | not run: no game rule |
| 4 | Tests prove the rule | pass: S1, S2, A1, L5, O1 killed; round 2's equivalent survivors stand (below) |
| 5 | Boundary and conventions | pass: logic in the tested libs; `public/app.js` unchanged, draws from `next.gate` |
| 6 | Numbers in prose | pass: Progress's counts reproduced |
| 7 | Documentation | pass: `CLAUDE.md:163` still accurate (the `/auto` stop comes after `/live-check` writes `result:`) |
| 8 | Guardrails and hygiene | pass: lint 0 errors, 17 warnings, cap unchanged; no dependency |
| 9 | Footguns | not applicable |
| 10 | Architecture | pass: the helper sits beside `parseReviewHeader` and `diffReadNeeded` |

## Type check

```
> heraklios@0.1.0 check:intent
> node scripts/check-intent.mjs

type-check: PASS (intent 107, fix)
  note:  7 file(s), 169 line(s) changed outside intents/.
```

## Findings

None needing rework.

Equivalent survivors from round 2 stand: **O3, O4** (`orchestrator-lib.mjs:63`, `!== null` / `!= null`: `fail` is refused at :62 and callers pass null or a helper value; a future `undefined` caller would get through: fragile, not a defect); **O8** (`:122` `!= null`, same); **L7** (`intent-check-lib.mjs:333` without the trailing `\s*$`: worth a look; the anchor fails safe, a result line with a remark hides the gate, and `/live-check` §5 writes a bare value).

Nit: the branch is 18 commits behind `main`; `main` changed only a runbook pointer in `.claude/agents/heraklios-live-checker.md` and `.claude/skills/live-check/SKILL.md`, the `result:` format unchanged: no overlap.

## Not checked

- The page itself (the orchestrator was not started on 5299); `next.gate` is pinned by a server test and `app.js` draws from it.
- Other `result:` layouts (indented, backticked, bold) return null and hide the gate; §104's real `- result: pass pending owner` parses.
- Which test fails under each mutant (only that exactly one does, against a green baseline).
- Round 2's already-killed mutants not re-run (the rework touched no source).

## Live check

Not needed: only `scripts/` and `tools/orchestrator/`, no rule-1 or rule-2 path; the button comes from `gate`, pinned by the lib tests and `GET /api/state`; no "Not checked" item is runtime behaviour only a live run shows.

## Verified myself vs. taken on trust

- **Reviewer, in the worktree (HEAD 1bcd10e, not pushed):** `npm run verify` exit 0 (128 files, 2041 passed, 2 skipped; lint 0 errors, 17 warnings); `check:intent` PASS, 7 files, 169 lines; `git show --stat` of bdf4cec, 1084cfd, 1bcd10e: no source changed; the whole `git diff main...HEAD -- scripts tools` re-read; S1, S2, A1, L5, O1 each 1 failed / 2040 passed (backup by copy, restored, `git status --short` empty); main's changes in `.claude`, `scripts`, `tools` since the merge-base checked.
- **Coordinator, re-run:** `npm run verify`: 128 files, 2041 passed, 2 skipped; lint 0 errors, 17 warnings. `npm run check:intent`: PASS, 7 files, 169 lines. Mutants (full suite each, restored by copy): **S1** killed (1 failed), **S2** killed (1), **A1** killed (1), **L5** killed (1), **O1** killed (1). `git status --short` clean. All match the reviewer and the implementer. No e2e: no `src/**` or `e2e/**` path changed.
- **Taken on trust:** nothing from the implementer; every number matched.

## KonMari check

Tidy-up commit (base f694335): 57c5565 (`livePassed`, one pass test for the gate and the next step); record 6ac14c1 (`outcome: kept`).

- **Coordinator, re-run:** `npm run verify` exit 0: 128 files, 2041 passed, 2 skipped (unchanged); lint 0 errors, 17 warnings (unchanged).
- **Coordinator, re-run:** `npm run check:intent`: PASS; 7 files, 172 lines (169 before: the helper).
- **Coordinator, re-run:** killed mutants on the moved lines, full suite each, restored by copy: O7 re-applied to `livePassed` (`!== null`) killed (1 failed); O1 killed (1); new K1 `livePassed` without `pass pending owner` killed (2). `git status --short` clean. No e2e: no `src/**` or `e2e/**` path.
- Size baseline: `orchestrator-lib.mjs` is not budgeted; no ceiling changed.
- **Reviewer's read of the KonMari commits only:** pass. Within reach (the intent added the same test twice); no test file touched; no dependency, no `eslint-disable`; principles 5 to 12 respected (6 better served); no behaviour change (`livePassed` is the old expression, called with each function's own `liveResult`, after the `fail` check as before); the record in its own commit, `outcome: kept` alone on its line, the commit under `## Tidied`.

# Round 2 (history)

verdict: rework
tier: attested
reviewed-commit: 1e7f787d201576c77057f44455c2ff52c764383e
round: 2
sampled: no
run: auto
live-check: not-needed
diff-read: not-needed

- **Tier: Attested, by the path table** (`scripts/**`, `tools/orchestrator/**`); `review_tier:` empty; no HIGH or CRITICAL finding.
- **Verdict: `rework`.** The 107c behaviour is right and matches the plan's amendment; three links have no test, and the plan says what each test is. All mechanical. This is the last `/auto` round before the cap.

## The change

- `scripts/intent-check-lib.mjs:321-338`: `liveCheckResult(text)`: the current round only (before the first `# Round <n> (history)`), inside `## Live check` (to the next `## ` heading, so `###` subheadings stay inside), the first `result: pass|fail|pass pending owner` line, with or without `- `; else null. `check-intent.mjs` and `deliver.mjs` do not import it: `check:intent` and `deliver` unchanged. Amendment, "Reading the result".
- `tools/orchestrator/orchestrator-lib.mjs:58-80` (`liveCheckGate`, `gateAllowed`): `live_checked` allowed only with `owed` and a `pass` / `pass pending owner` result; refused "no live-check result yet" / "the live-check result is fail". "The server agrees".
- `orchestrator-lib.mjs:110-129` (`reviewStep`, `nextStep`): live check owed and unrecorded: no result → gateless "Read the diff (the report asks for it); the live check runs next" (escalate asking for the diff) or the agent's "Run the live check (/live-check)"; pass → the gated step (with the diff-read prefix when asked); fail → the agent's rework step. Recorded → ship. No live check owed → gateless diff read (round 1 finding 2). "The next step".
- `tools/orchestrator/state.mjs:62`, `actions.mjs:87`: pass `liveCheckResult(review)`. "Wiring".
- Tests: `intent-check-lib.test.mjs:553-571`, `orchestrator-lib.test.mjs`, `server.test.mjs:309`. `plan.md` (Progress), `metadata.yml`.

## Resolutions (round 1)

1. **Finding 1 (decided "107c"): resolved**, as the amendment says. Under `/auto` the escalate stop shows the gateless "…; the live check runs next"; the `live check owed` stop comes after `/live-check` wrote its result (`.claude/skills/auto/SKILL.md:279-283`), so the gate appears there.
2. **Finding 2 (M7): resolved**: "escalate with diff-read: needed and no live-check line" kills it.

## Passes

| # | Pass | Result |
| --- | --- | --- |
| 1 | Intent and plan match | pass: subtasks 4 to 6, nothing more |
| 2 | Type check | pass |
| 3 | Rulebook fidelity | not run |
| 4 | Tests prove the rule | findings (1, 2, 3) |
| 5 | Boundary and conventions | pass: logic in tested libs; `public/app.js` unchanged, draws from `next.gate` |
| 6 | Numbers in prose | pass |
| 7 | Documentation | pass: `CLAUDE.md`'s "`live check owed` (record the gate with its button first)" still accurate |
| 8 | Guardrails and hygiene | pass: lint 0 errors, 17 warnings, cap unchanged |
| 9 | Footguns | not applicable |
| 10 | Architecture | pass: the helper next to `parseReviewHeader` and `diffReadNeeded` |

## Type check

```
> heraklios@0.1.0 check:intent
> node scripts/check-intent.mjs

type-check: PASS (intent 107, fix)
  note:  7 file(s), 147 line(s) changed outside intents/.
```

## Findings

### MEDIUM

1. **Needs rework: `tools/orchestrator/state.mjs:62` and `actions.mjs:87`: the wiring has no test.** S1 (`liveResult: null` in state), S2 (`liveResult: 'pass'` in state) and A1 (`liveResult: 'pass'` in actions) survive the full suite. Under S2 or A1 the page offers the gate, or the server accepts `POST /api/gate/<id>/live_checked`, with no result in `review.md`: the case 107c exists to prevent. Add to `server.test.mjs`: a `POST /api/gate/52/live_checked` whose review says `live-check: owed` with no `result:` line → 409, nothing written (kills A1); a `GET /api/state` case with an in-review intent whose review says `live-check: owed`, once with `- result: pass` (`next.gate === 'live_checked'`) and once without (no gate) (kills S1, S2).

### LOW

2. **Needs rework: `scripts/intent-check-lib.mjs:331`: the `###` subheading layout is untested.** L5 (`/^## /` → `/^#+ /`) survives. The one real result, §104's `review.md:103-105` on main, sits under `### Result of the trial run…` inside `## Live check`: the helper returns `pass pending owner` for it, under L5 `null` (a silent hidden gate). Add a case with a `### Result …` subheading between `## Live check` and `- result: pass pending owner` → `pass pending owner`.
3. **Needs rework: `tools/orchestrator/orchestrator-lib.mjs:61`: the gate's `owed` requirement is untested once a result exists.** O1 (`!== 'owed'` → `=== 'not-needed'`) survives: a review with no `live-check:` line but `result: pass` would be allowed. Add `expect(gateAllowed('live_checked', ctx({ reviewHeader: {}, liveResult: 'pass' })).ok).toBe(false)`.

Mutants a rework is expected to kill: **S1, S2, A1, L5, O1**.

Equivalent survivors, no rework: **O3**, **O4** (`orchestrator-lib.mjs:63`, the pass test → `!== null` / `!= null`: `fail` is refused on line 62 and the only caller passes `null` or the helper's four values; a future caller passing `undefined` would be let through: fragility, not a defect), **O8** (`:122` → `!= null`, same; the `!== null` variant O7 is killed). **L7** (`intent-check-lib.mjs:333`, trailing `\s*$` dropped): worth a look: without it "result: passing" reads as `pass`; with it a trailing remark hides the gate (fail-safe); `/live-check` §5 writes a bare value.

## Not checked

- The page was not run (not on 5299); finding 1's `/api/state` test pins the data it draws from.
- Other `result:` layouts (indented, backticked, bold) return `null`: the gate hidden. Only one real example exists, and it parses.
- The branch is behind `main` (§105's merge); no overlap with this diff.

## Live check

not needed: only `scripts/` and `tools/orchestrator/`; the button comes from the `gate` field; the step and server logic are unit-tested, and the untested wiring is a test gap (finding 1).

## Verified myself vs. taken on trust

- **Reviewer, in the worktree:** HEAD `1e7f787`, not pushed; `npm run verify` exit 0, 128 files, 2038 passed, 2 skipped, lint 0 errors / 17 warnings; `check:intent` PASS (7 files, 147 lines); red commit confirmed (ba796ab's lib, state and actions under the branch's tests: 3 failed; with its `intent-check-lib.mjs` too, "liveCheckResult is not a function"); 27 mutants on the full suite: L1, L2, L3, L4, L6, O2, O5, O6, O7, O9, O10, O11, O12 (M7), O13, O14, O15, O16, A2 killed; L5, L7, O1, O3, O4, O8, S1, S2, A1 survived; `liveCheckResult` on §104's real `review.md` → `pass pending owner`; `check-intent.mjs:17`, `deliver.mjs:22` do not import it; `git status --short` clean.
- **Coordinator, re-run:** `npm run verify`: 128 files, 2038 passed, 2 skipped; lint 0 errors, 17 warnings. `npm run check:intent`: PASS, 7 files, 147 lines. Mutants **S1, S2** (`state.mjs:62`), **A1** (`actions.mjs:87`), **L5** (`intent-check-lib.mjs:331`), **O1** (`orchestrator-lib.mjs:61`): each full suite 2038 passed, **survived**, as the reviewer found. Restored by copy; `git status --short` clean. All match the reviewer and the implementer (whose "equivalent" survivor is the reviewer's O3, judged equivalent).
- **Taken on trust:** nothing from the implementer.

# Round 1 (history)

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
