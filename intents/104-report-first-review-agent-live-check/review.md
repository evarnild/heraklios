<!-- generated-by: heraklios/review@0.2.0 -->
# §104 review — The owner approves from a review report and an agent-run live check, and rarely reads the diff

verdict: escalate
tier: reviewed
reviewed-commit: bc832b989d34363331cb54bdec0a36abbe6d0e06
round: 3
sampled: no
run: auto
live-check: owed

This round was reviewed under `main`'s `REVIEW-POLICY.md` and `main`'s `/review` skill (0.2.0), because this branch rewrites both. The new rules apply from the next intent on.

- **Tier: Reviewed**, from the path table: `REVIEW-POLICY.md`, `.claude/skills/**`, `.claude/agents/**` and `.codex/agents/**`.
- **`sampled: no`**: `main`'s `/review` sets it only on `attest`.
- **Verdict: `escalate`.** No finding needs rework. Round 2's "Needs rework:" item (mutant R1) is resolved and its mutant is killed. The live-checker brief wording is fixed in the Claude agent; the Codex twin now reads "or for otherwise", a one-word slip noted below as worth a look.
  - Under `main`'s policy, a Reviewed-tier change with no rework finding goes to `escalate`: the owner reads the diff.
  - The live check is still owed (plan subtask 8 and AC11, below).

The passes were run by the `heraklios-reviewer` agent. The coordinator re-ran verify, `check:intent` and mutant R1 (marked **Coordinator, re-run** below).

