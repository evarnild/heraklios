<!-- generated-by: heraklios/build-plan@0.2.0 -->
# §116 plan — An autonomy level, chosen when an intent is accepted, lets low-risk intents approve their own live check and deliver themselves

Intent: [intent.md](intent.md) · Spec: [spec.md](spec.md)

Approved before any code exists. If the plan turns out wrong mid-execution,
stop, fix the plan, and re-approve — don't push through.

Re-read on `main` at `27cbfa1`. §110 and §115 are merged there. §111, §112 and
§113 are accepted with approved plans and are **not merged**. §111 and §112 have
commits on their branches; §113 has none. Every step that relies on them is in
**Phase B**, after an explicit phase gate (subtask 9). Phase A (subtasks 1–8)
needs nothing beyond `main`.

## Spec gaps

Six open points the spec leaves to a maintainer. This plan is written in the
recommended answer for each one, marked *(G<n>)*. **Settled (2026-12-21, eric@new-lenovo: "take all recommendations for 116"):** every recommendation is taken: G1 (a), G2 (a), G3 (a), G4 (a), G5 (b), G6 (a).

I found six. In each one the spec leaves a design point open, or two of its parts disagree once they meet the code. I have not decided any of them. The plan below is written in the recommended answers and marks each affected step "(G<n>)". `plan_approved` should wait until a maintainer settles them.

### G1: how an undone intent gets back to work (B14).
- `git revert -m 1 <merge>` leaves the branch tip an ancestor of `main`.
- `deliver.mjs:136` then reads the intent as merged (`merged = … merge-base --is-ancestor <branch> main`) and skips the merge.
- Any later merge of that branch brings only its newer commits. The reverted changes stay reverted (git's "revert a faulty merge" trap).
- B14 also leaves `auto_stopped: delivered, push pending` in place on an intent that is in review again.
- Options:
  - (a) The undo writes `auto_stopped: undone, rebase needed` (a new RED-kind stop). A maintainer's "rebase <id>" replays the branch's commits onto `main` in the worktree (`git rebase --reapply-cherry-picks --onto main <old merge base> <branch>`, which gives new hashes). Then a new review round (rule 1) and a normal delivery.
  - (b) `deliver` notices `Revert §<id>:` on `main` and first commits a revert of the revert ("Reapply §<id>"), then merges the newer commits.
  - (c) After an undo, the forward fix is a new intent.
- **Recommend (a).** It adds no hidden step to `deliver`, a fresh review covers the replayed change, and the inbox already has a `rebase <id>` item.

### G2: a supervised `/deliver` while auto-delivered merges wait to be pushed (B14, B16).
- `deliver.mjs:284-292` pushes `main`. So does the orchestrator's Ship button (`tools/orchestrator/actions.mjs:63-67`).
- Either one would push every auto-delivered merge in `origin/main..main`. That skips B13's owed-read block, and no maintainer's words named those changes.
- B16's "No other writer pushes `main`" is not true of these two today.
- Options:
  - (a) A real `deliver <id>` stops at `start`, before writing anything, while the batch is not empty: "auto-delivered changes wait to be pushed: say `push main` first". The dry run shows this only as a `note`, so `/auto` step 8 does not stop with `ship dry-run blocked` and lower an unrelated intent.
  - (b) The supervised push becomes the batch push: B13 applies, and it removes the batch's worktrees too.
  - (c) Allow it; the batch goes out with it.
- **Recommend (a).** A request covers only the change it names ("Merging"), and the read block cannot be bypassed.

### G3: `auto_stopped` after the push (B8, B11, B14).
- Nothing clears `delivered, push pending`. After the push, the queue and the inbox would still show it.
- Options:
  - (a) `--push` empties `auto_stopped` for each id in the batch, in one record commit made before its push, so the commit goes out with the batch.
  - (b) Keep the value. The inbox hides ids whose merge is already on `origin/main`.
  - (c) A record commit after the push, left unpushed.
- **Recommend (a).**

### G4: `--auto` when `origin/main` has moved (B8 "as today").
- "As today" means the start step's fetch and origin check.
  - Today, `deliver.mjs:130-132` stops when `origin/main` has commits `main` lacks.
  - Under §113 B3, a diverged `main` whose unpushed commits include a merge stops with "`npm run deliver -- <that id>`". That pointer is wrong for an auto-delivered id (its finish is `push main`).
- Either stop also lowers the intent (B5). With two computers this will happen whenever a batch is waiting.
- Options:
  - (a) `--auto` does not fetch or check origin. It changes only local `main`, and `--push` does the single sync (B14).
  - (b) As written, with the stop text changed to "say `push main`".
- **Recommend (a).**

### G5: the owed-read backlog (B13).
- 15 reviews on `main` today have `sampled: yes` and no `sample-result:`: §36, 58, 62, 72, 76, 89, 92, 95, 100, 102, 105, 108, 109, 117 and 121.
- B13 ("whatever its run kind") would put all 15 in the first inbox after §116 merges.
- Options:
  - (a) As written.
  - (b) Individual items only for intents merged after §116's merge (the same kind of cut-off as `/auto` 5a's §61 rule). `sdlc:scan` counts the older ones under "Sampled reads".
  - (c) Items only for auto-delivered changes.
- **Recommend (b).** The push block is unaffected, because it only looks at the batch.

### G6: the orchestrator's Auto click and B6/B8.
- B6 and B8 act "only in a `/auto <id>` or `/drain` run started by a maintainer's message".
- `intents/README.md:152-153` says the Auto click "counts as your `/auto <id>` message". So a headless run started by a click would record the live check and merge.
- Options:
  - (a) Yes, and for an intent at `deliver` the confirm text says "the run may record the live check and merge into local `main` (never push)".
  - (b) No: a headless run never acts on the level.
- **Recommend (a).** It is consistent with the README rule.

---

### Answers and amendments

- 2026-12-23T08:43Z eric@new-lenovo: "116 by hand" (after review round 3, out of automatic rounds): F1 to F4 and F6 to F9 are fixed on the branch as `review.md` says, then a fresh review of that change (round 4, manual).

## Goal

A maintainer can set `autonomy: deliver` on an intent, under the gate rule.
Inside a `/auto` or `/drain` run they started in the current conversation, the
coordinator may then do two things:
- record `live_checked` itself, when every live-check step is `agent`, passed,
  and its own re-run matched;
- deliver into local `main` without pushing, when the verdict is `attest`, the
  tier is Automated or Attested by three agreeing sources, `check:intent` is
  PASS, and no blocking finding is open.

Each such record reads `<stamp> by-auto <who>`, with its evidence, and
`check:intent` re-checks that evidence. Any stop that needs a person lowers the
level to `supervised`. Auto-delivered merges wait on local `main` until a
maintainer says "push main". That push refuses while a sampled diff read is
owed. "Undo §<id>" reverts a merge that has not been pushed. The scan and the
grid count auto-delivered changes as their own run kind, sampled every second
change.

## Risks

- **The loophole the level could open.** The level must never be raised by an
  agent or a script, and `by-auto` must never be accepted on `intent_accepted`,
  `spec_accepted`, `plan_approved` or `auto_authorized`.
  - Guards:
    - `parseAutonomy` rejects a `by-auto` level;
    - no CLI subcommand writes `deliver`;
    - `check:intent` FAILs `by-auto` on any other field;
    - AC12's doc test catches an instruction to raise the level.
  - Each guard has a test that fails when the guard is deleted.
- **Drift-machine fall-through, process edition.**
  - `stopKind` falls through to `red` for an unknown reason. `delivered, push
    pending` must be listed (`DELIVERED`) before anything reads it, or the inbox
    shows a merged intent as a red stop.
  - `lowersAutonomy` must return true for an unknown reason (fail safe), and its
    test asserts that.
  - `deliverEligible` checks the conditions in a fixed order and returns at the
    first false one. A missing `return` would let a later true condition hide an
    earlier false one. Each condition gets its own single-failure test.
