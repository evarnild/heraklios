<!-- generated-by: heraklios/review@0.2.0 -->
# §103 review — A ship can "board" an adjacent enemy land unit

verdict: rework
tier: attested
reviewed-commit: de2c7d80f0f7a24fe979fdcfec2a3e71ea8231e5
round: 1
sampled: no
run: auto
live-check: not-needed

Tier: Attested, set by input 1 (paths: `src/engine/combat.ts` and its tests,
`scripts/size-baseline.json`, README). Input 2 doesn't raise it: `review_tier`
is empty, and the "new rulebook rule starts at Reviewed" clause is for
features; this is a fix. No CRITICAL or HIGH finding. The owner may still
escalate by hand.

Verdict: rework, on one LOW finding: a rulebook quote in the code comment was
tidied. The code is right, and all 7 mutants die on the full suite.

`reviewed-commit` de2c7d8 only sets `auto_round: 1`; the code is f34e4b6.

## Merge with main
`git merge-tree --write-tree main HEAD` exits 1 with one conflict, in
`scripts/size-baseline.json`:
```
<<<<<<< main
  "src/engine/combat.ts": 1140,
=======
  "src/engine/combat.ts": 1147,
>>>>>>> HEAD
```
`combat.ts`, `combat.test.ts` and README auto-merge. The merged `combat.ts`
has the domain check and is 1152 lines (`wc -l`), so the resolution is
`"src/engine/combat.ts": 1152`: +17 over the old 1135, within the plan's +20.
Nothing else conflicts. Not resolved: merging main into the branch is the
owner's call.

## Passes
| # | Pass | Result |
| --- | --- | --- |
| 1 | Intent and plan match | pass (finding 3, worth a look) |
| 2 | Type check | pass (below) |
| 3 | Rulebook fidelity | findings (1): finding 1. No passage on land against ship anywhere in `docs/research`, so (b) contradicts no text |
| 4 | Tests prove the rule | pass: 7 of 7 mutants killed; failing-first reproduced |
| 5 | Boundary and conventions | pass: engine only, no state or save change |
| 6 | Numbers in prose | pass |
| 7 | Documentation | findings (1, worth a look): finding 4 |
| 8 | Guardrails and hygiene | pass: lint 17, cap 17; `combat.ts` 1147 at its ceiling, +12 of the +20 budget |
| 9 | Repository footguns | pass: pinned traces and parity hashes identical to main |
| 10 | Architecture | pass |

## Type check
```
type-check: PASS (intent 103, fix)
  note:  5 file(s), 76 line(s) changed outside intents/.
```

## Findings
1. **LOW** `src/engine/combat.ts:451-452`: a tidied quote. The comment quotes
   "l'abordage se produit lorsque deux vaisseaux ennemis se trouvent côte à
   côte" (:407-412). The source, `05-rules-french-original.md:407-408`, reads
   "**l'abordage** se produit lorsqu'à la suite d'un mouvement, deux vaisseaux
   ennemis se trouvent côte à côte": "à la suite d'un mouvement," was dropped
   without "[…]", and "lorsqu'" became "lorsque". The meaning is the same, but
   the policy makes a silently tidied quote a finding. The other citations are
   accurate. Needs rework: quote it verbatim ("l'abordage se produit lorsqu'à
   la suite d'un mouvement, deux vaisseaux ennemis se trouvent côte à côte")
   or with a marked cut ("lorsqu'[…] deux vaisseaux ennemis se trouvent côte à
   côte"). A comment only; `combat.ts` stays within its +20 budget line.
2. **LOW** `src/engine/combat.ts:425-428`: `cavalryMayAttack`'s doc says the
   phalanx rule "is the only unit-type targeting restriction … (the other is
   the domain rule …)": "only", then a second one. Worth a look: "one of two
   unit-type targeting restrictions … (the other is …)".
3. **LOW** `intents/103-ship-boards-land-unit/plan.md:510-513` (Progress): it
   says "Divergences from the plan: none", but Subtask 3 (README) was meant to
   be its own commit and went into f34e4b6. And "applyAction left unchanged
   (option (i))" reads as if the owner had chosen; the plan leaves (i)-(iii)
   to the owner. Worth a look: correct the entry.
4. **LOW** `README.md:858-859`: "Ships and land units never attack each
   other … no land unit (an archer included) can target a ship" states the
   land-against-ship half as a printed rule; it rests on the owner's (b).
   Worth a look: mark it as this edition's reading, as the README does for
   other interpretations.

## Mutants
Full suite each, on `combat.ts:457`
(`if (unitType(u).domain !== t.domain) return false;`), restored by copy.

| Mutant | Result | Killed by |
| --- | --- | --- |
| check removed | killed (4) | T1, T2, T4, T5 |
| naval attackers only (`t.domain === 'naval' &&`) | killed (3) | T2, T4, T5 |
| land attackers only (`t.domain === 'land' &&`) | killed (2) | T1, T5 |
| `!==` → `===` | killed (129) | T2, T5 and the existing board, landAttack, phalanx and prune tests |
| self-compare `t.domain !== t.domain` | killed (4) | T1, T2, T4, T5 |
| check after the naval `return` (dead for ships) | killed (2) | T1, T5 |
| `return false` | killed (129) | as the flip |

No survivors. Failing-first: merge-base 54fad24's `combat.ts` in the
worktree → `4 failed | 151 passed (155)`, exactly T1, T2, T4, T5.

## Not checked
- The `notBoardable` text: a ship clicking an enemy land unit is told "isn't
  adjacent with a parallel facing", the wrong reason (`en.ts:294`,
  `fr.ts:278`). Presentation, out of scope, recorded in the plan; a follow-up
  candidate.
