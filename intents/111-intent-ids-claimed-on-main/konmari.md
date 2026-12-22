<!-- generated-by: heraklios/konmari@0.1.1 -->
# §111 KonMari record

outcome: kept
base: ded007a

## Tidied
- 70b37c4 — scripts/claim.mjs — `ownDir` repeated `trackedDir`'s lookup on main; it now calls `trackedDir` (moved above it). `trackedDir`'s comment said "else on disk", which it never did; it now says what it does.
- 80d4b8f — scripts/queue-io.mjs — the `node:fs`/`node:path` imports had moved below the local imports; they are back at the top, as in every neighbouring script.
- 7b96d90 — scripts/claim-lib.mjs — `refusalText` spelled `\u00a7113` in a plain string while the rest of the file uses its `S` constant; it now uses `S`.

## Looked at and left
- `scripts/main-sync-lib.mjs`, `scripts/main-sync.mjs`: not touched. §113 adds a superset copy of both, so their exports stay where they are.
- `.claude/skills/intent/SKILL.md` §4: not touched. The owner just settled that text.
- `const S = '\u00a7'` is declared in both `claim.mjs` and `claim-lib.mjs`, and other scripts write `\u00a7` or `§` inline. There is no shared home for it. Making one would touch scripts outside this intent.
- The "on main, not pushed: npm run claim -- <id> pushes it" line is printed by both `hold.mjs` and `spawn-intent.mjs`. Its neighbour, the "is now held by" line, was already duplicated in those two files before §111. Folding only the new line would leave half a helper.
- `pastClaimingFor` in `claim.mjs` lists local branches with `for-each-ref refs/heads`, much as `nextIdSources` and `hold.mjs` do. The inputs are the same, but the outputs are not (branch names filtered by id, where those two return ids or a printed list). They are separate pieces of code.
- `nextIdSources`'s on-disk regex `/^[0-9]+-/` beside `intentDirsAt`'s `/^\d+-/`: the first is code moved unchanged from `queue-io.mjs` and gives the same matches. Left alone so the move stays a pure move.
- `remoteDirs` and `pastClaimingFor` each call `remoteIntentBranches` once per renumber attempt. That is a cheap read, and caching it would change when it runs.

## Proposed refactor intents
- refactor: one shared `§` constant and one "held by …, on main, not pushed" message helper for `scripts/` (`hold.mjs`, `spawn-intent.mjs`, `claim*.mjs`, `holder-lib.mjs`), after §113 lands.
