<!-- generated-by: heraklios/review@0.3.0 -->
# §105 review: Runbook section 7, what the agent live check can and cannot do

verdict: escalate
tier: reviewed
reviewed-commit: eb8c4c3b469f80569f5fc4beaa9c2729b420d125
round: 2
sampled: yes
run: auto
live-check: not-needed
diff-read: not-needed

- **Tier: Reviewed, by the path table** (`.claude/agents/**`, `.codex/agents/**`, `.claude/skills/**`); `review_tier:` empty; no HIGH or CRITICAL finding.
- **Verdict: `escalate`, with no diff read needed.** Both round-1 findings are resolved; the second reading of the reworked hunk agrees. One LOW wording note, worth a look, not rework.
- **`sampled: yes`:** `npm run sdlc:scan -- --sample-due auto --exclude 105`: "nth approved auto change = 39, every 3, sampled: yes". A full read after the merge is due.

## The change

- `docs/runbook.md:344-383`: new section 7, "The agent live check (§104)": could do; could not, or only with effort; process; time. Its Source line names §104's `review.md` and the trial's evidence folder (`../heraklios-wt/live-checks/100-r1/`, `result.md`, `lib.mjs`, not committed). Intent outcome 1.
- `.claude/agents/heraklios-live-checker.md:50`, `.codex/agents/heraklios-live-checker.toml:44`: one pointer line each, in the "driving the game" paragraph. Intent outcome 2.
- `.claude/skills/live-check/SKILL.md:42`: the pointer, as a parenthetical at the launch of the live checker in `## 1. Brief and launch`. Intent outcome 2.

## Read before approving

- `.claude/agents/heraklios-live-checker.md:47-52`
  ```
   dev-only hook, `src/ui/devHook.ts`) for reading state and for where to click.
  +What the trial showed this can and cannot do: `docs/runbook.md` section 7.
   Set the viewport the step needs (the default is 1100x750). For a step that is
  ```
  A pointer, not a copy, where the agent drives the game. Second reading (round 1, unchanged since): agrees.
- `.codex/agents/heraklios-live-checker.toml:41-47`
  ```
   its output and exit code.
   
  +What the trial showed this can and cannot do: docs/runbook.md section 7.
  +
   Record for each step: the tag, what you did, what you saw, pass | fail | not
  ```
  Inside the `developer_instructions` string; parses with `tomllib`; no CR bytes. Second reading (round 1, unchanged since): agrees.
- `.claude/skills/live-check/SKILL.md:39-43`
  ```
   `heraklios-live-checker` (Claude agent; `.codex/agents/` twin for Codex)
  -with a brief holding only:
  +with a brief holding only (it can point the agent to `docs/runbook.md` section 7: what the agent can and cannot do when driving the game):
  ```
  At the launch of the agent that drives the game. Section 7 holds no findings or review content, so the brief's reading restriction still holds. Second reading (round 2): agrees.

## Resolutions (round 1)

1. **`SKILL.md:36`, the pointer listed as a precondition: resolved** (eb8e9e8). The bullet is gone from `## 0`; the pointer sits at the launch in `## 1`, still one line.
2. **`docs/runbook.md:348`, the Source line: resolved** (eb8e9e8), with the finding's text verbatim. The three claims it covers were re-checked: the `armyBuilder().counts` wait at `lib.mjs:79`, the `buttonToCanvas()` clicks at `lib.mjs:49` and `result.md:5`, the empty `HERAKLIOS_SAVES_DIR` at `result.md:5`.

The rework changed nothing else: `b4fddc9..eb8e9e8` is those two lines and round 1's `review.md`; `eb8c4c3` is `auto_round: 2` alone.

## Passes

| # | Pass | Result |
| --- | --- | --- |
| 1 | Intent and plan match | pass: both outcomes, nothing extra; section 7 re-read against §104 `review.md:103-126` and the evidence folder |
| 2 | Type check | pass (`check:intent` PASS) |
| 3 | Rulebook fidelity | not run: docs and agent prompts only |
| 4 | Tests prove the rule | not run: no behavioural line |
| 5 | Boundary and conventions | pass |
| 6 | Numbers in prose | pass: 2026-12-18, about 11 minutes, about 1 minute match §104 `review.md:103,126` |
| 7 | Documentation | pass |
| 8 | Guardrails and hygiene | pass: lint 0 errors, 17 warnings, cap unchanged; no CR bytes |
| 9 | Footguns | not applicable |
| 10 | Architecture | pass |

## Type check

```
> heraklios@0.1.0 check:intent
> node scripts/check-intent.mjs

type-check: PASS (intent 105, adjustment)
  note:  4 file(s), 45 line(s) changed outside intents/.
```