## Passes
| # | Pass | Result |
| --- | --- | --- |
| 1 | Intent and plan match | pass, with the two owner-decided divergences from plan subtask 6 and B17 recorded in Progress; AC11 / subtask 8 still pending (Not checked) |
| 2 | Type check | pass (build green; `check:intent` passes its type check, and its only error is the owed live check) |
| 3 | Rulebook fidelity | not run: a process change with no rule behaviour |
| 4 | Tests prove the rule | pass: R1 now killed by a named test; no surviving mutant on the rework's changed lines |
| 5 | Boundary and conventions | pass: no game code, no `GameState` change |
| 6 | Numbers in prose | pass: Progress's round-2 numbers (2029 passed, 2 skipped; lint 17) reproduced |
| 7 | Documentation | findings (1 LOW worth a look: the Codex twin's brief wording) |
| 8 | Guardrails and hygiene | pass: lint 0 errors and 17 warnings, cap unchanged, no new dependency |
| 9 | Footguns | pass (not applicable) |
| 10 | Architecture | pass: tooling stays in `scripts/` and `tools/` |

## Type check
```
> heraklios@0.1.0 check:intent
> node scripts/check-intent.mjs

type-check: FAIL (intent 104, feature)
  error: A live check is owed and not recorded. Do the steps in intents/104-report-first-review-agent-live-check/review.md → ## Live check, then set live_checked: <date> in intents/104-report-first-review-agent-live-check/metadata.yml.
  note:  19 file(s), 917 line(s) changed outside intents/.
```
- exit 1.
- The only error is the owed live check. That is the owner's to clear (plan subtask 8 and AC11, then `live_checked:`), not a rework finding.

## Findings

### LOW

- **`.codex/agents/heraklios-live-checker.toml:11-12`: the round-2 rework left "or for otherwise".**
  - The rework replaced line 12 but kept "or for" at the end of line 11. The brief now reads "the intent's acceptance criteria (spec.md's ACs, or for otherwise intent.md's outcome)". **Coordinator, re-run:** confirmed by reading the lines.
  - The Claude agent (`.claude/agents/heraklios-live-checker.md:12-13`) reads correctly: "or otherwise `intent.md`'s outcome".
  - `/live-check` sends the actual brief, so this is a description slip, not a behaviour gap, the same judgement round 2 made on these lines.
  - Worth a look: change "or for" to "or" at the end of line 11. It fits in a KonMari tidy-up commit before `/live-check`.
- **`tools/orchestrator/orchestrator-lib.mjs:108-110`: no `Record live_checked` button on an `escalate` with `diff-read: needed`.** Carried over from round 2, unchanged.
  - The step "Read the diff (the report asks for it)" carries no `gate`. When that review also says `live-check: owed`, the page never offers the `live_checked` button, and the owner records it by hand.
  - Left alone as a possible owner decision (Progress, "Round 2 rework"). Worth a look, not a rework, and it does not block this verdict.

## Not checked
- **AC11 is pending.** Plan subtask 8 (the real `/live-check` run on §100 and the `docs/runbook.md` §7 section) is the coordinator's, after the review rounds. Nothing about the live checker or `/live-check` has run yet.
- **Whether agents follow the prompts.** Earlier rounds read each skill and agent against B1 to B24. Only AC11's run shows that an agent keeps the reading restrictions (now also on the second reading), records evidence per step and stops only its own processes.
- **The B5 second reading** is launched by the coordinator (`/auto` 5.4, `/review` step 4). It has never run, and its effect on round time is unmeasured.
- **The Codex live-checker twin under `sandbox_mode = "workspace-write"`.** That sandbox allows writes inside the worktree, which is the reverse of the brief's "write only inside the evidence folder". Not run.
- **Publishing** through `claude-artifacts`' `publish_files` (private by default) is untested.
- **The orchestrator page's display** of the new step texts (`public/app.js` is untested glue).
- **`/live-check`'s preconditions vs. AC11's trial.** The preconditions (the worktree is listed in `npm run sessions`; the commit is the reviewed commit or tidy-ups after it) do not fit a throwaway worktree at §100's merge commit. The trial must record how it bent them.
- **The fixed Playwright import, in the agent's own run.** The implementer probed `createRequire('<wt>/package.json')('playwright')` from a scratch folder (recorded in Progress). This round did not re-run that probe.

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


### Result of the trial run (plan subtask 8, AC11), 2026-12-18

- result: pass pending owner
- page: https://claude.ai/artifact/9Q4hL57dxdFZrpBEKy9iNt (private to the owner) · evidence folder `../heraklios-wt/live-checks/100-r1/` (`result.md`, 45 screenshots, 10 recordings, the scripts and logs)
- checked: §100 at its merge commit `8187021`, in the throwaway worktree `../heraklios-wt/live-trial-100`, port 5200
- steps:
  - 1 `agent, owner judges` — recorded; "Infantry-archers" runs over its ×5
  - 2 `agent` — pass
  - 3 `agent, owner judges` — recorded (camera recording)
  - 4 `agent` — pass
  - 5 `agent` — pass (coordinator re-run: same readings)
  - 6 `agent` — pass (coordinator re-run: same readings)
  - 7 `agent` — pass
  - 8 `agent` — pass
  - 9 `agent, owner judges` — recorded; band clear of the list
  - 10 `agent, owner judges` — recorded; "Fantassins-Archers" covers its ×5, and the French hint runs past the panel's edge
- owner-only steps: none.
- **Found in §100, already merged, by the agent run and not by its owner live check:** the two text overlaps above (steps 1 and 10). Outside §100's scope: a hex click registers on pointer down, so starting a map drag on a highlighted hex places a unit; the info line covers about 6 band hexes at the west and east landings.

**What the trial showed about the live checker** (the content plan subtask 8 meant for `docs/runbook.md` §7; kept here, because a commit to `docs/runbook.md` after the reviewed commit would block `/deliver`, and the three `/auto` rounds are used):
- **Could do:** every `agent` step, by real canvas clicks and keys, with exact readings from the dev hook (`placement()`, `cameraScroll()`, `hexToCanvas()`, `buttonToCanvas()`). Reaching Placement needs no test-mode shortcut. Playwright loaded by the worktree's absolute path worked. Per-step recordings came from `recordVideo` per browser context.
- **Could not, or only with effort:** zoom on Placement (`cameraZoom()` throws there; measured from hex spacing); HUD text that is not a button (info line, heading, hint) only by screenshot; a land-band hex under the list's heading is geometrically out of reach, so the probe used sea-bay hexes; steps that need a given edge need a reload loop (the edge is random per game).
- **Process:** the `heraklios-live-checker` agent type cannot be launched by name before §104 merges (agent types load from the main checkout), so the trial used a general-purpose agent told to follow that file; the dev server on Windows needs `taskkill /PID <listener> /T /F`. The trial bent `/live-check`'s preconditions: its worktree is not in `npm run sessions`, and its commit is §100's merge, not a reviewed commit.
- **Time:** about 11 minutes for the agent run; the coordinator's re-run of two steps about 1 minute.

## Verified myself vs. taken on trust

**Coordinator, re-run:**
- **`npm run verify`** in the worktree at `bc832b9`: lint 0 errors and 17 warnings; vitest 128 files, 2029 passed and 2 skipped. Matches.
- **`npm run check:intent`:** `type-check: FAIL`, whose only error is the owed live check; 19 files, 917 lines. Matches.
- **Mutant R1** (`tools/orchestrator/orchestrator-lib.mjs:108`, drop `verdict === 'escalate' && `), full `npx vitest run`: 1 failed, 2028 passed, 2 skipped. **Killed** by "nextStep (spec B3) › in-review › attest with diff-read: needed and a live check owed: still the live_checked step (only escalate asks for the diff)". Matches.
- **Harness:** backup by copy, `git diff --stat` showing one file, restore by copy. `git status --short` was empty afterwards.

**Reviewer agent, ran itself:**
- **Branch and state.** `git rev-parse HEAD` = `bc832b9` on the branch in the worktree; nothing was checked out. `git ls-remote --heads origin feat/104-…` is empty: not pushed.
- **`npm run verify`** (exit 0, 2029 passed) and **`npm run check:intent`** (exit 1, owed live check only).
- **Mutant R1** on the full suite: killed by the test named above.
- **Rework diff `git diff 6eed9a9..HEAD`** read in full: the two live-checker briefs, the new test, `plan.md` Progress and `metadata.yml` (`auto_round: 3`). It broke nothing except the "or for otherwise" slip.
- **Full diff `git diff main...HEAD`** (24 files) re-read, with the `scripts/`, `tools/orchestrator/orchestrator-lib.mjs`, `REVIEW-POLICY.md` and `/live-check` hunks read line by line. Nothing new beyond the LOWs above.
- **Old-wording grep** for "for a fix or refactor" over `.claude/`, `.codex/` and `REVIEW-POLICY.md`. The remaining hits (`auto/SKILL.md:134`, `build-plan/SKILL.md`, `intent/SKILL.md`) are about plan time and predate this branch.
- **Progress's numbers:** the orchestrator-lib `it(` count against `main` is 51 → 56, round 1's 55 plus round 2's one new test.

**Taken on trust:**
- The 2 skipped tests are pre-existing skips.
- The implementer's Playwright probe (Progress, round 1 MEDIUM 3).
- That `publish_files` exists and publishes privately by default.
- The Codex sandbox behaviour described under Not checked.
- Earlier rounds' mutation results apart from R1: the rework changed no line they target.

## KonMari check

`konmari.md`: `outcome: kept`, base `f47412f`. Tidied: `9efe311` ("or for otherwise" → "or otherwise" in `.codex/agents/heraklios-live-checker.toml`, round 3's first LOW) and `fa2598f` (the duplicated `/^needed\b/.test(...['diff-read'] ?? '')` in `scripts/scan-lib.mjs` and `tools/orchestrator/orchestrator-lib.mjs` folded into one exported `diffReadNeeded` beside `parseReviewHeader` in `scripts/intent-check-lib.mjs`). Record: `04f72a0`.

**Coordinator, re-run** (in the worktree at `04f72a0`, one heavy command at a time):
- **`npm run verify`:** lint 0 errors and 17 warnings; vitest 2029 passed, 2 skipped. The same counts as round 3: the test count did not fall and the warnings did not rise.
- **`npm run check:intent`:** `type-check: FAIL`, whose only error is the owed live check; 19 files, 929 lines.
- **`npm run e2e`:** not called for; no `src/scenes/**`, `src/ui/**`, `src/main.ts` or `e2e/**` changed.
- **Killed mutants re-applied to the moved code**, full `npx vitest run` each, backup and restore by copy:
  - R1 (`orchestrator-lib.mjs:108`, drop `verdict === 'escalate' && `): killed (1 failed).
  - R2 (`:108`, drop `&& diffReadNeeded(reviewHeader)`): killed (3 failed).
  - R3 (`diffReadNeeded`, `/^needed\b/` → `/needed\b/`): killed (3 failed).
  - S5 (`diffReadNeeded` returns true for any value): killed (3 failed).
  - S4 (`scan-lib.mjs:161`, `not-needed` read as null): killed (1 failed).
  - `git status --short` empty afterwards.
- **Size budget:** none of the three scripts is in `scripts/size-baseline.json`; `intent-check-lib.mjs` is 409 lines.

**Reviewer's read of the KonMari commits only** (`git diff f47412f..HEAD`): pass on all six questions.
- Reach: both duplicated expressions and the `.toml` line were added by this intent's own diff, and the helper lives in the module both callers already imported.
- Behaviour: identical for any header object. The new `header?.[…]` only differs on a null header, which neither caller can pass: `parseReviewHeader` always returns an object, and `reviewStep` returns early without a verdict.
- No test file changed, no dependency or `eslint-disable` added.
- Architecture: the orchestrator's import from `scripts/intent-check-lib.mjs` already existed (one name added); principle 6 improves.
- `konmari.md`'s outcome and `## Tidied` list match the commits.

# Round 2 (history)

- verdict: rework
- tier: reviewed
- reviewed-commit: 6eed9a9ba1a4e568720e9300189644f6b2ed7576
- round: 2
- sampled: no
- run: auto
- live-check: owed

Reviewed under `main`'s `REVIEW-POLICY.md` and `/review` 0.2.0. The passes were run by `heraklios-reviewer`; the coordinator re-ran verify, `check:intent` and mutant R1.

- **Verify:** 2028 passed, 2 skipped; lint 17 warnings.
- **check:intent:** type-check FAIL, only on the owed live check.
- **Mutants:** I10, R2 to R6 and A1 to A3 were killed (R5 equivalent). R1 survived.

## Findings and their resolution (checked in round 3)

### LOW
- **`tools/orchestrator/orchestrator-lib.mjs:108`: mutant R1 survives.** Needs rework.
  - **Resolved** (`4997975`). The new test "attest with diff-read: needed and a live check owed: still the live_checked step (only escalate asks for the diff)" kills it (round 3, re-run by the reviewer and the coordinator).
- **`.claude/agents/heraklios-live-checker.md:12-13` and `.codex/agents/heraklios-live-checker.toml:11-12`: the old brief wording.** Worth a look.
  - **Resolved in the Claude agent:** "or otherwise `intent.md`'s outcome".
  - **The Codex twin reads "or for otherwise"**, because "or for" was kept on line 11. This is the round 3 LOW.
- **`tools/orchestrator/orchestrator-lib.mjs:108-110`: no `Record live_checked` button on an `escalate` with `diff-read: needed`.** Worth a look.
  - **Left alone** as a possible owner decision. Still listed in round 3.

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
