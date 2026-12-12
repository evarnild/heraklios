<!-- generated-by: heraklios/review@0.2.0 -->
# §92 review — The README says plainly how to start and play the game

verdict: attest
tier: automated
reviewed-commit: 7c32413bdcd670233891e29a695d7ecae1edee39
round: 1
sampled: yes
run: auto
live-check: not-needed

Tier: Automated, set by input 1 (paths): `README.md` wording that changes no
documented rule, plus this intent's `metadata.yml`. `review_tier` is empty and
no finding is CRITICAL or HIGH.

Verdict: attest. No finding needs rework or a decision; one LOW finding is
worth a look.

Sampling: `npm run sdlc:scan -- --sample-due auto --exclude 92` →
"nth attested auto change = 24, every 3, sampled: yes". A post-merge full read
of the diff is due (21 lines).

## Passes
| # | Pass | Result |
| --- | --- | --- |
| 1 | Intent and plan match | pass. `## Running it` (README.md:21) comes before `## How to play` (:76) and gives: Node.js with npm, tested with Node 22 (:23); `npm install`/`npm run dev`; `http://localhost:5173`; "The Menu is the first screen" (:31), which matches `src/main.ts:19`, whose scene list starts with `MenuScene`. `### Play from a build` (:35-44) gives build, preview, its address, and that saving works there (`server/saveApiPlugin.ts:89` registers `configurePreviewServer`). `### For developers` (:46) keeps the developer commands. 1 file, 21 lines; no `engines`, no `.nvmrc` |
| 2 | Type check | pass (below) |
| 3 | Rulebook fidelity | not run: no rule behaviour changed |
| 4 | Tests prove the rule | not run: no behavioural line (README prose and metadata), so no mutant applies |
| 5 | Boundary and conventions | pass: no code, `GameState`, save or undo change |
| 6 | Numbers in prose | findings (1). Dev 5173 = `vite.config.ts` `server.port`. Preview 4173 = Vite 8.3.4's default when no `preview.port` is set (`node_modules/vite/dist/node/chunks/node.js:35626-35627`); the fallback loop (`:14697-14713`) reproduced (4173 held, served on 4174). "A fresh clone has no `dist/`": `.gitignore:2`. Node v22.18.0 |
| 7 | Documentation | pass; nit: other README URLs are in backticks (README.md:1006), and cross-references usually say "below" |
| 8 | Guardrails and hygiene | pass: lint 0 errors, 17 warnings, cap 17; `package.json` untouched; no dependency |
| 9 | Repository footguns | not run: no drift, AI or map-editor code |
| 10 | Architecture | not run: no code to place; no `konmari.md` |

## Type check
```
type-check: PASS (intent 92, adjustment)
  note:  1 file(s), 21 line(s) changed outside intents/.
```

## Findings
- **LOW** `README.md:31`: "Open http://localhost:5173" reads as fixed, but
  the dev server falls back like the preview does (`server.port: 5173`, no
  `strictPort`), so a reader with 5173 already taken gets 5174. The old text
  ("open the printed `localhost` URL") had no such gap, and the preview
  paragraph three lines below does cover it. The intent asked for 5173 to be
  stated, and it is, so this is not rework. Worth a look: add "(or the
  address `npm run dev` prints, if 5173 is taken)".

## Not checked
- A real fresh clone: `npm install` from nothing on Node 22, then build and
  preview in an empty checkout. The worktree's `node_modules` came from
  spawn's `npm ci`. No other Node major was tried; the README claims only
  "tested with Node 22".
- That a game starts in the browser at 5173 or 4174, and that a save from
  preview lands in `saves/`. No browser was opened and no real `saves/`
  folder was touched. `saveApiPlugin.ts:89` and the README's save section
  back the claim.
- `npm run dev`'s printed address was not observed; 5173 comes from the
  config, and the fallback from Vite's source.

## Live check
not needed: README-only change. No rule-1 path, no `.claude/settings.json`,
and the one runtime claim (the preview port and its fallback) was reproduced.

## Verified myself vs. taken on trust
Reviewer (`heraklios-reviewer`, worktree, HEAD 7c32413):
- `git diff main...HEAD --stat`: README.md +19/-2, metadata.yml +2/-2.
- `npm run verify` → exit 0; `Test Files 123 passed (123)`; `Tests 1968
  passed | 2 skipped (1970)`; lint `✖ 17 problems (0 errors, 17 warnings)`.
- `npm run check:intent` → PASS.
- `npx vite preview` under `timeout 25`: "Port 4173 is in use, trying another
  one..." then `http://localhost:4174/`; nothing left listening after. The
  process on 4173 (not the review's) was left alone.
- Read Vite 8.3.4's preview port default, strictPort inheritance and fallback
  loop; `src/main.ts:19`; `server/saveApiPlugin.ts:86-89`; `.gitignore`.
- `npm run sdlc:scan -- --sample-due auto --exclude 92` → sampled: yes.
- `git status --short` clean.

Coordinator, re-run (worktree, HEAD 0263e05; the only commit after 7c32413 touches metadata.yml):
- **Coordinator, re-run:** `npm run verify` → exit 0; `Test Files 123 passed (123)`; `Tests 1968 passed | 2 skipped (1970)`; lint `✖ 17 problems (0 errors, 17 warnings)`. Matches.
- **Coordinator, re-run:** `npm run check:intent` → `type-check: PASS (intent 92, adjustment)`, `1 file(s), 21 line(s) changed outside intents/`. Matches.
- No mutant listed or claimed, so none re-run. e2e not called for by the paths.

Taken on trust: the implementer's first `verify` (3 timeouts while the
machine slept, passing on rerun); superseded by the two green runs above.