Blast radius 4 files, 45 lines outside `intents/` (cap 5 and 60).

## Findings

### LOW

1. **Worth a look: `.claude/skills/live-check/SKILL.md:42`: the parenthetical reads as a small exception to "a brief holding only", and the line is about 130 characters in a file wrapped near 80.** `REVIEW-POLICY.md:140-142` lists what the brief holds, and a runbook pointer is not on it. It is harmless (a doc reference, no review content) and redundant with the agent file's own pointer. If wanted, reword to "(the agent's own file points it to `docs/runbook.md` section 7)", or drop it. Not rework: the intent is met either way.

## Not checked

- Whether a live-checker agent follows the pointer: only a future `/live-check` run shows it; prompt-following, not runtime behaviour, so no live check is owed.
- "A per-step recording needs a new context per step": checked against `lib.mjs:18` and §104 `review.md:123`, not by running a recording.
- The Codex twin was not loaded by Codex; only `tomllib` parsing.
- Section 7's claims checked against the trial's record, not re-observed in a live game (the intent allows this).

## Live check

not needed: no rule-1 or rule-2 path, and no Not-checked item is runtime behaviour only a live run can show.

## Verified myself vs. taken on trust

- **Reviewer, in the worktree:** HEAD `eb8c4c3`; `npm run verify` exit 0, 128 files, 2029 passed, 2 skipped, lint 0 errors / 17 warnings; `check:intent` PASS, 4 files, 45 lines; `git diff main...HEAD` in full; `git show eb8e9e8` and the stats of `b4fddc9..eb8e9e8`, `eb8e9e8..HEAD`; section 7 against §104 `review.md:71-126`, `result.md`, `lib.mjs`; dev-hook names in `src/ui/devHook.ts`; CR bytes 0 in the four blobs; `.toml` parses; not pushed; `git status --short` clean.
- **Coordinator, re-run:** `npm run verify`: 128 files, 2029 passed, 2 skipped; lint 0 errors, 17 warnings. `npm run check:intent`: PASS, 4 files, 45 lines. Both match the reviewer and the implementer. No mutants (no behavioural line).
- **Coordinator, second reading (B5):** a fresh `heraklios-reviewer` given only the intent, the reworked hunk, section 7 and the skill's section 1: agrees.
- **Taken on trust:** that the evidence folder is the run the §104 record describes.
- **Not run:** `npm run e2e` (no `src/` or `e2e/` path).

# Round 1 (history)

verdict: rework
tier: reviewed
reviewed-commit: b4fddc9b9e4e8ba366ae26b7fd7568ea86c88f3c
round: 1
sampled: no
run: auto
live-check: not-needed
diff-read: not-needed

- **Tier: Reviewed, by the path table:** `.claude/agents/**`, `.codex/agents/**` and `.claude/skills/**` are Reviewed paths (`docs/runbook.md` alone would be Automated). `review_tier:` is empty; no HIGH or CRITICAL finding.
- **Verdict: `rework`.** The reviewer agent proposed `escalate` with no rework finding; the coordinator's second reading (B5) objected to hunk 3, and an objection is a finding. Both findings below are mechanical: the intent decides them.
- `sampled: no` for this round: sampling applies to the approved round (`sdlc:scan --sample-due auto --exclude 105` now says the next approved auto change, the 39th, is sampled).

## The change

- `docs/runbook.md:344-382`: a new section 7, "The agent live check (§104)": could do, could not or only with effort, process, time. Intent outcome 1.
- One pointer line each in `.claude/agents/heraklios-live-checker.md:50`, `.codex/agents/heraklios-live-checker.toml:44` and `.claude/skills/live-check/SKILL.md:36`. Intent outcome 2.
- `metadata.yml`: `status: in-review`, `auto_round: 1` (bookkeeping).

## Read before approving

- `.claude/agents/heraklios-live-checker.md:47-52`
  ```
   dev-only hook, `src/ui/devHook.ts`) for reading state and for where to click.
  +What the trial showed this can and cannot do: `docs/runbook.md` section 7.
   Set the viewport the step needs (the default is 1100x750). For a step that is
  ```
  In the "Driving the game" paragraph, a pointer, not a copy. Second reading: agrees.
- `.codex/agents/heraklios-live-checker.toml:41-47`
  ```
   its output and exit code.
   
  +What the trial showed this can and cannot do: docs/runbook.md section 7.
  +
   Record for each step: the tag, what you did, what you saw, pass | fail | not
  ```
  Inside the `developer_instructions` string; the file parses (`tomllib`). Second reading: agrees.
