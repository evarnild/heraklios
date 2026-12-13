<!-- generated-by: heraklios/review@0.2.0 -->
# §102 review — The cautious and expected-value AI seats take seconds to minutes per move on a full board

verdict: rework
tier: attested
reviewed-commit: 397a779
round: 1
sampled: no
run: auto
live-check: not-needed

Tier: Attested, set by input 1 (paths: `src/engine/**`,
`scripts/size-baseline.json`). `review_tier` is empty; no finding is CRITICAL
or HIGH.

Verdict: rework. One MEDIUM and one LOW finding need rework; both are
mechanical.

The fix works and the choices really are the same. On the owner's fixture, at
6% CPU load, an `ev` decision went from 18 301 ms to 255 ms, and a `lookahead`
decision from 33 685 ms to 290 ms. Both versions chose
`{"kind":"navalMove","unitId":"p2u43","to":{"q":33,"r":4}}`, and no pinned
trace changed.

## Merge state
- With main: `git merge-tree --write-tree main HEAD` is clean.
- With §103 (`fix/103-ship-boards-land-unit`, f34e4b6): one conflict, in
  `scripts/size-baseline.json` on the `src/engine/combat.ts` line (§103 1147,
  §102 1140). `combat.ts` itself auto-merges to 1152 lines. Whoever merges
  second resolves it with `npm run size:baseline -- --write`, within both
  budgets: §102 grows +5 over 1147 (budget +10), or §103 grows +12 over 1140
  (budget +20).

