<!-- generated-by: heraklios/review@0.2.0 -->
# §102 review — The cautious and expected-value AI seats take seconds to minutes per move on a full board

verdict: attest
tier: attested
reviewed-commit: 77ffa09
round: 2
sampled: yes
run: auto
live-check: not-needed

Tier: Attested, set by input 1 (paths: `src/engine/**`,
`scripts/size-baseline.json`). `review_tier` is empty; no finding is CRITICAL
or HIGH.

Verdict: attest. Round 1's findings 1 (B_empty, MEDIUM) and 2 (the
`targetsUnit` doc comment, LOW) are fixed; finding 3 (A_noBoard,
pre-existing) stays worth a look.

Sampled: `npm run sdlc:scan -- --sample-due auto --exclude 102` → "nth
attested auto change = 27, every 3, sampled: yes". A full diff read after
the merge is due.

The rework commit a79d68c changes `combat.test.ts` (one new test, two
imports), `heuristicAgent.ts` (comment lines only, 7 replaced by 6),
`scripts/size-baseline.json` (the `heuristicAgent.ts` ceiling lowered from
1068 to 1067, as rule 5 requires), and Progress below its marker. No other
source change.

## Merge state
- With main: `git merge-tree --write-tree main HEAD` is clean.
- With §103 (`fix/103-ship-boards-land-unit`): one conflict, in
  `scripts/size-baseline.json` on the `src/engine/combat.ts` line (main 1135,
  §102 1140, §103 1147). Everything else auto-merges; the merged `combat.ts`
  is 1152 lines and `heuristicAgent.ts` 1067. Whoever merges second sets the
  `combat.ts` ceiling to 1152 (`npm run size:baseline -- --write` on the
  merged tree, changing only that line), within both budgets: §102 +5 over
  1147 (budget +10), §103 +12 over 1140 (budget +20). Then `npm run verify`
  on main.

## Passes
| # | Pass | Result |
| --- | --- | --- |
| 1 | Intent and plan match | pass: round 1's findings 1 and 2 done as asked; plan edits only below the Progress marker |
| 2 | Type check | pass (below) |
| 3 | Rulebook fidelity | pass: no rule change; the new test uses the existing ZOC rule (a river hexside blocks ZOC) |
| 4 | Tests prove the rule | pass: B_empty killed by the new test alone; its own asserts guard the geometry |
| 5 | Boundary and conventions | pass: engine only, no `GameState` shape change |
| 6 | Numbers in prose | pass: Progress counts (1 failed, 1978 passed, 2 skipped; 1067; 1140) reproduced |
| 7 | Documentation | pass: the doc comment matches `heuristicAgent.ts:849-850` |
| 8 | Guardrails and hygiene | pass: lint 17, cap 17; the ceiling equals the measured 1067 |
| 9 | Repository footguns | pass: no behavioural source change in the delta; pinned traces and soak green |
| 10 | Architecture | pass: unchanged since round 1 |

The new test is not vacuous. `b` at (15,5) has three free hexes; only free[1]
(16,4), the one the test uses, is under ZOC (enemy at (17,3)), and `b`'s own
hex is clear in every case. free[0] gets no ZOC because of the river hexside
`'16,5|17,5'` (`src/data/map.ts:1357`), as Progress says.

## Type check
```
type-check: PASS (intent 102, fix)
  note:  5 file(s), 343 line(s) changed outside intents/.
```

## Findings
1. **LOW, carried from round 1 (finding 3, pre-existing)**
   `src/engine/heuristicAgent.ts:849`: A_noBoard (filter on `landAttack`
   only) survives: `targetsUnit`'s `board` branch is untested, and the plan
   puts ships out of scope. Not re-run: the delta changes no behaviour there.
   Worth a look: a follow-up could add a ship case.

## Mutants
| Mutant | Target | Result |
| --- | --- | --- |
| B_empty: pool filter gets `new Set()` | `src/engine/combat.ts:893` | **killed**: `1 failed \| 1978 passed \| 2 skipped`, the new §102 test only |

The delta has no behavioural source line, so no other mutant is owed.

## Not checked
- §102 and §103 merged together: analysed with `git merge-tree` only.
- A_noBoard not re-run this round.
- From round 1, still standing: the AI's feel in the browser (a live
  four-seat full-army game), naval-heavy positions, decisions 2-4 on the
  fixture.
- e2e: engine-only diff.

