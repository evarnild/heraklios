<!-- generated-by: heraklios/build-plan@0.3.0 -->
# §131 plan — The agent instructions match the repo and each other

Intent: [intent.md](intent.md)

Approved before any code exists. If the plan turns out wrong mid-execution,
stop, fix the plan, and re-approve — don't push through.

## Decisions

What you decide: Nothing open: approve or say what to change.

### Gaps

None.

### Weak points

- The intent's test for point 6 changes mechanism, not effect. Widening `bareNeverPush` to "pushes" was tried on today's files: it also flags correct sentences in `REVIEW-POLICY.md`, `/auto`, `/konmari` and `/review` ("the KonMari agent never pushes"). S7 tests the agent's `description:` line instead, and still fails on the old text.
- Point 8 has no test, as the intent says: a search for "as before" would flag correct prose.
- A doc test proves that a sentence is there, not that an agent obeys it.
- §116 and §126 are open on `auto`, `drain`, `deliver` and `CLAUDE.md`, on other lines. Whichever merges second may meet a text conflict.

### Answers and amendments

None.

## Goal

Correct the eight instructions the audit found wrong, in every project file that repeats them, and pin seven of them with a doc test, without loosening any rule beyond what `CLAUDE.md` and `REVIEW-POLICY.md` already allow.

## Risks

- **Loosening a limit while rewording it.** S7 and S8 touch push and gate rules. Each new sentence keeps all four limits: never forced, never `main`, never another branch, never a raw `git push`.
- **A test that passes whatever the text says.** Each test asserts that the new sentence is present and that the old claim is absent, so deleting the passage fails too.
- **Pinned sentences.** `push-rules-docs`, `gate-forms-docs`, `templates-docs`, `update-rules-docs` and `claim-docs` read these files; run all five after each subtask.
- **Line wraps.** Collapse whitespace (`replace(/\s+/g, ' ')`) before matching, and read LF and CRLF alike.
- **Stale line citations:** subtask 0.

## Verified against the codebase

Re-read on `main` at `ee063633`.

- `.claude/skills/auto/SKILL.md:182-183` — "the safety rules (step 9)"; `:400` — "## 10. The safety rules in every brief" (S1)
- `.claude/skills/{drain,konmari,live-check}/SKILL.md` — "step 10 safety rules", "step 10's safety rules", "safety rules of `/auto` step 10": all correct (S1)
- `.claude/agents/heraklios-reviewer.md:24-26` — the detach advice; `:81` — `git diff main...feat/<slug>` (S2)
- `docs/runbook.md:256-264` — "### Reviewer must check out DETACHED"; nothing links to the heading (S2)
- `.claude/skills/review/SKILL.md:25-26` — "review it there (or `git checkout --detach <branch>` in a scratch worktree)": stays (S2)
- `CLAUDE.md:261-267` — "eventually, a bot", "two separate interfaces" (S3)
- `src/engine/agent.ts:50, 110, 151` — exports `PlayerAgent`, `ActionObserver`, `ActionChooser`; `:104-108` and `:137-145` — "deferred to Stage 4" (S3)
- `src/scenes/BoardScene.ts:2675-2688` — `runAiSeats` calls `agent.chooseNextAction` and applies the result: the driver loop those comments wait for (S3)
- `.claude/agents/heraklios-implementer.md:28-30` — the unconditional README rule; `heraklios-reviewer.md:106-110` — the conditional one (S4)
- `.claude/skills/deliver/SKILL.md:18-19` — "holds `metadata.yml` only"; `:69-71` — the lines that join the commit; `scripts/deliver.mjs:224` — the code (S5)
- `.claude/skills/auto/SKILL.md:55, 92`, `.claude/skills/drain/SKILL.md:52-53`, `CLAUDE.md:221`, `heraklios-reviewer.md:68-69, 89-94, 99-100` — point 8 (S6)
- `.claude/agents/heraklios-implementer.md:3` — "Never pushes, merges, or touches main."; `:31` — rule 6 (S7)
- `scripts/push-rules-docs.test.mjs:14-28` — `CALLERS`, without `AGENTS.md` (S8)
- `AGENTS.md:12-14, 31-34` — three skills named; no push exception; "Never record `live_checked:`" (S8)
- `CLAUDE.md:104-133` — the gate rule, the two push exceptions and the three callers (S8)

## Where this goes

- **Modules touched:** the instruction files above, `docs/runbook.md`, comments in `src/engine/agent.ts`, `scripts/push-rules-docs.test.mjs`.
- **New modules:** `scripts/instruction-refs-docs.test.mjs` — checks that the agent instructions name steps, interfaces and rules as they are now.
- **Why there:** the other doc tests are `scripts/*-docs.test.mjs`.
- **Budget lines:** none.

## Subtasks

Each one adds its test to `scripts/instruction-refs-docs.test.mjs` first, sees it fail on the old text (quote the failure in `## Progress`), then corrects the text. Keep each file's own line endings. Skill versions stay: no stamped artefact changes form.