- `.claude/skills/live-check/SKILL.md:33-37`
  ```
     beyond that one documented command.
  +- What the agent can and cannot do when driving the game: `docs/runbook.md` section 7.
   
   ## 1. Brief and launch
  ```
  Second reading: **objection**: it is a bullet under "## 0. Preconditions (stop and say which failed)", where every other bullet is a condition the coordinator stops on; a reference cannot fail. Finding 1.

## Passes

| # | Pass | Result |
| --- | --- | --- |
| 1 | Intent and plan match | findings (1, 2): every outcome delivered, nothing beyond it; section 7 checked line by line against §104 `review.md:103-126` |
| 2 | Type check | pass (`check:intent` PASS) |
| 3 | Rulebook fidelity | not run: docs and agent prompts only |
| 4 | Tests prove the rule | not run: no behavioural line to mutate |
| 5 | Boundary and conventions | pass: no code, no state, no save change |
| 6 | Numbers in prose | pass: the date and the two times match §104 `review.md:103,126` |
| 7 | Documentation | pass: README and CLAUDE.md need no change |
| 8 | Guardrails and hygiene | pass: lint 0 errors, 17 warnings, cap unchanged; no dependency |
| 9 | Footguns | not applicable |
| 10 | Architecture | pass: a docs section and pointers |

## Type check

```
> heraklios@0.1.0 check:intent
> node scripts/check-intent.mjs

type-check: PASS (intent 105, adjustment)
  note:  4 file(s), 43 line(s) changed outside intents/.
```

Blast radius 4 files, 43 lines outside `intents/` (cap 5 and 60).

## Findings

### LOW

1. **Needs rework: `.claude/skills/live-check/SKILL.md:36`: the pointer is a bullet in the Preconditions list, but it is no precondition.** The intent asks for the pointer "where they talk about driving the game". Move the same line out of the `## 0` list: into `## 1. Brief and launch`, next to the launch of `heraklios-live-checker` (for example "The agent's brief can point it to `docs/runbook.md` section 7: what the agent can and cannot do when driving the game."). Wording otherwise unchanged; still one line.
2. **Needs rework: `docs/runbook.md:348`: the "Source:" line names only §104's `review.md`, but three claims come from the trial's evidence folder.** The intent's constraint: "Everything stated comes from §104's trial record". "Wait for `armyBuilder().counts` to be zero before choosing seat 1" (`:355-356`) is from the trial's `lib.mjs:79`; "click the Menu and army builder buttons at the positions `buttonToCanvas()` gives" (`:354-355`) and "an empty `HERAKLIOS_SAVES_DIR`" (`:373`) are from its `result.md:5`. All three are true (the reviewer checked them). Add the evidence folder to the Source line: "and the run's evidence folder `../heraklios-wt/live-checks/100-r1/` (`result.md`, `lib.mjs`), which is not committed".

## Not checked

- Whether a live-checker agent actually follows the pointer: only a future `/live-check` run shows it. Prompt-following, not runtime behaviour, so no live check is owed.
- "A per-step recording needs a new context per step" was checked against Playwright's API and the trial script, not by running a recording.
- The Codex twin was not loaded by Codex; only `tomllib` parsing was checked.

## Live check

not needed: no rule-1 or rule-2 path is touched (docs and agent prompts only), and no Not-checked item is runtime behaviour only a live run can show.

## Verified myself vs. taken on trust

- **Reviewer, in the worktree:** HEAD `b4fddc9`; `npm run verify` exit 0, 128 files, 2029 passed, 2 skipped, lint 0 errors / 17 warnings; `check:intent` PASS; `git diff main...HEAD` read in full; section 7 read against §104 `review.md:71-126` and the trial's `result.md`, `lib.mjs`; the dev-hook names found in `src/ui/devHook.ts` (`hexToCanvas` :66, `armyBuilder().counts` :95, `cameraZoom` :113, `cameraScroll` :127); the `.toml` parses; no CR bytes in the committed blobs; not pushed; `git status --short` clean.
- **Coordinator, re-run:** `npm run verify`: 128 files, 2029 passed, 2 skipped; lint 0 errors, 17 warnings. `npm run check:intent`: PASS, 4 files, 43 lines. Both match the reviewer and the implementer. No mutants were listed (no behavioural line).
- **Coordinator, second reading (B5):** a fresh `heraklios-reviewer` given only the intent, the three hunks and section 7: hunks 1 and 2 agree, hunk 3 objection (finding 1).
- **Taken on trust:** that the trial's evidence folder is the run the §104 record describes (its `result.md` names `8187021` and 2026-12-18).
- **Not run:** `npm run e2e` (no `src/` or `e2e/` path).