## Live check
not-needed: only `src/engine/**`, `scripts/size-baseline.json` and intent
files changed, so rule 1 doesn't apply, and no Not-checked item is
runtime-only behaviour this change owes.

## Verified myself vs. taken on trust
Reviewer (`heraklios-reviewer`, worktree, HEAD 77ffa09):
- `npm run verify` → exit 0; lint `✖ 17 problems (0 errors, 17 warnings)`;
  `Test Files 125 passed (125)`, `Tests 1979 passed | 2 skipped (1981)`.
- `npm run check:intent` → PASS.
- B_empty on the full suite: killed.
- The test geometry and the river hexside, by an out-of-repo probe and a
  grep of `map.ts`; both merge trees and the merged line counts;
  `sdlc:scan --sample-due` → sampled: yes. `git status --short` empty.

Coordinator, re-run (worktree, HEAD 77ffa09):
- **Coordinator, re-run:** `npm run verify` → exit 0; lint `✖ 17 problems (0 errors, 17 warnings)`; `Test Files 125 passed (125)`; `Tests 1979 passed | 2 skipped (1981)`. Matches.
- **Coordinator, re-run:** `npm run check:intent` → `type-check: PASS (intent 102, fix)`, `5 file(s), 343 line(s) changed outside intents/`. Matches.
- **Coordinator, re-run:** B_empty (`retreatHexesOutside(state, u, new Set()).length`): full `npx vitest run` → `1 failed | 1978 passed | 2 skipped`; the failure is `combat.test.ts > cascading push > §102: a pool friend whose only free hex is under a land enemy's ZOC (enemy two hexes away) cannot make room`. Killed. Matches.
- File restored by copy; `git status --short` clean.

Taken on trust: round 1's timing measurements and its other mutant results.

## KonMari check
`konmari.md`: `outcome: nothing to tidy`. base 5bd023b; record 698dd94, the
only commit, touching `konmari.md` alone. No tidy-up commit, so there is nothing
to revert and no code to re-check.

- **Coordinator, re-run:** `git diff 5bd023b..698dd94 --stat` → only `intents/102-ai-slow-on-big-board/konmari.md`. The round 2 re-check above (verify 1979 passed, lint 17, `check:intent` PASS, B_empty killed) covers the code unchanged.
- KonMari agent: `npm run verify` at 5bd023b → exit 0, `1979 passed | 2 skipped (1981)`, lint 17. It looked at `retreatHexesOutside` (the old body moved unchanged), the other `hexesUnderZoc` callers, the comments and the cost test's own filter, and left them all. `validTargets` was not touched, for §103's sake. No size ceiling changed, and no refactor intent is proposed.
- Reviewer's read: not run, because there are no KonMari tidy-up commits to read.

# Round 1 (history)
## §102 review — The cautious and expected-value AI seats take seconds to minutes per move on a full board

- verdict: rework
- tier: attested
- reviewed-commit: 397a779
- round: 1
- sampled: no
- run: auto
- live-check: not-needed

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

### Merge state
- With main: `git merge-tree --write-tree main HEAD` is clean.
- With §103 (`fix/103-ship-boards-land-unit`, f34e4b6): one conflict, in
  `scripts/size-baseline.json` on the `src/engine/combat.ts` line (§103 1147,
  §102 1140). `combat.ts` itself auto-merges to 1152 lines. Whoever merges
  second resolves it with `npm run size:baseline -- --write`, within both
  budgets: §102 grows +5 over 1147 (budget +10), or §103 grows +12 over 1140
  (budget +20).

### Passes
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

### Type check
```
type-check: PASS (intent 102, fix)
  note:  4 file(s), 298 line(s) changed outside intents/.
```

### Findings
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

### Mutants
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

### Not checked
- That the AI no longer looks stuck in the browser: needs a live four-seat
  full-army game; not owed by path.
- §102 and §103 merged together: analysed with `git merge-tree` only. That
  §103's domain check can't move §102's literals is reasoned from the
  land-only dense position, not run.
- Naval-heavy positions and combat-phase decisions on the big board.
- Decisions 2-4 on the fixture (one decision per tier measured).
- e2e: engine-only diff.

### Live check
not-needed: the diff touches only `src/engine/**`,
`scripts/size-baseline.json` and intent files, so rule 1 doesn't apply, and
no Not-checked item is runtime-only behaviour this change owes. "The AI no
longer looks stuck in the browser" stays in Not checked for an optional
confirmation by the owner.

### Verified myself vs. taken on trust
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
