<!-- generated-by: heraklios/review@0.2.0 -->
# §104 review — The owner approves from a review report and an agent-run live check, and rarely reads the diff

verdict: rework
tier: reviewed
reviewed-commit: 6eed9a9ba1a4e568720e9300189644f6b2ed7576
round: 2
sampled: no
run: auto
live-check: owed

This round was reviewed under `main`'s `REVIEW-POLICY.md` and `main`'s `/review` skill (0.2.0), because this branch rewrites both. The new rules apply from the next intent on.

- **Tier: Reviewed**, from the path table: `REVIEW-POLICY.md`, `.claude/skills/**`, `.claude/agents/**` and `.codex/agents/**`.
- **`sampled: no`**: `main`'s `/review` sets it only on `attest`.
- **Verdict: `rework`.** All six round-1 MEDIUMs are resolved, and MEDIUM 5 and 6 follow the owner's decisions ("1: like attest, 2: separate reason").
  - The rework left one surviving mutant on a line it changed: R1 at `orchestrator-lib.mjs:108`, a LOW "Needs rework:" with a one-test fix.
  - There are no decisions, so the run does not stop for the owner. This is round 2 of 3.

The passes were run by the `heraklios-reviewer` agent. The coordinator re-ran verify, `check:intent` and mutant R1 (marked **Coordinator, re-run** below).

