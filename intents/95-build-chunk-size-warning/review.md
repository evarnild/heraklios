<!-- generated-by: heraklios/review@0.2.0 -->
# §95 review — The production build stops warning about a chunk over 500 kB

verdict: attest
tier: attested
reviewed-commit: 4d9ab3cc35778a65657060b3cb44cc971f21d68d
round: 1
sampled: yes
run: auto
live-check: owed

Tier: Attested, set by input 1 (paths): `vite.config.ts` is build config.
`review_tier` is empty, the type is adjustment, and no finding is CRITICAL or
HIGH.

Verdict: attest. No finding needs rework or a decision.

Sampling: `npm run sdlc:scan -- --sample-due auto --exclude 95` →
"nth attested auto change = 24, every 3, sampled: yes". A post-merge full read
of the diff is due (6 lines).

## Passes
| # | Pass | Result |
| --- | --- | --- |
| 1 | Intent and plan match | pass. `git diff main...HEAD`: `vite.config.ts:16-21` (a 5-line comment plus `chunkSizeWarningLimit: 1600`) and this intent's `metadata.yml`. Option 1, as recommended. Config only, no dependency, `rollupOptions` untouched. All three outcomes met |
| 2 | Type check | pass (below) |
| 3 | Rulebook fidelity | not run: config only |
| 4 | Tests prove the rule | not run as mutants (a config value). A behavioural probe instead: Vite `build()` with only `chunkSizeWarningLimit` overridden prints "Some chunks are larger than 500 kB" at 500 and "… larger than 1400 kB" at 1400, and nothing at 1600. So the value is what silences it, and it still fires past the limit |
| 5 | Boundary and conventions | pass: no source, `GameState` or save change |
| 6 | Numbers in prose | pass. `phaser.min.js` 1,196,122 bytes (Phaser 3.90.0); `main-*.js` 1,423.47 kB, gzip 385.72 kB; Vite 8.3.4; headroom about 176 kB (12%) |
| 7 | Documentation | pass: README, CLAUDE.md and `docs/runbook.md` don't describe build output, so no line was needed |
| 8 | Guardrails and hygiene | pass: lint 17 warnings, cap 17; no dependency |
| 9 | Repository footguns | pass: none apply |
| 10 | Architecture | pass: no layer or module change; judged on the diff (no plan) |

## Type check
```
type-check: PASS (intent 95, adjustment)
  note:  1 file(s), 6 line(s) changed outside intents/.
```

## Findings
- **LOW** `vite.config.ts:19-20`: "Raise this again only if the main chunk
  grows past 1600 kB" is a little circular, since the warning itself is
  what tells you it grew. It's accurate. Worth a look; no action needed.

## Not checked
- The production build in a browser: `dist/` was not served, so the game and
  the map editor were not seen loading from the built bundle (rule 3).
- `npm run e2e` not run. It can't stand in: `playwright.config.ts:41` starts
  the dev server (`npx vite --port 5232`), which never bundles or reads
  `build.*`, and no scenario covers the production build.
- The warning on current `main` was not re-observed; the probe at 500 kB
  stands in.
- §94's rebase onto this (`vite.config.ts` line 2 there, the `build` block
  here) was not tried.

## Live check
- owed: rule 1 (`vite.config.ts` is touched) and rule 3 (the Not-checked item
  on the production build in a browser). The smoke suite can't stand in
  (above).
- steps, in `C:\Users\eric\src\heraklios-wt\95-build-chunk-size-warning`:
  1. `npm run build`.
  2. `npm run preview -- --port 4195 --strictPort` (any free port).
  3. Open `http://localhost:4195/`, start a game (a Menu test-mode shortcut
     or a normal 2-player game), make one move.
  4. Open `http://localhost:4195/map-editor.html`.
  5. Stop the preview with Ctrl+C.
- you should see: (1) the chunk lines with `main-*.js` at about 1,423 kB and
  no "(!) Some chunks are larger than 500 kB" block (the `configLoader:
  'native'` warnings are §94's and still expected); (3) the game loads and
  plays as before; (4) the map editor draws the board; no console errors.

## Verified myself vs. taken on trust
Reviewer (`heraklios-reviewer`, worktree, HEAD 4d9ab3c):
- `npm run verify` → exit 0; build with no "larger than" line; lint
  `✖ 17 problems (0 errors, 17 warnings)`; `Test Files 123 passed (123)`,
  `Tests 1968 passed | 2 skipped (1970)`.
- `npm run check:intent` → PASS.
- Phaser size and version, Vite version, from `node_modules`.
- The limit probe at 500, 1400 and 1600 (a throwaway `_probe.mjs`, deleted;
  output to the scratchpad).
- README / CLAUDE.md / runbook grep; `playwright.config.ts` uses the dev
  server; the sample-due scan. `git status --short` clean; no server
  started.

Coordinator, re-run (worktree, HEAD 4d9ab3c):
- **Coordinator, re-run:** `npm run verify` → exit 0; `Test Files 123 passed (123)`; `Tests 1968 passed | 2 skipped (1970)`; lint `✖ 17 problems (0 errors, 17 warnings)`; no "larger than" line in the build output. Matches.
- **Coordinator, re-run:** `npm run check:intent` → `type-check: PASS (intent 95, adjustment)`, `1 file(s), 6 line(s) changed outside intents/`. Matches.
- No mutant listed or claimed; none re-run.

Taken on trust: that the preview server and browser behave the same with the
larger limit (the live check's job).
