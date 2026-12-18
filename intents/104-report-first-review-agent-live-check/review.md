<!-- generated-by: heraklios/review@0.2.0 -->
# §104 review — The owner approves from a review report and an agent-run live check, and rarely reads the diff

verdict: rework
tier: reviewed
reviewed-commit: e45530cc4232225405f14b42116c086e3ece6e5f
round: 1
sampled: no
run: auto
live-check: owed

This round was reviewed under `main`'s `REVIEW-POLICY.md` and `main`'s `/review` skill (0.2.0), because this branch rewrites both. The new rules apply from the next intent on.

- **Tier: Reviewed**, from the path table: `REVIEW-POLICY.md`, `.claude/skills/**`, `.claude/agents/**` and `.codex/agents/**`.
- **`sampled: no`**: `main`'s `/review` sets it only on `attest`. `main`'s scan (`node scripts/sdlc-scan.mjs --sample-due auto --exclude 104`, in the main checkout) prints `nth attested auto change = 30, every 3, sampled: yes`. The branch's scan prints `nth approved auto change = 38, every 3, sampled: no` (see the LOW on `scan-lib.mjs:139-145`).
- **Verdict: `rework`.** Four "Needs rework:" findings and two "Needs decision:" findings, all MEDIUM. The decisions stop the `/auto` run.

The passes were run by the `heraklios-reviewer` agent. The coordinator re-ran verify, `check:intent`, both surviving mutants and the Playwright import probe (marked **Coordinator, re-run** below).

## Passes
| # | Pass | Result |
| --- | --- | --- |
| 1 | Intent and plan match | findings (4) |
| 2 | Type check | pass |
| 3 | Rulebook fidelity | not run: a process change with no rule behaviour |
| 4 | Tests prove the rule | findings (1 surviving mutant, plus untested CLI glue) |
| 5 | Boundary and conventions | pass: no game code, no `GameState` change |
| 6 | Numbers in prose | findings (1) |
| 7 | Documentation | findings (3 old sentences left, spec I3) |
| 8 | Guardrails and hygiene | pass: 0 errors, 17 warnings, `package.json` untouched so the cap is unchanged, no new dependency |
| 9 | Footguns | pass (not applicable) |
| 10 | Architecture | pass: tooling stays in `scripts/` and `tools/` (principle 4), no new layer |

## Type check
```
> heraklios@0.1.0 check:intent
> node scripts/check-intent.mjs

type-check: PASS (intent 104, feature)
  note:  19 file(s), 844 line(s) changed outside intents/.
```
exit 0

## Findings

### MEDIUM

1. **`.claude/skills/auto/SKILL.md:179` and `:198`: in an `/auto` run, nobody launches the second reading (B5).**
   - Step 5.3 hands `/review` to `heraklios-reviewer`, which has `tools: Read, Grep, Glob, Bash` (`.claude/agents/heraklios-reviewer.md:4`) and so cannot launch an agent.
   - Step 5.5 then says "the review has already run the second reading (B5, `/review` step 4)".
   - B5 says "the coordinator gives the hunks of B4 to a fresh `heraklios-reviewer`".
   - **Needs rework:** in step 5.4, the coordinator launches the second reading when it writes `review.md`: a fresh `heraklios-reviewer` given only the B4 hunks, the spec and the plan. Its answers are recorded before 5.5, and 5.5 says "you ran it at 5.4".
2. **`.claude/agents/heraklios-reviewer.md:151` and `.codex/agents/heraklios-reviewer.toml:47`: the second reading has no reading restriction.**
   - The agent has Bash and the whole repo, including earlier rounds' `review.md` and the full diff.
   - B5 requires a reader "that has not seen the first report", and this reading is the safeguard that replaces the owner's diff read (I1).
   - **Needs rework:** add the live checker's kind of restriction (`heraklios-live-checker.md:15-17`): "in a second reading, do not read `review.md`, the rest of the diff or `git log -p`; judge only the hunks you were given against the spec and plan".