## Passes
| # | Pass | Result |
| --- | --- | --- |
| 1 | Intent and plan match | pass, with two deliberate divergences from plan subtask 6 and B17 (the owner's decisions, recorded in Progress) |
| 2 | Type check | pass (build green; `check:intent` passes its type check, and its only error is the owed live check) |
| 3 | Rulebook fidelity | not run: a process change with no rule behaviour |
| 4 | Tests prove the rule | findings (1 surviving mutant, R1) |
| 5 | Boundary and conventions | pass: no game code, no `GameState` change |
| 6 | Numbers in prose | pass: Progress's counts re-measured |
| 7 | Documentation | findings (1 LOW: the live-checker agent's brief wording) |
| 8 | Guardrails and hygiene | pass: lint 0 errors and 17 warnings, cap unchanged, no new dependency |
| 9 | Footguns | pass (not applicable) |
| 10 | Architecture | pass: tooling stays in `scripts/` and `tools/` |

## Type check
```
> heraklios@0.1.0 check:intent
> node scripts/check-intent.mjs

type-check: FAIL (intent 104, feature)
  error: A live check is owed and not recorded. Do the steps in intents/104-report-first-review-agent-live-check/review.md → ## Live check, then set live_checked: <date> in intents/104-report-first-review-agent-live-check/metadata.yml.
  note:  19 file(s), 908 line(s) changed outside intents/.
```
- exit 1.
- The only error is the owed live check. That is the owner's to clear (plan subtask 8 and AC11, then `live_checked:`), not a rework finding.

## Findings

### LOW

- **`tools/orchestrator/orchestrator-lib.mjs:108`: mutant R1 survives.**
  - The mutant changes `if (verdict === 'escalate' && /^needed\b/.test(...))` to `if (/^needed\b/.test(...))`, and the full suite still passes.
  - With that mutant, an `attest` whose header says `diff-read: needed — …` would show "Read the diff (the report asks for it)" instead of the live-check or ship step.
  - The owner's decision 1 scopes that step to an `escalate` with `diff-read: needed` only, and no test pins the `escalate` half.
  - **Needs rework:** add a `nextStep` case in `tools/orchestrator/orchestrator-lib.test.mjs`: `{ verdict: 'attest', 'diff-read': 'needed — x', 'live-check': 'owed' }` gives `{ step: 'Approve the live-check result, then record it', owner: 'owner', gate: 'live_checked' }`. It is expected to kill R1.
- **`.claude/agents/heraklios-live-checker.md:12-13` and `.codex/agents/heraklios-live-checker.toml:11-12`: the old brief wording is still there.**
  - Both still say "or for a fix or refactor `intent.md`'s outcome".
  - Round 1's worth-a-look (c) was fixed in `/live-check` (`SKILL.md:44-45`) and in the policy (`REVIEW-POLICY.md:141`), but not here.
  - The skill sends the actual brief, so this is a description mismatch, not a behaviour gap.
  - Worth a look: "or otherwise `intent.md`'s outcome" in both files.
- **`tools/orchestrator/orchestrator-lib.mjs:108-110`: no `Record live_checked` button on an `escalate` with `diff-read: needed`.**
  - The step "Read the diff (the report asks for it)" carries no `gate`, so when that review also says `live-check: owed`, the page never offers the `live_checked` button. The owner records it by hand, or an agent does on their words.
  - The same gap existed in round 1's "Decide the escalated findings" step, and `diff-read: needed` is meant to be rare.
  - The owner's decision 1 covered only the not-needed case. Worth a look: whether this step should also carry `gate: 'live_checked'` when one is owed. That would be a decision, not a rework, and it does not block this verdict.

## Not checked
- **AC11 is pending.** Plan subtask 8 (the real `/live-check` run on §100 and the `docs/runbook.md` §7 section) is the coordinator's, after the review rounds. Nothing about the live checker or `/live-check` has run yet.
- **Whether agents follow the prompts.** Pass 1 read each skill and agent against B1 to B24. That an agent keeps the reading restrictions (now also on the second reading), records evidence per step and stops only its own processes shows only in AC11's run.
- **The B5 second reading** is now launched by the coordinator (`/auto` 5.4, `/review` step 4). It has never run, and its effect on round time is unmeasured.
- **The Codex live-checker twin under `sandbox_mode = "workspace-write"`.** That sandbox allows writes inside the worktree, which is the reverse of the brief's "write only inside the evidence folder". Not run.
- **Publishing** through `claude-artifacts`' `publish_files` (private by default) is untested.
- **The orchestrator page's display** of the new step texts (`public/app.js` is untested glue).
- **`/live-check`'s preconditions vs. AC11's trial.** The preconditions (the worktree is listed in `npm run sessions`; the commit is the reviewed commit or tidy-ups after it) do not fit a throwaway worktree at §100's merge commit. The trial must record how it bent them.
- **The fixed Playwright import, in the agent's own run.** The implementer probed `createRequire('<wt>/package.json')('playwright')` from a scratch folder (recorded in Progress); this round did not re-run that probe.

## Live check
- **owed:** rule 3. The Not-checked item "AC11: a real `/live-check` run and its published page" is runtime behaviour only a live run can show.
- **steps** (the coordinator does steps 1 to 5, per plan subtask 8; step 6 is the owner's):
  1. **Prepare.**
     - Create a throwaway worktree of §100 at its merge commit: `git worktree add --detach C:/Users/eric/src/heraklios-wt/live-trial-100 8187021`, then `npm ci` in it.
     - Never junction its `node_modules`, and never recursive-delete it later (`docs/runbook.md` §4).
     - Use port 5200 if it is free, never 5232 (e2e) or 5299 (orchestrator).
  2. **Brief.**
     - §100's `## Live check` (10 steps) predates the tags. Tag them for the brief by the policy's rule: for example, steps 2 and 4 to 8 `agent`; steps 1, 3, 9 and 10 `agent, owner judges`.
     - Add §100's spec ACs, the worktree path, port 5200, commit `8187021` and the evidence folder `../heraklios-wt/live-checks/100-r<n>/`, relative to the main checkout.
     - Read `/live-check` from the §104 worktree, not from `main`.
  3. **Run.**
     - Launch `heraklios-live-checker` with that brief, alone: no e2e or mutation run anywhere at the same time.
     - Its scratch script, in the evidence folder, loads Playwright by the trial worktree's absolute path: `createRequire('C:/Users/eric/src/heraklios-wt/live-trial-100/package.json')('playwright')`. A bare `import 'playwright'` fails there.
  4. **Re-check.**
     - Re-run one `pass` step and one `fail` step yourself (two `pass` steps if none failed), using the agent's script with `HERAKLIOS_SAVES_DIR` set to a temporary folder under the evidence folder.
     - A disagreement stops with `auto_stopped: live check mismatch`, names the step, and publishes nothing. Resuming re-runs `/live-check` for the same round.
  5. **Publish and write.**
     - Publish the private page.
     - Write the `result:` line, the per-step lines and the page link into §104's `## Live check`.
     - Write `docs/runbook.md` "7. What the live checker can and cannot do", including how the trial bent the preconditions.
     - Commit both on the §104 branch. The next review round reads the runbook section.
  6. **Owner.** Read the page, approve or report a defect, and judge at least one `agent, owner judges` step from its evidence (step 3's camera recording, or step 10's French names not clipped).
- **you should see:**
  - a private page with 10 step blocks, each with its tag, what was done, what was seen, a result, at least one screenshot per `agent` step and a recording for step 3;
  - `result.md` with the same table in the evidence folder;
  - `git status --short` clean in both worktrees;
  - no file written under any `saves/`;
  - nothing left listening on port 5200;
  - no push: the §104 branch is on no remote.

## Verified myself vs. taken on trust

**Coordinator, re-run:**
- **`npm run verify`** in the worktree at `6eed9a9`: lint 0 errors and 17 warnings; vitest 128 files, 2028 passed and 2 skipped. Matches.
- **`npm run check:intent`:** `type-check: FAIL`, whose only error is the owed live check. Matches.
- **Mutant R1** (`tools/orchestrator/orchestrator-lib.mjs:108`, drop `verdict === 'escalate' && `), full `npx vitest run`: 2028 passed. **Survived**, as reported.
- **Harness:** backup by copy, `git diff --stat` showing one file, restore by copy. `git status --short` was empty afterwards.

**Reviewer agent, ran itself:**
- **Branch and state.**
  - `git rev-parse HEAD` = `6eed9a9`, on the branch in the worktree; nothing was checked out.
  - `git ls-remote --heads origin feat/104-…` is empty: not pushed.
- **`npm run verify`** (exit 0) and **`npm run check:intent`** (exit 1, owed live check only).
- **Progress's numbers.** The `it(` counts against `main` are intent-check-lib 58 → 63, scan-lib 28 → 34 and orchestrator-lib 51 → 55, as the rework entry says.
- **Rework diff `git diff e45530c..HEAD`** read in full (17 files), each round-1 finding checked against its resolution (see Round 1 below).
- **Full diff `git diff main...HEAD`** re-read (24 files). Nothing new beyond the LOWs above.
- **Old-wording grep** over `REVIEW-POLICY.md`, `intents/README.md`, `intents/_templates/`, `CLAUDE.md`, `sdlc.md`, `README.md`, `AGENTS.md`, `.claude/`, `.codex/`, `tools/orchestrator/` and `docs/*.md`.
  - `re-check mismatch` survives only where it means the review re-check.
  - "for a fix or refactor" survives in the live-checker agent and its twin (the LOW above).
  - Nothing else.
- **Mutation pass** (full suite each time; backup and restore by copy; `git status --short` empty after every batch):
  - **I10** (`scripts/intent-check-lib.mjs:298`, `if (sample !== undefined && ` → `if (sample && `): killed by "accepts sample-result: clean and found — <what>, and fails other values".
  - **R1** (`orchestrator-lib.mjs:108`, drop `verdict === 'escalate' && `): **survived**.
  - **R2** (`:108`, drop the `/^needed\b/` test): killed by the "escalate without diff-read: needed …" and "escalate with a live check owed and already recorded: ship" tests.
  - **R3** (`:108`, `/^needed\b/` → `/needed\b/`): killed by "escalate without diff-read: needed is treated like attest …".
  - **R4** (`:109`, step text → "Decide the escalated findings"): killed by "escalate with diff-read: needed: the owner reads the diff first, even with a live check owed".
  - **R5** (`:108`, drop `?? ''`): equivalent. `RegExp.test(undefined)` tests the string "undefined", which never matches `^needed`. Not a gap.
  - **R6** (`:109`, add `gate: 'live_checked'` to the needed step): killed by the same "reads the diff first" test.
  - **A1 to A3** (`autoLaunch` and `live check mismatch`: a wider `startsWith`, the reason added to `NEEDS_ANSWER`, the reason added to `BY_HAND`): each killed by "a live check mismatch stop (§104 B17): allowed, and the run redoes the step that stopped".

**Taken on trust:**
- The 2 skipped tests are pre-existing skips.
- The implementer's Playwright probe (Progress, MEDIUM 3).
- That `publish_files` exists and publishes privately by default.
- The Codex sandbox behaviour described under Not checked.

# Round 1 (history)

- verdict: rework
- tier: reviewed
- reviewed-commit: e45530cc4232225405f14b42116c086e3ece6e5f
- round: 1
- sampled: no
- run: auto
- live-check: owed

Reviewed under `main`'s `REVIEW-POLICY.md` and `/review` 0.2.0. The passes were run by `heraklios-reviewer`; the coordinator re-ran verify, `check:intent`, the two surviving mutants and the Playwright import probe.

- **Verify:** 2025 passed, 2 skipped.
- **check:intent:** type-check PASS, 19 files and 844 lines.
- **Mutants:** 29 in all. 27 were killed; I10 and X1 survived.

## Findings and their resolution (checked in round 2)

### MEDIUM
1. **`.claude/skills/auto/SKILL.md:179`, `:198`: nobody launches the B5 second reading in `/auto`.** Needs rework.
   - **Resolved.** `/auto` 5.4 now has the coordinator launch a fresh `heraklios-reviewer` with only the hunks, the spec and the plan, and record the answers before it commits. 5.5 says "you ran the second reading at 5.4".
   - `/review` step 4 says the coordinator launches it, in a manual `/review` too.
2. **`heraklios-reviewer.md:151` and its `.toml` twin: the second reading has no reading restriction.** Needs rework.
   - **Resolved.** Both now say: "In a second reading, do not read `review.md` (any round), the rest of the diff or `git log -p`; judge only the hunks you were given, against the spec and the plan."
3. **The live checker's Playwright script cannot import Playwright.** Needs rework.
   - **Resolved.** Both live-checker files explain why a bare import fails and load `playwright` through `createRequire('<worktree>/package.json')` or `import(pathToFileURL('<worktree>/node_modules/playwright/index.mjs').href)`.
   - The implementer's probe is recorded in Progress.
4. **`intents/_templates/metadata.yml:14`: old `live_checked` meaning.** Needs rework.
   - **Resolved.** It now reads "the day you approved the live-check result (review.md -> ## Live check links its page)".
5. **`orchestrator-lib.mjs:106-110`: no `live_checked` button on an escalate.** Needs decision.
   - **Owner: "like attest". Resolved.** An `escalate` whose `diff-read:` is not `needed` falls through to the live-check gate or the ship step. Only `diff-read: needed` gives "Read the diff (the report asks for it)".
   - Four tests cover it; R2, R3, R4 and R6 are killed, and R1 survives (round 2 LOW).
   - It deliberately differs from plan subtask 6's text; the plan above Progress is untouched.
6. **A live-check mismatch resumed as a review re-check.** Needs decision.
   - **Owner: "separate reason". Resolved.**
   - `/live-check` stops with `live check mismatch`.
   - `/auto`'s resume table has its own row (re-run `/live-check`, same round, no new round), and `re-check mismatch` is kept for the review.
   - The policy, `CLAUDE.md` and `sdlc.md` name it, and `autoLaunch` allows it with the generic tail, under a new test (A1 to A3 killed).

### LOW
- **`REVIEW-POLICY.md:56-57` "until you have run it".** **Resolved:** "until you have approved its live-check result".
- **`REVIEW-POLICY.md:190-191` "mean what they did".** **Resolved:** "A live check does not change the verdict."
- **Mutant I10 at `scripts/intent-check-lib.mjs:298`.** **Resolved:** `''` was added to the failing sample-result values, and round 2 confirmed I10 is killed.
- **`/live-check` re-run without a temporary `HERAKLIOS_SAVES_DIR`.** **Resolved:** it re-runs with the agent's script and a temporary saves folder under the evidence folder.
- **Stale "was 2018" in Progress.** **Resolved:** dropped, and the counts re-measured.
- **Mutant X1, the `sdlc-scan.mjs` "Sampled reads" print.** Worth a look. Left alone as untested CLI glue; `sampledReads` is tested. Accepted.
- **Pre-§104 escalates count toward sampling.** Worth a look. Accepted, and stated in `REVIEW-POLICY.md`'s sampling paragraph.
- **"Decide the escalated findings" text.** Worth a look. **Resolved:** "Read the diff (the report asks for it)".
- **Absolute evidence path in `/live-check`.** Worth a look. **Resolved:** `../heraklios-wt/live-checks/<id>-r<round>/`, relative to the main checkout.
- **The brief leaves out an adjustment or experiment.** Worth a look. **Resolved** in `/live-check` and the policy; still old in the live-checker agent and its twin (round 2 LOW).