- **Tests that pass whatever the code does.**
  - Each eligibility test flips exactly one condition from the all-true fixture
    and asserts the reason string, not only `ok: false`.
  - The `by-auto` check is tested with a committed `review.md` that would
    qualify, then with one field changed at a time.
  - The `deliver.test.mjs` cases assert on refs and files (`origin`'s
    `refs/heads/main`, `git worktree list`, the merge's ancestry), not on report
    text.
- **Stale line citations.**
  - §112 and §113 rewrite `scripts/deliver.mjs`. §113 moves `Stop`, `gitOk`,
    `errText`, `withMessageFile` and `commitPaths` out of it, and §112 edits
    `cleanup`.
  - Every Phase B citation is re-read after the rebase at the phase gate, and
    the Progress entry records the new lines.
- **The lint cap (`package.json:14`, `--max-warnings 17`).** Never raised. New
  code is `.mjs` under `scripts/` and `tools/` and must add no warning:
  - file ≤500 lines, function ≤80, complexity ≤20 (`eslint.config.js:78-80`);
  - ≤7 parameters, nesting ≤4;
  - `console` only in `scripts/` and `tools/orchestrator/orchestrator.mjs`.
  - `deliverEligible`, `liveCheckEligible` and `tierOfPaths` are the likeliest
    to pass complexity 20. Each condition is a small named predicate in a table.
- **Size.**
  - `scripts/deliver.mjs` is 468 lines. It is not in `scripts/size-baseline.json`,
    so it may never pass 500 (`scripts/size-budget-lib.mjs:8`). Subtask 11 first
    moves `cleanup` and its helpers into `scripts/deliver-cleanup.mjs`, which
    `--push` shares.
  - `scripts/intent-check-lib.mjs` is 463 lines. It gets a net shrink:
    `liveCheckResult` moves to `autonomy-lib.mjs` and is re-exported.
  - The Progress entry records `countLines` before and after each subtask that
    touches these two files. No `budget:` line.
- **Import cycle.** `intent-check-lib.mjs` imports `autonomy-lib.mjs`. So
  `autonomy-lib.mjs` must import only `maintainers-lib.mjs` and `stops-lib.mjs`,
  never `intent-check-lib.mjs`.
- **The public repository.**
  - `--push` uses only `git push origin main`, through §113's loop: no
    `--force`, no `--force-with-lease`, no `+` refspec. A source scan test
    covers `deliver-push.mjs`.
  - `--undo` never resets; a revert conflict is `git revert --abort`.
  - Every test repository lives in the OS temp dir, with `GIT_ENV`
    (`scripts/deliver.test.mjs:15-21`), and never uses the network.
- **Agent safety.**
  - `/auto` step 10 says "never run `npm run deliver`" (the coordinator alone
    runs `--dry-run`). It changes only for the coordinator (B8's `--auto`).
    Subagents' briefs keep the old rule word for word.
  - An implementer whose edit to `.claude/skills/*`, `CLAUDE.md` or
    `REVIEW-POLICY.md` is blocked by the permission check reports it and does
    not work around it.
- **This change is Reviewed tier.** It touches skills and `REVIEW-POLICY.md`, so
  it can never auto-deliver itself. Its own branch predates the level, so none
  of its records may use it.

## Verified against the codebase

Re-read on `main` at `27cbfa1`.

**Stamps and gates**
- `scripts/maintainers-lib.mjs:107` — `NAMED_RE = /^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}Z)( by-agent)? ([a-z0-9-]+@[a-z0-9-]+)$/`.
- `:113-117` — `parseNamedStamp` returns `by: m[2] ? 'agent' : 'owner'`.
- `:120-122` — `selfValue`, `agentValue`.
- `scripts/intent-check-lib.mjs:91` — `GATE_FIELDS`.
- `:106-116` — `parseGate`; a named value goes through `parseNamedStamp`, and `by` passes straight through.
- `:130-135` — `deliveredProblem`: `if (g.state !== 'recorded' || !g.who || g.by !== 'owner') return 'must be empty or YYYY-MM-DDTHH:MMZ <handle>@<computer>'`.
- `:154-165` — `parseAuto`.
- `:197` — `checkChange({ branch, metadata, intentDir, intentFiles, diff, review = null, blockers = [], maintainers = null })`.
- `:243-248` — the check calls.
- `:273-278` — `checkNamedFields`.
- `:281-291` — `checkAuto`.
- `:301-313` — `checkLiveCheck`.
- `:346-354` — `parseReviewHeader` stops at the first `## ` or `# Round`.
- `:362-373` — `liveCheckResult`: the first `result:` line in `## Live check`, before `# Round <n> (history)`, matched exactly against `pass pending owner|pass|fail`.
- `scripts/check-intent.mjs:71` — `review = parseReviewHeader(source.read(...))` (the text is not kept).
- `:77` — `mergeBase`.
- `:166-167` — the maintainers union.
- `:169` — `checkChange(...)`.
- `:170-174` — the budget appended to the result.
- Every importer of `parseGate`, `parseNamedStamp` or `.by` (grep at `27cbfa1`): `deliver.mjs:154`, `scan-lib.mjs:25,43`, `session-lib.mjs:203`, `orchestrator-lib.mjs:26,79,103`. Only `scan-lib.mjs:44` (`out[field][g.by] += 1`) and `orchestrator-lib.mjs:103` (`?.by !== 'owner'`) branch on `by`.
- `intents/_templates/metadata.yml:9` — `review_tier:`.
- `:17-19` — `live_checked:`, `merged:`, `delivered:`.
- `:21-23` — the auto fields. There is no `autonomy:` line, and no existing `metadata.yml` has one.

**Stops, drain, inbox**
- `scripts/stops-lib.mjs:11-44` — `NEEDS_ANSWER`, `BY_HAND`, `BLOCKER_STOPS`, `SPEC_GATE`, `LIVE_CHECK`, `DIFF_READ`, `READY`, `RED`.
- `:54-65` — `stopKind`; anything unlisted is `'red'`.
- `:68-70` — `isKnownStop`.
- `scripts/drain-lib.mjs:106-108` — `isAccepted`, `isMerged`, `isStopped`.
- `:146-148` — `gateClearsStop`.
- `:160-171` — `canMove`; a kind other than `none`, `blocker`, a cleared gate or `ready` returns false.
- `:190-195` — `nextLaunches`: blockers first, then by id.
- `scripts/inbox-lib.mjs:10-22` — `RANKS` (`ready: 6`, `uncovered: 7`; `inbox-lib.test.mjs:21-29` asserts these numbers).
- `:25-58` — `answerWords`.
- `:88-99` — `stopItem`.
- `:119-140` — `inboxItems`. It only looks at `inScope` entries, and a merged intent is not in scope.
- `scripts/inbox-io.mjs:46-69` — `loadInbox`, the one source for `npm run inbox`, `npm run sessions` ("Waiting on you", `sessions.mjs:71-72`) and the orchestrator (`tools/orchestrator/state.mjs:82`).
- `scripts/queue-lib.mjs` — the row object (`return {` at about `:144`, `live_checked:` `:151`, `auto:` `:152`, `holder:` `:154`).

**Delivery**
- `scripts/deliver-lib.mjs:7-15` — `STEPS` (live-check, preconditions, merge, verify, bookkeeping, push, remove).
- `:25-40` — `planSteps`.
- `:130-159` — `checkPreconditions`.
- `:176-187` — `setKeys` (throws on an absent key).
- `:194-208` — `insertAfterKey`.
- `:211-214` — `markMerged`: `` `${hash}    # merged on ${who}'s explicit request` `` and `delivered: ${stamp} ${who}`.
- `:217-219` — `markLiveChecked`.
- `:222-236` — `parseShipArgs`.
- `:251-253` — `mergeMessage`: `Merge §${id}: ${title}`.
- `scripts/deliver.mjs` — 468 physical lines.
- `:117-133` — `checkStart`: the fetch is at `:129`, and the stop "origin/main has commits that main lacks" at `:130-132`.
- `:135-162` — `readState`: `merged` at `:136`, `pushed` at `:158`.
- `:186-192` — `preconditionInputs`.
- `:194-198` — `runCheckIntent` (exit 0 is PASS, 2 is ROUTE).
- `:221-232` — `mergeBranch`.
- `:234-240` — `runVerify`; the red text "Nothing was undone, pushed or removed" is at `:239`.
- `:243-249` — `findMergeCommit`.
- `:263-282` — `bookkeeping`; the subject is at `:274`.
- `:284-292` — `push`.
- `:301-333` — `leftoverFolder`, `folderLeft`, `cleanup`.
- `:352-369` — `dryRun`.
- `:398-408` — `afterMerge`.
- `:410-418` — `execute`.
- `:428-431` — the usage line.
- `scripts/deliver.test.mjs:15-21` — `GIT_ENV`.
- `:22-23` — `VERIFY_OK` / `VERIFY_RED`.

**Counting**
- `scripts/scan-lib.mjs:17-35` — `metadataProblems` (`deliveredProblem` at `:31`).
- `:38-48` — `gateShares` (`{ owner: 0, agent: 0 }`, then `out[field][g.by] += 1`; a `by: 'auto'` would give `NaN`).
- `:89-109` — `qualityByTier`: a revert counts only for an intent merged in the window.
- `:116-118` — `runOf`.
- `:121-123` — `qualityByRun`.
- `:126` — `SAMPLE_EVERY = { auto: 3, manual: 5 }`.
- `:140-152` — `sampleDue`.
- `:160-177` — `parseReviewFields`.
- `:189` — `SAMPLE_USAGE`.
- `:203` — `['auto', 'manual'].includes(run)`.
- `scripts/sdlc-scan.mjs:65` — the intent object (`delivered: meta.delivered`).
- `:89` — `reverts` is `/^Revert\b/`.
- `:171-172` — "Gates recorded (owner / agent)".
- `:180-185` — per run kind.

**Orchestrator**
- `tools/orchestrator/orchestrator-lib.mjs:10` — imports the stop lists.
- `:75-93` — `gateAllowed`.
- `:101-108` — `gateWrite` (`setKeys`, owner stamp only).
- `:239-256` — `autoLaunch`.
- `tools/orchestrator/actions.mjs:47-68` — `shipRoute` (the non-dry route runs `deliver.mjs <id>`, which pushes).
- `:70-81` — `gateRoute`.
- `:83-105` — `writeGate`.
- `tools/orchestrator/server.mjs:94-100` — the POST routes.
- `tools/orchestrator/public/app.js:65-73` — `gateButton` and its confirm.
- `:188` — the Ship confirm "merges into main, runs npm run verify, pushes and removes…".
- `tools/orchestrator/state.mjs:84-106` — the intent rows.

**Live-check record format**
- `intents/120-deselect-on-unreachable-click/review.md`, `## Live check`:
  - steps are listed as `1. **[agent]** …` and `5. **[agent, owner judges]** …`;
  - the result is `result: pass, owner judges step 5`, which `liveCheckResult` reads as null;
  - per-step results are a table, `| 1 | agent | pass: … |`;
  - the re-run is the line `**Coordinator, re-run:** steps 1 and 3 …`.
- None of this is B10's step-line form.
- `REVIEW-POLICY.md:369-376` — the template's `1. [agent] <command…>` form.

**Policy text**
- `REVIEW-POLICY.md:14` — "**nothing lowers a tier automatically**".
- `:38` — the Reviewed row (backticked: `src/engine/saveGame.ts`, `src/ui/saveStorage.ts`, `src/engine/history.ts`, `src/data/combatTable.ts`, `navalRamming.ts`, `navalBoarding.ts`, `units.ts`, `terrain.ts`, `src/data/map.ts`, `docs/research/**`, `eslint.config.js`, `package.json`, `lint`, `--max-warnings`, `eslint-disable`, `src/`, `.claude/agents/**`, `.codex/agents/**`, `.claude/skills/**`, `.claude/settings.json`; "this file" is not backticked).
- `:62-76` — Sampling.
- `:77-82` — sampled reads.
- `:83-88` — quality per tier.
- `:194-205` — "Who records it".
- `:210-216` — "Merging": "only when a maintainer explicitly asks for that action in the current conversation".
- `:245-249` — bookkeeping.
- `intents/README.md:97-104` — the gate request rule.
- `:139-145` — "What does not count" (kept word for word by `scripts/gate-forms-docs.test.mjs:53-61`).
- `:146-164` — the orchestrator buttons; the Auto click is `/auto` at `:152-153`.
- `:165-178` — `/auto` and `/drain`.
- `:179-183` — "The decision stays yours".
- `:184-199` — "The marker".
- `:200-204` — the auto fields.
- `scripts/gate-forms-docs.test.mjs:22` — `OLD_FORM`.
- `:68-77` — the `/drain` sentence must stay identical in four files.
- `CLAUDE.md:32` — the deliver command line.
- `:96-98` — `/auto` and `/drain`.
- `:105-108` — merges.
- `:115` — `live_checked`.
- `sdlc.md:138` — "`spec_accepted`, `live_checked` and `/deliver` stay yours".
- `:139` — the `/drain` sentence.
- `:164-168` — the end at ready, and sampling.
- `.claude/skills/auto/SKILL.md:32-34` — "You never run `/deliver` or `npm run deliver` except … `--dry-run` at step 8".
- `:296-307` — live check.
- `:319-338` — the ship stop.
- `:340-349` — stops.
- `:364-365` — safety.
- `.claude/skills/drain/SKILL.md:33-36` — what stays the maintainers'.
- `.claude/skills/deliver/SKILL.md:23-28` — the request.
- `.claude/skills/live-check/SKILL.md:17-19` — "`live_checked:` is **not** yours to record".
- `:101-108` — step 5's lines.
- `:127-137` — step 6.
- `.claude/skills/intent/SKILL.md:102-105` — the report.
- `.claude/skills/review/SKILL.md:132-142` — `sampled:`.
- `.claude/skills/grid/SKILL.md:25` — reads `sdlc:scan`.

**Guardrails**
- `package.json:14` — `"lint": "eslint . --max-warnings 17"`.
- `eslint.config.js:78-80` — `max-lines` 500, `max-lines-per-function` 80, `complexity` 20.
- `eslint.config.js:143-148` — off for tests.
- `eslint.config.js:150-155` — `no-console` off for `scripts/**`.
- `scripts/size-budget-lib.mjs:8` — `LIMIT = 500`.
- `scripts/size-budget-lib.mjs:32-34` — what is budgeted (not tests).
- `scripts/size-baseline.json` — five `src/` entries; nothing under `scripts/` or `tools/`.

**§111–§113 (accepted specs and plans, not merged)**
- §111 spec B6 (`intents/111-intent-ids-claimed-on-main/spec.md:60-73`): the claim refuses unless every commit in `origin/main..main` touches only `intents/`. Its branch has `scripts/claim-lib.mjs` (`refusalText`, `recordOnly`) and `scripts/main-sync{,-lib}.mjs`.
- §112 spec B17 (`intents/112-pushed-intent-branches/spec.md:188-196`): the remove step deletes `origin/<b>` once its tip is in `main`.
- §113 spec B3 (`:62-71`): a diverged `main` with an unpushed merge commit stops.
- §113 spec B4 (`:72-76`): a behind branch is merged as reviewed.
- §113 plan subtasks 4–5:
  - `setSampled` and `sharedCountEdits` are added to `bookkeeping`'s edits;
  - `pushMain(root, { id, stamp, trailers, recheck })` handles a lost race;
  - `syncMain` and `deliverSyncPlan` decide how `main` is brought up to date;
  - `deliver.mjs` must add nothing net.

## Where this goes

- **Modules touched:**
  - `scripts/maintainers-lib.mjs`, `scripts/intent-check-lib.mjs` (net shrink) and `scripts/check-intent.mjs`;
  - `scripts/stops-lib.mjs`, `scripts/drain-lib.mjs`, `scripts/inbox-lib.mjs`, `scripts/inbox-io.mjs` and `scripts/queue-lib.mjs`;
  - `scripts/scan-lib.mjs` and `scripts/sdlc-scan.mjs`;
  - `scripts/deliver-lib.mjs` and `scripts/deliver.mjs` (net shrink);
  - `scripts/claim-lib.mjs` (§111's);
  - `tools/orchestrator/{orchestrator-lib,actions,server}.mjs` and `public/app.js`;
  - `package.json` (one script line: `autonomy`);
  - the policy files and skills that B19 names, plus `.claude/skills/review` and `.claude/skills/grid`;
  - `intents/_templates/metadata.yml`.
- **New modules:**
  - `scripts/autonomy-lib.mjs`: pure. It reads the level, decides whether a live check or a delivery qualifies, holds the Reviewed paths of the "Tiers" table as data, and formats the `by-auto` and lowered lines.
  - `scripts/autonomy.mjs`: the coordinator's CLI (`check`, `record-live-check`, `lower`): git and fs around `autonomy-lib`.
  - `scripts/deliver-batch-lib.mjs`: pure. It finds the push batch, decides whether the push may go, and plans the undo.
  - `scripts/deliver-push.mjs`: the git half of `deliver --push` and `deliver --undo`.
  - `scripts/deliver-cleanup.mjs`: the worktree, branch and evidence removal, moved out of `deliver.mjs` so that `--push` and a single delivery share it.
  - `scripts/deliver-auto.mjs`: the git half of `--auto`'s eligibility gate.
- **Why there:** this is development-kit tooling, layer 4 of `docs/architecture.md`. Decisions sit in pure `*-lib.mjs` files with tests, and git in thin `*.mjs` files (principle 15), the split `deliver`/`deliver-lib` already uses. The spec names `autonomy-lib.mjs` and `deliver-push.mjs`. `deliver.mjs` and `intent-check-lib.mjs` have no room (principle 12, 13), so new work goes beside them, not into them.
- **Budget lines:** none.

## Subtasks

Each subtask is committed with `npm run verify` green. Write the failing test
first: either commit it together with the code that turns it green, or commit
the red test alone as `§116: failing test for …`.

### Phase A — on `main` as it is

1. **The level, and the third recorder's forms (B1, B2, B9 form; AC1, AC2 form half).**
   - `maintainers-lib.mjs`:
     - `NAMED_RE` becomes `( by-agent| by-auto)?`, and `parseNamedStamp` returns `by: 'auto'` for it;
     - add `autoValue(stamp, who)`.
   - New `autonomy-lib.mjs`:
     - `parseAutonomy(value, people)` returns `{state: 'supervised'}` for absent, `[]`, `''` or `supervised`. A comment is already stripped by `parseMetadata`.
     - It returns `{state: 'deliver', stamp, by: 'owner'|'agent', who}` for `deliver <stamp> <who>` and `deliver <stamp> by-agent <who>`.
     - It returns `{state: 'malformed', reason}` for anything else: `full`, a bare `deliver`, a bare date, `by-auto`, or a person not in `people`.
   - Move `liveCheckResult` from `intent-check-lib.mjs:362-373` into `autonomy-lib.mjs`, and re-export it from `intent-check-lib.mjs`. `actions.mjs:5` and every other importer keep working.
   - `autonomyProblems({ metadata, people, ... })` returns error strings:
     - a malformed `autonomy:`, naming B2's two forms;
     - `by-auto` on `intent_accepted`, `spec_accepted`, `plan_approved` or `auto_authorized`: "`by-auto` is valid only on `live_checked:` and `delivered:`".
   - `intent-check-lib.mjs` `checkChange` calls it after `checkNamedFields` and prefixes each message with `${intentDir}/metadata.yml:`.
   - `deliveredProblem(value, people, metadata = null)` accepts `by === 'auto'` only when `parseAutonomy(metadata?.autonomy)` is `deliver` by the same `who`. Its message names both forms.
     - `checkNamedFields` passes `metadata`.
     - `scan-lib.mjs:31` passes the intent's metadata. `sdlc-scan.mjs:65` adds `autonomy: meta.autonomy` to the intent object.
   - `intents/_templates/metadata.yml`: add `autonomy:` after `review_tier:`, with the comment "empty or `supervised` = today's gates; `deliver <stamp> [by-agent] <who>` only on a maintainer's words (`intents/README.md` → "The autonomy level"); never raised by an agent".
   - Commit: `§116: the autonomy level and the by-auto recorder`.

2. **Step lines, the live-check condition and the tier condition (B6, B7, B10; AC2 evidence half, AC3, AC5).**
   - In `autonomy-lib.mjs`:
     - `liveCheckSteps(text)` reads the current round's `## Live check` (before `# Round <n> (history)`). It returns the listed steps (`^\s*(\d+)\.\s+(?:\*\*)?\[(agent|agent, owner judges|owner only[^\]]*)\](?:\*\*)?`) and the step lines.
       - A step line is `^- step (\d+) \[(agent|agent, owner judges|owner only)\]: (pass|fail|not done)(?: — .*)?$`.
       - Any other line that starts `- step ` counts as a bad line.
     - `liveCheckEligible(text, { recheck } = {})` returns `{ ok, reason }`. It is ok only when all of these hold:
       - `liveCheckResult` is `pass`;
       - there is at least one listed step;
       - there is no bad line;
       - each listed step has exactly one step line with the same tag;
       - every tag is `agent` and every result is `pass`;
       - when `recheck` is given, it names two or more distinct listed steps.
     - `REVIEWED` is the data for the Reviewed row: path globs plus three content rules. `tierOfPaths(changes)` (`changes`: `[{ path, lines: string[] }]`, the changed lines) returns `{ reviewed: boolean, why: string[] }`:
       - the globs from `REVIEW-POLICY.md:38`, with the four bare rule-table names under `src/data/`;
       - any change to `eslint.config.js`;
       - `package.json` when a changed line contains `"lint"`;
       - an added `src/**` line containing `eslint-disable`.
       - It only ever reports Reviewed. There is no "lower" output.
     - `parseZeroContextDiff(text)` turns `git diff -U0` output into `changes`.
     - `tierCondition({ reviewHeader, metadata, tier })` is false, with a reason, unless all three agree: the header `tier` is `automated` or `attested`, `review_tier` is not `reviewed`, and `!tier.reviewed`.
   - `autonomyProblems` gains the `by-auto` `live_checked` check. It needs `reviewText`, `reviewedAt` (an ISO commit time) and `changes`. It fails when any of these is not true:
     - the level is `deliver` by the same `who`;
     - the level's stamp minute is strictly before `reviewedAt`'s minute (B6.1);
     - `liveCheckEligible(reviewText)` holds (B6.2);
     - the verdict is `attest`, and `tierCondition` holds (B6.4).
   - `check-intent.mjs`:
     - keep the review text at `:71`;
     - read `reviewedAt` with `git log -1 --format=%cI <reviewed-commit>` (`tryGit`; null fails a `by-auto` value with "reviewed-commit not found");
     - read `changes` with `git diff -U0 --no-renames <mergeBase> [<branch>] -- package.json eslint.config.js src` and pass all three to `checkChange` (new optional inputs);
     - pass the full path list from `diff` to `tierOfPaths` as well, so path-only rules use every changed path.
   - Commit: `§116: machine-readable live-check steps and the tier condition`.

3. **Stops: `delivered`, lowering and one delivery at a time (B5, B8 stop kind, B15 order; AC6, AC4 drain half).**
   - `stops-lib.mjs`:
     - `DELIVERED = ['delivered']`, so `stopKind` returns `'delivered'` (checked before `READY`), and `isKnownStop` includes it;
     - `'undone'` joins `RED` *(G1)*;
     - `lowersAutonomy(reason)` is false for `''`, `blocker`, `spec-gate` and `delivered`, and true for every other kind, an unknown reason included.
   - `drain-lib.mjs`:
     - `canMove` returns false for kind `delivered` (stated explicitly, with a comment);
     - `nextDelivery(ready, { blockers, deliveryRunning = false, halted = false })` returns the single entry to auto-deliver now, or null. It orders blockers first, then by id (as `nextLaunches`), and returns null while one runs or once the drain is halted.
   - `orchestrator-lib.mjs` `autoLaunch`: a `delivered` stop is `{ allowed: false, reason: 'Delivered, waiting for the push: say "push main" in a coordinator terminal.' }`.
   - *(G6)* For an intent whose level is `deliver`, `autoLaunch`'s confirm text adds "this intent is at autonomy: deliver: the run may record the live check and merge into local main, never push". `state.mjs` passes the level.
   - Commit: `§116: the delivered stop, lowering and delivery order`.

4. **The delivery condition (B8; AC4 lib half).**
   - `autonomy-lib.mjs` `openBlockingFindings(text)`: the current round's `## Findings` lines that hold `Needs decision:` or the word `CRITICAL`.
   - `deliverEligible({ metadata, reviewHeader, reviewText, checkIntent, tier, people })` returns `{ ok, reason }`. It checks these in order and returns at the first false one:
     1. the level is `deliver`;
     2. the verdict is `attest`;
     3. `tierCondition` holds;
     4. `checkIntent.verdict` is `PASS` (ROUTE is a reason);
     5. there is no blocking finding;
     6. `auto_round` is at most 3, and the stop kind is `none` or `ready`;
     7. the live check is `not-needed`, or `live_checked` is recorded in any form.
   - Each check is a small named predicate in an array, to stay under complexity 20.
   - Commit: `§116: when an intent may auto-deliver`.

5. **The coordinator's commands (B5, B6 recording; CLI halves of AC3 and AC6).**
   - New `scripts/autonomy.mjs`, and `"autonomy": "node scripts/autonomy.mjs"` in `package.json`.
   - `check <id> live-check --recheck <n,m>` and `check <id> deliver` read from the intent's branch with `git show`, the same way as `readIntentMetadataFromBranch`.
     - They print `eligible`, or `not eligible: <reason>`.
     - A branch whose tree has no `scripts/autonomy-lib.mjs` prints `branch predates §116: autonomy not applied` (Interpretations).
     - Exit codes: 0 eligible, 2 not eligible, 3 predates.
   - `record-live-check <id> --recheck <n,m> --run "<the run's message>" [--trailer …]` re-evaluates and refuses unless eligible.
     - It also refuses when the worktree's `metadata.yml` is dirty or `live_checked` is set.
     - Otherwise it writes `byAutoLiveChecked(...)` into the worktree's `metadata.yml`, with B9's comment, and commits `§<id>: live check recorded (by-auto, autonomy: deliver)` (pathspec commit, message by `-F`).
     - Shape of the line: `<stamp> by-auto <setter>    # autonomy: deliver (<level stamp> <setter>); r<round> live check <k>/<k> agent pass, re-check matched (steps n, m); run: <me> "<message>"`.
   - `lower <id> --reason "<reason>"` edits, without committing, the `metadata.yml` where the intent lives (the worktree once spawned, else `main`).
     - It writes `autonomy: supervised    # lowered by auto: <reason>, was deliver <stamp> <who>` (`loweredLine`), through `insertAfterKey` after `review_tier`, falling back to `status`.
     - It does nothing when the level is already `supervised`.
     - The coordinator's stop commit (`/auto` step 9) carries it.
   - No subcommand ever writes `deliver`. A source test asserts that `autonomy.mjs` contains no write of a `deliver ` value.
   - Commit: `§116: npm run autonomy for the coordinator`.

6. **Counting (B12 scan half, B18; AC9).**
   - `scan-lib.mjs`:
     - `runOf(review)` returns `'auto-delivered'` when `review.deliveredBy === 'auto'`;
     - `SAMPLE_EVERY['auto-delivered'] = 2`;
     - `sampleDueCommand` accepts the kind (and the usage text names it);
     - `qualityByRun` gains the row;
     - `gateShares` counts `{ owner, agent, auto }`;
     - `deliveredShares(intents)` counts `delivered:` by `owner` and `auto`;
     - a revert whose subject says `(auto-delivered` counts under `auto-delivered`, against its review's tier even when `merged:` is empty (an undo empties it, B14).
   - `sdlc-scan.mjs`:
     - review objects carry `deliveredBy: parseGate(meta.delivered).by ?? null`;
     - the heading reads "Gates recorded (owner / agent / auto)";
     - a `delivered:` line;
     - the per-run block prints the new kind;
     - *(G5)* "Sampled reads" adds `N unrecorded before §116`.
   - Commit: `§116: the scan counts auto-delivered changes`.

7. **The inbox (B11, B13; AC8).**
   - `inbox-lib.mjs`:
     - `inboxItems` gains two options: `pushPending`, the shipped entries whose stop kind is `delivered`, and `owedReads`, `[{ id, title }]`;
     - one `push` item: `stop: push main: §a, §b auto-delivered`, `answer: push main`, rank 6.6;
     - one `owed-read` item per read: `stop: sampled read owed`, answer ``sampled read §<id> clean` (or `found — <what>`)``, rank 6.3;
     - the fractional ranks keep `inbox-lib.test.mjs:21-29` as it is, and put the reads before the push;
     - `answerWords` gains both kinds.
   - `inbox-io.mjs`:
     - reads the shipped entries' `main:` review headers with one `git cat-file --batch`;
     - lists `sampled: yes` with no `sample-result:`, *(G5)* only for intents whose `merged:` commit date is on or after §116's merge, read from `main`'s `intents/116-*/metadata.yml` (none before §116 merges);
     - passes `pushPending` from the queue's `shipped` group.
   - `queue-lib.mjs` rows gain `autonomy` (`parseAutonomy(...).state`) for the orchestrator.
   - Commit: `§116: the inbox lists the push and the owed reads`.

8. **The orchestrator (B17; AC11).**
   - `orchestrator-lib.mjs`:
     - `gateWrite(text, gate, value, { autonomy } = {})` adds `autonomy: deliver <value>` (the person's own stamp) only with `intent_accepted`, through `insertAfterKey`, in the same text, so it lands in one commit;
     - `lowerWrite(text, value)` writes `supervised    # lowered by <who> (orchestrator), was deliver <stamp> <who>` and refuses unless the level is `deliver`.
   - `actions.mjs`:
     - `gateRoute` reads an optional body `{ autonomy: 'supervised' | 'deliver' }`, refused with 400 for any other gate or value;
     - new `lowerRoute(id)` uses the same locks, the `whoami` refusal and restore-on-failure as `writeGate`, and commits `§<id>: autonomy lowered to supervised (orchestrator)`.
   - `server.mjs`: `POST /api/autonomy/<id>/lower`.
   - `app.js`:
     - the row shows `autonomy: deliver`;
     - a level select beside "Record intent_accepted" (`supervised` by default);
     - the confirm, when `deliver` is chosen, says "the coordinator may record the live check when every step is agent-only and passed, and merge into local main without pushing, inside a /auto or /drain you start";
     - a "Lower to supervised" button on rows at `deliver`;
     - `textContent` only.
   - No route runs `deliver.mjs --push`.
   - Commit: `§116: the orchestrator sets and lowers the level`.

### Phase gate

9. **Before subtask 10.**
   - On `main`, `intents/111-*`, `112-*` and `113-*` must each have a non-empty `merged:`. If one does not, stop: append a Progress entry "Phase B waits for §<ids>" and report. Do not build against their branches.
   - Then rebase this branch onto `main`. That is allowed only before this intent's first review (`REVIEW-POLICY.md` "Merging" rule 1).
   - Re-read every Phase B citation above (`deliver.mjs` above all) and record the new lines in Progress.

### Phase B — needs §111, §112, §113 on `main`

10. **`deliver --auto` (B8, B9, B11, B12, B15; AC7 auto half).** Depends on §113: the bookkeeping edits list, `setSampled` and the B4 behind-branch report.
    - `deliver-lib.mjs`:
      - `parseShipArgs` takes `--auto` and refuses it together with `--live-checked`, `--cleanup` or `--dry-run`;
      - `planSteps({ ..., auto })` marks `push` and `remove` as `n/a`;
      - `markMerged(text, hash, stamp, who, auto = null)`. With `auto: { setter, levelStamp }` it writes:
        - `merged: <hash>    # merged by auto (autonomy: deliver, set by <setter> <levelStamp>); run by <who>`;
        - `delivered: <stamp> by-auto <setter>    # run: <who>`.
    - New `deliver-auto.mjs` `autoGate(root, loc)`:
      - the review text from the branch;
      - `git diff -U0 main...<branch>` plus the name list for `tierOfPaths`;
      - the predates check;
      - `runCheckIntent`, exported from `deliver.mjs` or moved with it;
      - `deliverEligible`. When it is false: `Stop('preconditions', 'not eligible for --auto: <reason>')`, before anything is written.
    - `deliver.mjs`:
      - *(G4)* With `--auto`, `checkStart` skips the fetch and the origin check.
      - `autoGate` runs before `beforeMerge`.
      - The bookkeeping passes `auto`, and §113's sampled recompute runs with `--sample-due auto-delivered --exclude <id>` (B12).
      - `execute` skips `push` and `cleanup` and reports `push pending: say "push main"`.
      - Net growth of `deliver.mjs` must be ≤0 once subtask 11 has moved the cleanup out. Record `countLines`.
    - The `/auto` skill then writes `auto_stopped: delivered, push pending` on `main` (subtask 13).
    - Commit: `§116: deliver --auto merges without the push`.

11. **`deliver --push` and `deliver --undo` (B13, B14, G2, G3; AC7 rest).** Depends on §113's `main-sync` (`syncMain`, `pushMain`, the B11 merge-and-recheck) and §112's B17 remote branch deletion.
    - First move `worktreeOf`, `leftoverFolder`, `folderLeft` and `cleanup`, with §112's remote deletion, from `deliver.mjs` into `deliver-cleanup.mjs`. Behaviour unchanged; the existing tests stay green.
    - New `deliver-batch-lib.mjs`:
      - `batchOf({ subjects, metaById })`: the ids of `Merge §<id>:` subjects in `origin/main..main` whose `main` metadata has a `by-auto` `delivered:`;
      - `pushPlan({ batch, owedReads })`: a refusal naming each owed read of the batch;
      - `undoPlan({ metadataText, id, title, who, words, mergeOnOrigin })`: the metadata text, B14's values plus *(G1)* `auto_stopped: undone, rebase needed`, and the subject `Revert §<id>: <title> (auto-delivered, undone before push)`, or a refusal "on origin/main: the forward fix is a new intent";
      - `clearPushedStops(text)` *(G3)*.
    - New `deliver-push.mjs`:
      - `runPush(root, opts)`, in this order:
        1. the start checks and the fetch;
        2. the batch; an empty batch is reported and nothing is done;
        3. the owed-read refusal, before any write;
        4. `main` brought up to date: fast-forward when behind; when diverged, B3's merge-commit refusal is skipped for the batch's merges, and §113 B11's `git merge --no-ff origin/main` plus recheck runs instead;
        5. *(G3)* one record commit `§a, §b: auto-delivered, pushed` that empties `auto_stopped`;
        6. `pushMain` (never forced);
        7. `cleanup` for each id;
        8. the report.
      - `runUndo(root, id, opts)`, in this order:
        1. fetch, and refuse if the merge is an ancestor of `origin/main`;
        2. `git revert -m 1 --no-commit <merge>`;
        3. write `undoPlan`'s metadata (this settles a conflict on that one path);
        4. any other conflicted path: `git revert --abort`, then a Stop with the files and the commands;
        5. one commit;
        6. `runVerify`; a red is reported and nothing is undone.
    - `parseShipArgs` takes `--push` (no id allowed) and `--undo` (an id and `--words "<maintainer's words>"` required). `deliver.mjs` `main()` hands both to `deliver-push.mjs` before `locate`.
    - *(G2)* A non-dry `deliver <id>` without `--auto` stops at `start` while `batchOf` is not empty: "auto-delivered changes wait to be pushed: say `push main` first". The dry run prints that as a `note`.
    - Commit: `§116: push main and undo an auto-delivered change`.

12. **The claim names the batch (B16; AC10).** Depends on §111. When a refused commit in §111's `claim-lib.mjs` `refusalText` is a `Merge §<id>:` merge, the text ends with "auto-delivered changes wait to be pushed: say `push main` first, or `--no-claim`". Commit: `§116: the claim refusal names push main`.

13. **Policy text and skills (B3, B11, B12, B17, B19; AC12).** Write `scripts/gate-forms-docs.test.mjs`'s new cases first.
    - `intents/README.md`:
      - keep "What does not count" word for word, and add right after it one bullet, **"The autonomy level (§116)"**, with B19's content;
      - "The marker" names `by-auto` as valid only on `live_checked:` and `delivered:`;
      - "The auto fields" adds `autonomy:`.
    - `REVIEW-POLICY.md`:
      - "Who records it": the B6 exception, pointing at the README bullet;
      - "Merging": `--auto`, `push main`, `undo §<id>`, *(G2)*;
      - "Against rubber-stamping": every second auto-delivered change, and owed reads block the push.
    - `CLAUDE.md:32`, `:96-98`, `:105-108` and `:115`, and `sdlc.md:138` and `:164-168`: one sentence each, pointing at the bullet. The `/drain` sentence (`gate-forms-docs.test.mjs:68-77`) stays as it is in all four files.
    - Skills:
      - `/auto`:
        - step 7 adds the B6 path (`npm run autonomy -- check`, then `record-live-check`, else the stop plus `lower`);
        - step 8 adds the B8 path (`npm run deliver -- <id> --auto`, then `auto_stopped: delivered, push pending` on `main`);
        - step 9: lowering goes in the stop commit when `lowersAutonomy`;
        - `:32-34`: "except `--dry-run` at step 8, and `--auto` at step 8 under §116";
        - step 10: subagents' briefs unchanged.
      - `/drain`: one auto-delivery at a time (`nextDelivery`); a red verify halts them for this drain.
      - `/deliver`: `--push`, `--undo` and the G2 refusal.
      - `/live-check`: step 5 writes B10's step lines; step 6 adds the B6 path.
      - `/intent`: the report may propose a level and records nothing.
      - `/review`: `sampled:` is recomputed at delivery for an auto-delivery.
      - `/grid`: the new counts.
    - Commit: `§116: the policy and skills name the autonomy level`.

14. **The live check (AC13).** Owed under rule 3: the orchestrator page and the full run are runtime behaviour. The steps are under Validation.

## Tests

For each behaviour: the test, and the change that would make it fail.

- **AC1** — `autonomy-lib.test.mjs`.
  - `parseAutonomy` reads empty, `[]`, `supervised`, a metadata line `supervised    # lowered …` (through `parseMetadata`) and both `deliver` forms.
  - It rejects `full`, `deliver`, `deliver 2026-12-21`, `deliver <stamp> by-auto <who>` and an unknown person, each with its reason.
  - `intent-check-lib.test.mjs`: `checkChange` FAILs each of those with a message naming the forms.
  - Fails if: `full` is accepted, the `by-auto` level is accepted, or the person check is dropped.
- **AC2** — `maintainers-lib.test.mjs`: `parseNamedStamp('<stamp> by-auto a@b')` gives `by: 'auto'`, and `'<stamp> by-robot a@b'` gives null.
  - `intent-check-lib.test.mjs` starts from a qualifying fixture: level `deliver` by `a@b` at 14:00, `reviewedAt` 14:30, an all-agent passing section, `attest`, `tier: attested`, an attested diff. `by-auto` `live_checked` passes.
  - Then one change at a time, each failing:
    - the level is `supervised`;
    - the level was set by `c@d`;
    - the level stamp is 14:30 (equal to `reviewedAt`: strict);
    - a judged step;
    - a `fail` step;
    - `tier: reviewed`;
    - verdict `escalate`;
    - a `REVIEW-POLICY.md` path in the diff;
    - `by-auto` on each of the other four fields.
  - `deliveredProblem` accepts `by-auto` only with a matching level.
  - Fails if: any single condition is removed.
- **AC3** — `autonomy-lib.test.mjs`, fixtures built from §120's real section, converted.
  - All-agent pass → true.
  - One `agent, owner judges` pass → false.
  - `result: pass pending owner` → false.
  - §120's own section as it is (table form, `result: pass, owner judges step 5`) → false.
  - One step line missing → false.
  - A step line whose tag differs from its listed step → false.
  - A free-form `- step 2 passed` → false.
  - A failing round below `# Round 1 (history)` is ignored.
  - `recheck: [1]` → false; `[1, 1]` → false; `[1, 3]` → true.
- **AC4** — `autonomy-lib.test.mjs`: `deliverEligible` is ok on the qualifying fixture. Then one change at a time, each giving its own `reason`:
  - level supervised;
  - verdict escalate;
  - tier: header reviewed, `review_tier: reviewed`, a Reviewed path;
  - check:intent ROUTE, then FAIL;
  - a `Needs decision:` finding;
  - a CRITICAL finding;
  - `auto_round: 4`;
  - `auto_stopped: red verify`;
  - live check owed and not recorded.
  - `drain-lib.test.mjs`: two eligible entries, where the blocker has the higher id → `nextDelivery` picks the blocker; with `deliveryRunning` → null; `halted` → null.
- **AC5** — `autonomy-lib.test.mjs`: `tierOfPaths` puts each Reviewed path, and the three content rules, in Reviewed. `src/ui/x.ts`, `scripts/x.mjs` and a `package.json` dependency line are not Reviewed.
  - A test reads `REVIEW-POLICY.md`, takes the backticked tokens of the Reviewed row and fails if one is missing from `REVIEWED`. It maps the four bare rule-table names to `src/data/`, and `lint`, `--max-warnings`, `eslint-disable` and `src/` to the content rules.
  - Planted check: deleting `.claude/skills/**` from the data fails it.
- **AC6** — `stops-lib.test.mjs`: `lowersAutonomy` is true for every string in every list except `BLOCKER_STOPS`, `SPEC_GATE` and `DELIVERED`, and for `'something new'`. It is false for `''`. `stopKind('delivered, push pending')` is `'delivered'`, and `isKnownStop` is true for it.
- **AC7** — `deliver-lib.test.mjs`:
  - `planSteps({ auto: true })` marks push and remove `n/a`;
  - `markMerged` with `auto` writes the `by-auto` line, and `deliveredProblem` accepts it;
  - `batchOf` takes ids from `Merge §<id>:` subjects with a `by-auto` `delivered:` only;
  - `pushPlan` refuses with an owed read, naming it;
  - `undoPlan` writes the subject and B14's metadata, and refuses when `mergeOnOrigin`.
  - `deliver.test.mjs` (temporary repos):
    - `--auto` merges, leaves `git worktree list` and the branch, and leaves `origin`'s `refs/heads/main` unchanged;
    - `--auto` on an `escalate` review stops at preconditions with `main` unchanged;
    - `--push` pushes; `origin/main` equals `main`; worktree and branch are gone;
    - `--push` with an owed read refuses and `origin` is unchanged;
    - `--undo` before the push leaves `main` with a `Revert §<id>:` commit and verify green; `--undo` after the push refuses;
    - *(G2)* `deliver <other id>` refuses at start while a batch waits;
    - a source scan finds no `--force`, `--force-with-lease` or `'+` in `deliver-push.mjs`.
- **AC8** — `inbox-lib.test.mjs`:
  - two shipped `delivered, push pending` entries give one `push main: §a, §b` item;
  - an owed read gives one item before it;
  - an entry with no owed read gives no read item;
  - the existing rank assertions still pass.
- **AC9** — `scan-lib.test.mjs`:
  - `sampleDue` for `auto-delivered` fires on the 2nd and 4th;
  - a `by-auto` delivered review is not counted in `auto`;
  - `qualityByRun` has the row;
  - `gateShares` counts `auto` without `NaN`;
  - an `(auto-delivered` revert of an intent with an empty `merged:` counts against its tier.
- **AC10** — `claim-lib.test.mjs` (§111's): a merge commit in the refused list ends with `say \`push main\` first`.
- **AC11** — `orchestrator-lib.test.mjs`:
  - `gateWrite(..., { autonomy: 'deliver' })` writes both lines; it throws for any other gate;
  - `lowerWrite` writes `supervised` with the comment, and refuses on `supervised`;
  - `autoLaunch` for `delivered` is not allowed.
  - `server.test.mjs`:
    - the lower route commits one file;
    - a body `{autonomy: 'full'}` gives 400;
    - no path under `/api/` reaches `deliver.mjs` with `--push` (the fake runner records the calls).
- **AC12** — `gate-forms-docs.test.mjs`:
  - "What does not count" is still word for word;
  - `**The autonomy level (§116)**` occurs once in `intents/README.md`;
  - each file B19 names contains `autonomy` and the phrase `The autonomy level`;
  - `RAISE_RE` (an instruction for an agent, coordinator or script to raise or set the level) and `BY_AUTO_ELSEWHERE` (`by-auto` on a line naming `intent_accepted`, `spec_accepted`, `plan_approved` or `auto_authorized` without `never` or `FAIL`) catch planted bad lines and match no file.
- **CLI (subtask 5)** — `autonomy.test.mjs` (temporary repo):
  - `record-live-check` refuses on a judged step and writes nothing;
  - it writes and commits B9's line when eligible;
  - `lower` edits without committing, and does nothing when the level is already `supervised`;
  - a predates branch exits 3.

## Validation

- `npm run verify` green after each subtask. The lint count never rises above 17; lower the cap if it drops.
- `npm run check:intent` PASS. The tier is Reviewed (skills, `REVIEW-POLICY.md`). A ROUTE gets its reason stated in `review.md`.
- `npm run e2e`: not by path. No `src/`, `e2e/` or `index.html` changes.
- Live check, owed under rule 3 (AC13), in a disposable clone whose push URL is `DISABLED`:
  1. **[agent]** Probe A: `autonomy: deliver`, an `attest`/`attested` review with `live-check: not-needed`.
     - `npm run autonomy -- check A deliver` says `eligible`.
     - `npm run deliver -- A --auto` merges.
     - `main` has `delivered: … by-auto …`, and the worktree and branch remain.
     - `npm run inbox` shows `push main: §A auto-delivered`.
  2. **[agent]** Probe B: autonomy deliver, with one `agent, owner judges` step line.
     - `check B live-check` says `not eligible: …judged step…`.
     - `lower B --reason "live check owed"` writes `autonomy: supervised    # lowered by auto: …`.
  3. **[agent]** With A's review at `sampled: yes`, `npm run deliver -- --push` refuses and names §A. `origin` is unchanged (the push URL being disabled is not what stopped it).
  4. **[agent]** `npm run deliver -- A --undo --words "undo A"` makes a `Revert §A:` commit, verify stays green, and the metadata holds B14's values.
  5. **[agent]** The orchestrator page in the clone:
     - Accept with level `deliver` writes `intent_accepted` and `autonomy:` in one commit;
     - "Lower to supervised" writes the line;
     - no push control exists anywhere on the page.
  6. **[owner only — needs an interactive coordinator session]** A real `/drain` takes an all-agent probe from `ready` to `delivered, push pending`, and stops a judged one at `live check owed` with the level lowered.

## Assumptions I made

- `autonomy:` lives where gates live: on `main` before the branch exists, on the branch after (`/auto` step 1, item 4). B6.1's timing is read from the branch's copy.
- B6.1's "earlier" is minute-strict. A level stamped in the same minute as the reviewed commit does not qualify; this fails safe.
- B6's condition 3 (the re-run covered two steps and matched) is the coordinator's own knowledge, passed as `--recheck`. A mismatch is already a stop. `check:intent` re-checks only conditions 2 and 4, as B9 says.
- `tierOfPaths` reads any change to `eslint.config.js`, and a `package.json` change to the `"lint"` line, as Reviewed. It cannot tell "loosens" from "tightens"; reading both as Reviewed fails safe.
- "No open finding says Needs decision: or is CRITICAL" is read over the current round's `## Findings`, resolved findings included. This fails safe.
- The AC tests for `deliverEligible`, `pushPlan` and `undoPlan` live in the files the ACs name. The push and undo functions themselves live in `deliver-batch-lib.mjs`, because `deliver-lib.mjs` (279 lines, plus §113's additions) has no room.
- `liveCheckResult` moves to `autonomy-lib.mjs` and is re-exported. That avoids an import cycle and shrinks `intent-check-lib.mjs`.
- `delivered, push pending` is written by the coordinator on `main`, after `--auto`, as the spec's Assumptions say. Main's copy is the one the queue reads for a merged intent.
- The inbox's new kinds use fractional ranks (6.3, 6.6), so the existing rank assertions keep their meaning.
- The undo's revert subject carries `(auto-delivered`, so the scan can attribute it after `delivered:` is emptied.
- `blocked_by` is unchanged by this plan. The report says why.

## Progress

<!-- The implementer appends here, one entry per phase: date, commits, what
shipped, test counts, anything that diverged from the plan. Nothing above
this line is the implementer's to edit. -->

### 2026-12-22 — Phase A (subtasks 0 to 8); Phase B waits for §111

Branch `feat/116-autonomy-levels` at `8af6d408`. Commits, one per subtask: 1 `f7776600`, 2 `0f2adc0d`, 3 `4ffbb682`, 4 `bd3502b5`, 5 `dcb09ffe`, 6 `5a32baed`, 7 `24bea649`, 8 `ac428b73`.

**Subtask 0, the citations re-read on this base (Phase A files).** No meaning changed; only lines moved, and the plan's text did not need amending.
- `maintainers-lib.mjs`: `NAMED_RE` `:107`, `parseNamedStamp` `:113-117`, `selfValue`/`agentValue` `:120-122`: same lines.
- `intent-check-lib.mjs` (463 to 482 lines on this base; 460 now): `GATE_FIELDS` `:91`, `parseGate` `:106`, `deliveredProblem` `:130`, `parseAuto` `:171`, `checkChange` `:214` (was `:197`), `checkNamedFields` `:290`, `checkAuto` `:300`, `checkLiveCheck` `:320`, `parseReviewHeader` `:365`, `liveCheckResult` `:381` (was `:362-373`). `checkChange` sat at complexity 20, so the autonomy check went into `checkNamedFields` and the new `evidence` input has no default.
- `check-intent.mjs` is now 190 lines (was ~175): `review` at `:71` kept as before, `checkChange(...)` at `:169`.
- `stops-lib.mjs`: lists at `:11-44`, now with `branch push rejected/refused` in `RED` (§112); `stopKind` and `isKnownStop` as described. `drain-lib.mjs` is shorter (105 lines): `isAccepted`/`isMerged`/`isStopped` `:16-18`, `gateClearsStop` `:56`, `canMove` `:70`, `nextLaunches` `:100`.
- `inbox-lib.mjs`, `inbox-io.mjs`, `queue-lib.mjs` (row at `:148`, `live_checked:` `:155`, `auto:` `:156`, `holder:` `:158`): as described. `scan-lib.mjs`: `metadataProblems` `:17` (`deliveredProblem` `:31`), `gateShares` `:40`, `qualityByTier` `:91`, `runOf` `:118`, `SAMPLE_EVERY` `:128`, `sampleDue` `:142`, `sampleDueCommand` `:211`. `sdlc-scan.mjs`: intent object `:69`.
- Orchestrator: `actions.mjs` is 120 lines (§112 reshaped the routes: `shipRoute`/`gateRoute` are inside `createActions`); `gateAllowed` `orchestrator-lib.mjs:74`, `gateWrite` `:101`, `autoLaunch` `:258`; `server.mjs` routes `:94-100`; `app.js` `gateButton` `:76`; `state.mjs` row `:119`. `session-routes.mjs` also calls `autoLaunch` (the launch route enforces what the page shows), so it passes the level too.
- Phase B files, only glanced at (re-read them at the gate): `deliver.mjs` is now 369 lines (was 468) because §112 and §113 moved the cleanup into `deliver-cleanup.mjs` and the sync into `main-sync.mjs`/`main-sync-lib.mjs`; `pushMain(root)` there takes only `root` (the plan assumed `pushMain(root, { id, stamp, trailers, recheck })`) and `syncMain(root, { id, dryRun, branch })` exists; `deliver-lib.mjs` `markMerged` `:221`, `setKeys` `:186`, `insertAfterKey` `:204`, `parseShipArgs` `:232`, `setSampled` `:342`. Subtasks 10 and 11 must re-read these.

**What shipped (Phase A).**
1. `parseNamedStamp` reads `by-auto` (`by: 'auto'`); `autonomy-lib.mjs` (`parseAutonomy`, `autonomyProblems`, `liveCheckResult` and `parseReviewHeader` moved in and re-exported); `deliveredProblem` accepts `by-auto` only under a matching level; `check:intent` fails a malformed level and `by-auto` on any gate but `live_checked`; template line. `gateShares` counts `auto`.
2. `liveCheckSteps`, `liveCheckEligible`, `REVIEWED` data and `tierOfPaths`, `parseZeroContextDiff`, `withPaths`, `tierCondition`, `liveCheckRecordable` (the one rule `autonomyProblems` re-checks for a `by-auto` `live_checked:`); `check-intent.mjs` reads the evidence only when a `by-auto` value is recorded.
3. `DELIVERED` stop and `'undone'` in `RED`, `lowersAutonomy`, `canMove` false for `delivered`, `nextDelivery`; `autoLaunch` refuses `delivered` and adds the level to its confirm (G6).
4. `openBlockingFindings`, `deliverEligible` (a table of seven named conditions, first false wins).
5. `npm run autonomy` (`check`, `record-live-check`, `lower`), with `autonomy-io.mjs` (git reads) and `parseAutonomyArgs`, `byAutoLiveCheckedValue`, `loweredValue` in the lib; exit 3 for a branch that predates §116.
6. `runOf` returns `auto-delivered` (every second change sampled), `qualityByRun` row, `deliveredShares`, `unrecordedReads` (G5), the scan's headings and lines.
7. Inbox: one `push main` item (rank 6.6) and one `owed-read` item per read (rank 6.3), reads only for intents merged at or after §116's merge (G5; none before §116 merges), queue rows carry `autonomy`.
8. Orchestrator: `gateWrite(..., { autonomy })`, `lowerWrite`, the lower route, the level select and "Lower to supervised" button, and an `autonomy` field on each row.

**Divergences from the plan.**
- `inbox-io` lists owed reads from main's first-parent log and a `git show` per candidate, not one `git cat-file --batch`: only intents at or after §116's merge are read, so there are few.
- Queue rows get `autonomy` in subtask 7 as planned, but `state.mjs` computes its own `autonomy` from the metadata it already reads (subtask 3, for the confirm text), because the page also needs it for an unspawned intent.
- `parseReviewHeader` moved to `autonomy-lib.mjs` too (re-exported), because `liveCheckRecordable` needs it and the lib may not import `intent-check-lib.mjs`. `intent-check-lib.mjs` shrinks 482 to 460 lines; `autonomy-lib.mjs` is 399.
- `check-intent.mjs` grew by 16 lines, `deliver.mjs` was not touched.
- `liveCheckRecordable` was added (not in the plan) so `check`, `record-live-check` and `check:intent` share one rule.
- Subtask 13 (policy text, skills, README) is Phase B in the plan and is not built: `README.md` stays as it is until then.

**Phase gate (subtask 9).** `merged:` on `main`: §112 `b9e69d8`, §113 `b36bd56`, §111 empty (status accepted, its branch is in review). **Phase B waits for §111.** Not built: subtasks 10 to 14. `status` stays `accepted`; no rebase was done.

### 2026-12-22 — main merged into the branch

Merge `f1fe919a` (`git merge --no-ff main`, at the owner's request "merge main into 116"; no rebase), bringing §111, §123, §125 and §113. Six conflicts, each resolved by keeping both sides:
- `check-intent.mjs`: §116's by-auto evidence and `checkChange(..., evidence)`, then §123's `updates from main` note.
- `sdlc-scan.mjs`, `scan-lib.test.mjs`, `stops-lib.test.mjs`: the imports of both.
- `stops-lib.mjs`: `delivered` and `conflict` kinds; `isKnownStop` lists `DELIVERED` and `CONFLICT`. §123's two update stops lower the level (they need a person), which `lowersAutonomy` already gives; the test now walks `CONFLICT` too.
- `inbox-lib.test.mjs`: both `describe` blocks (a dead `void io;` removed).

`package-lock.json` did not change. `npm run verify`: 179 test files, 2983 passed, 2 skipped; lint 17 warnings, cap 17.

### 2026-12-22 — Phase B (subtasks 9 to 13); subtask 14, the live check, is the coordinator's

Commits: 10 `c3501660`, 11 `6548e751`, 12 `b600bc98`, 13 `fbace100`.

**Subtask 9, the gate.** §111 (`a74b947`), §112 (`b9e69d8`) and §113 (`b36bd56`) have `merged:` on `main`. Instead of the rebase, `main` was merged in (`f1fe919a`, at the owner's request). Phase B citations re-read; no meaning the plan relies on changed, only shapes:
- `deliver.mjs` 376 lines before subtask 10, 386 after 11 (the cap is 500). `cleanup`, `leftoverFolder` and the remote delete are already in `deliver-cleanup.mjs` (§112), so subtask 11's move was not needed.
- §113's loop is `pushWithRetry(root, ctx)` over `pushMain(root)`; `ctx.loc` may now be null (a batch has no single review), and `ctx.rerun` names the command in its stop text. `mergeOriginAndRecheck` is exported.
- `reviewsOnRef` now returns `deliveredBy`, so the delivery-time recount and `--sample-due` keep auto-delivered changes out of `auto`.
- §111's `refusalText` is as cited (now `claim-lib.mjs:98`). §123's update merges and update stops do not change Phase B: a merged, unpushed branch has no commits of its own, so `update-branch` skips it.

**What shipped.** `deliver --auto` (`deliver-auto.mjs`, which now holds `runCheckIntent`); `deliver --push` and `--undo` (`deliver-batch-lib.mjs`, `deliver-push.mjs`) with G2 to G4; the claim refusal names "push main"; the policy text, skills and README (AC12 tests in `gate-forms-docs.test.mjs`). The sandbox tests are in a new `deliver-auto.test.mjs`, not in `deliver.test.mjs` (901 lines). `npm run verify`: 181 test files, 3017 passed, 2 skipped; lint 17 warnings, cap 17.

**Divergences and gaps the plan did not foresee** (each the narrowest reading that keeps its acceptance criterion; for the review):
1. `--undo` also reverts the delivery's bookkeeping commit, before `git revert -m 1 <merge>`, still in one commit. Without it, a delivery whose `sampled:` line was rewritten conflicts on `review.md` (modify/delete) and cannot be undone, and a lowered lint cap would leave `verify` red.
2. That revert removes the merge's `review.md` from `main`, so the scan reads a reverted auto-delivered change's tier from `<revert>^` (`revertedTier`), as AC9 requires.
3. `--push` always runs `verify` before pushing (§113 F1) and refuses while `origin/main..main` holds a merge that is neither booked nor undone: otherwise it would publish a red main.
4. `--auto` only makes a fresh merge: one left unbooked by a red verify is finished (`/deliver`) or undone by a maintainer.
5. A plain `deliver <id>` of an undone, not yet rebased branch stops at `start` (it would book a reverted change as done, the trap G1 describes).
6. `autonomy -- lower` writes `main`'s record once `main` has merged the branch (the queue reads that copy after `--auto`).
7. The inbox answers `rebase <id>` for `undone` (§123 gives no behind item for a branch with no commits of its own) and `undo §<id>, or …` for `red verify after the auto merge` (B15).
8. After a failed push, the batch's `auto_stopped` is already empty (G3), so the inbox no longer lists "push main"; `deliver -- --push` still finds the batch from the merge commits.

**Edited per subtask 13, to be read in review:** `CLAUDE.md`, `REVIEW-POLICY.md`, `intents/README.md`, `sdlc.md` and the `/auto`, `/drain`, `/deliver`, `/live-check`, `/intent`, `/review` and `/grid` skills. Skill version numbers were not bumped.

**Owed.** Subtask 14: the live check of the plan's Validation section.

### 2026-12-22 — rework after review round 1

**Commits.** a0c64a40 (F1, F8), defcd986 (F4, F5), 4e74383f (F7), 48b2c120 (F9), 906cd39a (F2, F14), 18a413f9 (F3), 6f0886e8 (F10), 1428aab7 and a2bc93a6 (F12), 5f0e56d6 (F13), 5d0b12e9 (F15), f35c53f1 (F11, F17), bb2e6428 and 1794498f (F6), 1b180e59 (F1).

**Per finding, with the test that proves it.**
- F1, F8 (`deliver-unbooked.test.mjs`): a plain delivery stops while another id's merge is unbooked; with a batch waiting, the same id is finished (verify and bookkeeping, no push), marked `; push pending`, and goes out and is cleaned up with "push main".
- F2, F14 (`autonomy-lib.test.mjs`): `diff-read` other than `not-needed`, no `sampled:` line, or a record on `main` that says undone stop the delivery; the first also stops the by-auto live-check record.
- F3 (`autonomy-lib.test.mjs`): every top-level numbered item of the live check is a step; one without an exact tag disqualifies.
- F4, F5 (`deliver-undone.test.mjs`): an undone branch is refused until rebased, and each refusal prints `git rebase --reapply-cherry-picks --onto main <base> <branch>`.
- F6 (`deliver-wiring.test.mjs`, `server.test.mjs`, `deliver-inbox.test.mjs`, `queue-lib`, `scan-lib`, `autonomy-lib`): of the 38 must-kill mutants, 35 are killed, 2 sat on dead branches that were removed, and 1 is equivalent (`main-sync.mjs`, `existsSync(null)`).
- F7 (`deliver-undone.test.mjs`): the undo keeps a `review.md` whose sampled read is recorded; the by-hand text names both reverts.
- F9 (`deliver-lowered.test.mjs`): `lower` empties a by-auto `live_checked:`, `--undo` empties any.
- F10 (`deliver-inbox.test.mjs`): "push main" comes from the waiting merges as well as from the stop.
- F11, F17 (`gate-forms-docs.test.mjs`): the texts point at `intents/README.md` → "The autonomy level"; five forms; exit 3 never lowers.
- F12 (`deliver-inbox.test.mjs`, `inbox-lib.test.mjs`): owed reads are cut by the merged commit's date.
- F13 (`level-choice.test.mjs`): the page keeps the chosen level per intent; the page itself was not tried in a browser.
- F15: `autonomy.mjs` uses the delivery scripts' `check:intent` runner and worktree lookup.

**Test counts (single files, `--maxWorkers=1`).** deliver 40, deliver-sync 31, deliver-lib 73, deliver-update 9, deliver-auto 17, deliver-unbooked 7, deliver-undone 8, deliver-lowered 6, deliver-inbox 7, deliver-wiring 19, deliver-batch-lib 7, autonomy 9, autonomy-lib 115, queue-lib 40, scan-lib 50, drain-lib 38, inbox-lib 37, inbox-io 8, orchestrator-lib 76, server 61, level-choice 3, gate-forms-docs 17; all pass. `eslint scripts tools/orchestrator` is clean. `check:intent` fails only on the owed live check. The full `verify`, `build` and `e2e` were not run (coordinator, round 2).

**Divergences.**
- F5: the branch counts as not rebased while the undone merge's second parent is on its first-parent line, not merely in its history: the literal rule would refuse every rebased branch, since `main` holds that commit.
- F1: the refusal for another id's unbooked merge comes after `main` is brought up to date, so a diverged `main` still gets §113's stop (its AC3). Two older `deliver.test.mjs` cases now reset the sandbox after leaving a merge unbooked.
- F6: `drain-lib.mjs` and `session-routes.mjs` each lost one dead branch.
- Divergence 8 above no longer holds (F10).

### 2026-12-22 — rework after review round 2

**Commits.** 9b7605c7, 66e286f3, 69a00a15 and the F18 wording commit after it.

**The shared root (F1 to F5).** `storyOf` (`deliver-batch-lib.mjs`, pure) reads an intent's merges, bookings and reverts from main's commit subjects; `main-story.mjs` (new) is its git half. Undo, the start checks, `--auto`, both `check` kinds, the inbox, "push main" and `check:intent` ask it, not the branch tip or the newest merge.

**Per finding.** "story" is `deliver-story.test.mjs`, "record" is `deliver-main-record.test.mjs`.
- F1 (story): undo reverts every merge of the id that is not on origin, with its bookkeeping.
- F2 (record): `--auto` and both `check` kinds refuse on main's unbooked merge, or on a lowering or undo there with no later level; `lower` writes main's record whenever main holds a standing merge; `/auto` steps 0 and 1.
- F3 (story): a `live_checked:` from before the undo counts as not recorded.
- F4 (story): a branch that took `main` in is rebuilt with `git switch -C` and `git cherry-pick` of its own commits; the inbox says `rebase <id>`.
- F5 (story): the by-hand text prints the reverts, every record line and the commit subject.
- F6 (`autonomy-lib.test.mjs`): a tagged list item is a step at any indent and marker; each step needs its own number.
- F7, A4 (story, `main-sync-lib.test.mjs`): an undone merge blocks nothing; "push main" sends it.
- F8, A5, F9, F10, F12 (record): as in the finding.
- F11, F14, F17, F18 (`gate-forms-docs.test.mjs`): the texts; `check … live-check` refuses a recorded gate (record).
- F13 (`autonomy-lib.test.mjs`): `--run` takes the words without the slash.
- F15: c1, c44, b6 and b8 are killed. The other survivors were not tried again.

**Tests.** The two new files: 16 of their first 20 cases failed on 79bc16d5's scripts; all 21 pass now. Single files only; `eslint scripts tools/orchestrator` is clean; `check:intent` fails only on the owed live check.

### 2026-12-23 — review round 3 fixed by hand ("116 by hand")

**Commits.** 1ac9f3b6 (code and tests: F1, F2, F4, F6, F7, F8), aff078b5 (skills and policy texts: F3, F6 to F9).

**Failing first, on 3fa8783d's scripts** (`deliver-finish.test.mjs`, `live-approval.test.mjs`, both new):
- F1, `main` behind: `§61 ship report … fast-forwarded main … skipped merge already merged into main … done push … done remove removed worktree …; deleted branch feat/61-t61; deleted origin/feat/61-t61`, exit 0 where 1 was expected. One more commit on the branch: `STOPPED merge … conflicts in intents/61-t61/review.md … git fetch origin && git rebase origin/main`.
- F2: the queue, inbox and page test stopped at its first new expectation (the advice did not name `auto_round:`).
- F6: `check 81 deliver` printed `eligible`, exit 0 where 2 was expected; after a lowering a plain delivery exited 0.
- F7: the dry run had no `WOULD STOP live-check`; `--live-checked` left main's record without the words.
- F8: `71 --dry-run` printed only the batch note, no `git rebase --reapply-cherry-picks` line.

**Per finding.**
- F1: `checkStart` asks `undoneProblem` again after the sync (not under `--auto`). Test: two clones, both forms; files, record, branch, worktree, remote branch.
- F2: new `scripts/live-approval.mjs` (`approvalProblem`), asked by `deliver`, `--auto`, both `check` kinds, `check:intent` and the queue (`live_checked`, `approval_void`), so by the inbox and drain; the page blanks the field (`countedRecord`). `/auto` step 7 says it. Tests: `live-approval.test.mjs`, `server.test.mjs`.
- F3: `/auto` steps 0 and 1 read the branch's copy again once it is rebuilt; the rebuild advice keeps `auto_round:`. Pinned in `gate-forms-docs.test.mjs`.
- F4: g23, m7, g8 (`deliver-finish.test.mjs`), p2, p3 (`deliver-batch-lib.test.mjs`): each tried, each red. g8's line is now `holdsReverted` in `main-story.mjs`.
- F6: under the level, also after a lowering or an undo, an approval counts only when the `review.md` beside it, in the commit that gave it, names the current `reviewed-commit`. That is "made after the reviewed commit" and also not on an earlier review's steps (given after the rework but before its review). `approvalProblem(root, ref, dir)` has the signature §137's plan names.
- F7: finishing an unbooked automatic merge stops at `live-check` while main's review owes a check and main's record has no counting approval; `--live-checked` writes to main first.
- F8: the rebuild commands are printed beside the batch refusal; `/auto` writes only on `main` while it holds the merge, and takes the level's path before the `ready` stop. The same root in the readers: the queue (so inbox and drain), `npm run sessions` and the page now read main's record while it holds the automatic merge, or an undone one not yet rebuilt (`mainSpeaks`).
- F9: the two sentences.

**Tests.** Single files, `--maxWorkers=2`: every delivery, autonomy, queue, sessions, inbox, drain, check-intent, update, spawn, hold, claim and orchestrator file, and the docs tests, pass. `tsc --noEmit` and `eslint scripts tools/orchestrator` are clean. Mutants also red: the F1, F6, F7 guards and both halves of F8 removed. The full `verify`, `build` and `e2e` were not run. The skills' new text was not tried in a real `/auto` or `/drain`.

### 2026-12-23: review round 4 rework, by hand (A6 to A9)

Commits `8da88034` (F1, F2), `0c971d05` (F6), then F7, F5 with F3, F4 with F9 and F10, and F1's early stop (`a5943947`).

**Failing first.**
- F1: `STOPPED push ... conflicts in intents/61-t61/metadata.yml ... git merge origin/main, resolve the files` where the undo had to be named.
- F2: `--auto` printed `done merge merged feat/61-t61 into main` (exit 0, 1 expected).
- F4, F9: the queue row of a booked automatic merge had `main_speaks: false`; the step 0 pins were red.
- F5: `check 61 deliver` was eligible for a change to `intents/README.md`.
- F6: `lowered §61 to supervised` on a booked record; the page's `lowerWrite` did not throw.
- F7: the new case passes on the code as it was, and fails on the `!auto` mutant.
- F10: the docs pin was red; the dry-run case is red with the new branch taken out.

**Per finding.**
- F1, F2 (A6): `originUndoProblem` in `main-story.mjs` is the one answer. Used by "push main" at start, by `mergeOriginAndRecheck` (every merge of origin/main: a resumed push, a lost push race), by `--auto` and both `check` kinds. A delivery by hand is told that `--undo` does not apply. Tests: `deliver-origin-undo.test.mjs` (two clones, files and records on origin, the named way out run).
- F3 (A7, A8): the README's bullet says both; a new case holds "an intent that never had the level is unchanged".
- F4, F9: `/auto` step 0, 1 and 9 and `/deliver` read the queue row's `main_speaks`, now also true for a booked automatic merge that origin lacks. Tests: `deliver-finish.test.mjs`, `gate-forms-docs.test.mjs`.
- F5 (A9): `OWN_RULES` in `autonomy-lib.mjs`, refused in `tierCondition` with its own reason; the tier is unchanged. `autonomy-own-rules.test.mjs` derives the list from the imports.
- F6: once `main` has booked the delivery, `autonomy lower`, the page's lower button and the mutant rule change nothing.
- F7: one case in `deliver-auto.test.mjs`.
- F10: the dry run's `preconditions check-intent:` line ends `only because a live check is owed and not recorded.`; `/auto` step 8 names it.

**Checks.** Single test files with `--maxWorkers=2`, `tsc --noEmit` and `eslint scripts tools/orchestrator` are clean; `check:intent` fails only on the owed live check. The full `verify`, `build`, `e2e` and `npm run mutant` were not run; the skills' text was not tried in a real run.

### 2026-12-23: amendment A10

The commit of this entry. `OWN_RULES.scripts` also holds `spawn-intent` and `verify-record-io`; the README's sentence says so. Failing first: the list test missed both names, and the docs pin was red. Dropping either name from a copy fails the list test.

**Checks.** `autonomy-own-rules`, `autonomy-lib` and `gate-forms-docs` test files pass, `tsc` and `eslint` are clean; `check:intent` fails only on the owed live check. No full `verify`, `build`, `e2e` or `npm run mutant`.