3. **`.claude/agents/heraklios-live-checker.md:39-42` and `.codex/agents/heraklios-live-checker.toml:32-34`: the Playwright script can't import Playwright.**
   - The brief puts the script in the evidence folder and says to "run from the worktree with node".
   - Node resolves bare imports from the script's own folder, and there is no `node_modules` above `C:/Users/eric/src/heraklios-wt/live-checks/`.
   - The reviewer ran it: `import { chromium } from 'playwright'` fails with `Cannot find package 'playwright'`, and so does `@playwright/test`. **Coordinator, re-run:** confirmed (`ERR_MODULE_NOT_FOUND`).
   - So every B14 run fails at its first step.
   - **Needs rework:** import Playwright by the worktree's absolute path, for example `createRequire('<worktree>/package.json')('playwright')` or `import(pathToFileURL('<worktree>/node_modules/playwright/index.mjs'))`.
4. **`intents/_templates/metadata.yml:14`: the template still gives the old meaning.**
   - It says `live_checked:  # only when review.md says live-check: owed — the day you ran it yourself`, and every new intent copies it (spec I3, B20).
   - The implementer's grep did not cover `intents/_templates/`.
   - **Needs rework:** "the day you approved the live-check result (`review.md` → `## Live check` links its page)".
5. **`tools/orchestrator/orchestrator-lib.mjs:106-110`: no `Record live_checked` button on a Reviewed change.**
   - For an `escalate` with `diff-read: not-needed`, `reviewStep` returns "Read the report's Read before approving" with no `gate`, and never reaches the `live-check: owed` branch at `:112`.
   - The page shows `Record live_checked` only from `intent.next.gate` (`public/app.js:64`).
   - B22 and B23 now make "Reviewed change with an owed live check" the normal path, and `CLAUDE.md` and `intents/README.md` tell the owner to "record the gate with its button first". The gap existed before for `escalate`, but this change makes it the main path.
   - The plan prescribed this text, so fixing it changes the plan.
   - **Needs decision:** either an `escalate` with `diff-read: not-needed` falls through to the live-check and ship steps, like `attest` (B22's "like `attest`"), or it keeps a separate "Read …" step that also carries `gate: 'live_checked'` when one is owed.
6. **`.claude/skills/live-check/SKILL.md:62-64` and `.claude/skills/auto/SKILL.md:95`: a live-check mismatch resumes as a review re-check.**
   - A live-check re-check mismatch stops with `re-check mismatch` (B17).
   - The `/auto` resume table's only row for that reason is the review's re-check: "redo the re-check (step 6) … write that round's `review.md`".
   - So a resumed `/auto` would redo the review re-check and rewrite `review.md`, not re-run `/live-check`. B24 says resume is unchanged, and the spec doesn't cover this case.
   - **Needs decision:** give the live-check mismatch its own resume row (re-run `/live-check`, no new round), or a distinct reason text, which touches the orchestrator and sessions vocabulary.

### LOW

- **`REVIEW-POLICY.md:56-57`:** "a change there cannot merge until you have run it" is the old meaning (I3). **Needs rework:** "until you have approved its live-check result".
- **`REVIEW-POLICY.md:190-191`:** "The verdict is unaffected: `attest`, `escalate` and `rework` mean what they did" now contradicts the new "What `escalate` means" at `:394`. **Needs rework:** "A live check does not change the verdict."
- **`scripts/intent-check-lib.mjs:298`: mutant I10 survives.**
  - `if (sample !== undefined && …)` changed to `if (sample && …)` passes every test.
  - With that change, an empty `sample-result:` line (which `parseReviewHeader` returns as `''`) would pass `check:intent`.
  - The diff-read tests include `''`; the sample-result tests don't.
  - **Needs rework:** add `''` to the failing list in the test "accepts sample-result: clean and found — <what>, and fails other values".
- **`.claude/skills/live-check/SKILL.md:60-61`:** the coordinator's own re-run of the steps doesn't use a temporary `HERAKLIOS_SAVES_DIR`. A plain `npm run dev` writes to the worktree's real `saves/`, which breaks the `/auto` step 10 rule. **Needs rework:** re-run with the agent's setup (its script, and `HERAKLIOS_SAVES_DIR` set to a temporary folder under the evidence folder).
- **`plan.md` Progress:** "was 2018 before this work: +7" looks stale. The `it(` count in the three test files rose by 12 (intent-check-lib 58 → 63, scan-lib 28 → 34, orchestrator-lib 51 → 52). **Needs rework:** re-measure and correct the entry.
- **`scripts/sdlc-scan.mjs:165-167`: mutant X1 survives.** Deleting the "Sampled reads" line passes every test, because the CLI glue has none. AC5's "sdlc:scan lists sampled reads" is proven only through `sampledReads`. Worth a look.
- **`scripts/scan-lib.mjs:139-145`: old escalates now count toward sampling.**
  - Pre-§104 `escalate` reviews have no `diff-read:` line, so all of them now count, although each already had its full read.
  - The auto counter jumps from 30 to 38. That shifts where the 1-in-3 falls, not the rate.
  - Worth a look: count only reviews that carry a `diff-read:` line, or accept the shift and say so in the policy.
- **`tools/orchestrator/orchestrator-lib.mjs:109`:** with `diff-read: needed`, the step still says "Decide the escalated findings", but an escalate no longer has findings to decide. The plan kept "today's text" on purpose. Worth a look: "Read the diff (the report asks for it)".
- **`.claude/skills/live-check/SKILL.md:39`:** the evidence path is hard-coded to `C:/Users/eric/src/heraklios-wt/live-checks/…`, while the policy says `../heraklios-wt/live-checks/…`. Worth a look.
- **`.claude/skills/live-check/SKILL.md:44-45` (and B13):** the brief covers "spec ACs, or for a fix or refactor `intent.md`'s outcome", which leaves out an adjustment or experiment that owes a live check. Worth a look: "otherwise `intent.md`'s outcome".

## Not checked
- **AC11 is pending.** Plan subtask 8 (the real `/live-check` run on §100 and the `docs/runbook.md` §7 section) is the coordinator's, after the review rounds. Nothing about the live checker or `/live-check` has run yet.
- **Whether agents follow the prompts.** The skills and agents are prompts. Pass 1 read each against B1 to B24; whether an agent keeps the reading restriction, records evidence per step and stops only its own processes shows only in AC11's run.
- **The B5 second reading** has never run, and its effect on `/auto`'s round time is unmeasured.
- **The Codex live-checker twin under `sandbox_mode = "workspace-write"`.** That sandbox normally allows writes inside the workspace (the worktree) and blocks them outside, which is the reverse of the brief's "write only inside the evidence folder". Vite also writes `node_modules/.vite`. Not run.
- **Publishing** through `claude-artifacts`' `publish_files` (private by default) is untested.
- **The orchestrator page's display** of the new step texts in a browser. Only `orchestrator-lib` is unit-tested; `app.js` is untested glue.
- **`/live-check`'s preconditions vs. AC11's trial.** The preconditions (the worktree is listed in `npm run sessions`; the commit is the reviewed commit or tidy-ups after it) do not fit the trial: a throwaway worktree at §100's merge commit fails both. The trial must record how it bent them.

## Live check
- **owed:** rule 3. The Not-checked item "AC11: a real `/live-check` run and its published page" is runtime behaviour only a live run can show.
- **steps** (the coordinator does steps 1 to 5, per plan subtask 8; step 6 is the owner's):
  1. **Prepare.**
     - Fix the Playwright import finding (MEDIUM 3) first.
     - Create a throwaway worktree of §100 at its merge commit: `git worktree add --detach C:/Users/eric/src/heraklios-wt/live-trial-100 8187021`, then `npm ci` in it.
     - Never junction its `node_modules`, and never recursive-delete it later (`docs/runbook.md` §4).
     - Use port 5200 if it's free, never 5232 (e2e) or 5299 (orchestrator).
  2. **Brief.**
     - §100's `## Live check` (10 steps) predates the tags. Tag them for the brief by the policy's rule: for example, steps 2 and 4 to 8 `agent`; steps 1, 3, 9 and 10 `agent, owner judges`.
     - Add §100's spec ACs, the worktree path, port 5200, commit `8187021` and the evidence folder `../heraklios-wt/live-checks/100-r<n>/`.
     - Read `/live-check` from the §104 worktree, not from `main`.
  3. **Run.** Launch `heraklios-live-checker` with that brief, alone: no e2e or mutation run anywhere at the same time.
  4. **Re-check.** Re-run one `pass` step and one `fail` step yourself (two `pass` steps if none failed), with a temporary `HERAKLIOS_SAVES_DIR`.
  5. **Publish and write.**
     - Publish the private page.
     - Write the `result:` line, the per-step lines and the page link into §104's `## Live check`.
     - Write `docs/runbook.md` "7. What the live checker can and cannot do", including how the trial bent the preconditions.
     - Commit both on the §104 branch; the next review round reads the runbook section.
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
- **`npm run verify`** in the worktree at `e45530c`: lint 0 errors and 17 warnings; vitest 128 files, 2025 passed and 2 skipped. Matches.
- **`npm run check:intent`:** `type-check: PASS (intent 104, feature)`, 19 files and 844 lines. Matches.
- **Mutant I10** (`scripts/intent-check-lib.mjs:298`, `if (sample !== undefined && ` → `if (sample && `), `npx vitest run scripts/`: 525 passed. **Survived**, as reported.
- **Mutant X1** (delete `scripts/sdlc-scan.mjs:167`, the "Sampled reads" print), `npx vitest run scripts/`: 525 passed. **Survived**, as reported.
- **Harness:** both mutants were applied after a backup by copy and restored by copy, with `git diff --stat` showing one file changed each time. `git status --short` was empty afterwards.
- **Playwright probe:** a scratch `import { chromium } from 'playwright'` script outside the repo fails with `ERR_MODULE_NOT_FOUND`. Matches MEDIUM 3.

**Reviewer agent, ran itself:**
- **Branch and diff:** `git rev-parse HEAD` = `e45530c`. `git diff main...HEAD` read in full (22 files) against B1 to B24, I1 to I3 and AC1 to AC12. Placed as specified: B1 to B4, B6 to B21, B23, I1, I2. Gaps: B5 (MEDIUM 1), B22 (the orchestrator gap, MEDIUM 5) and B24 (MEDIUM 6).
- **Wider grep for old wording** than the implementer's: "you have run", "ran it", "mean what they did", "read the diff", "diff read", "full read", "attested auto/manual/change". It covered `REVIEW-POLICY.md`, `intents/README.md`, `CLAUDE.md`, `sdlc.md`, `README.md`, `AGENTS.md`, `.claude/`, `.codex/`, `tools/orchestrator/`, `docs/*.md` and `intents/_templates/`.
  - It found the three leftovers above (`_templates/metadata.yml:14`, `REVIEW-POLICY.md:57`, `:191`).
  - Every other hit is the `diff-read: needed` case or new wording.
- **Safety reading** of the live checker, its twin and `/live-check`.
  - All of B16 is there: no saves, no push, push URL `DISABLED` first, no Claude session, no `~/.claude/`, no gate, only its own processes.
  - `/live-check` never records `live_checked:`, commits only `review.md`, and publishes privately.
  - The one saves gap is the coordinator's own re-run (the LOW above).
- **Intent's numbers** re-counted at `d62476b`: 67 reviews, 23 escalate, 37 auto, 8 auto escalate, 46 owed, 26 auto owed. They match, and so do the plan's line counts (375 and 182).
- **Mutation pass:** 29 mutants. 27 were killed; I10 and X1 survived.
  - Killed in `intent-check-lib.mjs`: I1 to I9 and I11.
  - Killed in `scan-lib.mjs`: S1 to S12.
  - Killed in `orchestrator-lib.mjs`: O1 to O5.
  - Harness: backup by copy, one match asserted, non-empty `git diff` asserted, restore by copy; `git status --short` empty at the end.

**Taken on trust:**
- The 2 skipped tests are pre-existing skips.
- That `publish_files` exists and publishes privately by default.
- The Codex sandbox behaviour described under Not checked.
