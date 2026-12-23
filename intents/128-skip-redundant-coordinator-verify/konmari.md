<!-- generated-by: heraklios/konmari@0.1.3 -->
# §128 KonMari record

outcome: kept
base: 996ccb2b

## Tidied
- 052d0543 — `scripts/mutant-io.mjs`, `scripts/mutant.mjs` — the worktree root was asked from git by the same line in both files; now one `topOf`. `--status` and `--restore` ask for the root and the record folder once instead of two or three times.
- 047ac7a0 — `scripts/mutant-io.mjs` — `restoreNow` removed the record and the backup with its own copy of `clearMutant`'s two lines; it now calls `clearMutant`.
- a0c7a842 — `scripts/mutant-io.mjs`, `scripts/verify-record-io.mjs` — `backupFile`, `pidAlive` and `KEEP` were exported but used only in their own module; the `export` is gone.

## Looked at and left
- `gitOut` beside `session-io.mjs`'s `git`: not the same. It keeps the output untrimmed (porcelain lines start with a space), takes no optional lock and has a 256 MB buffer for the binary diff.
- `gitFacts` reads the root too, but in one git call with the head and the tree; using `topOf` would add a call.
- `--status` calls `restoreState`, which hashes files, only for `pidAlive`. Asking `pidAlive` directly would print a line where a damaged record or an unreadable file now gives an error and exit 1.
- `npm run mutant -- --restore` is written out in `session-lib.mjs`'s `mutantLines` although `RESTORE_COMMAND` holds it. Importing it would make the session hooks, which run on every prompt, load `mutant-lib`, `verify-record-lib`, `deliver-lib` and `size-budget-lib` too.
- `stamp` in `verify-run.mjs` equals an expression inside `session-io.mjs`'s `appendEvent`, and `sha` equals a private one-liner in the Unity scripts. One line each; sharing would tie verify to the session or Unity modules.
- `writeRecord` and `appendRecord` both write a temporary file and rename it, but the first can also create without overwriting (the lock).
- `parse` in `mutant.mjs` beside `parseArgs` in `intent-check-lib.mjs`: other options, and a value here may start with `-`.
- `parseSuite`, `resultLine` and `coveredLine` are exported for their tests.
- The repeated `prepareMutant` arguments and sandbox set-up in the new tests: test files are changed only where a renamed symbol forces it.
- The skill, agent, policy and runbook texts: the repeated recipe is deliberate, one full copy for each agent.

## Proposed refactor intents
- One shared fixture for a throwaway repository with one commit: `mutant.test.mjs`, `verify-run.test.mjs` and `verify-covered.test.mjs` each build and remove their own. It fits in the fixture intent already proposed ("a reviewed intent on its branch and worktree").
