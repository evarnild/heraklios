<!-- generated-by: heraklios/konmari@0.1.0 -->
# §103 KonMari record

outcome: kept
base: 4df7c99

## Tidied
- 36a38ac — src/engine/combat.ts — rewrapped `validTargets`' doc comment: one line ran 94 columns, so it is now wrapped near 80 like its neighbours. The wording is unchanged, the comment is still 6 lines, and the file stays at 1152 lines, so its size ceiling did not move.

## Looked at and left
- The domain check in `validTargets` (`unitType(u).domain !== t.domain`). It is one line, and no existing helper computes the same thing. The `t.domain === 'naval'` branch below it is still needed to choose between boarding and ranged eligibility.
- The rulebook comment above the domain check. The quotations are verbatim. Its short line ("de terre" (:187-188). The land-combat) keeps the quotation together, and rewrapping it would save no line, so it is left alone.
- `cavalryMayAttack`'s updated doc. It is accurate and wraps at the file's width.
- `dist === 1 && canBoard(attacker, u)`. `canBoard` checks the distance again, but that code was already there before §103, so it is outside this step's reach.
- New tests in combat.test.ts and actions.test.ts, and the README paragraph. They are in place and none repeats another. Tests are not edited in this step.
- scripts/size-baseline.json. The combat.ts ceiling (1152) is the diff's own raise. The tidy-up did not shrink the file, so the ceiling stays.

## Proposed refactor intents
- none