- How often it arises: galleys may enter the coastal fringe and the wide
  river (`05-rules-french-original.md:306-309`), so a galley beside land units
  on a bank is an ordinary position, likely more common than the plan's
  "rare in self-play".
- Charges and ZOC against ships: not examined. Land ZOC already skips naval
  enemies (`movement.ts:30`), and ramming filters to naval targets
  (`navalMovement.ts:160`).
- `applyAction` still accepts a hand-built cross-domain `board` or
  `landAttack`: by design (plan, "Gaps for the owner"), untested.
- The plan's 447-game measurement: only seed 60 and the parity seeds
  reproduced.
- e2e: no e2e path changed.

## Live check
not-needed: the diff is `src/engine/**`, tests, README, `intents/**` and
`scripts/size-baseline.json`, so rules 1 and 2 don't apply. The highlights
come straight from `validTargets`, which T1-T5 prove. The wrong `notBoardable`
wording is known and out of scope, so it isn't owed under rule 3.

## Verified myself vs. taken on trust
Reviewer (`heraklios-reviewer`, worktree, HEAD de2c7d8):
- `npm run verify` → exit 0; lint 17 warnings; 124 files, `1975 passed, 2
  skipped`.
- `npm run check:intent` → PASS.
- `npm run unity:bundle` (no bundle yet; gitignored), then `npm run
  unity:parity` → seed7 `b9e09c4a94656ad1`, seed42 `a2efd90add83b61f`,
  seed2026 `dd43208123abf930` and the demo `1d068e9a7542486d` MATCH;
  `PARITY OK`.
- Out of tree: `parityPayload(seed, 7)` identical on main and the branch for
  seeds 7, 42, 2026; `playRandomGame(60)` identical (136 actions, sha256
  prefix `f973385a84fc748e`).
- The rulebook passages above, and grepped `02-rules-transcription.md`,
  `03-tables-reference.md`, `01-history-and-background.md`.
- The 7 mutants and the failing-first run; `git merge-tree`; nothing pushed;
  `git status --short` empty.

Coordinator, re-run (worktree, HEAD de2c7d8):
- **Coordinator, re-run:** `npm run verify` → exit 0; lint `✖ 17 problems (0 errors, 17 warnings)`; `Test Files 124 passed (124)`; `Tests 1975 passed | 2 skipped (1977)`. Matches.
- **Coordinator, re-run:** `npm run check:intent` → `type-check: PASS (intent 103, fix)`, `5 file(s), 76 line(s) changed outside intents/`. Matches.
- **Coordinator, re-run:** read `combat.ts:449-457`: the comment quotes "l'abordage se produit lorsque deux vaisseaux ennemis se trouvent côte à côte". Finding 1 confirmed.
- No mutant survived, so none to re-run; `git status --short` clean.

Taken on trust: the plan's full 447-game instrumentation; the §93
interaction analysis.
