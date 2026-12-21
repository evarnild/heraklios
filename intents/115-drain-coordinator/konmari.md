<!-- generated-by: heraklios/konmari@0.1.0 -->
# §115 KonMari record

outcome: kept
base: db37f28

## Tidied
- ef1faa4 — scripts/drain-lib.mjs, scripts/inbox-lib.mjs — inbox-lib's five `String(Number(id))` lookups now use drain-lib's `idKey` (exported); the header names inbox-io.mjs as the git half, not inbox.mjs
- 718102e — scripts/inbox-lib.mjs — the draft, stop, behind and session items were four copies of one object literal; `makeItem` builds them with the same keys, ids and answers
- 349c94b — scripts/inbox-io.mjs — the evidence-link lookup spelled `'live check owed'` a second time; it now asks `stopKind(...) === 'live-check'` (principle 6, §115 B5)
- 97ffc90 — tools/orchestrator/orchestrator-lib.mjs — `autoLaunch`'s confirm text still spelled `spec drafted`, `live check owed`, `escalate` and a ready regex beside the stop lists the change moved to stops-lib; it now uses `SPEC_GATE`, `LIVE_CHECK`, `DIFF_READ` and `READY`
- 89436ad — scripts/session-io.mjs, scripts/inbox-io.mjs, scripts/sessions.mjs — inbox-io's `sessionRows` copied sessions.mjs's read of the hook event log; session-io's new `readEvents(cwd)` is that read, used by both

## Looked at and left
- drain-lib's `isMerged(entry)` and blockers-lib's `isMerged(metadata)`: same name, different inputs (a queue row vs metadata) and reasons to change.
- drain-lib's `isAccepted` and inbox-lib's `awaitsAcceptance`: not each other's negation (status and gate are read differently), so not one helper.
- inbox-io's `sessionRows` and sessions.mjs's `rowFor`: both compute `sessionState(latest.get(pathKey(path)))`, but `rowFor` also reads metadata, ahead/behind and dirt per worktree; only the event-log read was shared, and that is folded.
- sessions.mjs's own "Behind main" line beside the inbox's `rebase <id>` items: an existing listing with its own filter (closed sessions excluded), not this change's code.
- state.mjs's `waitingOnOwner` still orders the intent table after app.js stopped using it for the waiting panel: still used, so not dead.
- Review H2-a (the inbox-io test resolving the event-log path with the inherited environment): a test change, outside a tidy-up's reach.
- `.claude/skills/drain/SKILL.md`, `CLAUDE.md`, `README.md`, `sdlc.md`: Reviewed text, nothing plainly dead or duplicated.
- Mutants X9 and X10 (inbox-io, lines moved by 349c94b and 89436ad): re-applied after the tidy-up, both still killed by the inbox-io sandbox test.
- No file in `scripts/size-baseline.json` was touched, so no ceiling changed.

## Proposed refactor intents
- `String(Number(id))` as an id key is repeated across queue-lib.mjs (five places) and blockers-lib.mjs beside drain-lib's `idKey`: one shared id-key helper for the scripts would make them one.
