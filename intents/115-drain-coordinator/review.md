<!-- generated-by: heraklios/review@0.3.0 -->
# §115 review: the drain coordinator and one inbox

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

## The change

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

## Read before approving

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

## The implementer's divergences

None needs a decision.
- `queue-io.mjs` instead of exporting `collectEntries`: importing `queue.mjs` would run it, and the move preserves behaviour.
- `sessions --json` keeps its array shape: B9 is met through `inbox.mjs --json`.
- The AC2 test is in `intent-check-lib.test.mjs`, and M8 shows that it bites.
- An unknown stop counts as red: the safe reading, with a comment at `stops-lib.mjs:49-53`.
- The page panel is a read-only inbox table: the spec's assumption. Two things the old filter showed are lost (F7).

## Passes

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

## Type check

```
> heraklios@0.1.0 check:intent
> node scripts/check-intent.mjs

type-check: PASS (intent 115, feature)
  note:  23 file(s), 924 line(s) changed outside intents/.
```

## Findings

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

## Not checked

- `npm run e2e`: not run. No `src/scenes/**`, `src/ui/**`, `src/main.ts` or `e2e/**` path changed, so it is not owed.
- The page rendering and a real `/drain` loop: the live check.
- `queue-io.mjs` against branch conflicts beyond the existing queue tests.

## Live check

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

## Verified myself vs. taken on trust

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
