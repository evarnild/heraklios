<!-- generated-by: heraklios/spec@0.1.0 -->
# §104 spec — The owner approves from a review report and an agent-run live check, and rarely reads the diff

Accepted intent: [intent.md](intent.md)

Written against `main` at `81dcce4` (a local `main` 402 commits behind
GitHub); its citations were re-checked on `d62476b`, GitHub's `main`, when
the intent moved from §92 to §104. Only the id, the counts and AC11's
candidate changed.

The owner's decisions in the question round (2026-12-18), used throughout:

- **Q1 diff reads:** "Report only, everywhere": no diff read at merge, on
  Reviewed paths too. The report quotes the risky hunks, and post-merge
  sampling is the safety net.
- **Q2 who checks:** "Fresh agent, spec only": a new agent that never saw the
  diff or the review runs the steps from the spec's acceptance criteria and
  the review's step list, and records evidence. The owner approves that
  evidence.
- **Q3 visual steps:** "From my screenshots/GIFs": the agent does the steps
  and records screenshots and short recordings. The owner judges from those,
  and opens the game only if the evidence is not enough.
- **Q4 evidence:** "Private page + review.md": a private artifact page holds
  each step, who did it, what was seen, and the screenshots and recordings.
  `review.md`'s `## Live check` holds the summary, the result of each step and
  the link. Nothing heavy is committed.

## Sources that apply

| Source | What it settles |
| --- | --- |
| `REVIEW-POLICY.md` → "Tiers" | today's Reviewed tier: "same report, plus you read the diff"; "any CRITICAL/HIGH finding … escalates to Reviewed"; "nothing lowers a tier automatically" |
| `REVIEW-POLICY.md` → "Against rubber-stamping" | sampling: "Every fifth attested manual change, and every third attested auto-run change … gets a full diff read after merge" |
| `REVIEW-POLICY.md` → "Live checks" | "A **live check** is you running it"; "An agent's browser run is evidence, not the gate. … the point is a check by someone other than the model that wrote and reviewed the code" |
| `intents/README.md` → "Gates" | `live_checked: <date>` means "you ran it yourself and saw what `review.md` → `## Live check` said you should" |
| `intents/README.md` → "Who edits what" | "For `live_checked:` you run the check; an agent records it only after you say you ran it. An agent's own browser run or a passing `npm run e2e` is never the check." |
| `CLAUDE.md` → "How work flows" | "The owner runs the live check … An agent's own browser run is evidence, never that gate." |
| `.claude/skills/auto/SKILL.md` step 5, item 5 | "**`escalate`**: always stop, `auto_stopped: escalate, owner reads the diff`" |
| `.claude/skills/auto/SKILL.md` step 7 | "On `live-check: owed`, stop with `auto_stopped: live check owed` … The owner runs them." |
| `tools/orchestrator/orchestrator-lib.mjs:246-247` | the Auto confirm text: "once you have run the live check and it passed"; for `escalate`: "It ALSO means \"I have read the diff\"" |
| `scripts/intent-check-lib.mjs:285` | `parseReviewHeader`: any `key: value` line before the first `## ` is a header field |
| `intents/29-grid-live-check-counts/intent.md` | counting live checks and what they found, left to §29 |

## Behaviour

### A. The report replaces the diff read (Q1)

- **B1. No diff read at merge.** At every tier, the owner approves from
  `review.md`. `REVIEW-POLICY.md`'s tier table says so: Attested is "read the
  report"; Reviewed is "read the report, including `## Read before
  approving`". "Approving means" is reworded to the report and its quoted
  hunks, keeping "If in doubt, read the code; nothing stops you" and "The AI
  missing something is not a defence."
- **B2. Tiers stay, and keep what they decide for the agents.** The three
  tiers, the path table and the raising rules (paths, `review_tier:`, a
  CRITICAL or HIGH finding) are unchanged. A Reviewed change now gets more
  from the agents instead of a read from the owner: B4 and B5. The rule
  "nothing lowers a tier automatically" stays.
- **B3. A plain summary of the change.** Every report has a `## The change`
  section, after the header: per changed file (or group of files), what it
  does now that it did not do before, in plain words, with the spec B or AC
  (or plan step) it serves. A file the reviewer cannot tie to a B, an AC or a
  plan step is a pass-1 finding, as today.