0. **Re-read.** On the branch's base, re-read every entry under "Verified against
   the codebase". Note a moved line in `## Progress`; a changed meaning stops
   (`spec or plan amendment needed`).
1. **Point 1.** `/auto` step 4: "(step 9)" → "(step 10)".
2. **Point 2.** Reviewer agent, replacing the detach bullet:
   > - **If the branch is checked out in a different worktree**, review it there: run your commands in that worktree and check out nothing. Never detach the main checkout; another session may be working in it.

   Its line 81 becomes `git diff main...<branch>`. The runbook section becomes "### Reviewing a branch that another worktree holds": git refuses a second checkout of it, so run the review in that worktree; if that is not possible, `git checkout --detach <branch>` in a scratch worktree, never in the main checkout.
3. **Point 3.** `CLAUDE.md`: "(human or computer)"; three interfaces, adding `ActionChooser` (top-level action selection, bots only); drop "still open, deferred to Stage 4" and point to the doc comment for why human and computer selection do not share one interface. `agent.ts`, comments only: a computer seat is driven by `BoardScene.runAiSeats` through `ActionChooser`, a human seat commits by click, and no shared interface is planned or needed for that. Keep the double-apply reasoning.
4. **Point 4.** Implementer rule 5:
   > Document new or changed behavior in `README.md`, in its existing style. If the work implements an item listed under "Known simplifications", move that bullet out and document the new behavior in place.
5. **Point 5.** `/deliver`: "The bookkeeping commit holds `metadata.yml` and, when delivery changes them, the lint cap, the size baseline and the `sampled:` line (§113 B8, B9)."
6. **Point 8.** `/auto` 55: drop "; B11 said three, now five"; 92: "(spec B13)". `/drain`: "An unheld intent, or one held by `me`, moves." `CLAUDE.md` 221: "it reports the missing gate and hands the worktree over". Reviewer agent: drop the three incident sentences and keep each rule and its reason (a mutation list written from memory misses lines the same diff changed; tests that pass whatever the code does are a repeated failure mode here).
7. **Point 6.** The implementer's description ends: "Pushes only the intent's own branch, through `npm run push-branch`; never merges or touches main."
8. **Point 7 (answer a).** `AGENTS.md`:
   - the skills bullet names no list: `.claude/skills/*/SKILL.md` are plain markdown and apply to Codex too, each within the limits it states (some are for the coordinator only);
   - the last ownership bullet: the rules for merges, pushes, branches, worktrees and gates are `CLAUDE.md` → "How work flows", for Codex as for Claude. It keeps "only when a maintainer explicitly asks for that action in the current conversation" and "only after the preconditions in `REVIEW-POLICY.md` → "Merging"", names `npm run push-branch -- <id>` with its four limits and "the callers `CLAUDE.md` names", names the `/intent` claim, and says a gate, `live_checked:` included, is recorded only on a maintainer's request in the current conversation, never by a subagent.

   Add `AGENTS.md` to `CALLERS` in `push-rules-docs.test.mjs`.

## Tests

`scripts/instruction-refs-docs.test.mjs`, on the real files, whitespace collapsed:

- **T1 (S1)** — every step number cited beside "safety rules" in the skills equals the number of the `/auto` heading "The safety rules"; at least four citations are found. Mutant: "(step 9)" back.
- **T2 (S2)** — the reviewer agent has no `checkout --detach` and says "review it there" and "Never detach the main checkout"; each `checkout --detach` in the runbook has "scratch worktree" and "never in the main checkout" in its section. Mutant: the old bullet back.
- **T3 (S3)** — every `export interface` of `agent.ts` is named in backticks in `CLAUDE.md`; neither file says "eventually, a bot" or "deferred to Stage 4". Mutants: remove `ActionChooser`; restore either phrase.
- **T4 (S4)** — implementer rule 5 has "If the work implements an item listed under", and not "move the implemented item out of". Mutant: the old rule back.
- **T5 (S5)** — `/deliver` does not say "holds `metadata.yml` only", and its bookkeeping sentence names the lint cap, the size baseline and `sampled:`. Mutants: the old text; drop one of the three.
- **T6 (S7)** — for each agent file whose body tells it to run `push-branch`, the `description:` line names `push-branch` and has no "never push" or "never pushes". At least one such file is found. Mutant: the old description back.
- **T7 (S8)** — `AGENTS.md` has no "Never record `live_checked:`" and no "(`intent`, `review`, `grid`)", and has "only on a maintainer's request in the current conversation". `push-rules-docs`, with `AGENTS.md` in `CALLERS`, checks the push limits. Mutants: the old gate sentence back; drop "never another branch".

S6 has no test (see Weak points); the reviewer reads those hunks.

## Validation

- `npm run verify` green
- `npm run check:intent` PASS
- `npm run e2e` not called for: `src/engine/agent.ts` changes in comments only
- Live check: not owed — text, comments and tests only; no path in the list, and nothing that only a live run can show

## Assumptions I made

