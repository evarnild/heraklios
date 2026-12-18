<!-- generated-by: heraklios/build-plan@0.2.0 -->
# §104 plan — The owner approves from a review report and an agent-run live check, and rarely reads the diff

Intent: [intent.md](intent.md) · Spec: [spec.md](spec.md)

Approved before any code exists. If the plan turns out wrong mid-execution,
stop, fix the plan, and re-approve — don't push through.

## Goal

Change the process so that the owner approves from `review.md` alone at
every tier (spec B1 to B9), and so that an owed live check is run by a fresh
`heraklios-live-checker` agent whose evidence the owner approves from a
private page (B10 to B24). Most of the change is policy and skill text; the
code is three small, tested additions to `scripts/` and two confirm texts in
`tools/orchestrator/`. The intent's outcome is met when the documents agree
on the new meaning of `live_checked:` and of `escalate`, the scripts accept
and count the new header lines, and one real `/live-check` run (AC11) shows
what the agent could and could not do.

## Risks

- **Two rules that disagree.** The old sentences ("an agent's browser run …
  never the check", "you read the diff", "owner reads the diff") are spread
  over nine files. One left behind gives the next agent two rules (spec I3).
  Subtask 7 greps for every one of them (AC1, AC9).
- **Tests that pass whatever the code does.** The new header checks are
  small string checks; each needs a negative case (a bad value FAILs) and a
  positive one, so a mutant that drops the check is killed.
- **Sampling counted wrong.** `sampleDue` counts `verdict === 'attest'` only
  (`scripts/scan-lib.mjs:137`). Widening it to `escalate` changes which
  change is "due" for every future review; the tests must pin the count on a
  mixed fixture, including a `diff-read: needed` review that is skipped.
- **The skills are prompts, not code.** `/auto`, `/review` and `/live-check`
  can only be proven by reading and by AC11's real run. The review's pass 1
  reads them against each B; AC11 is the only runtime proof, which is why the
  live check is owed (rule 3).
- **Stale line citations.** All line numbers below are on `d62476b`; the
  implementer re-checks them before editing.
- **The lint cap.** No new warnings; `intent-check-lib.mjs` (375 lines) and
  `scan-lib.mjs` (182) stay under 500.
- **The orchestrator's tests assert the confirm texts**
  (`orchestrator-lib.test.mjs:304-307`, `:122-127`): change the text and the
  test together.
- **Subagent tools.** The live checker drives the browser with Playwright
  from Bash, not through MCP tools a subagent may lack (spec Assumptions).
  Chromium must be installed (`npx playwright install chromium`, once per
  machine, `CLAUDE.md`).

## Verified against the codebase

Re-read on `main` at `d62476b`.

- `REVIEW-POLICY.md:11` — `## Tiers`; `:28` — the Reviewed row: "same report,
  plus you read the diff | full read, then merge"; `:30` — "**Approving
  means:**"; `:50` — `### Against rubber-stamping`, with the sampling
  sentence; `:70` — `## Live checks`; `:72` — "A **live check** is you
  running it"; `:106` — "**An agent's browser run is evidence, not the
  gate.**"; `:114` — `## Merging`; `:224` — `## The report`; `:236` —
  `sampled: no` in the template; `:258` — the template's `## Live check`.
- `intents/README.md:67` — `## Gates`; `:77` — the live-check row: "you ran it
  yourself and saw what `review.md` → `## Live check` said you should";
  `:87` — `## Who edits what`; `:114-116` — the orchestrator's Auto resume list
  (`live check owed`, "means \"I have read the diff\""); `:138-139` — "An
  agent's own browser run or a passing `npm run e2e` is never the check."
- `CLAUDE.md:102-104` — "The owner runs the live check; … An agent's own
  browser run is evidence, never that gate."; `:155-158` — the orchestrator
  Auto list with "I have read the diff".
- `sdlc.md:52` — step 5, Review; `:59-60` — "go to … your diff read, the live
  check or the ship"; `:76` — "Your diff read and the live check then cover
  the"; `:101` — step 6, Approve and merge; `:115` — "say in the same message
  that you ran the live check"; `:122` — `## Running the steps on their own:
  /auto`; `:143` — "read the diff; your next `/auto <id>` goes on"; `:180` —
  sampling.
- `.claude/skills/review/SKILL.md:6` — `version: 0.2.0`; `:70` — step 4,
  Write `review.md`; `:86-87` — verdict rule ("`escalate` if the tier is
  Reviewed"); `:88-94` — live-check text ending "it never replaces the
  owner's check"; `:106-111` — `sampled:` ("only if the verdict is
  `attest`"); `:112` — step 5, "read the diff too (Reviewed)".
- `.claude/skills/auto/SKILL.md:6` — `version: 0.2.0`; `:96` — resume table,
  `escalate` row ("means \"diff read\""); `:97` — `live check owed` row;
  `:192-195` — "**`escalate`**: always stop, `auto_stopped: escalate, owner
  reads the diff`"; `:208` — "so that the owner's diff read and the live
  check"; `:269-275` — "**The live check (B8).**"; `:289` — "`escalate` after
  the owner's diff read"; `:327` — step 10, safety rules.
- `.claude/skills/deliver/SKILL.md:32-37` — `--live-checked` only when "the
  owner's message … says they ran the live check"; "Never add it … from your
  own browser run."
- `.claude/agents/heraklios-reviewer.md:139-149` — live-check paragraph: "that
  is evidence, never the owner's live check"; frontmatter `tools: Read, Grep,
  Glob, Bash`, `model: opus` (`:1-5`).
- `.codex/agents/heraklios-reviewer.toml:1-5` — `name`, `description`,
  `sandbox_mode = "read-only"`, `developer_instructions = """`; `:36-40` — the
  live-check text, "never the owner's live check".
- `scripts/intent-check-lib.mjs:221` — `checkLiveCheck({ review, metadata,
  intentDir }, errors);` inside `checkChange`; `:257` — `const
  LIVE_CHECK_VALUES = ['owed', 'not-needed'];`; `:265-277` — `checkLiveCheck`;
  `:285-293` — `parseReviewHeader` (every `key: value` line before the first
  `## ` or `# Round`).
- `scripts/intent-check-lib.test.mjs:271` — `describe('parseReviewHeader'`;
  `:308` — `describe('live checks'`.
- `scripts/scan-lib.mjs:121-122` — `SAMPLE_EVERY = { auto: 3, manual: 5 }`;
  `:133-141` — `sampleDue`, filtering `r.verdict === 'attest'`; `:149-160` —
  `parseReviewFields` (`verdict`, `tier`, `round`, `sampled`, `run`);
  `:171-182` — `sampleDueCommand`, printing "nth attested".
- `scripts/scan-lib.test.mjs:150` — `describe('sampleDue …'`; `:195` —
  `describe('parseReviewFields …'`; `:222` — `describe('sampleDueCommand'`.
- `scripts/sdlc-scan.mjs:57` — `review = parseReviewFields(text);`; `:165` —
  prints each review's fields.
- `tools/orchestrator/orchestrator-lib.mjs:106` — `if (verdict === 'escalate')
  return owner('Decide the escalated findings');`; `:108` — `owner('Run the
  live check, then record it', 'live_checked')`; `:246` — `live check owed`
  confirm tail "once you have run the live check and it passed"; `:247` —
  `escalate` tail "It ALSO means \"I have read the diff\"".
- `tools/orchestrator/orchestrator-lib.test.mjs:122-127` — asserts "Run the
  live check, then record it"; `:304-307` — asserts "I have read the diff";
  `:309-313` — the `live check owed` confirm.
- `package.json` — `"e2e": "playwright test"`, `"@playwright/test": "^1.64.0"`.
- `docs/runbook.md:9` — `## 1. Agent workflow`; the last section is `:334`
  (`## 6. …`).
- `scripts/size-baseline.json` — none of the touched code files is listed
  (all under 500 lines); `eslint.config.js:146` — `max-lines` off for tests.

## Where this goes

- **Modules touched:** `REVIEW-POLICY.md`, `intents/README.md`, `CLAUDE.md`,
  `sdlc.md`, `docs/runbook.md`; `.claude/skills/review/SKILL.md`,
  `.claude/skills/auto/SKILL.md`, `.claude/skills/deliver/SKILL.md`;
  `.claude/agents/heraklios-reviewer.md`, `.codex/agents/heraklios-reviewer.toml`;
  `intents/_templates/` (none: the report template lives in
  `REVIEW-POLICY.md`); `scripts/intent-check-lib.mjs` and its test;
  `scripts/scan-lib.mjs`, `scripts/sdlc-scan.mjs` and the scan test;
  `tools/orchestrator/orchestrator-lib.mjs` and its test.
- **New modules:**
  - `.claude/skills/live-check/SKILL.md` — the coordinator's `/live-check
    <id>`: launch the live checker, re-check two steps, publish the page,
    write `## Live check` (B13 to B18, B21).
  - `.claude/agents/heraklios-live-checker.md` and
    `.codex/agents/heraklios-live-checker.toml` — the fresh agent that runs
    the steps from the spec's ACs and the review's step list and records
    evidence (B13 to B16).
- **Why there:** the policy and skills are where every process rule already
  lives; the header checks join `checkLiveCheck` in `intent-check-lib.mjs`
  because that is the one place `check:intent` reads a review header
  (`docs/architecture.md` principle 4: tooling stays in `scripts/` and
  `tools/`); sampling stays in `scan-lib.mjs` beside `sampleDue`. No game
  code moves.
- **Budget lines:** none.

## Subtasks

1. **Header checks in `check:intent`** (AC3, AC5). In
   `scripts/intent-check-lib.mjs`, next to `checkLiveCheck`, add
   `checkReviewHeaderValues({ review, intentDir }, errors)`, called from
   `checkChange` beside it: `diff-read:` absent, `not-needed`, or matching
   `/^needed — \S/` (an em dash, or ` - ` accepted too: say which in the
   error); `sample-result:` absent, `clean`, or `/^found — \S/`. Any other
   value is an error naming the file and the allowed forms. Tests in
   `intent-check-lib.test.mjs`, a new `describe('review header values (§104)'`.
2. **Sampling over both tiers** (AC4, AC5). In `scripts/scan-lib.mjs`:
   `parseReviewFields` also returns `diffRead` (`not-needed`, `needed` or
   null, from `parseReviewHeader`) and `sampleResult` (`clean`, `found` or
   null); `sampleDue` counts reviews whose verdict is `attest` **or
   `escalate`**, skipping `diffRead === 'needed'`; `sampleDueCommand`'s line
   says "nth approved … change" (not "attested"). The doc comments at
   `:121-132` follow. `sdlc-scan.mjs` prints `diff-read` and `sample-result`
   with each review and a "Sampled reads" line (sampled, clean, found).
   Tests in `scan-lib.test.mjs`: a mixed fixture (attest, escalate, rework,
   `diff-read: needed`, the other run kind, the excluded id).
3. **The policy** (AC1, AC2, AC9, B1 to B12, B17 to B20, I1, I2).
   `REVIEW-POLICY.md`:
   - the tier table's "What happens"/"What you do" columns per B1, B2, B4,
     B5, with the I1 comment above the table;
   - "Approving means" reworded (B1), keeping its last two sentences;
   - "Against rubber-stamping": sampling over both tiers and `diff-read:
     needed` excluded (B8); the sampled-read record (B9);
   - "Live checks": what one is now (the agent runs it, the owner approves),
     the step tags (B11), owner-only reasons (B12), the fresh agent (B13),
     the evidence and page (B15, B17), a failed step (B18), the approval and
     the new meaning of `live_checked:` (B19, B20), I2's plain statement on
     independence; the "agent's browser run is evidence, not the gate"
     bullet replaced; "When the smoke suite stands in" kept (B10);
   - "The report": `diff-read:` (and the optional `sample-result:`) in the
     header, `## The change`, `## Read before approving` (required on
     Reviewed, with the second reading's answers), and the `## Live check`
     format (`result:`, one line per step with tag and result, page link);
   - what `escalate` means (B7).
4. **`/review` and the reviewer agents** (AC2, AC6). `.claude/skills/review/
   SKILL.md` (bump to `0.3.0`): step 4 writes `## The change`, `## Read
   before approving` and `diff-read:`; on the Reviewed tier, it launches the
   second reading (B5: a fresh `heraklios-reviewer` given only the B4 hunks,
   the spec and the plan, not the first report) and records each answer;
   the live-check paragraph tags each step (B11) and drops "it never
   replaces the owner's check"; `sampled:` follows B8 (attest or escalate);
   step 5's "read the diff too (Reviewed)" becomes "read `## Read before
   approving`", and "read the diff" only with `diff-read: needed`.
   `.claude/agents/heraklios-reviewer.md:139-149` and
   `.codex/agents/heraklios-reviewer.toml:36-40` say the same.
5. **The live checker and `/live-check`** (AC7, AC8). Write
   `.claude/agents/heraklios-live-checker.md` (`tools: Read, Write, Bash,
   Glob, Grep`; `model: opus`) and its `.codex/agents/` twin (in the
   reviewer twin's format, `sandbox_mode = "workspace-write"` limited by its
   instructions to the evidence folder) with: the brief's contents and the
   reading restriction (B13); the dev server and Playwright script outside
   the repo (B14); the per-step record and `result.md` (B15); the safety
   rules (B16). Write `.claude/skills/live-check/SKILL.md` (`version:
   0.1.0`, `review-tier: reviewed`): preconditions (coordinator, current
   review says `owed`, nothing heavy running), the brief, the evidence folder
   `../heraklios-wt/live-checks/<id>-r<round>/`, the coordinator's re-run of
   one pass and one fail step (B17; mismatch → `re-check mismatch`), the
   private page via the artifacts server's `publish_files` (images and
   recordings as files), the `## Live check` write and commit on the branch,
   and B18's finding rule.
6. **`/auto`, `/deliver`, the orchestrator** (AC8, AC10, B22 to B24).
   `.claude/skills/auto/SKILL.md` (bump to `0.3.0`): step 5's `escalate`
   item per B22 (stop only with `diff-read: needed`); step 7's live check
   per B23 (run `/live-check <id>`, then stop with the page link; a `fail`
   goes to rework first); the resume table's `escalate` and `live check owed`
   rows; `:208` and `:289`'s "owner's diff read". `.claude/skills/deliver/
   SKILL.md:32-37`: `--live-checked` when the owner's message approves the
   live-check result (or says they ran it). `tools/orchestrator/
   orchestrator-lib.mjs`: `:106` → `owner('Read the report\'s Read before
   approving')` when `diff-read` is not `needed`, else today's text; `:108`
   → `'Approve the live-check result, then record it'`; `:246` → "once you
   have approved the live-check result"; `:247` → "It ALSO means \"I have
   read the report (and the diff, if it asks for one)\"". Tests updated with
   the texts, plus one for `diff-read: needed` at `:106`.
7. **The rest of the documents, then the sweep** (AC1, AC9).
   `intents/README.md` (`:77` gate row, `:114-116`, `:138-139`), `CLAUDE.md`
   (`:102-104`, `:155-158`, and the skill list in "How work flows" gets
   `/live-check`), `sdlc.md` (`:59-60`, `:76`, step 6 at `:101-121`, `:143`,
   `:180`). Then grep, over those files, `REVIEW-POLICY.md`, `.claude/`,
   `.codex/` and `tools/orchestrator/`: "plus you read the diff", "owner reads
   the diff", "read the diff too", "never the check", "never that gate",
   "you ran it yourself", "once you have run the live check", "never the
   owner's live check". Each hit is either gone or is the `diff-read: needed`
   case; paste the grep in `## Progress`.
8. **AC11's trial run — the coordinator, not the implementer.** After review
   rounds reach attest or escalate and KonMari has run, the coordinator runs
   the new `/live-check` (from this branch's worktree) against the owed
   intent named in spec AC11, and writes its findings into
   `docs/runbook.md` as a new section ("7. What the live checker can and
   cannot do"), committed on the branch as a separate change the review
   round after it reads. This is §104's own live check (rule 3); the owner
   approves it.

## Tests

- **`checkReviewHeaderValues`** (subtask 1): `diff-read: not-needed` passes;
  `diff-read: needed — five hunks across save and undo` passes; `diff-read:
  needed` (no reason) FAILs; `diff-read: yes` FAILs; absent passes (old
  reports); `sample-result: clean` and `found — §105` pass;
  `sample-result: ok` FAILs. Mutants: drop the call in `checkChange`
  (killed by the FAIL cases); accept any `needed…` (killed by the no-reason
  case); swap the two allowed lists (killed by `sample-result: clean`).
- **`parseReviewFields`** (subtask 2): returns `diffRead: 'needed'` for
  `diff-read: needed — x`, `'not-needed'`, and null when absent or after the
  first `## `; `sampleResult` likewise. Mutant: read `diff-read` with the
  whole-text regex instead of the header (killed by a `diff-read:` line
  placed under `## Findings`).
- **`sampleDue`** (subtask 2): on a fixture of auto reviews [attest,
  escalate, rework, escalate + `diff-read: needed`, attest(manual), the
  excluded id's escalate], `nth` is 3 for `auto`, so `due` is true. Mutants:
  `attest` only (nth 2, killed); not skipping `needed` (nth 4, killed); not
  excluding the id (killed by the excluded review); counting the other run
  kind (killed).
- **`sampleDueCommand`**: the printed line says "approved".
- **Orchestrator** (subtask 6): `reviewStep` for `escalate` without and with
  `diff-read: needed` gives the two texts; `live check owed` gives "Approve
  the live-check result"; the two confirm tails contain the new phrases.
  Mutant: ignore `diff-read` at `:106` (killed by the `needed` case).
- **Skills, policy, agents:** no unit test can prove a prompt. Review pass 1
  reads each against its B; subtask 7's grep proves AC1 and AC9; AC11's run
  proves the live checker works.

## Validation

- `npm run verify` green.
- `npm run check:intent` PASS on `feat/104-report-first-review-agent-live-check`
  (or ROUTE with a reason in `review.md`).
- `npm run e2e`: not called for by the paths (no `src/scenes/**`,
  `src/ui/**`, `src/main.ts`, `e2e/**`).
- **Live check: owed by rule 3** (an agent run and a published page only a
  live run can show). Steps: subtask 8, whose result page the owner approves;
  the owner also runs one owner-only step if the trial has none, to see the
  hand-over work (for example, judging one `agent, owner judges` step from
  the recording).

## Assumptions I made

- **The second reading (B5) is launched by `/review`, not by `/auto`**, so a
  manual `/review` gets it too; `/auto` step 5 only names it.
- **`/live-check` publishes through the artifacts MCP server** the
  coordinator has (`publish_files`, private by default). If that server is
  unavailable, the skill writes the page as a local HTML file in the
  evidence folder and links it; it does not publish elsewhere.
- **The Codex live-checker twin** gets `workspace-write`, because it must
  write evidence and a scratch script; its instructions limit writes to the
  evidence folder. The Claude agent has no tool restriction for paths, so the
  same limit is a rule in its prompt.
- **`diff-read: needed —` accepts an em dash or ` - `**, as the owner may type
  either; the error message shows the em-dash form.
- **The trial (subtask 8) runs after the review rounds**, so the review reads
  the skill as written; its runbook section is then reviewed in a later
  round, which counts against the cap.
- **Leftover worktrees.** `npm run sessions` lists §73, §83, §85 and §86
  worktrees whose work is already merged on GitHub's `main`. They do not
  block this plan, and removing them is the owner's call.

## Progress

<!-- The implementer appends here, one entry per phase: date, commits, what
shipped, test counts, anything that diverged from the plan. Nothing above
this line is the implementer's to edit. -->

### 2026-12-18 — subtasks 1 to 7 (subtask 8 is the coordinator's)

Commits: d8b95a4 (header checks), e5d5bb2 (sampling and scan), 237c86e
(REVIEW-POLICY.md), d31c495 (/review and reviewer agents), 1dfad47 (live
checker agent, its Codex twin, /live-check), 7fe4ef1 (/auto, /deliver,
orchestrator), 7a752e6 (README, CLAUDE.md, sdlc.md, intents/README.md).

Shipped: `checkReviewHeaderValues` in `scripts/intent-check-lib.mjs` (`diff-read:`
and `sample-result:`, em dash or ` - `); `parseReviewFields` returns `diffRead`
and `sampleResult`, `sampleDue` counts `attest` and `escalate` and skips
`diff-read: needed`, `sampledReads` and the scan's "Sampled reads" line,
`sampleDueCommand` says "approved"; the policy, both reviewer agents, `/review`
and `/auto` (0.3.0), `/deliver`, the new `/live-check` skill and the
`heraklios-live-checker` agent and twin; orchestrator `reviewStep` and the two
confirm texts. Tests: 2025 passed, 2 skipped (was 2018 before this work: +7 in
`intent-check-lib.test.mjs`, `scan-lib.test.mjs` and `orchestrator-lib.test.mjs`).
Lint: 17 warnings, unchanged cap.

Subtask 7 grep (REVIEW-POLICY.md, intents/README.md, CLAUDE.md, sdlc.md,
README.md, .claude/, .codex/, tools/orchestrator/, docs/*.md) for "plus you
read the diff", "owner reads the diff", "read the diff too", "never the check",
"never that gate", "you ran it yourself", "once you have run the live check",
"never the owner's live check", "never replaces the owner": only two hits, both
the stop-reason text `escalate, owner reads the diff` kept on purpose for
`diff-read: needed` (spec B22): `tools/orchestrator/orchestrator-lib.test.mjs:313`
and `tools/orchestrator/server.test.mjs:477`.

Divergences: none from the plan. Small additions: `sampledReads` helper in
`scan-lib.mjs` (tested) for the "Sampled reads" line; README.md's one Auto
confirm sentence updated; `/auto` step 11's sampling sentence says "approved".

### 2026-12-18 — Round 1 rework

Commits: ab0f0ea (orchestrator: an escalate is treated like attest), 5e04080
(sample-result `''` test), 5799b3e (second reading, Playwright import,
live-check mismatch, wording), plus this entry. Verify: 128 files, 2028 passed
and 2 skipped; lint 17 warnings, cap unchanged. `it(` count changes against
`main`: intent-check-lib 58 to 63, scan-lib 28 to 34, orchestrator-lib 51 to
55 (this rework added 4 there: three `escalate` step cases split out of the
old one, minus one, plus the `live check mismatch` launch test). The earlier
"was 2018" figure was unverifiable and is dropped.

Findings and their resolutions:

- MEDIUM 1 (second reading): `/auto` step 5.4 has the coordinator launch the
  fresh `heraklios-reviewer` (only the B4 hunks, spec, plan) when it writes
  `review.md`, and record answers before commit; 5.5 says "you ran it at 5.4";
  `/review` step 4 says the coordinator launches it (in a manual run too),
  since the reviewer agent cannot launch agents.
- MEDIUM 2: reading restriction added to `.claude/agents/heraklios-reviewer.md`
  and `.codex/agents/heraklios-reviewer.toml`.
- MEDIUM 3: both live-checker files now load Playwright by the worktree's
  absolute path. The package that resolves in this repo is `playwright`
  (`node_modules/playwright`, with `@playwright/test` beside it). Scratch probe
  outside the repo (`.../scratchpad/pw-probe.mjs`, run from the scratchpad with
  the worktree path as an argument): `createRequire('<wt>/package.json')('playwright')`
  gives `typeof chromium` = `object` (a BrowserType; there is no `function`);
  `import(pathToFileURL('<wt>/node_modules/playwright/index.mjs').href)` gives
  `object` too; `chromium.launch()` works (version 156.0.8078.4).
- MEDIUM 4: `intents/_templates/metadata.yml` live_checked comment updated.
- MEDIUM 5 (owner decision, round 1: "like attest"): `reviewStep` treats an
  `escalate` without `diff-read: needed` exactly like `attest` (the
  `live_checked` gate step when owed and unrecorded, else ship); only
  `diff-read: needed` gets "Read the diff (the report asks for it)". This
  differs from plan subtask 6's prescribed text; plan.md above this section is
  untouched. Tests: escalate with owed gives the gate step, escalate with no
  live check gives ship, escalate with the gate recorded gives ship, escalate
  with `needed` gives the read-the-diff step. CLAUDE.md, `intents/README.md`,
  `sdlc.md` and README.md describe the escalate click only in terms that still
  hold, so need no change.
- MEDIUM 6 (owner decision, round 1: "separate reason"): `/live-check` stops
  with `live check mismatch`; `/auto`'s resume table has a new row (re-run
  `/live-check`, step 7, same round, no new round); the `re-check mismatch`
  row stays for the review re-check. `autoLaunch('live check mismatch')` is
  allowed with the generic "redo the step that stopped" tail (new test).
  CLAUDE.md and `sdlc.md` stop-reason lists and the policy name it.
- LOW REVIEW-POLICY.md "approved its live-check result" and "A live check does
  not change the verdict": done.
- LOW mutant I10: `''` added to the failing sample-result values. Proof:
  backup by copy of `scripts/intent-check-lib.mjs`, line 298
  `sample !== undefined && ` changed to `sample && `, `npx vitest run scripts/`:
  `1 failed | 524 passed (525)`, failing test "accepts sample-result: clean and
  found — <what>, and fails other values"; restored by copy, 525 passed.
- LOW `/live-check` step 2: the coordinator's re-run uses the agent's script
  and a temporary `HERAKLIOS_SAVES_DIR` under the evidence folder.
- Worth a look: (a) sampling shift accepted and stated in the policy's
  sampling paragraph; (b) `/live-check` evidence path is now
  `../heraklios-wt/live-checks/<id>-r<round>/` relative to the main checkout;
  (c) brief says "spec acceptance criteria, or otherwise `intent.md`'s outcome"
  in `/live-check` and in the policy's B13 paragraph; (d) mutant X1 (the
  "Sampled reads" print in `scripts/sdlc-scan.mjs`) left alone: untested CLI
  glue, like the other prints; `sampledReads` is tested.
- Wider old-wording grep (REVIEW-POLICY.md, intents/README.md,
  `intents/_templates/`, CLAUDE.md, sdlc.md, README.md, AGENTS.md, `.claude/`,
  `.codex/`, `tools/orchestrator/`, `docs/*.md`) for the eleven phrases: three
  hits, all the `diff-read: needed` case or its stop-reason text:
  `orchestrator-lib.test.mjs:140` (the needed test name), `:331` and
  `server.test.mjs:477` (`escalate, owner reads the diff`).

Divergences: the two owner decisions above; AC11 (the real `/live-check` run)
is still the coordinator's.

### Round 2 rework (2026-12-18) — 4997975

- LOW "Needs rework:" mutant R1 (drop `verdict === 'escalate' && ` at
  `orchestrator-lib.mjs:108`) survived. Added a test next to the escalate
  cases in `orchestrator-lib.test.mjs`: an `attest` header with
  `diff-read: needed — x` and `live-check: owed`, live_checked unrecorded,
  gives the `live_checked` step. Proof: file backed up by copy, mutant
  applied, `npx vitest run tools/orchestrator/` gave 1 failed | 128 passed
  (the new test failed), restored by copy, `git diff` on the file empty.
- Worth a look: `.claude/agents/heraklios-live-checker.md` and
  `.codex/agents/heraklios-live-checker.toml` now say "or otherwise
  `intent.md`'s outcome", matching `/live-check` and REVIEW-POLICY.md.
- Third LOW (a gate on the `diff-read: needed` step) left alone: owner decision.
- `npm run verify` green: 128 files, 2029 passed | 2 skipped; lint 17
  warnings, cap unchanged. `check:intent` FAILs only on the owed, unrecorded
  live check (the owner's gate). Divergences: none.
