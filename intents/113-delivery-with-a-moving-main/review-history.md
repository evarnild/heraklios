<!-- generated-by: heraklios/review@0.4.0 -->
# Round 1 (history) — Delivery copes with main moving on the other computer, and the shared counts stay right

**What changed.** Delivery syncs `main` with `origin/main` before merging (fast-forward, carry, or stop), re-checks the shared counts, and on a lost push race merges `origin/main` and re-checks before pushing again; `sessions` and the orchestrator show when `origin/main` moved.

**Verdict.** rework — a re-run could push a red `main` (F1, decided a), five surviving mutants (F2), and the §112 overlap (F3, decided a, resolved by the merge of `main` at 0b5dcec).

**You.** Nothing now: F1 and F3 were answered ("113 F1 a F3 a"). The implementer reworks F1, F2 and F4-F10, then round 2 runs.

- verdict: rework
- tier: reviewed
- reviewed-commit: f0059d4
- round: 1
- sampled: no
- run: auto
- live-check: owed
- diff-read: not-needed

## Findings

**F1 · HIGH** `scripts/deliver.mjs:338-348`, `scripts/main-sync.mjs:294-308` — after B11's merge of `origin/main`, a red re-check stops at `verify` with `main` bookkept but unpushed; a re-run sees `bookkept`, skips verify and pushes the red `main` to origin. Reproduced by the reviewer in a two-clone sandbox (run 2 printed `done push pushed origin/main f099ca6..3cfe11b`). Breaks B7 and B11. Found independently by the second reading.
Needs decision: (answered **a**, eric@new-lenovo "113 F1 a F3 a") a resumed push re-runs the full re-check — verify, the budget, `sharedCountEdits`, `LOCK_CHANGED` on red — before every push; with a two-clone test (a race, a red second verify, a re-run still red, origin unchanged).

**F2 · MEDIUM** `scripts/main-sync.mjs` — five mutants survive:
- M7 `:327` `tries >= PUSH_TRIES` → `>` (the "three lost races" test matches only the constant's text);
- M16 `:132` the carry's `lockChanged` check removed;
- M17 `:194` `every` → `some` (no conflict mixes `package.json` with another path);
- M18 `:303` the `LOCK_CHANGED` line on a red verify after B11 removed;
- M24 `:307` the `shared counts re-checked` commit skipped.

Needs rework: the tests the plan's Tests table, AC2b, AC5 and G1 already define — count exactly two `Merge origin/main into main (§…` commits (M7); a diverged-and-lock-changed carry stopping at `start` with `LOCK_CHANGED` (M16); a conflict on both the cap and `docs/x.md` aborting (M17); a race whose pushed commit changes `package-lock.json`, red re-verify, the line expected (M18); a race where the other computer's delivery flips `sampled:` or the warning count, asserting the re-check commit and its files (M24).

**F3 · MEDIUM** `scripts/sessions.mjs` and the shared helpers — §112 contradicts §113: sessions' default fetch, and two homes for `Stop`/`gitOk`/`errText`/`fetchOrigin`.
Needs decision: (answered **a**) §112 wins — sessions fetches by default, `--no-fetch` skips; §112's helper homes. Done in the merge of `main` (0b5dcec): `--fetch` and `fetchForSessions` removed, one definition each; `fetchOrigin` gained an additive `detail` field (git's message) for B1's stop text.

**F4 · LOW** `scripts/deliver-lib.mjs:326` — `lines <= 500` hard-codes what `size-budget-lib.mjs` exports as `LIMIT`.
Needs rework: import `LIMIT`.

**F5 · LOW** `plan.md` Progress — "`main-sync-lib.test.mjs` (29)" (the file has 32 cases) and "`deliver-lib.test.mjs` (+13)" (the diff adds 11).
Needs rework: correct both, or say at which commit they were taken.

**F6 · LOW** `REVIEW-POLICY.md` §113 block and `.claude/skills/deliver/SKILL.md` (second reading) — the `package-lock.json` stop is described only for the fast-forward; B3's carry and B11's verify stop lack it; the deliver skill does not cover the B11 lock line or a conflict while merging `origin/main`.
Needs rework: one clause in each of the two `REVIEW-POLICY.md` bullets and the deliver skill, per spec B2 as amended by G1 (a).

