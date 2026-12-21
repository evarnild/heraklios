<!-- generated-by: heraklios/review@0.3.0 -->
# §115 review, round 3: the drain coordinator and one inbox

verdict: attest
tier: reviewed
reviewed-commit: 3430c7a
round: 3
sampled: no
run: auto
live-check: owed
diff-read: not-needed

- **Verdict: `attest`.** Round 2's G1, N1 and N2 are resolved, with no new finding needing rework. The second reading agrees with all three round-3 hunks. Its one hardening note on the new test is recorded as LOW finding H2-a, worth a look.
- **Tier: Reviewed.** The paths are `.claude/skills/`, `CLAUDE.md`, `intents/README.md` and `sdlc.md`.
- **Branch state:** 25 commits behind `main`, with no overlap. That is for `/deliver`'s rebase, not a finding.
- **e2e:** not owed. No `src/`, `e2e/` or `.claude/settings.json` path changed.
- **KonMari:** runs next (feature; `plan_approved` 2026-12-20 is after §61's merge on 2026-11-10).

## The change

Round 3 covers `a949001..3430c7a`: 6 files, +232 −17, mostly the round-2 report and bookkeeping. The behavioural changes:

- **`.claude/skills/drain/SKILL.md` step 2 (G1):** names `options.heldBy` ("the ids whose worktree a session you did not start holds, from `npm run sessions -- --json`"), and writes `dryRun` as `{ [id]: main's tip at that intent's dry run }`.
- **`README.md` "Drain and the inbox" (N1):** `needs you` sessions now rank with the answers that unblock a run, and drafts rank with the uncovered accepted intents.
- **`scripts/inbox-io.test.mjs` (N2):** one new test in the existing throwaway sandbox repo. It adds a worktree `wt7` on `adjust/7-probe`, writes a `Notification` line to the sandbox's own `eventLogPath(repo)`, and adds intent 8, whose `review.md` exists only on `main`. It asserts a `needs-you` item for §7 and the link `p8` from the `main:` fallback.

## Resolutions

| Round-2 finding | Resolved? | Evidence |
| --- | --- | --- |
| G1 | yes | Step 2 now passes `heldBy`, which `canMove` reads (`scripts/drain-lib.mjs:56`, check at `:66`). It matches B2's fourth condition (`spec.md:35`) and AC1, and grants no new authority. The `{ [id]: … }` nit is fixed. |
| N1 | yes | The README order matches `RANKS` and `KIND_RANK` in `scripts/inbox-lib.mjs:10-20, 54`. Live-check step 1a's expected order still agrees. |
| N2 | yes | X9 and X10 are killed by the new test (re-run by the reviewer and the coordinator). |
| N3 | no action | Unchanged, LOW. |

## Read before approving

The round-3 hunks on Reviewed paths, with the second reading's answers (a fresh `heraklios-reviewer` given only the spec, the plan and these hunks):

- **H1. `.claude/skills/drain/SKILL.md` @@ -61,8 +61,10 @@, step 2:** `options.heldBy` and the `dryRun` notation.

  *Second reading: agrees.* `heldBy` matches plan.md:88 and G1 (plan.md:212); the `dryRun` shape and `mainTip` match F3 (plan.md:193). Step 2 only decides what can move, and the skill still limits the `/drain` request to `auto_authorized` and `plan_approved` (SKILL.md:27).
- **H2. `scripts/inbox-io.test.mjs`:** the `eventLogPath` import, the intent-8 fixture, and the test "lists a session in needs you from the hook log, and a link found only on main".

  *Second reading: agrees, with one hardening note* (finding H2-a). Under a normal run the test writes only inside its sandbox: `eventLogPath(repo)` resolves the throwaway repo's `--git-common-dir`, `wt7` is inside the sandbox, and `afterAll` removes it all.
- **H3. `README.md` @@ -1132, the inbox order sentence.**

  *Second reading: agrees.* It is exactly `RANKS` (blocker 1; unblock 2, with `needs-you`; spec-gate 3; live-check 4; by-hand 5; ready 6; uncovered and draft 7; behind 8), spec B8 and F7's rank 2. The plan places drafts and records that as a divergence (plan.md:197, 207).

None of the three hunks gives an agent any gate, merge, push or deliver authority. Round 1's and round 2's Reviewed hunks are unchanged since their second readings (R1, R3, R4 agreed; R2's objection is G1, now resolved).

## Passes

| # | Pass | Result |
| --- | --- | --- |
| 1 | Intent and plan match | pass: exactly what the round-2 Progress entry describes |
| 2 | Type check | the build passes in verify. `check:intent` fails only on the owed live check |
| 3 | Rulebook fidelity | not applicable (tooling) |
| 4 | Tests prove the behaviour | pass: X9 and X10 now killed; no surviving mutant left except the equivalent F5f |
| 5 | Boundary and conventions | pass: no `src/` change |
| 6 | Numbers in prose | pass: 2193 tests (+1, the new test), lint 17 |
| 7 | Documentation | pass: N1 fixed |
| 8 | Guardrails | pass: lint 0 errors and 17 warnings, cap unchanged |
| 9 | Footguns | pass, with H2-a |
| 10 | Architecture | pass |

## Type check

```
type-check: FAIL (intent 115, feature)
  error: A live check is owed and not recorded. Do the steps in intents/115-drain-coordinator/review.md → ## Live check, then set live_checked: <date> in intents/115-drain-coordinator/metadata.yml.
  note:  26 file(s), 1205 line(s) changed outside intents/.
```

The live check is the only error, the owner's gate.

## Findings

- **H2-a, LOW, from the second reading. `scripts/inbox-io.test.mjs`: the event-log path is resolved with the inherited environment.**
  - `session-io.mjs`'s `git()` runs with the inherited `process.env`, while the test's own `git` helper strips `GIT_*`.
  - If the suite were ever run with `GIT_DIR` set (from a git hook, or `rebase --exec`), `eventLogPath(repo)` would resolve the real repository's `.git`. The test would then overwrite the real `.git/heraklios-sessions.jsonl`, because it uses `writeFileSync`, not append.
  - Under a normal run (the reviewer checked it) the real log is untouched and no worktree is left behind.
  - Worth a look, not rework: build the path with the test's sanitized helper, `join(git('rev-parse', '--path-format=absolute', '--git-common-dir'), EVENT_LOG)`, with `EVENT_LOG` from `session-lib.mjs`.
- **N3, LOW, no action** (carried).

## Mutants

| Mutant | Target | Killed by |
| --- | --- | --- |
| X9 | `scripts/inbox-io.mjs:65`, `sessions: sessionRows(root) }` → `sessions: [] }` | inbox-io "loadInbox > lists a session in needs you from the hook log, and a link found only on main" (1 failed) |
| X10 | `scripts/inbox-io.mjs:61`, ` ?? io.tryGit('show', \`main:${path}\`)` removed | the same test (1 failed, on the `p8` link) |

M2, M11, BROKEN and NOBEHIND: killed in round 2 and by the implementer's round-2 rework re-run; no code changed since.

## Not checked

- A real `/drain` loop and the orchestrator panel: these are the live check.
- `sessionRows` on a real live `needs you` session: covered by the sandbox test, not a live session.
- `npm run e2e`: not owed.

## Live check

**Owed** by spec AC8. Run it in a disposable clone. Never launch a Claude session, press an orchestrator button or push.

**Setup [agent]:**
- Clone the repo to a temp folder, set the push URL to `DISABLED`, then run `npm ci`.
- On the clone's `main`, commit probe intents, each with an `intent.md` and a `metadata.yml`:
  - **901**, a feature, `gates I·-·-`: `auto_stopped: spec drafted, waiting for spec_accepted`;
  - **902**, an adjustment: `auto_stopped: live check owed`, with a `review.md` whose `## Live check` holds "Evidence page (private): https://example.test/old" and, later, "- page: https://example.test/p902";
  - **903**: `auto_stopped: ready for /deliver`;
  - **904**: `blocked_by: 903`, no stop;
  - **905**: accepted, no `auto_authorized`;
  - **906**: `auto_stopped: blocked_by record broken`;
  - **907**: `status: draft`, no `intent_accepted`;
  - **908**, a feature: `auto_stopped: spec drafted, waiting for spec_accepted`, with `spec_accepted` recorded.
- 901 to 904, 906 and 908 have `auto_authorized: <date> by-agent    # owner: "/drain"`.
- Then check out `feat/115-drain-coordinator`.

**Steps:**
1. **[agent, owner judges]** `node scripts/inbox.mjs`. The clone's real intents are mixed in, so judge only the probes:
   - a. The order is 903 (rank 1, it blocks 904), 906 ("fix `blocked_by` … then `/drain`"), 901 (`spec accepted 901`), 902 (`page: https://example.test/p902`, the last link, not `/old`), then 905 (`say /drain or /auto 905`) and 907 (`accept 907`).
   - b. 904 and 908 are not listed.
   - c. `rebase 115` appears, since the branch is behind the clone's `main` by the probe commits.
   - d. `--json` holds the same items.
2. **[agent, owner judges]** `node scripts/sessions.mjs` shows the same list, byte for byte, under "Waiting on you".
3. **[agent, owner judges]** `node tools/orchestrator/orchestrator.mjs --port 5391`:
   - the "Waiting on you" panel shows the same items in the same order, with 902's link;
   - take a screenshot, click nothing, and stop the server you started.
4. **[agent]** `node -e` with `drain-lib.mjs` over `node scripts/queue.mjs --json`:
   - `drainScope` gives 901 to 906 and 908, not 907;
   - `canMove` is true for 903 (no `dryRun` given), 905 and 908, and false for 901, 902, 904 and 906;
   - `canMove(903, { dryRun: { 903: <tip> }, mainTip: <tip> })` is false, where `<tip>` is `git rev-parse main`;
   - `check:intent` does not flag a probe's `auto_authorized`.
5. **[owner only: a real coordinator conversation, with the owner's own `/drain` words]** A real `/drain` in a coordinator session in the clone:
   - it records `auto_authorized … # owner: "/drain"`;
   - it stops 901 at the spec stop;
   - it runs 903's dry run once and does not repeat it in the next pass;
   - nothing is pushed or merged.


### Result (round 3)

- **result: pass pending owner.** Steps 1–3 are as expected (the owner judges), step 4 passes, and step 5 is owner only, not done.
- Evidence page (private): https://claude.ai/artifact/Ub9Ce7tEcyUb6u6WcMDTAd
- Run by a fresh `heraklios-live-checker` at e2252a4 in a disposable clone, `live-checks/115-r3/clone`, with push DISABLED and probes 901–908 committed on its main. Evidence: `C:/Users/eric/src/heraklios-wt/live-checks/115-r3/`.
- **Step 1.** The inbox lists 903, 906, 901, 902 (link `p902`, not `/old`), 905 and 907, in that order; 904 and 908 are absent; `rebase 115` comes last. The JSON has the same 14 items.
- **Step 2.** The "Waiting on you" block in sessions is byte-identical (1954 bytes).
- **Step 3.** The orchestrator refuses to start while the main checkout is on a feature branch. That guard already exists; this change didn't add it. So the clone was put on main with the branch's `scripts/` and `tools/orchestrator/` laid over it, uncommitted. The panel then showed the same 14 items in order, with 902's link. Nothing was clicked or POSTed.
- **Step 4.** `drainScope` gives 901–906 and 908. `canMove` is true for 903, 905 and 908 only, and false for 903 after its dry run at the current tip. `check:intent` raises no `auto_authorized` error, and a negative control shows it is flagged.
- **Step 5.** Owner only, not done.
- **Note.** The checker's grep showed a few lines of `plan.md` it hadn't meant to read. It changed nothing it ran.
- **Coordinator, re-run:** steps 1 and 4 in the same clone, into `live-checks/115-r3-coord/`. The inbox text, the JSON and the drain output are identical. The real repo's `git status` is unchanged.
## Verified myself vs. taken on trust

**The reviewer (round 3) verified:**
- HEAD 3430c7a, and `a949001..3430c7a` read in full.
- G1 against spec B2 and AC1 and `canMove`; N1 against `RANKS` and `KIND_RANK`.
- `npm run verify`: 140 files, 2193 passed and 2 skipped, lint 17. `check:intent`: the owed live check only.
- X9 and X10, each restored by copy.
- `git worktree list` in the real repo identical before and after (7), the test's event line absent from the real `.git/heraklios-sessions.jsonl`, no `h115-*` folder left in the temp folder.
- No upstream branch, and `main` untouched.

**The second reading:** answers under `## Read before approving`.

**Coordinator, re-run:**
- `npm run verify`: 140 files, 2193 passed and 2 skipped (2195), lint 0 errors and 17 warnings. This matches.
- `npm run check:intent`: the owed live check only, with 26 files and 1205 lines. This matches.
- X9: killed by "loadInbox > lists a session in needs you from the hook log, and a link found only on main" (1 failed, 2192 passed). This matches.
- X10: killed by the same test (1 failed). This matches.
- Each was restored by copy, `git status --short` was clean, and `git worktree list` in the real repo stayed at 7 entries.

**Taken on trust:** round 2's results for M2, M11, BROKEN and NOBEHIND (no code changed since).


## KonMari check

`outcome: kept` (`konmari.md`, record 7a105ed). Base db37f28. Five tidy-up commits:
- ef1faa4: `idKey` shared;
- 718102e: `makeItem`;
- 349c94b: `stopKind` for the live-check stop;
- 97ffc90: `autoLaunch` reads stops-lib;
- 89436ad: `readEvents`.

**Coordinator, re-run:**
- `npm run verify`: 140 files, 2193 passed and 2 skipped (2195), lint 0 errors and 17 warnings. Neither the test count nor the warning count changed from the round-3 review.
- `npm run check:intent`: the owed live check only, now with 27 files and 1229 lines (`scripts/session-io.mjs` gains `readEvents`).
- e2e: not owed (no `src/` path).
- The killed mutants whose target file the tidy-up changed, each re-applied to the moved line by its description and restored by copy:
  - X9: killed by "loadInbox > lists a session in needs you from the hook log, and a link found only on main".
  - X10: killed by the same test.
  - NOBEHIND: killed by "loadInbox > lists a rebase item for a branch behind main, …".
  - BROKEN: killed by "canMove > does not move a broken blocked_by record, … (F2)".
  - M2: killed by 3 tests, including "canMove > does not move a draft that already has intent_accepted recorded (M2: the draft guard)".
  - `git status --short` was clean afterwards.
- `scripts/size-baseline.json`: unchanged. No touched file is baselined.

**The reviewer's read of the KonMari commits** (a fresh `heraklios-reviewer`, `git diff db37f28..HEAD` only):
- **Reach:** yes. `scripts/session-io.mjs` only gains `readEvents`, the shared home for the copied event-log read.
- **Behaviour unchanged:** yes.
  - `makeItem` keeps the keys, their order, the ids and the answer text.
  - `READY` covers both `ready for /deliver` and `ready for /ship`.
  - `readEvents` is the same expression as both copies.
- **Tests:** no test assertion or case changed, and no dependency or `eslint-disable` was added.
- **Principles 5 to 12:** yes. Principle 6 is improved.
- **The record:** in its own commit, with `outcome: kept` alone on its line.
- **Note:** `ready for /ship` and `readEvents` have no direct test. That is acceptable for a tidy-up.

---


# Round 2 (history) — §115 review, round 2: the drain coordinator and one inbox

verdict: rework
tier: reviewed
reviewed-commit: a949001
round: 2
sampled: no
run: auto
live-check: owed
diff-read: not-needed

- **Verdict: `rework`.** All eight round-1 findings are resolved, and the reviewer proposed `escalate`. The coordinator's second reading then objected to hunk R2. An objection on the Reviewed tier is a finding (`/auto` step 5), and its fix is mechanical, because the spec settles it (B2, AC1). So the verdict is `rework`, and round 3 is the run's last.
- **Tier: Reviewed.** The paths are `.claude/skills/`, `CLAUDE.md`, `intents/README.md` and `sdlc.md`.
- **Branch state:** 25 commits behind `main`. This doesn't matter for the review. None of the 14 files changed on `main` since the merge base is touched by this branch, and `git merge-tree --write-tree main HEAD` is clean.
- **e2e:** not owed. There is no path under `src/`, `e2e/`, `index.html`, `map-editor.html`, `vite.config.ts` or `.claude/settings.json`.

### The change

`/drain` is a coordinator skill. It runs `/auto`'s steps for every accepted, unmerged intent that can move, with at most five runs open and one heavy step at a time. It ends with one ranked inbox of what waits on the owner (B1 to B12).

- **Pure libraries, with tests:**
  - `scripts/stops-lib.mjs`: the stop lists, `stopKind`, `parseAutoColumn` and, new in round 2, `isBrokenRecord`.
  - `scripts/drain-lib.mjs`: `drainScope`, `canMove`, `nextLaunches`, `blockerIds`. New in round 2: `gateClearsStop` (F5), `canMove`'s `dryRun` and `mainTip` options (F3), and the broken-record hold (F2).
  - `scripts/inbox-lib.mjs`: `inboxItems`, `formatInbox`, `waitingSection`. New in round 2: `behindRows` (F1), the draft `accept <id>` and `needs you` items (F7), broken-record items (F2), and dropping stops whose gate is recorded (F5).
- **Glue:**
  - `scripts/inbox-io.mjs` (`loadInbox`) now computes the behind counts itself, reads the hook event log for `needs you`, and takes the last URL in `## Live check` (F6).
  - `scripts/inbox.mjs` now resolves the main checkout, as `sessions.mjs` does, and `sessions.mjs` calls `loadInbox(root)`.
  - `queueData` gains a `live_checked` boolean.
  - The orchestrator's state gains `inbox`, and the page a panel.
- **Docs:** the authorisation sentence in four places, now "(narrowed to the ids the message names, if any)" (F4), and the README's "Drain and the inbox".

### Resolutions

| # | Resolved? | Evidence |
| --- | --- | --- |
| F1 | yes | `loadInbox` computes `behind` through `behindRows` (tested), and the `closed` filter is gone. On the real repo, `inbox.mjs` and the "Waiting on you" section of `sessions.mjs` are byte-identical, both with `rebase 110`, `rebase 114` and `rebase 115`. NOBEHIND is killed. |
| F2 | yes, as decided | `canMove` returns false for `isBrokenRecord`. The inbox lists the stop at rank 2 with "fix `blocked_by` in §<id>'s metadata.yml, then `/drain`". The skill and README say the same. BROKEN and X1 are killed. |
| F3 | yes, as decided | A ready intent moves when it has had no dry run this drain, or when `main`'s tip differs from the one at its dry run. The end condition excludes a ready intent already dry-run at the current tip. F3a, F3b and F3c are killed. |
| F4 | yes | The four sentences are byte-identical (same md5) and match `plan.md` line 103 as amended. |
| F5 | yes, as decided | `gateClearsStop` is used by `canMove` and `inboxItems`, and `queueData` carries `live_checked`. F5a to F5e, X2 and X8 are killed. F5f is equivalent. |
| F6 | yes, as decided | `reviewPageLink` takes the last http(s) URL inside `## Live check`. It is tested on §108's form, on the `page:` form, and with a link outside the section. X6 and X7 are killed. |
| F7 | yes in the library, with a glue gap (N2) | Drafts give `accept <id>` (rank 7), and `needs you` sessions give "answer the session for §<id>" (rank 2). X3, X4 and X5 are killed. |
| F8 | yes | M2 and M11 are killed (re-run by the reviewer and the coordinator). |

### Read before approving

The round-2 hunks on Reviewed paths:

- **R1. The authorisation sentence**, identical at `intents/README.md:137`, `CLAUDE.md:96`, `sdlc.md:139` and `.claude/skills/drain/SKILL.md:27`:
  > The owner's `/drain` (or `/drain <id> …`) message is the same request for each intent whose `intent_accepted` is recorded and which is not merged at that message (narrowed to the ids the message names, if any): `auto_authorized` and `plan_approved`, that run only, recorded as `# owner: "<the message>"`. An intent accepted later needs a new `/drain`.

  *Second reading: agrees.* It matches plan line 103 with F4's wording, and B3 and I1. The text around it grants nothing more.
- **R2. `.claude/skills/drain/SKILL.md:62-66`**, step 2: `canMove` with `options.dryRun` and `options.mainTip`.

  *Second reading: agrees on authority, but objects on completeness* (finding G1). Step 2 passes only those two options. `heldBy` defaults to `[]`, so a coordinator that follows the text literally would not exclude a worktree held by a session it did not start (B2's fourth condition, AC1). Nit: `{ id: main's tip … }` reads as a literal key `id`; `{ [id]: … }` is clearer.
- **R3. `.claude/skills/drain/SKILL.md:84-95`**, the stops the drain resumes by itself, and those that wait in the inbox.

  *Second reading: agrees.* It matches B5 as amended by F2, F3 and F5. Nothing in it lets the drain record a gate or deliver: a ready intent only gets its dry run.
- **R4. `.claude/skills/drain/SKILL.md:109-110`**, the end condition.

  *Second reading: agrees.* It matches B11's three end conditions, and the parenthesis about a dry-run ready intent is what lets the loop end.

Round 1's hunks are unchanged, and round 1's second reading agreed with them: `SKILL.md:29-40`, `SKILL.md:96-100` and `SKILL.md:55-56`.

### Passes

| # | Pass | Result |
| --- | --- | --- |
| 1 | Intent and plan match | pass: F1 to F7 as the amended spec and plan say |
| 2 | Type check | the build passes in verify. `check:intent` fails only on the owed live check |
| 3 | Rulebook fidelity | not applicable (tooling) |
| 4 | Tests prove the behaviour | 22 of 25 mutants killed. F5f is equivalent; X9 and X10 survive in glue (N2) |
| 5 | Boundary and conventions | pass: the decisions are pure and tested, and the I/O is in `inbox-io` and the CLIs |
| 6 | Numbers in prose | pass. The round-2 Progress entry names no commit hashes (they are eef7543, ba5fae3 and 5972661) |
| 7 | Documentation | findings: G1 (the second reading), N1 |
| 8 | Guardrails | pass: lint 0 errors and 17 warnings, cap unchanged |
| 9 | Footguns | pass |
| 10 | Architecture | pass |

### Type check

```
type-check: FAIL (intent 115, feature)
  error: A live check is owed and not recorded. Do the steps in intents/115-drain-coordinator/review.md → ## Live check, then set live_checked: <date> in intents/115-drain-coordinator/metadata.yml.
  note:  26 file(s), 1188 line(s) changed outside intents/.
```

The live check is the only error. Clearing it is the owner's gate, not a rework item.

### Findings

- **G1, LOW, from the second reading. `.claude/skills/drain/SKILL.md:62-66` doesn't pass `heldBy`.** A coordinator that follows step 2 literally would not exclude a worktree held by a session it did not start (B2's fourth condition, AC1). `/auto`'s own step 0 still refuses such a worktree, which is why this is LOW.
  - **Needs rework:** add "`options.heldBy` (the ids whose worktree a session you did not start holds, from `npm run sessions -- --json`)" beside the other two, and write the `dryRun` shape as `{ [id]: main's tip at that intent's dry run }`. The spec settles both.
- **N1, LOW. README "Drain and the inbox" reads as if `needs you` items come near the end.** In fact they rank 2, with the answers that unblock a run, and drafts share rank 7 with uncovered intents (`inbox-lib.mjs:10-20, 54`).
  - **Needs rework:** move "sessions in `needs you`" next to "answers that unblock a run", and drafts next to uncovered intents.
- **N2, LOW. Two `inbox-io` glue paths are untested.** X9 (`sessionRows(root)` → `[]`) and X10 (the review.md fallback to `main` removed) survive. The spec asks only for the library test (AC4).
  - **Needs rework**, taken up because round 3 is open anyway: extend the existing `loadInbox` sandbox test with a hook-log line for a worktree in `needs you`, and with a review.md found only on `main`.
- **N3, LOW, no action.** An intent with `status: draft` but `intent_accepted` recorded is in no list. That state shouldn't arise, because acceptance sets `status: accepted`. It is noted only so the gap is known.

**Mutants a rework should kill:** X9 (`inbox-io.mjs`, `sessions: sessionRows(root)` → `sessions: []`) and X10 (`inbox-io.mjs`, the `?? io.tryGit('show', \`main:${path}\`)` fallback removed).

### Mutants

Each was backed up by copy, applied with a literal single-match replacement, run on the full suite, and restored by copy. `git status --short` was empty afterwards.

| Mutant | Target | Killed by |
| --- | --- | --- |
| M2 | `drain-lib.mjs`, the draft guard dropped | drain-lib "does not move a draft that already has intent_accepted recorded (M2: the draft guard)", and two inbox-lib tests |
| M11 | `stops-lib.mjs`, `rest.join(' · ')` → `rest[0]` | stops-lib "parseAutoColumn > reads the queue column" |
| BROKEN | `drain-lib.mjs`, the `isBrokenRecord` line removed | drain-lib "does not move a broken blocked_by record, … (F2)" |
| NOBEHIND | `inbox-io.mjs`, `behind` → `behind: []` | inbox-io "loadInbox > lists a rebase item for a branch behind main, and the live-check link from the branch" |
| F3a, F3b, F3c | `canMove`'s ready branch: always, once ever, never | drain-lib "moves a ready intent for the dry run once per drain, and again after main moves (F3)" |
| F5a to F5e | `gateClearsStop`, each half and its inputs | drain-lib and inbox-lib F5 tests (F5d: 9 tests, F5e: 5) |
| F5f | `split('·')[1] === 'S'` → `includes('S')` | survived: equivalent, since only `spec_accepted` gives the letter `S` |
| X1 to X8 | the round-2 mappings, `behindRows`, `reviewPageLink`, `queueData` | each killed (the reviewer's table) |
| **X9** | `inbox-io.mjs`, `sessionRows(root)` → `[]` | **survived** (N2) |
| **X10** | `inbox-io.mjs`, the `main` fallback removed | **survived** (N2) |

### Not checked

- The page rendering, and a real `/drain` loop: these are the live check.
- `sessionRows` on a live `needs you` session: no session on this machine was in that state (N2).
- `npm run e2e`: not owed.

### Live check

**Owed** by spec AC8. Run it in a disposable clone. Never launch a Claude session, press an orchestrator button or push.

**Setup [agent]:**
- Clone the repo to a temp folder, set the push URL to `DISABLED`, then run `npm ci`.
- On the clone's `main`, commit probe intents, each with an `intent.md` and a `metadata.yml`:
  - **901**, a feature, `gates I·-·-`: `auto_stopped: spec drafted, waiting for spec_accepted`;
  - **902**, an adjustment: `auto_stopped: live check owed`, with a `review.md` whose `## Live check` holds "Evidence page (private): https://example.test/old" and, later, "- page: https://example.test/p902";
  - **903**: `auto_stopped: ready for /deliver`;
  - **904**: `blocked_by: 903`, no stop;
  - **905**: accepted, no `auto_authorized`;
  - **906**: `auto_stopped: blocked_by record broken`;
  - **907**: `status: draft`, no `intent_accepted`;
  - **908**, a feature: `auto_stopped: spec drafted, waiting for spec_accepted`, with `spec_accepted` recorded.
- 901 to 904, 906 and 908 have `auto_authorized: <date> by-agent    # owner: "/drain"`.
- Then check out `feat/115-drain-coordinator`.

**Steps:**
1. **[agent, owner judges]** `node scripts/inbox.mjs`. The clone's real intents are mixed in, so judge only the probes:
   - a. The order is 903 (rank 1, it blocks 904), 906 ("fix `blocked_by` … then `/drain`"), 901 (`spec accepted 901`), 902 (`page: https://example.test/p902`, the last link, not `/old`), then 905 (`say /drain or /auto 905`) and 907 (`accept 907`).
   - b. 904 and 908 are not listed.
   - c. `rebase 115` appears, since the branch is behind the clone's `main` by the probe commits.
   - d. `--json` holds the same items.
2. **[agent, owner judges]** `node scripts/sessions.mjs` shows the same list, byte for byte, under "Waiting on you".
3. **[agent, owner judges]** `node tools/orchestrator/orchestrator.mjs --port 5391`:
   - the "Waiting on you" panel shows the same items in the same order, with 902's link;
   - take a screenshot, click nothing, and stop the server you started.
4. **[agent]** `node -e` with `drain-lib.mjs` over `node scripts/queue.mjs --json`:
   - `drainScope` gives 901 to 906 and 908, not 907;
   - `canMove` is true for 903 (no `dryRun` given), 905 and 908, and false for 901, 902, 904 and 906;
   - `canMove(903, { dryRun: { 903: <tip> }, mainTip: <tip> })` is false, where `<tip>` is `git rev-parse main`;
   - `check:intent` does not flag a probe's `auto_authorized`.
5. **[owner only: a real coordinator conversation, with the owner's own `/drain` words]** A real `/drain` in a coordinator session in the clone:
   - it records `auto_authorized … # owner: "/drain"`;
   - it stops 901 at the spec stop;
   - it runs 903's dry run once and does not repeat it in the next pass;
   - nothing is pushed or merged.

### Verified myself vs. taken on trust

**The reviewer (round 2) verified:**
- HEAD a949001, with `main...HEAD` and `d62fa22..HEAD` read.
- `npm run verify`: 140 files, 2192 passed and 2 skipped, lint 17.
- `check:intent`: fails on the owed live check only.
- `inbox.mjs` and `sessions.mjs` on the real repo give identical lists.
- The four sentences have the same md5, and `git merge-tree` against `main` is clean.
- All 25 mutants, each restored by copy.

**The second reading:** a fresh `heraklios-reviewer` read only the spec, the plan and hunks R1 to R4, and ran nothing. Its answers are under `## Read before approving`.

**Coordinator, re-run:**
- `npm run verify`: 140 files, 2192 passed and 2 skipped (2194), lint 0 errors and 17 warnings. This matches.
- `npm run check:intent`: fails on the owed live check only, with 26 files and 1188 lines. This matches.
- M2: killed by the same three tests (3 failed). This matches.
- M11: killed by "parseAutoColumn > reads the queue column". This matches.
- BROKEN: killed by "does not move a broken blocked_by record, … (F2)". This matches.
- NOBEHIND: killed by "loadInbox > lists a rebase item for a branch behind main, …". This matches.
- X9 and X10: both **survived** (2192 passed). This matches.
- Each was restored by copy, and `git status --short` was clean. The line numbers the reviewer quoted for `stops-lib.mjs` and `inbox-io.mjs` differ from the file's (86 and 61-65 here). The mutated text is the same.

**Taken on trust:** round 1's second-reading answers for the unchanged hunks.

---


# Round 1 (history) — §115 review: the drain coordinator and one inbox

verdict: rework
tier: reviewed
reviewed-commit: d62fa22
round: 1
sampled: no
run: auto
live-check: owed
diff-read: not-needed

- **Tier: Reviewed.** The diff touches `.claude/skills/drain/SKILL.md`, the gate rule in `intents/README.md` → "Who edits what", `CLAUDE.md` and `sdlc.md`.
- **Verdict: `rework`.** Three findings are mechanical (F1, F8 and part of F2). Six need the maintainer's decision: F2, F3, F4, F5, F6 and F7.
- **Authorisation:** it grants nothing beyond `/auto`, and the second reading agrees.
- **`sampled: no`:** it applies only once a round attests or escalates.

### The change

`/drain` is a coordinator skill. It runs `/auto`'s steps for every accepted, unmerged intent that can move, with at most five runs open and one heavy step at a time, and ends with one ranked inbox of what waits on the maintainer.

- **The logic, in pure libraries with tests:**
  - `scripts/stops-lib.mjs`: the stop lists, moved out of `orchestrator-lib.mjs`, plus `stopKind` and `parseAutoColumn`;
  - `scripts/drain-lib.mjs`: `drainScope`, `canMove`, `nextLaunches`, `blockerIds`;
  - `scripts/inbox-lib.mjs`: `inboxItems`, `formatInbox`, `waitingSection`.
- **The glue:**
  - `scripts/inbox-io.mjs`, `scripts/inbox.mjs` and `npm run inbox`;
  - `scripts/queue-io.mjs`, the git half of `queue.mjs`, moved out unchanged;
  - a "Waiting on you" section in `npm run sessions`;
  - an `inbox` field in the orchestrator's state, and the page panel now shows the inbox table.
- **Docs:**
  - the authorisation sentence in four places;
  - a README section, "Drain and the inbox".

### Read before approving

**1. The authorisation sentence**, identical at `intents/README.md:137`, `CLAUDE.md:96`, `sdlc.md:139` and `.claude/skills/drain/SKILL.md:27`:

> The owner's `/drain` (or `/drain <id> …`) message is the same request for each intent whose `intent_accepted` is recorded and which is not merged at that message (or each named one): `auto_authorized` and `plan_approved`, that run only, recorded as `# owner: "<the message>"`. An intent accepted later needs a new `/drain`.

- It grants `auto_authorized` and `plan_approved` only, for that run. It never grants `intent_accepted`, `spec_accepted`, `live_checked` or a delivery.
- `drainScope` narrows by the named ids after acceptance and merge are checked, as B3 says.
- The wording "(or each named one)" is F4.

*Second reading: agrees.* The four copies are byte-identical (same md5), and the text is the plan's subtask 6 word for word. It notes the same wording as F4, a decision and not a blocker.

**2. What stays the maintainer's**, `SKILL.md:29-40`:

> These stay the owner's, never recorded or done without the owner's words naming them:
> - `intent_accepted`, `spec_accepted` and `live_checked`;
> - every `/deliver`, merge, push, branch deletion, worktree removal and rebase of an intent branch (`npm run deliver` is never run, except `npm run deliver -- <id> --dry-run` at `/auto` step 8).

*Second reading: agrees.* It covers all of B4, and the dry run is the one exception B5 allows.

**3. The one-message answer rule**, `SKILL.md:88-92`:

> **One message may answer several stops**, if it names each gate or delivery as today: "spec accepted 114, live check approved 108, /deliver 109". Record each gate named, under its own rule (`by-agent`, the words quoted), run each `/deliver` as the `/deliver` skill runs it, one at a time, then start the next pass. Words that name no id authorise nothing.

*Second reading: agrees* (B6).

**4. The stops the drain resumes by itself**, `SKILL.md:82-87`, and `canMove` (`scripts/drain-lib.mjs:46`):

> A stop that needs no answer is resumed by the drain itself: no run yet or a closed session, `blocked by <n>` once every blocker is merged, `ready for /deliver` (it re-runs the dry run). Every other stop stays in the inbox until the owner answers …

*Second reading:* the text agrees with B5. It **objects to the code**: `canMove` moves `blocked_by record broken` whenever the open-blocker list is empty, and a broken record gives an empty list. The drain then re-runs it on every pass, and B11's end condition is never met. The skill text does not list it as self-resumed. This is F2.

**5. The comment on `plan_approved`**, `SKILL.md:55-56`: "The same comment goes on the `plan_approved` that `/auto` step 3 writes."

*Second reading: agrees.* The spec is silent on it. The form matches the authorisation sentence, and no script parses gate comments.

### The implementer's divergences

None needs a decision.
- `queue-io.mjs` instead of exporting `collectEntries`: importing `queue.mjs` would run it, and the move preserves behaviour.
- `sessions --json` keeps its array shape: B9 is met through `inbox.mjs --json`.
- The AC2 test is in `intent-check-lib.test.mjs`, and M8 shows that it bites.
- An unknown stop counts as red: the safe reading, with a comment at `stops-lib.mjs:49-53`.
- The page panel is a read-only inbox table: the spec's assumption. Two things the old filter showed are lost (F7).

### Passes

| # | Pass | Result |
| --- | --- | --- |
| 1 | Intent and plan match | findings: F1, F2 and F3 depart from B5, B9, B10 and B11 |
| 2 | Type check | pass |
| 3 | Rulebook fidelity | not applicable (tooling) |
| 4 | Tests prove the behaviour | 9 of 11 mutants killed; M2 and M11 survive (F8). F1 to F3 have no test |
| 5 | Boundary and conventions | pass: the decisions are pure and tested, and the CLIs and page are thin |
| 6 | Numbers in prose | pass: 140 files, 2179 passed, 2 skipped, lint 17, as in Progress |
| 7 | Documentation | findings: F1 and F6 make the docs promise more than the code does |
| 8 | Guardrails | pass: lint 17, cap unchanged |
| 9 | Footguns | pass |
| 10 | Architecture | pass |

### Type check

```
> heraklios@0.1.0 check:intent
> node scripts/check-intent.mjs

type-check: PASS (intent 115, feature)
  note:  23 file(s), 924 line(s) changed outside intents/.
```

### Findings

- **F1, MEDIUM. `npm run inbox`, and so the drain's last output and the page, never lists `rebase <id>` items.**
  - `scripts/inbox.mjs:14` calls `loadInbox(root)` with no `behind`.
  - Only `sessions.mjs:73` passes rows, and it drops worktrees whose session is `closed`.
  - On the real repo, `npm run inbox` printed 7 items and `npm run sessions` the same 7 plus 5 `rebase` items.
  - This breaks B10 and B9 ("None of the three keeps its own copy").
  - **Needs rework:** compute `behind` inside `inbox-io.loadInbox` (`git rev-list --count <branch>..main` for each open intent with a branch), drop the `closed` filter, and test a pure helper.
- **F2, MEDIUM. A `blocked_by record broken` stop always moves and never shows in the inbox** (`stops-lib.mjs:22`, `drain-lib.mjs:46`, `inbox-lib.mjs:64`). A probe gave `canMove` true and an empty inbox. The drain re-runs it on every pass, and B11's end is never reached.
  - **Needs decision:** B5 says only "`blocked by <n>` once every blocker is merged" resumes, but it also defers to what a bare Auto click may resume, which includes the broken record.
  - The reviewer and the second reading both suggest holding it in the inbox until the maintainer says the record is fixed ("fix `blocked_by` in §<id>'s metadata.yml, then `/drain`"), with a test.
- **F3, MEDIUM. `ready for /deliver` is always movable, so B11's end condition never holds while an intent is ready** (`drain-lib.mjs:46`, `SKILL.md:82-84, 101`). The intent is listed as both movable and waiting.
  - **Needs decision:** the spec contradicts itself (AC1 and B5 against B11). Suggested: re-run the dry run once per drain, or once after `main` moves, and otherwise count it as waiting. That amends AC1 and B5.
- **F4, LOW. "(or each named one)" can read as an alternative, not a narrowing,** in the four copies of the sentence. The sentence is plan text above the Progress marker.
  - **Needs decision:** suggested wording "(narrowed to the ids the message names, if any)", the same in all four places.
- **F5, LOW. A gate recorded with the orchestrator's button does not clear its stop for the drain.**
  - With `spec drafted` and `spec_accepted` recorded, `canMove` is false, and the inbox still says "spec accepted <id>".
  - `live check owed` with `live_checked` recorded is the same, and the queue's gates column has no letter for `live_checked`.
  - **Needs decision:** should a recorded gate make these stops movable, and drop them from the inbox?
- **F6, LOW. The live-check page link is found in one line form only** (`inbox-io.mjs:11`, `page: https://…`, the first match). It misses §108's "Evidence page (private): https://…", the fallback local page, and later rounds.
  - **Needs decision:** suggested, the last http(s) URL inside `## Live check`, with a test on §108's form.
- **F7, LOW. The page's "Waiting on you" panel lost drafts waiting for `intent_accepted`, and sessions in `needs you`** (`app.js:151-154`). Both are still in the table below.
  - **Needs decision:** should the inbox add "accept <id>" and "needs you" items?
- **F8, LOW. Two surviving mutants:**
  - M2 (`drain-lib.mjs:14`, the draft guard dropped);
  - M11 (`stops-lib.mjs:86`, `rest.join(' · ')` → `rest[0]`).
  - **Needs rework:** add a draft with gates `I·-·-` as out of scope, and `parseAutoColumn('auto · r1 · a · b')` with `stopped: 'a · b'`.

**Mutants a rework should kill:**
- M2 and M11;
- "record broken moves" at `drain-lib.mjs:46`, if F2 is decided as suggested;
- `loadInbox` without behind, at `inbox-io.mjs`.

### Not checked

- `npm run e2e`: not run. No `src/scenes/**`, `src/ui/**`, `src/main.ts` or `e2e/**` path changed, so it is not owed.
- The page rendering and a real `/drain` loop: the live check.
- `queue-io.mjs` against branch conflicts beyond the existing queue tests.

### Live check

**Owed** by spec AC8. Run it in a disposable clone: never launch a Claude session, press an orchestrator button or push.

**Setup [agent]:**
- Clone the repo to a temp folder, set the push URL to `DISABLED`, and check out `feat/115-drain-coordinator`.
- On the clone's `main`, commit five probe intents, each with an `intent.md`:
  - 901, a feature: `auto_stopped: spec drafted, waiting for spec_accepted`;
  - 902, an adjustment: `live check owed`, with a `review.md` holding `- page: https://example.test/p902`;
  - 903: `ready for /deliver`;
  - 904: `blocked_by: 903`, no stop;
  - 905: accepted, no `auto_authorized`.
  - 901 to 904 have `auto_authorized … # owner: "/drain"`.
- Then the branch, and `npm ci`.

**Steps:**
1. **[agent, owner judges]** `node scripts/inbox.mjs`:
   - the order is 903 (it blocks 904), then 901 (`spec accepted 901`), then 902 (with its page link), then 905;
   - 904 is not listed;
   - `--json` holds the same items.
2. **[agent, owner judges]** `node scripts/sessions.mjs` shows the same list under "Waiting on you".
3. **[agent, owner judges]** `node tools/orchestrator/orchestrator.mjs --port 5391`:
   - the "Waiting on you" panel shows the same items in the same order, with 902's link;
   - take a screenshot, click nothing, and stop the server.
4. **[agent]** `node -e` with `drain-lib.mjs` over `node scripts/queue.mjs --json`:
   - `drainScope` gives 901 to 905;
   - `canMove` is true only for 903 and 905;
   - `check:intent` does not flag a probe's `auto_authorized`.
5. **[owner only]** A real `/drain` in a coordinator session in the clone. It records `auto_authorized … # owner: "/drain"`, stops 901 at the spec stop, and nothing is pushed or merged.

### Verified myself vs. taken on trust

**Reviewer:**
- HEAD d62fa22, and `main...HEAD` read.
- `npm run verify`: 140 files, 2179 passed, 2 skipped, lint 17.
- `check:intent`: PASS.
- `inbox`, `sessions` and `queue` were run read-only on the real repo (F1's 7 against 12 items).
- A probe outside the repo gave F2, F3 and F5.
- Mutants M1 and M3 to M10 killed, M2 and M11 survived, each restored by copy.
- The four sentences are identical, and no script parses gate comments.

**Second reading** (a fresh reviewer, given only the spec, the plan and the five hunks): its answers are under each hunk above.

**Coordinator, re-run:**
- `npm run verify`: 140 files, 2179 passed, 2 skipped. Lint 0 errors, 17 warnings.
- `npm run check:intent`: PASS, 23 files and 924 lines.
- M2 (`drain-lib.mjs:14`, `entry.status !== 'draft' &&` dropped) on the full suite: **survived** (2179 passed).
- M11 (`stops-lib.mjs:86`, `rest.join(' · ')` → `rest[0]`) on the full suite: **survived** (2179 passed).
- Both match the reviewer. Each was restored by copy, and `git status --short` was clean.

**Taken on trust:** the implementer's 13 killed mutants, and the reviewer's other nine.