- **B4. `## Read before approving` on the Reviewed tier.** A Reviewed report
  quotes, inline, every hunk that carries the risk that made it Reviewed: each
  hunk touching a Reviewed path (save format, undo, rule tables,
  `docs/research/**`, `REVIEW-POLICY.md`, lint
  guardrails, `.claude/agents/**`, `.codex/agents/**`, `.claude/skills/**`,
  `.claude/settings.json`; for the generated `src/data/map.ts`, a summary of
  which hexes changed instead of the text), and the hunk that fixed each HIGH or CRITICAL
  finding of the run. Each quote is the diff as it is (file and line range,
  no tidying), followed by one or two sentences: what it does, and why it is
  right (the test that proves it, or the rule or policy text it implements).
  An Attested report may have the section; it is not required.
- **B5. A second reading of the Reviewed hunks.** On the Reviewed tier, the
  coordinator gives the hunks of B4 to a fresh `heraklios-reviewer` that has
  not seen the first report, with the spec and plan, and asks it only whether
  each hunk is correct and complete. Its answers go under `## Read before
  approving`, one per hunk ("second reading: agrees" or its objection). An
  objection is a finding of the round, with "Needs rework:" or "Needs
  decision:" like any other.
- **B6. `diff-read:` in the header.** Every report's header gets a line
  `diff-read: not-needed` or `diff-read: needed — <reason>`. `needed` is for
  the rare change the reviewer cannot make reviewable through the report: the
  risk is spread over more hunks than B4 can usefully quote (more than about
  ten), or the change is a redesign whose correctness is the whole shape, not
  any hunk. The owner reads the diff then, as today. `needed` is never set to
  pass an open finding on to the owner: an open finding is a finding.
- **B7. What `escalate` means now.** The verdict values stay (`attest`,
  `escalate`, `rework`), so the scan keeps counting them. `escalate` now means
  "Reviewed tier, no finding needs rework, read `## Read before approving`";
  with `diff-read: needed`, it also means "read the diff".
- **B8. Sampling is the safety net, for both tiers.** After merge, every
  fifth manual change and every third auto-run change gets a full diff read
  by the owner, now counted over attested and reviewed changes together
  (today, attested only; reviewed changes were all read). `npm run sdlc:scan
  -- --sample-due` counts both tiers. A change with `diff-read: needed`
  already had its read and is not counted.
- **B9. A sampled read records what it found.** When the owner has done a
  sampled read, the coordinator writes, on the owner's report of it, a header
  line `sample-result: clean` or `sample-result: found — <what>` in that
  intent's `review.md` on `main` (committed as `§<id>: sampled read
  recorded`). A defect found opens a fix intent with `follows_up: <id>`, as
  today. A sampled read is not a gate.

### B. The agent runs the live check (Q2, Q3, Q4)

- **B10. When one is owed is unchanged.** `/review` decides `live-check:
  owed` or `not-needed` by rules 1 to 3 and "When the smoke suite stands in",
  as today. The smoke-suite exception stays as it is: when it applies, no
  live check runs at all.
- **B11. Each step says who can do it.** When owed, `## Live check`'s steps
  are written as today (command, port, shortcut or seed, what to do, what to
  see), and each step is tagged with one of:
  - `agent`: the agent does it and the evidence settles it (a text, a state,
    a refusal, a file, an exit code);
  - `agent, owner judges`: the agent does it and records it; the owner judges
    the evidence (how it looks or moves: "acceptably sharp", "as smooth as",
    "enough map visible");
  - `owner only`, with the reason from B12.
- **B12. What only the owner can do.** A step is `owner only` when it needs:
  - an interactive Claude Code session, its permission prompts or its hooks
    as they fire in that session;
  - the owner's own settings or machine state outside the repo and its
    worktrees (`~/.claude/settings.json`, other installed programs);
  - launching a real Claude session (the orchestrator's Implementer, Review
    or Auto, any `/api/sessions` call), in any checkout;
  - a judgement the owner, having seen the evidence, says the evidence cannot
    settle (B19);
  - anything outside the safety rules of B16.
  Everything else is the agent's, including the orchestrator page and its
  gate buttons **in a disposable clone** whose push URL is disabled, which is
  how §52, §58 and §71's checks were set up.
