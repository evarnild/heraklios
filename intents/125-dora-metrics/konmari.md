<!-- generated-by: heraklios/konmari@0.1.1 -->
# §125 KonMari record

outcome: kept
base: e6994276c7517fb042a23820a82943648113316d

## Tidied
- 9d892b9 — scripts/intent-check-lib.mjs, scripts/dora-lib.mjs — `foundProblem` and `restoreOf` each turned a `found:` value into an instant with the same date-only/minute rule; one exported `foundTime` now does it for both (principle 6)
- 0d26b65 — scripts/dora-lib.mjs — the `${date}T00:00:00Z` and `${g.date}T${g.time}:00Z` strings, written out five times, become `dayStart` and `gateTime`; the `>= 0` comparisons M22/M24 mutate are untouched (M22 re-applied: still killed)
- 990a803 — scripts/dora-lib.mjs — `frequency` computed each delivery's month key twice on one line; now once

## Looked at and left
- `dora-lib.mjs` `failures` beside `scan-lib.mjs` `qualityByTier` (both count follow-ups and reverts, the same `§\s?(\d+)` revert pattern): different inputs and reasons to change (per delivery commit with charge times vs per intent per tier), so not duplicates.
- `sdlc-scan.mjs:92`'s `/^Revert\b/` vs `dora-lib.mjs`'s `REVERT_RE`: the scan's reads its first-parent log in the window; one shared constant would couple the old outcome block to DORA's. Left.
- `dora-io.mjs`'s own `log` wrapper beside `sdlc-scan.mjs`'s `git`: different options (cwd, large maxBuffer, untrimmed output); each matches its file's neighbours.
- `metricsFor`'s `lead` helper (map, filter, map): reads fine; the mutant-pinned `noData` filters sit next to it and were left alone.
- `dora-lib.test.mjs` and `sdlc-scan-dora.test.mjs`: no change (no symbol moved).

## Proposed refactor intents
- none
