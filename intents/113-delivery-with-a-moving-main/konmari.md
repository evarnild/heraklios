<!-- generated-by: heraklios/konmari@0.1.1 -->
# §113 KonMari record

outcome: kept
base: bf1ecd9

## Tidied
- cb1c092 — scripts/main-sync.mjs — `commitEdits` repeated `session-io.mjs`'s `commitPaths` (add, `commit -F`, `rev-parse --short`) line for line; it now calls it, and keeps its own restore-on-failure.
- 2db777b — scripts/main-sync.mjs — `measureRef` and `reviewsOnRef` each ran the same `git cat-file --batch` over `<ref>:<path>` lines and `parseCatFileBatch`; one private `textsOnRef` now does it (principle 6).
- 63e0798 — scripts/main-sync.mjs — `onMergeConflict`'s `paths.length &&` was always true after the early return for no conflicted path; removed (M17's `every` -> `some` still applies to the same condition).
- 575a0c1 — scripts/main-sync-lib.mjs — `ageText` was a `const` plus a separate `export { ageText }`, unlike its `export const` neighbours; now `export const` with a doc line.
- 40db26d — scripts/sessions.mjs — the header comment's added sentence started with a lower-case "it".

## Looked at and left
- `main-sync.mjs` lines 1-74 and `main-sync-lib.mjs` lines 1-57 (the §111 half): the review records an add/add overlap with §111 in both files, so they stay as they are to keep that merge no harder.
- `deliver-lib.mjs`'s `ratchetEdits` builds the baseline text's EOL inline, the same as `main-sync-lib.mjs`'s private `eolOf` and `resolveBaseline`'s JSON-with-EOL line: a real duplicate, but folding it moves a helper across two lib files that §111 also touches, for two lines; left.
- Four `rev-parse --verify -q origin/main` probes in `main-sync.mjs` (and one in `deliver.mjs` through `git`): a `hasOriginMain` helper would read better but changes the push and sync paths' shape in safety code for no behaviour; left.
- The doubled blank line under `main-sync-lib.mjs`'s header: in the §111 region, left.
- `readOr` in `main-sync.mjs` and the `existsSync(...) ? readFileSync(...) : null` in `check-intent.mjs`: different modules, each with one use; left.
- Review F1 (`reset` order in `deliver-sync.test.mjs`) and F2 (`--grep` pattern type): behaviour or test changes, not tidying; they stay "Worth a look".

## Proposed refactor intents
- One JSON-file writer for the shared counts: `ratchetEdits` (deliver-lib) and `resolveBaseline` (main-sync-lib) both serialise `size-baseline.json` keeping its EOL, and `size-budget.mjs --write` (`npm run size:baseline`) writes the same file with LF only; one exported helper would make the three agree byte for byte. Best done after §111 and §113 are both merged.