- **B13. A fresh live-check agent runs it.** A new agent,
  `heraklios-live-checker` (`.claude/agents/`, with its `.codex/agents/`
  twin), is launched by the coordinator. Its brief holds only: the intent's
  `spec.md` acceptance criteria (or, for a fix or refactor, `intent.md`'s
  outcome), `review.md`'s `## Live check` section, the worktree path and its
  dev port, the commit to check, and the evidence folder. It is told not to
  read the diff, `plan.md`, `konmari.md` or the rest of `review.md`. It never
  edits the worktree's tracked files.
- **B14. How it drives the game.** It starts the dev server itself (the
  worktree's port, `HERAKLIOS_SAVES_DIR` set to an empty temporary folder),
  and drives the page with a scratch Playwright script it writes outside the
  repo (Playwright is already a dev dependency: `@playwright/test`), using the
  same means as `e2e/`: test-mode shortcuts, canvas clicks, and
  `window.__heraklios` for reading state. For a step that is a command, it
  runs the command. It stops every process it started, and only those.
- **B15. What it records.** For each step: the tag, what it did, what it saw,
  `pass`, `fail` or `not done (owner only)`, and the evidence: at least one
  screenshot per `agent` step that shows something on screen, and a recording
  (Playwright video) for every step about motion or timing. Every file goes
  into the evidence folder outside the repo, named after the step. It writes a
  short `result.md` there with the same table, and returns it.
- **B16. Safety rules in its brief.** Those of `/auto` step 10, plus: never
  touch a real `saves/` folder; never push from any checkout, and set a
  clone's push URL to `DISABLED` before anything else; never launch a Claude
  session; never edit `~/.claude/` or any settings outside the clone; never
  record a gate.
- **B17. The coordinator publishes the result.** The coordinator re-runs at
  least one `fail` step and one `pass` step itself, to check the agent's
  account (a mismatch is the `re-check mismatch` stop). It then publishes a
  **private** artifact page: the intent, the commit checked, one block per
  step (tag, who did it, what was done, what was seen, result, screenshots
  inline and recordings), and the owner-only steps with their instructions.
  It writes the summary into `review.md`'s `## Live check`: a `result:` line
  (`pass`, `fail`, or `pass pending owner`), one line per step with its tag
  and result, and the page link. It commits the `review.md` change on the
  branch, on top of the reviewed commit (allowed by "Merging", rule 1).
- **B18. A failed step is a finding.** A step the agent marks `fail`, and
  the coordinator's re-run confirms, becomes a finding of the round:
  "Needs rework:" when an AC or the step's "you should see" says what is
  right, else "Needs decision:". Under `/auto` it is handled like a review
  finding (rework and a new round against the cap, or a stop). A step the
  agent could not do for a reason outside B12 (the page would not load, a
  click could not be placed) is reported as `not done` with the reason and
  becomes an `owner only` step; it is not a defect.
- **B19. The owner approves the result.** The owner reads the page, does the
  owner-only steps, and approves or reports a defect. Approval is recorded as
  today's gate, on the owner's words in the conversation:
  `live_checked: <date> by-agent    # owner: "<words>" (agent run, <page link>)`,
  or a bare date written by the owner or the orchestrator button. If the
  evidence for an `agent, owner judges` step is not enough, the owner says so
  and that step becomes `owner only`, to run in the game.
- **B20. The meaning of `live_checked:` changes**, in the same words
  everywhere (`REVIEW-POLICY.md`, `intents/README.md` "Gates" and "Who edits
  what", `CLAUDE.md`, `sdlc.md`, the `/review`, `/auto` and `/deliver`
  skills, the orchestrator's Auto confirm text): "I read the live-check
  result, did the owner-only steps, and approve it." The sentences that say
  an agent's browser run is never the check are replaced: the agent's run is
  the check's evidence, and the owner's approval is the gate.
- **B21. `/live-check <id>`.** A new skill (`.claude/skills/live-check/`,
  coordinator only) does B13 to B18 for an intent whose current `review.md`
  says `live-check: owed`. `/auto` calls it; the owner can also call it by
  hand after a manual `/review`. It runs after the KonMari step, so it checks
  the tidied code, and it runs alone (heavy steps are staggered, `CLAUDE.md`).

### C. `/auto`

- **B22. No escalate stop, unless the report asks for a diff read.** An
  `escalate` verdict with `diff-read: not-needed` goes on, after KonMari, to
  the live check (B23) or the ship stop, like `attest`. The stop report then
  names the tier and points to `## Read before approving`. With `diff-read:
  needed`, the run stops with `escalate, owner reads the diff` as today.
- **B23. The live-check stop carries the result.** On `live-check: owed`,
  `/auto` runs `/live-check <id>` and then stops with `auto_stopped: live
  check owed` (the reason text is unchanged, so `npm run sessions`, the queue
  and the orchestrator keep working). The stop report gives the page link,
  the `result:` line, and the owner-only steps, if any. A `fail` result is
  not a stop: B18 sends it to rework first.
- **B24. Resume is unchanged.** `/auto <id>` after the owner's approval goes
  to the ship stop; after a defect the owner describes, to rework and a new
  round, as today.

## Interpretations

- **I1. "Report only, everywhere" and the Reviewed paths.** The owner chose
  no merge-time read even for the save format, undo, rule tables, the policy
  and the skills. The spec reads it as removing the owner's read, not the
  extra care: B4 and B5 put the extra care on the agents. The comment goes
  above the tier table in `REVIEW-POLICY.md`.
- **I2. Independence (Q2).** The old rule wanted "someone other than the
  model that wrote and reviewed the code". A fresh agent that sees only the
  spec and the steps is not someone else in the sense of a different mind,
  but it does not share the author's or the reviewer's reading of the diff,
  and the owner judges its evidence. The policy says this plainly in the
  "Live checks" section, rather than claiming full independence.
- **I3. "Agent's own browser run is never the check"** (`intents/README.md`)
  is replaced, not kept beside the new rule: two rules that disagree would
  leave the next agent to pick one.

## Acceptance criteria

- **AC1** (B1, B2, B7, I1) — `REVIEW-POLICY.md`'s tier table, "Approving
  means" and "What `escalate` means" say no diff read at merge, the Reviewed
  tier's `## Read before approving`, and `diff-read: needed` as the one
  exception. *Proof:* the review's pass 1 reads them against B1 to B8; a
  `grep` for "plus you read the diff" and "owner reads the diff" in
  `REVIEW-POLICY.md`, `sdlc.md`, `CLAUDE.md`, `intents/README.md` and
  `.claude/skills/` finds only the `diff-read: needed` case.
- **AC2** (B3, B4, B6) — the report template in `REVIEW-POLICY.md` and
  `.claude/skills/review/SKILL.md` has `## The change`, `## Read before
  approving` (required on Reviewed) and the `diff-read:` header line.
  *Proof:* the review reads both; `parseReviewHeader` returns `diff-read`
  from a sample report (test: `scripts/intent-check-lib.test.mjs`).
- **AC3** (B6) — `check:intent` FAILs a current `review.md` with a
  `diff-read:` value other than `not-needed` or `needed — <reason>`, and a
  report without the line passes (old reports). *Proof:* tests in
  `scripts/intent-check-lib.test.mjs`.
- **AC4** (B8) — `npm run sdlc:scan -- --sample-due auto|manual` counts
  attested and reviewed changes together and skips `diff-read: needed`.
  *Proof:* a test in `scripts/scan-lib.test.mjs` with a fixture of both tiers.
- **AC5** (B9) — `sample-result:` is accepted by `check:intent` with the two
  forms, and `sdlc:scan` lists sampled reads and their results. *Proof:*
  tests next to AC3 and AC4.
- **AC6** (B5) — `/review`'s skill and `/auto` step 5 describe the second
  reading on the Reviewed tier, with its brief (hunks, spec, plan, not the
  first report). *Proof:* the review reads both.
- **AC7** (B11, B12, B13, B15, B16) — `.claude/agents/heraklios-live-checker.md`
  and `.codex/agents/heraklios-live-checker.toml` exist with the brief's
  contents, the reading restriction, the step tags, the evidence rules and
  the safety rules. *Proof:* the review reads them against B11 to B16.
- **AC8** (B17, B21, B23) — `.claude/skills/live-check/SKILL.md` exists;
  `/auto` step 7 calls it and stops with the page link. *Proof:* the review
  reads them.
- **AC9** (B20, I3) — every place listed in B20 states the new meaning of
  `live_checked:` and none still says an agent's run is never the check.
  *Proof:* a `grep` for "never the check", "never that gate", "you ran it
  yourself" and "once you have run the live check" over those files finds
  none.
- **AC10** (B22) — `/auto` step 5 stops on `escalate` only with `diff-read:
  needed`. The orchestrator's `escalate` confirm text matches. *Proof:* the
  review reads the skill; the orchestrator's tests for the confirm text.
- **AC11 — the evaluation the owner asked for** (B11 to B19). `/live-check`
  is run for real on an intent whose live check is owed, in its worktree,
  before this intent merges: one open at the time, or else a re-run of the
  most recent merged one (§100's, "choose which unit type to place next"),
  checked out at its merge commit in a throwaway worktree. The page it
  publishes shows each step tagged, the agent's evidence, and which steps
  were left to the owner and why. *Proof:* this is §104's own live check
  (below): owed by rule 3, a real agent run that no test can show. The page
  link goes into §104's `review.md`. The run's findings also go
  into `docs/runbook.md`: which step kinds the agent could do in that run and
  which it could not.
- **AC12** — `npm run verify` and `npm run check:intent` are green, and the
  lint warning cap did not rise.

## Non-functional

- **Engine/presentation split:** not touched; no game code changes.
- **Save format:** unchanged.
- **Undo boundaries:** unchanged.
- **AI / harness:** unchanged.
- **Machine load:** the live-check run is one more browser run with a dev
  server. It runs alone, never beside an e2e or mutation run (`CLAUDE.md`:
  the coordinator "staggers heavy steps").
- **Cost:** B5 adds one focused agent reading per Reviewed change; B13 adds
  one agent run per owed live check. Both are within one `/auto` round's
  time today.
- **Privacy:** the published page is private to the owner; it holds
  screenshots of the game and the step text only, no prompt text or personal
  data.

## Out of scope

- Counting live checks and their findings in the scan and the grid: §29. This
  spec only puts the result in a fixed form (`result:` and the per-step
  lines) that §29 can read.
- Who merges: `/deliver` on the owner's request, unchanged.
- The orchestrator beyond its confirm texts: no new button, no page for the
  live-check result.
- An agent pressing the orchestrator's Auto button or launching a Claude
  session in any checkout.
- Changing the game, the e2e suite, or when a live check is owed.

## Assumptions I made

- **B5 (a second reading on the Reviewed tier) is mine, not the owner's.**
  "Report only, everywhere" removes the owner's read of save-format, undo and
  policy changes; I added a focused second agent reading so those paths keep
  more care than Attested ones. It costs one agent run per Reviewed change.
  Drop it if the owner prefers sampling alone.
- **B6 (`diff-read: needed`)** is the "very rarely" in the owner's request:
  the reviewer can still say the report is not enough. The threshold ("more
  than about ten hunks", "a redesign") is a judgement, not a number to test.
- **Sampling keeps today's rates** (1 in 5 manual, 1 in 3 auto) but now
  covers reviewed changes too (B8). That means more sampled reads of
  Attested-sized volume and far fewer reads overall (reviewed changes were
  all read).
- **The reason text `live check owed` is kept** (B23), so the orchestrator,
  the queue and `npm run sessions` need no change beyond the confirm text.
- **Playwright, not the Chrome extension, drives the game** (B14). It is
  already installed, runs headless, records video, and works in a subagent;
  the extension's tools are not given to subagents here.
- **The orchestrator's gate buttons in a disposable clone are the agent's**
  (B12); launching a real Claude session is not, because it costs and acts
  outside the clone's control.
- **Evidence stays outside the repo** (Q4), in a folder under
  `../heraklios-wt/live-checks/<id>-r<round>/`, which survives the scratchpad
  being cleared but is never committed. The published page is the durable
  copy.
- **§29 stays separate** and is not a prerequisite; no `blocked_by` recorded.
- **This intent's own review** escalates under today's rules (it edits
  `REVIEW-POLICY.md` and `.claude/skills/**`), and the run that builds it
  stops for the owner's diff read: the new rules apply from the next intent
  on.