- The runbook keeps the detached checkout as the fallback, in a scratch worktree, because `/review` does.
- Line 81's `feat/<slug>` is corrected with point 2: branches are `<prefix>/<id>-<slug>`.
- `AGENTS.md` points to `CLAUDE.md` rather than copying its rules, so the two cannot drift again.

## Progress

<!-- The implementer appends here, one entry per phase: date, commits, what
shipped, test counts, anything that diverged from the plan. Nothing above
this line is the implementer's to edit. -->

### 2026-12-23, subtask 0: re-read

Base `ea2871cc` (holds §127, §128, §136). Every entry under "Verified against the
codebase" was re-read; no changed meaning. Moved lines:

- `auto/SKILL.md`: "(step 9)" is at 207-208 (was 182-183); "## 10. The safety rules" at 459 (was 400); "(spec B13, amended)" at 116 (was 92). Line 55 has not moved.
- `heraklios-reviewer.md`: 24-26 not moved; `git diff main...feat/<slug>` at 98 (was 81); the three incident sentences at 86-87, 106-111 and 117 (were 68-69, 89-94, 99-100). §128 rewrote the "For each:" sentence after the second one, not the incident itself.
- `CLAUDE.md`: "hands over as before" at 223 (was 221); the agent interfaces at 263-270 (was 261-267).
- `agent.ts`, `BoardScene.ts` 2675-2688, the implementer agent, `/deliver`, `/drain`, the runbook section, `AGENTS.md` and `CALLERS`: not moved.

Other repeats of the eight points, not named by the plan (the Goal says "in every
project file that repeats them"): `intents/README.md` "the implementer never
pushes" (point 6) and `agent.ts` line 6 "a future bot (Stage 2+)" (point 3).

### 2026-12-23, subtasks 1 to 8

Commits: b995ea3e 7dbf262d f9f65da6 2de8a49d 

Shipped: the eight points as the plan words them, and
`scripts/instruction-refs-docs.test.mjs` (T1 to T7, 12 tests); `AGENTS.md` added to
`CALLERS` in `push-rules-docs`. `agent.ts` changes in comments only.

Seen failing on the old text first:

- T1: `expected [] / received [ "auto: step 9" ]`.
- T2: the reviewer agent `not to contain 'checkout --detach'`; the runbook section `to contain 'scratch worktree'`.
- T3: `expected [ 'ActionChooser' ] to deeply equal []`; `not to match /eventually, a bot|a future bot|deferred to Stage 4/`.
- T4: `to contain 'If the work implements an item listed under "Known simplifications"'`, received "5. Update `README.md`: move the implemented item out of ...".
- T5: `not to contain 'holds `metadata.yml` only'`.
- T6: description `to contain 'push-branch'`; `intents/README.md` `not to contain 'the implementer never pushes'`.
- T7: `not to contain '(`intent`, `review`, `grid`)'`; `not to contain 'Never record `live_checked:`'`; `to contain '`npm run push-branch -- <id>`'`; `push-rules-docs`: `AGENTS.md` `to contain 'push-branch'`.

Hand mutants, each restored by copy and all killed: T1 step 9 back; T2 old bullet
back, runbook loses "never"; T3 drop `ActionChooser`, "eventually, a bot" back,
"deferred to Stage 4" wrapped in a comment; T4 old rule; T5 old text, drop each of
the three parts; T6 old description, README sentence back; T7 old gate sentence,
drop "never another branch". S6 has no test, as planned.

Divergences: the two extra repeats named under subtask 0 are corrected too
(`intents/README.md`, pinned by one more assertion; `agent.ts` line 6). `AGENTS.md`
gives the two pushes as a short list.

Checks: the seven `scripts/*-docs.test.mjs` files, 124 tests passed;
`tsc --noEmit` and eslint on the changed code clean; `check:intent` PASS. `npm run
verify`, `mutant` and e2e not run (memory); the coordinator runs `verify`.

### 2026-12-23, rework after review round 1

Commit: 7590388e. F1: `agent.ts` says "three interfaces", and T3 refuses "two
(separate) interfaces" (no true sentence in either file uses the phrase). F2: the
`npm run deliver` step label is `bookkeeping commit`; no other printed text, test
or doc quoted the old label. F3 and F5: `AGENTS.md` says "each within the limits it
and `CLAUDE.md` state", and T7 expects that sentence, the callers and the whole
claim limit. F4: 11 corrected to 12 above; 13 tests now. F6 and F7: nothing, as
told.

Seen failing first: `not to match /two (separate )?interfaces/`;
`expected 'bookkeeping commit (metadata.yml)' to be 'bookkeeping commit'`;
`to contain 'each within the limits it and `CLAUDE.md` state ...'`. The callers and
claim assertions passed at once, since the text already said both; their mutants
show that they bite.

Hand mutants, restored by copy, all killed: M6 (in `CLAUDE.md`, and in `agent.ts`),
M20, M21, M22, M23.

Checks: the seven doc-test files and `deliver-lib.test.mjs`, 200 tests passed;
`tsc --noEmit` and eslint clean. `npm run verify`, `mutant` and e2e not run.
