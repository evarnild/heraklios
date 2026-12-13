<!-- generated-by: heraklios/konmari@0.1.0 -->
# §102 KonMari record

outcome: nothing to tidy
base: 5bd023b

## Tidied
- none

## Looked at and left
- `combat.ts` `retreatHexesOutside`: it is `legalRetreatHexes`' old body moved as-is behind a ZOC-set parameter. `legalRetreatHexes` now delegates to it and `pushCandidates` calls it once per pool unit. Nothing is duplicated. It computes `mapHexKey(hex.q, hex.r)` twice per hex, but that was already in the old body, and the brief asks for no reshuffling of `combat.ts` while §103 works in the same file.
- The other `hexesUnderZoc(state, owner)` callers (`movement.ts:98`, `:301`, `heuristicAgent.ts:422`) each build the set once per call for their own purpose. They are separate uses, not copies of this change.
- `heuristicAgent.ts` `enemyThreatAgainstUnit`: the header doc ("the legal list is filtered before scoring") and the new inline comment both mention the filtering. The header says what the function does, and the inline comment explains why the value is unchanged (the monotone `order` renumbering) next to the line it justifies. Each has its own job, so both stay.
- The `targetsUnit` doc rewrite is accurate and matches its new caller.
- `heuristicAgentCost.test.ts`: the "score everything, then filter" reference path writes out its own `landAttack`/`defenderIds` predicate instead of using the private `targetsUnit`. That is on purpose: it is the old code path written out as an independent oracle, and it sits inside a test assertion, which this step must not change.
- `combat.test.ts`: the `hexKey as mapHexKey` import follows how `combat.ts` itself names the map's `hexKey`. The file had no earlier `hexKey` import to reuse.
- `scripts/size-baseline.json`: the raised ceilings (combat.ts 1140, heuristicAgent.ts 1067) belong to the implementation and review rounds, not to this step. No tidy-up shrank a file, so no ceiling moves.

## Proposed refactor intents
- none
