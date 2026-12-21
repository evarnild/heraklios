<!-- generated-by: heraklios/konmari@0.1.0 -->
# §121 KonMari record

outcome: nothing to tidy
base: ed33195

## Tidied
- none

## Looked at and left
- `scripts/deliver-lib.mjs` `liveCheckFolders`: the change widens the one regex that names an intent's evidence folders (`-coord` suffix, optional). That pattern lives in one place (principle 6), and `deliver-evidence.mjs` still takes its names from it, so nothing is duplicated.
- `scripts/deliver-evidence.mjs`: only the header comment changed. The I/O (`evidenceFolders`, `removeEvidence`) is untouched and needed no change for the new names.
- `scripts/deliver-lib.test.mjs`, `scripts/deliver.test.mjs`: these are new cases and assertions, and tidying may not change test assertions.
- `.claude/skills/live-check/SKILL.md`, `.claude/skills/deliver/SKILL.md`: the added sentences run past the files' usual wrap width. Re-wrapping them is cosmetic only and would churn the lines around them, so I left them as they are.
- No dead code or leftover helper; no budgeted file shrinks, so `scripts/size-baseline.json` is unchanged.

## Proposed refactor intents
- none
