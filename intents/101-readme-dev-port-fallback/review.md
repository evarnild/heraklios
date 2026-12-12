<!-- generated-by: heraklios/review@0.2.0 -->
# §101 review — The README's dev-server address allows for a taken port

verdict: attest
tier: automated
reviewed-commit: bf23c5cc32cb7ebabedef3e99a447354c96fa9b5
round: 1
sampled: no
run: auto
live-check: not-needed

Tier: Automated, set by input 1 (paths): `README.md` wording that changes no
documented rule, plus `intents/**`. `review_tier` is empty and there are no
findings to raise it.

Verdict: attest. No findings.

Sampling: `npm run sdlc:scan -- --sample-due auto --exclude 101` → "nth
attested auto change = 25, every 3, sampled: no".

## Passes
| # | Pass | Result |
| --- | --- | --- |
| 1 | Intent and plan match | pass. `git diff main...HEAD`: `README.md` +3/-1 at lines 31-33, inside the "Running it" sentence about `http://localhost:5173`, plus this intent's `metadata.yml`. The outcome is met: 5173 is still named, and if it is taken you open the address `npm run dev` prints. Blast radius is within the intent's "1 file, 1-3 lines". No config change |
| 2 | Type check | pass (below) |
| 3 | Rulebook fidelity | not run: no rule behaviour |
| 4 | Tests prove the rule | not run: prose only, no behavioural line to mutate |
| 5 | Boundary and conventions | not run: no code, `GameState` or save change |
| 6 | Numbers in prose | pass. `vite.config.ts:8-9` sets `server: { port: 5173 }`, no `strictPort` (default false, `node_modules/vite/dist/node/chunks/node.js:25190`); the fallback loop is `httpServerStart` at node.js:14697-14714 ("Port N is in use, trying another one...", then `port++`). A live probe holding localhost:5173 got "Local: http://localhost:5174/". Preview uses the same `strictPort` (node.js:35627), so both paragraphs now match |
| 7 | Documentation | pass. Same style as the preview paragraph (README.md:44-46) |
| 8 | Guardrails and hygiene | pass. Lint at 0 errors, 17 warnings, cap 17; no dependency |
| 9 | Repository footguns | not run: no drift, AI or map code |
| 10 | Architecture | not run: no code |

## Type check
```
type-check: PASS (intent 101, adjustment)
  note:  1 file(s), 4 line(s) changed outside intents/.
```

## Findings
None. Nits, no action needed: `README.md:33` is left unreflowed to keep the
diff small.

## Not checked
- Vite versions other than 8.3.4: the wording rests on this version's
  `httpServerStart`.
- The fallback on Linux or macOS: probed on Windows 11 only.
- 5173 held on a wildcard address (0.0.0.0 or ::): the probe held
  localhost; by the code `isPortAvailable` (node.js:14649) skips that too,
  but it wasn't run.
- The README rendered in a Markdown viewer: source read only.

## Live check
Not needed: the diff touches only `README.md` and `intents/**` (no rule 1 or
2 path), and the one runtime behaviour involved, the port fallback, was run
by the reviewer (below), so no Not-checked item needs a live run.

## Verified myself vs. taken on trust
Reviewer (`heraklios-reviewer`, worktree, HEAD bf23c5c):
- `npm run verify` → exit 0; lint `17 problems (0 errors, 17 warnings)`;
  `Test Files 123 passed (123)`, `Tests 1968 passed | 2 skipped (1970)`.
- `npm run check:intent` → PASS (above).
- Vite's port code and defaults read; `vite.config.ts` and `package.json`
  scripts read.
- Live probe: a node listener held localhost:5173 and the worktree's `vite`
  ran with `HERAKLIOS_SAVES_DIR` on an empty scratchpad folder. It printed
  "Port 5173 is in use, trying another one..." then
  "Local: http://localhost:5174/". Both processes were stopped by PID.
  `git status --short` was clean at the end.

Coordinator, re-run (worktree, HEAD bf23c5c):
- **Coordinator, re-run:** `npm run verify` → exit 1, `Test Files 1 failed | 122 passed (123)`, `Tests 1 failed | 1967 passed | 2 skipped (1970)`. The one failure: `src/engine/fuzzHarness.test.ts` > "plays 100 seeded games headlessly…", "Test timed out in 60000ms" (62437 ms), while two other agents ran heavy jobs on the machine. Build and lint passed.
- **Coordinator, re-run:** `npx vitest run src/engine/fuzzHarness.test.ts` alone → `Test Files 1 passed (1)`, `Tests 27 passed (27)`. A README-only diff cannot reach this test, so the timeout is machine load, not a mismatch with the reviewer's green run.
- **Coordinator, re-run:** `npm run check:intent` → `type-check: PASS (intent 101, adjustment)`, `1 file(s), 4 line(s) changed outside intents/`. Matches.
- No mutant listed or claimed; none re-run.

Taken on trust: §92's review text as quoted in the intent (the reviewer
re-read it at `intents/92-readme-start-instructions/review.md:44-50`).