## Passes
| # | Pass | Result |
| --- | --- | --- |
| 1 | Intent and plan match | findings (1): `targetsUnit`'s doc comment not updated (plan Subtask 1) |
| 2 | Type check | pass (below) |
| 3 | Rulebook fidelity | pass: no rule change. `legalRetreatHexes` keeps its signature and its INTERPRETATION comment; the rule body exists once |
| 4 | Tests prove the rule | findings (1): B_empty survives, and is not equivalent |
| 5 | Boundary and conventions | pass: engine only, no `GameState` shape change, no history or save impact |
| 6 | Numbers in prose | pass: Progress counts reproduced; decision times consistent under load |
| 7 | Documentation | pass: no README timing claim, no Known simplification involved |
| 8 | Guardrails and hygiene | pass: lint 17, cap 17. The size raise (30ea2e0, the coordinator's) is right under rules 1-5: measured lines equal the ceilings (1140, 1068), growth +5 and +3, covered by the +10 `budget:` lines |
| 9 | Repository footguns | pass: AI tiers byte-identical (heuristicSoak fingerprints, harnessPinned, fuzzHarness unchanged); drift untouched |
| 10 | Architecture | pass: one rule body (`legalRetreatHexes` delegates to the private `retreatHexesOutside`) |

## Type check
```
type-check: PASS (intent 102, fix)
  note:  4 file(s), 298 line(s) changed outside intents/.
```

## Findings
1. **MEDIUM** `src/engine/combat.ts:893` (`pushCandidates`' pool filter) and
   `src/engine/heuristicAgentCost.test.ts:227-234`: mutant B_empty
   (`retreatHexesOutside(state, u, new Set())`) passes the full suite. The
   plan (Test 4) says Test 4 kills it. It doesn't: the dense position never
   has a pool friend whose only free hexes are under enemy ZOC while its own
   hex isn't, and the `combat.test.ts` push tests don't either. Before §102
   this check went through `legalRetreatHexes`, whose own tests guarded it.
   The mutant isn't equivalent. A scratch case (boxed `a` at (14,5), friend
   `b` at (15,5), every other neighbour an enemy galley, one free hex (16,4)
   covered by a land enemy at (17,3)) gives `[]` on the real code and `[b]`
   under the mutant. Needs rework: add a `pushCandidates` test with that
   shape, expecting `[]`, in `combat.test.ts`'s push block or the cost file;
   it must kill B_empty. The reviewer's scratch case is at
   `C:/Users/eric/AppData/Local/Temp/claude/s/792217169786/scratchpad/zz102scratch.test.ts`.
2. **LOW** `src/engine/heuristicAgent.ts:1057-1063`: `targetsUnit`'s doc
   comment still calls its argument "a combat candidate". It now filters
   `legal` before scoring (`:849`), and plan Subtask 1 asked for the comment
   to say so. Needs rework: say it filters `legalActions`'
   `landAttack`/`board` entries before `combatCandidates` scores them.
3. **LOW** `src/engine/heuristicAgent.ts:849`: A_noBoard (filter on
   `landAttack` only) survives. Pre-existing: `targetsUnit`'s comment already
   says its `board` branch is untested, and the plan puts ships out of scope.
   Worth a look: a follow-up could add a ship case.

## Mutants
Full suite each; the harness asserted a non-empty `git diff` before each run;
restored by copy.

| Mutant | Target | Result | Killed by |
| --- | --- | --- | --- |
| A_old: score everything, then filter | `heuristicAgent.ts:849-850` | killed (1) | Test 1 only: Test 1 isn't vacuous |
| A_none: no target filter | `:849` | killed (9) | Tests 1, 2, both Test 5 literals, `heuristicAgent.test.ts` ×4, heuristicSoak fingerprint |
| A_attacker: filter on `attackerIds` | `:849` | killed (14) | Tests 2, 5, harnessPinned, `heuristicAgent.test.ts` |
| A_wrongUnit: filter on `board.units[0].id` | `:849` | killed (8) | Tests 1, 2, 5, harnessPinned, heuristicSoak |
| A_noBoard: drop the `board` branch | `:849` | **survived** | finding 3, pre-existing |
| B_empty: pool filter gets `new Set()` | `combat.ts:893` | **survived** | finding 1 |
| B_wrongOwner: the other owner's ZOC | `combat.ts:888/893` | killed (47) | Test 4, `combat.test.ts` push block, fuzzHarness push scenario |
| B_rebuild: ZOC rebuilt per unit | `combat.ts:893` | killed (1) | Test 3 only: its counting calibration bites |
| B_legalRetreat: `legalRetreatHexes` passes `new Set()` | `combat.ts:720` | killed (77) | `combat.test.ts` and more |
| B_legalRetreatWrong: wrong owner's ZOC | `combat.ts:720` | killed (115) | many |

To re-run after rework: B_empty must be killed. A_noBoard is expected to
survive unless a ship case is added.

## Not checked
- That the AI no longer looks stuck in the browser: needs a live four-seat
  full-army game; not owed by path.
- §102 and §103 merged together: analysed with `git merge-tree` only. That
  §103's domain check can't move §102's literals is reasoned from the
  land-only dense position, not run.
- Naval-heavy positions and combat-phase decisions on the big board.
- Decisions 2-4 on the fixture (one decision per tier measured).
- e2e: engine-only diff.

## Live check
not-needed: the diff touches only `src/engine/**`,
`scripts/size-baseline.json` and intent files, so rule 1 doesn't apply, and
no Not-checked item is runtime-only behaviour this change owes. "The AI no
longer looks stuck in the browser" stays in Not checked for an optional
confirmation by the owner.

## Verified myself vs. taken on trust
Reviewer (`heraklios-reviewer`, worktree, HEAD 397a779):
- `npm run verify` → exit 0; 125 files, 1978 passed, 2 skipped; lint
  `✖ 17 problems (0 errors, 17 warnings)`.
- `npm run check:intent` → PASS.
- The 10 mutants above, plus a scratch test proving B_empty non-equivalent
  (deleted).
- Pre-fix run: the cost test file against main's `combat.ts` and
  `heuristicAgent.ts` → 2 failed, 6 passed (Test 1 `expected ['p0u14_3'] to
  deeply equal ['p0u14_5']`, Test 3 `expected 21 to be 1`), matching
  Progress. `PUSH_BEFORE` and `CHOICES_BEFORE` pass on both versions.
- Fixture probe, copied into the worktree as a scratch file, then deleted;
  the fixture JSON never entered a repo. Timings above; the load gauge
  `pushCandidates (boxed)` went from 13.291 ms to 1.003 ms.
- `git status --short` empty at the end.

Coordinator, re-run (worktree, HEAD 397a779):
- **Coordinator, re-run:** `npm run verify` → exit 0; lint `✖ 17 problems (0 errors, 17 warnings)`; `Test Files 125 passed (125)`; `Tests 1978 passed | 2 skipped (1980)`. Matches.
- **Coordinator, re-run:** `npm run check:intent` → `type-check: PASS (intent 102, fix)`, `4 file(s), 298 line(s) changed outside intents/`. Matches.
- **Coordinator, re-run:** B_empty (`retreatHexesOutside(state, u, new Set()).length`): full `npx vitest run` → `125 passed`, `1978 passed | 2 skipped`. Survived. Matches.
- **Coordinator, re-run:** A_noBoard (`filter((a) => a.kind === 'landAttack' && a.defenderIds.includes(unitId))`): full run → `1978 passed | 2 skipped`. Survived. Matches.
- Files restored by copy; `git status --short` clean.

Taken on trust: the plan's planning-time measurements, made on a loaded
machine with a probe since deleted.
