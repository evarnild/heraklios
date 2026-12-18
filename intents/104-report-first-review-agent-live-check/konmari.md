<!-- generated-by: heraklios/konmari@0.1.0 -->
# §104 KonMari record

outcome: kept
base: f47412f

## Tidied
- 9efe311 — `.codex/agents/heraklios-live-checker.toml` — "spec.md's ACs, or for otherwise intent.md's outcome" now reads "or otherwise", matching the Claude twin (round 3 LOW).
- fa2598f — `scripts/intent-check-lib.mjs`, `scripts/scan-lib.mjs`, `tools/orchestrator/orchestrator-lib.mjs` — the two copies of `/^needed\b/.test(header['diff-read'] ?? '')` (scan's `parseReviewFields`, orchestrator's `reviewStep`) folded into one exported `diffReadNeeded(header)` beside `parseReviewHeader`. Mutant R1 (drop `verdict === 'escalate' && ` at `orchestrator-lib.mjs:108`) re-applied after the fold: still killed by "attest with diff-read: needed and a live check owed".

## Looked at and left
- `checkReviewHeaderValues`'s `dashedValue` in `intent-check-lib.mjs` versus the `/^needed\b/` and `/^found\b/` reads: not duplicates. The check validates the written form (word, dash, reason); the readers classify a value leniently, so a malformed line still counts. Different reason to change.
- `parseReviewFields`'s `sample-result` classification (`/^found\b/`): one use only, nothing to fold.
- `sampledReads` and its print in `sdlc-scan.mjs`: one use, fine as is (mutant X1 on the print was accepted in round 1).
- The two near-identical error messages in `checkReviewHeaderValues`: each names its own line and values; folding them would cost more than it saves.
- Policy and skill prose (`REVIEW-POLICY.md`, `.claude/skills/*`, agents, `sdlc.md`, `CLAUDE.md`): left for style, per the brief; no wrong or inconsistent wording found beyond the Codex slip.

## Proposed refactor intents
- none