**F7 · LOW** `.claude/skills/sessions/SKILL.md:34-44` (second reading) — "rows with no committed review" misses B14's "whose verdict is attest or escalate"; a rework-reviewed row fits neither line.
Needs rework: "rows with no committed attest or escalate review". Also `.claude/skills/grid/SKILL.md:70-73`: say "if `origin/main` has commits `main` lacks" (B17's "not behind" covers a diverged `main`).

**F8 · LOW** `scripts/main-sync.mjs:73,116` — `git rebase origin/main` and `merge --ff-only` run without `--no-autostash` (and the rebase without `--no-update-refs`); a user config could stash another session's files or move other refs.
Worth a look: pass the flags explicitly.

**F9 · LOW** `scripts/deliver-sync.test.mjs:110` — `beforeAll` uses vitest's default 10 s hook timeout; it timed out once under memory pressure.
Worth a look: `beforeAll(…, 60_000)`.

**F10 · LOW** `scripts/deliver.test.mjs` — no cwd guard, while `deliver.mjs` now fetches and fast-forwards `main` where it runs; and `scripts/main-sync.mjs:269`, a `review.md` with no `sampled:` line makes `setSampled` throw.
Worth a look: reuse the `inside()` guard; treat a missing `sampled:` line as nothing to change.

Not a finding: `OVERVIEW.md:3` lacks B17's header line ("edited on an up-to-date `main` only (§113 B17)"); the owner adds it on `main`.

## The change

- `scripts/main-sync-lib.mjs` (pure) and `scripts/main-sync.mjs` (io): classify `main` against `origin/main`, fast-forward, carry unpushed local commits by rebase (aborted on conflict), stop on a local merge commit or a changed `package-lock.json` (G1 a); resolve the shared counts (lint cap, size baseline) by max/min; the push with up to three tries, merging `origin/main` `--no-ff` and re-checking between.
- `scripts/deliver.mjs`, `deliver-lib.mjs` — `checkStart` syncs `main`; the ratchet edits (`warningCount`, `ratchetEdits`, `setSampled`) recount on the merged `main`; `afterMerge` pushes through `pushWithRetry`.
- `scripts/sessions.mjs`, `session-lib.mjs`, `tools/orchestrator/` — the `origin/main moved:` line and the split "behind main" lines (B14, B15).
- `scripts/sdlc-scan.mjs`, `intent-check*.mjs` — counts against `origin/main` as last fetched.
- Docs: `REVIEW-POLICY.md` (Sampling, the §113 block), the deliver, grid, review and sessions skills, `README.md`.
- Tests: `main-sync-lib.test.mjs`, `deliver-sync.test.mjs` (two-clone sandboxes), `deliver-lib.test.mjs`, `session-lib.test.mjs`.

## Read before approving

1. `REVIEW-POLICY.md:70-78` (Sampling) and `:257-300` (the §113 block). Second reading: agrees, with one gap (F6).
2. `.claude/skills/deliver/SKILL.md:62-73`. Second reading: agrees; two gaps (F6).
3. `.claude/skills/grid/SKILL.md:70-73`. Second reading: agrees; a nit (F7).
4. `.claude/skills/review/SKILL.md:132-135`. Second reading: agrees.
5. `.claude/skills/sessions/SKILL.md:34-44`. Second reading: agrees in substance; one imprecision (F7).
6. `scripts/deliver.mjs:330-350` with `scripts/main-sync.mjs:280-330`. Second reading: objection — a re-run pushes a `main` whose re-check failed (F1).

## Live check

owed by rule 3 (AC11's orchestrator line is runtime-only glue). Steps, in a disposable pair of clones from the main checkout, each with `git remote set-url --push origin DISABLED`, a local bare `origin.git`, `heraklios.computer` set and a `maintainers.yml` entry; never the real `saves/`, never a Claude session:
1. [agent] In clone B, deliver a test intent with an escalate review (`HERAKLIOS_SHIP_VERIFY='node -e "process.exit(0)"' node scripts/deliver.mjs <id>`), pushing to the bare origin. In clone A, `node scripts/sessions.mjs`: first line `origin/main moved: +N (§<id> delivered by <handle>@<computer>), fetched … ago — …`. Then `node scripts/sessions.mjs --no-fetch`: `git rev-parse origin/main` unchanged. (Rewritten after F3 a: sessions fetches by default.)
2. [agent, owner judges] In clone A, `npm run orchestrator -- --port 5399`: the same line above the Worktrees table, gone after `git merge --ff-only origin/main` and a refresh; screenshots of both. Press no gate, Auto, Implementer or Review button.
3. [owner only] On the next real delivery, `npm run deliver` pushes without a prompt (`GIT_TERMINAL_PROMPT=0`) and the report shows the sync and ratchet lines.

## Not checked

- Mutants M21 (sdlc-scan ignores `origin/main`) and M23 (check-intent drops the shared errors): not run, memory pressure.
- The orchestrator page's `origin-moved` line (the live check).
- A real push to GitHub with this machine's credential helper; the 15 s fetch cap against the real origin.
- The eslint summary format in real `npm run verify` output (matched the parser once).

## Earlier rounds

None.

---
Evidence: what the verdict rests on.

## Passes

| # | Pass | Result |
| --- | --- | --- |
| 1 | Intent and plan match | findings: F1 (B7, B11), F3 (§112) |
| 2 | Type check | pass |
| 3 | Rulebook fidelity | not applicable (tooling) |
| 4 | Tests prove the rule | finding: F2; 22 mutants run, 17 killed, 5 survived |
| 5 | Boundary and conventions | finding: F4 |
| 6 | Numbers in prose | finding: F5 |
| 7 | Documentation | findings: F6, F7 |
| 8 | Guardrails and hygiene | pass (lint 17, cap 17); F9, F10 |
| 9 | Footguns | finding: F8 |
| 10 | Architecture | pass (pure lib, io split) |

## Type check

```
type-check: PASS (intent 113, feature)
```

## Mutants

| Mutant | Result |
| --- | --- |
| M7 `main-sync.mjs:327` `>=` → `>` | survived (F2) |
| M16 `main-sync.mjs:132` carry lock check removed | survived (F2) |
| M17 `main-sync.mjs:194` `every` → `some` | survived (F2) |
| M18 `main-sync.mjs:303` LOCK_CHANGED on red verify removed | survived (F2) |
| M24 `main-sync.mjs:307` re-check commit skipped | survived (F2) |
| M1-M6, M11 `main-sync-lib.mjs` | killed (classifyMain, deliverSyncPlan, resolveSharedCounts, pushOutcome; deliver-sync cases) |
| M8-M10 `deliver-lib.mjs` | killed (warningCount, ratchetEdits; deliver-sync AC5, "never raises the cap…") |
| M12-M15, M20, M22 `main-sync.mjs` | killed (deliver-sync AC8, AC6, AC9, "G1 (a)…", "aborts a carry that conflicts", "counts a branch behind against origin/main…") |
| M19 `sessions.mjs` always fetch | killed on a second run ("fetches only with --fetch"; that test is now §112's rule after F3 a) |

## Verified myself vs. taken on trust

- **Reviewer:** HEAD f0059d4; read the intent, spec, plan and the whole `git diff main...HEAD`; `npm run verify` exit 0, 152 files, 2397 passed, 2 skipped, lint 17; `check:intent` PASS; 22 mutants on the full suite, restored by copy; F1 reproduced in a two-clone sandbox; `--sample-due auto --exclude 113` nth = 52, sampled: no.
- **Second reading:** the six hunks above at f0059d4, given only the spec and plan; found F1 independently, and F6, F7.
- **Coordinator, re-run:** not done for round 1 before the owner's decisions; the branch then took `main` (merge 0b5dcec), which rewrote the code the survivors sit in. After the merge: `npm run verify` exit 0, 165 files, 2531 passed, 2 skipped, lint 17; `npm run check:intent` PASS (82 files, 5369 lines). The five survivors and F1's new test are re-run in round 2's re-check, against the reworked code.
- **Taken on trust:** M21 and M23 (not run).
