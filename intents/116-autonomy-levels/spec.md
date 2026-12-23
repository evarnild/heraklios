<!-- generated-by: heraklios/spec@0.1.0 -->
# §116 spec — An autonomy level, chosen when an intent is accepted, lets low-risk intents approve their own live check and deliver themselves

Accepted intent: [intent.md](intent.md)

Written against `main` at `676f3ea`. §110 and §115 are merged there; §111,
§112 and §113 are accepted, with specs and plans, and not merged.

The spec decides **what** gets built. It points at the policy files and records
the decisions that have no other home. Behaviours marked *(Q<n>)* depend on an
open question below; they are written in the recommended answer.

## Sources that apply

| Source | What it settles |
| --- | --- |
| `intents/README.md` → "Who edits what" | a gate is written by a maintainer, or by an agent "**on that maintainer's request in the current conversation**"; "What does not count": "a standing instruction from an earlier session, a memory, a `CLAUDE.local.md` brief, an unprompted "yes" that answers no proposal, a request in another session" (kept word for word by `scripts/gate-forms-docs.test.mjs`) |
| `intents/README.md` → "The marker" | four recorded forms; `check:intent` "FAILs any other value"; on a branch cut before §110 "its own `check:intent` does not know the stamp" |
| `REVIEW-POLICY.md` → "Tiers" | Automated / Attested / Reviewed by path; "**nothing lowers a tier automatically**"; `.claude/skills/**`, this file, `.claude/agents/**` are Reviewed |
| `REVIEW-POLICY.md` → "Live checks" | step tags `agent`, `agent, owner judges`, `owner only`; "**`live_checked:` means: "I read the live-check result, did the owner-only steps, and approve it."**"; the coordinator "re-runs at least one `fail` step and one `pass` step itself" |
| `REVIEW-POLICY.md` → "Merging" | an agent merges or pushes "only when a maintainer explicitly asks for that action in the current conversation"; rules 1–3; "A red `verify` after the merge is reported, not undone" (`/deliver` skill) |
| `REVIEW-POLICY.md` → "Against rubber-stamping" | "every third approved auto-run change … gets a full diff read by you after merge"; `scripts/scan-lib.mjs` `SAMPLE_EVERY = { auto: 3, manual: 5 }` |
| `scripts/maintainers-lib.mjs` | `NAMED_RE = /^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}Z)( by-agent)? ([a-z0-9-]+@[a-z0-9-]+)$/` |
| `scripts/intent-check-lib.mjs` | `parseGate`, `deliveredProblem` ("must be empty or YYYY-MM-DDTHH:MMZ <handle>@<computer>"), `liveCheckResult`, `checkLiveCheck` |
| `scripts/stops-lib.mjs` | the stop lists `NEEDS_ANSWER`, `RED`, `DIFF_READ`, `BY_HAND`, `BLOCKER_STOPS`, `SPEC_GATE`, `LIVE_CHECK`, `READY` and `stopKind` |
| `scripts/deliver-lib.mjs` | `STEPS`: live-check, preconditions, merge, verify, bookkeeping, **push**, remove |
| `.claude/skills/drain/SKILL.md` | "every `/deliver`, merge, push … (`npm run deliver` is never run, except `npm run deliver -- <id> --dry-run` at `/auto` step 8)" |
| §111 spec B6 | the claim push refuses unless "every commit in `origin/main..main` touches" only `intents/` |
| §112 spec B3, B17 | the coordinator pushes the intent's branch through `npm run push-branch`; delivery deletes the remote branch |
| §113 spec B3, B9, B11 | a diverged `main` whose unpushed commits include a merge commit stops delivery; `sampled:` is recomputed at delivery; a rejected push merges `origin/main` and retries |
| Live-check history (`intents/*/review.md`, current rounds, read at `676f3ea`) | every Attested live check since §104 that owed one (§106, §114, §117, §118, §120) had at least one `agent, owner judges` step |

## Behaviour

**The level**

- **B1 — Two levels** *(Q1)*. `metadata.yml` gains `autonomy:`. Empty or
  `supervised` behaves exactly as today. `deliver` lets the coordinator record
  `live_checked` (B6) and deliver without the push (B8) when the conditions hold.
  There is no `full`: `spec_accepted` stays a maintainer's in every case.
- **B2 — The recorded form.** A `deliver` value carries who set it, in §110's
  forms: `autonomy: deliver <stamp> <who>` (written by the person, or by the
  orchestrator's control, B15) or `autonomy: deliver <stamp> by-agent <who>`
  (an agent, on their words), with the words in a comment:
  `autonomy: deliver 2026-12-21T14:00Z by-agent eric@new-lenovo    # eric@new-lenovo: "accept 121, autonomy deliver"`.
  `supervised` is written bare or with a `# lowered …` comment (B5).
  `check:intent` FAILs any other value, and a `deliver` naming someone not in
  `maintainers.yml`.
- **B3 — Who sets it.** Raising to `deliver` is a maintainer's request under the
  gate rule ("Who edits what"): explicit words naming the level and the intent
  ("accept 121, autonomy deliver", "autonomy deliver 121"), or a "yes" to an
  agent's message that proposed it for that id. It may be given with
  `intent_accepted` or any time before the run's last review round. `/drain`,
  `/auto`, a memory, a brief or another agent never raise it. `/intent`'s
  report may propose a level; the proposal records nothing.
- **B4 — Which intents.** Any type with a review (feature, fix, refactor,
  adjustment, experiment) may be set to `deliver`. No path is excluded up front:
  B6 and B7 decide per change, so a Reviewed-tier change or a live check with a
  judged step simply never qualifies *(Q3)*.
- **B5 — Lowering.** A maintainer may write `supervised` at any time. The
  coordinator writes `autonomy: supervised    # lowered by auto: <reason>, was deliver <stamp> <who>`
  in the same commit as the stop, whenever a run of the intent stops with a stop
  of kind other than `blocker` or `spec-gate` (`stopKind`), and whenever B6 or
  B7 finds a condition false *(Q4)*. A lowered intent stays `supervised` for the
  rest of its life unless a maintainer raises it again under B3. An agent never
  raises it back. Lowering also empties a `by-auto` `live_checked:`, so a
  maintainer approves the live check in the normal way *(A3)*.

**When the coordinator acts on it**

- **B6 — The automatic live check.** Only in a `/auto <id>` or `/drain` run
  started by a maintainer's message in the current conversation *(Q2)*, after
  `/live-check` has written `## Live check`, the coordinator records
  `live_checked` itself when all of these hold, and otherwise stops with
  `live check owed` as today (lowering, B5):
  1. `autonomy:` is `deliver`, recorded before the round's `reviewed-commit`
     (its stamp is earlier than that commit's commit time);
  2. the live-check result is `pass` (`liveCheckResult`), and every step line
     (B10) is tagged `agent` and reads `pass`: no `agent, owner judges`, no
     `owner only`, no `not done`;
  3. the coordinator's re-run (`/live-check` step 2) covered at least two steps
     and matched (a mismatch is already a stop);
  4. the review's verdict is `attest` and B7's tier condition holds.
- **B7 — The tier condition.** The current review's header says `tier:
  automated` or `tier: attested`; `review_tier:` in `metadata.yml` is not
  `reviewed`; and `tierOfPaths` (a new pure function holding the "Tiers" table's
  Reviewed paths as data) finds no Reviewed path in `git diff main...<branch>`.
  All three must agree; any disagreement is a false condition (B5). The table
  in `REVIEW-POLICY.md` stays the source: a test checks the data against it
  (AC5).
- **B8 — The automatic delivery.** In the same kind of run, at `/auto` step 8,
  when the dry run shows nothing in the way, the coordinator runs
  `npm run deliver -- <id> --auto` instead of stopping at `ready for /deliver`,
  when all of these hold: `autonomy: deliver`; verdict `attest`; B7;
  `check:intent` reports PASS (not ROUTE); no open finding says "Needs
  decision:" or is CRITICAL; `auto_round` ≤ 3 and the run is not stopped; the
  live check is `not-needed` or was recorded by B6 or by a maintainer. It stops
  at `start` while another id's merge on `main` is unbooked, naming that id *(A5)*.
  `--auto` runs `live-check` (n/a), preconditions, merge, verify and
  bookkeeping as today, and **skips push and remove**. Its bookkeeping writes
  `delivered: <stamp> by-auto <who>` (B9) and recomputes `sampled:` (B12).
  The run then ends with `auto_stopped: delivered, push pending` (a new
  `READY`-like kind, `delivered`, that never moves and never lowers).
- **B9 — The third recorder.** A gate or `delivered:` written under the level
  reads `<stamp> by-auto <who>`, where `<who>` is the person who set the level
  (B2's stamp), followed by a comment with the evidence and the run:
  `live_checked: 2026-12-21T15:02Z by-auto eric@new-lenovo    # autonomy: deliver (2026-12-21T14:00Z eric@new-lenovo); r2 live check 5/5 agent pass, re-check matched (steps 1, 4); run: eric@new-lenovo "/drain"`.
  `by-auto` is valid only on `live_checked:` and `delivered:`. `check:intent`
  FAILs it on `intent_accepted`, `spec_accepted`, `plan_approved` and
  `auto_authorized`, and FAILs a `by-auto` `live_checked` when `autonomy:` is
  not `deliver` by the same `<who>`, or when B6's conditions 2 and 4 do not hold
  in the committed `review.md` (the evidence is checked, not only claimed).
- **B10 — Step lines are machine-readable.** `/live-check` step 5 writes one
  line per step in exactly this form, under the `result:` line:
  `- step <n> [<tag>]: <pass|fail|not done>` followed by optional text after
  ` — `. A `## Live check` with a step line not in this form, or with fewer step
  lines than steps, never qualifies for B6 (it falls to the maintainer).

**After an automatic delivery**

- **B11 — Delivered, not pushed.** Auto-delivered merges stay on local `main`.
  The worktree and branch (local and, under §112, remote) stay until the push, so
  B14 can send the work back. `npm run inbox`, `npm run sessions` ("Waiting on
  you") and the orchestrator list one item: `push main: §a, §b auto-delivered`,
  `say: push main` (rank after `ready`).
- **B12 — Sampling, counted on its own.** A change whose `delivered:` is
  `by-auto` counts in a third run kind, `auto-delivered`, sampled every second
  (`SAMPLE_EVERY['auto-delivered'] = 2`), and no longer in `auto`. Its
  `sampled:` line is set at delivery (as §113 B9 does), over the reviews on
  `main` at that moment.
- **B13 — Owed reads are listed and block the push.** Every review on `main`
  with `sampled: yes` and no `sample-result:` is an inbox item, `read §<id>'s
  diff`, `say: sampled read §<id> clean` (or `found — <what>`), whatever its run
  kind. The push (B14) refuses while an auto-delivered change in the batch has
  an owed read, naming it.
- **B14 — The push batch, and the undo.** A maintainer's "push main" is the
  request for `npm run deliver -- --push` (no id): it fetches, brings `main` up to
  date as §113 B1–B3 do (B3's merge-commit refusal does not apply to the
  auto-delivered merges in `origin/main..main`, which it lists), refuses while
  B13 holds, pushes `main` with §113 B11's loop, then removes each pushed
  intent's worktree and branches (§112 B17). Before the push, a maintainer's
  "undo §<id>" is the request for `npm run deliver -- <id> --undo`:
  `git revert -m 1 <merge>` and, in the same commit, `merged:`, `delivered:` and
  any `live_checked:` *(A3)* emptied, `status: in-review`, `autonomy: supervised    # undone: <who>: "<words>"`.
  Its subject is `Revert §<id>: …`, so `sdlc:scan` counts it as a revert. It
  refuses once the merge is on `origin/main` (then the forward fix is a new
  intent), and stops on a revert conflict with the commands, never resetting. A
  `review.md` with a recorded `sample-result:` does not stop it: that file stays on
  `main` with its result *(A1)*. A `/deliver <id>` of an auto merge that a red
  `verify` left unbooked runs `verify` and the bookkeeping while a batch waits, and
  does not push: it goes out, and is cleaned up, with "push main" *(A2)*. An undone
  merge and its revert block nothing: a `/deliver <id>` of another intent brings
  `main` up to date and goes on when the only unpushed merges of other ids are undone
  ones, and "push main" verifies and sends them when nothing else waits *(A4)*.
- **B15 — Several ready at once.** The drain auto-delivers one intent at a time
  (a delivery is a heavy step), blockers first, then by id (`nextLaunches`'
  order). Each later one is re-checked from B8 against the new `main`: a branch
  behind it is merged as reviewed (§113 B4) and verify runs on the result. A red
  verify stops that delivery as today (reported, not undone; the inbox offers
  `undo §<id>`), lowers the intent (B5), and ends the drain's automatic
  deliveries for this drain; a conflict stops it with §113 B5's commands.
- **B16 — Other pushes of `main` honour the batch.** §111's claim push already
  refuses while `origin/main..main` holds a non-`intents/` commit. Its message
  names the batch: "auto-delivered changes wait to be pushed: say `push main`
  first, or `--no-claim`". No other writer pushes `main`.
- **B17 — The orchestrator** *(Q5)*. Its row shows the level (`autonomy:
  deliver`). Beside the Accept button, a level choice (`supervised` |
  `deliver`) writes `autonomy:` with the person's stamp in the same commit, after
  a confirm that says what `deliver` lets the coordinator do. It has a "Lower to
  supervised" button on any intent at `deliver`. It never shows a push button:
  "push main" is said in a coordinator terminal.
- **B18 — Counting.** `npm run sdlc:scan` and `/grid` report, per tier: changes
  auto-delivered, their follow-up fixes (`follows_up:`) and reverts, beside
  `auto` and `manual`; `gateShares` gains a third column, `auto`, for `by-auto`
  `live_checked` values; `delivered:` by-auto values are counted the same way.

**Policy text**

- **B19 — The amendment closes its own loophole.** `intents/README.md` keeps
  "What does not count" word for word and adds, after it, one bullet
  **"The autonomy level (§116)"**: the level is the record of a maintainer's
  words in the conversation that gave them, set under the gate rule; acting on
  it needs a `/auto <id>` or `/drain` message in the current conversation;
  it covers only `live_checked` under B6 and the delivery without push under
  B8; it never covers `intent_accepted`, `spec_accepted`, `plan_approved`
  (which `/auto` and `/drain` already cover), an `agent, owner judges` or
  `owner only` step, an `escalate` verdict, `diff-read: needed`, a Reviewed-tier
  change, a push, a worktree removal outside B14, or a rebase. `REVIEW-POLICY.md`
  ("Live checks" → "Who records it", "Merging", "Against rubber-stamping"),
  `CLAUDE.md`, `sdlc.md`, the `/auto`, `/drain`, `/deliver`, `/live-check` and
  `/intent` skills and `intents/_templates/metadata.yml` say the same in their
  places, each pointing at that bullet rather than restating it.

## Interpretations

Each becomes a code comment (or a policy sentence) where it is implemented.

- **"Same rule as a gate"** (intent, Outcome) is read as: B3's request rule for
  *setting* the level, plus a current-conversation `/auto` or `/drain` for
  *acting* on it. Without the second half the level would be exactly the
  "standing instruction from an earlier session" the policy excludes; with it,
  the level only narrows what an explicit run request may finish.
- **"Every step is tagged `agent`"** is read strictly: one `agent, owner
  judges` step disqualifies, even when it passed. The tag means a person judges
  the evidence, and B6 has no person.
- **"No Reviewed-tier path in the diff"** is read as three agreeing sources (B7),
  because the review's `tier:` is written by the agent that the level trusts; the
  independent `tierOfPaths` makes a mis-tiered report fail safe. `tierOfPaths`
  never lowers a tier ("nothing lowers a tier automatically"): it can only make
  B7 false.
- **`by-auto <who>` names the level's setter**, not the person whose `/drain`
  started the run: the setter's words are the authority for the gate; the run's
  person is in the comment. When they differ, both are maintainers and both
  asked for their part.
- **A branch cut before §116** does not know `by-auto` (the same trap as §110's
  stamp). B6 and B8 then do not act: the run stops as today, with the note
  "branch predates §116: autonomy not applied", and does not lower the level.
- **`not out of rounds`** (intent) is read as: the run is not stopped. A change
  that needed three rounds may still auto-deliver; the sampling rate (B12) is
  the counterweight.
- **"Pushing to GitHub never becomes automatic"** also covers §112's branch
  pushes? No: §112 pushes intent branches inside runs by design, and those are
  unaffected. The exclusion is about `main`, which only B14 pushes, on words.

## Acceptance criteria

- **AC1 (B1, B2)** — `scripts/autonomy-lib.test.mjs`: `parseAutonomy` reads
  empty, `supervised`, `supervised    # lowered …`, both `deliver` stamp forms;
  rejects `full`, `deliver` with no stamp, a bare date, an unknown person.
  `scripts/intent-check-lib.test.mjs`: `check:intent` FAILs those values with a
  message naming the forms.
- **AC2 (B9)** — `scripts/maintainers-lib.test.mjs`: `parseNamedStamp` reads
  `<stamp> by-auto <who>` as `by: 'auto'`. `scripts/intent-check-lib.test.mjs`:
  `by-auto` passes on `live_checked` and `delivered` with a matching `deliver`
  level and a qualifying committed `review.md`; FAILs on each other gate field
  and `auto_authorized`; FAILs when the level is `supervised`, set by another
  person, set after `reviewed-commit`, or the review shows a judged step, a
  `fail`, `tier: reviewed` or verdict `escalate`.
- **AC3 (B6, B10)** — `scripts/autonomy-lib.test.mjs`: `liveCheckEligible`
  over fixture `## Live check` sections: all-agent pass → true; one `agent,
  owner judges` pass → false; `pass pending owner` → false; a step line in a
  free form, or one line missing → false; a history round below `# Round <n>
  (history)` is ignored.
- **AC4 (B8, B15)** — `scripts/autonomy-lib.test.mjs`: `deliverEligible`
  returns `{ ok, reason }` and is false for each single failing condition of B8,
  with that condition as the reason. `scripts/drain-lib.test.mjs`: two eligible
  intents launch one delivery at a time, blocker first.
- **AC5 (B7)** — `scripts/autonomy-lib.test.mjs`: `tierOfPaths` puts every path
  of the "Tiers" table's Reviewed row in Reviewed (save format, undo, rule
  tables, `map.ts`, `docs/research/**`, `REVIEW-POLICY.md`, `.claude/agents/**`,
  `.codex/agents/**`, `.claude/skills/**`, `.claude/settings.json`, a loosened
  lint cap); a test reads `REVIEW-POLICY.md` and fails if a backticked path in
  that row is missing from the data.
- **AC6 (B5)** — `scripts/stops-lib.test.mjs`: `lowersAutonomy(reason)` is
  true for every listed stop except `blocked by`, `blocked_by record broken`,
  `spec drafted` and `delivered`; true for an unknown reason.
- **AC7 (B8, B14)** — `scripts/deliver-lib.test.mjs`: `planSteps` with `auto`
  marks push and remove `n/a`; `markMerged` with `by-auto` writes
  `delivered: <stamp> by-auto <who>`; the push plan lists the auto-delivered ids
  from `Merge §<id>:` subjects in `origin/main..main` and refuses with an owed
  read; the undo plan writes the revert subject and B14's metadata, and refuses
  when the merge is an ancestor of `origin/main`. `scripts/deliver.test.mjs`
  (temporary repos, as today): an `--auto` delivery leaves the worktree and
  branch and does not touch `origin`; `--push` then pushes and removes them;
  `--undo` before the push reverts and leaves `main` green.
- **AC8 (B11, B13)** — `scripts/inbox-lib.test.mjs`: a `delivered, push
  pending` stop gives one `push main` item listing every such id; a `sampled:
  yes` review without `sample-result:` gives a `read §<id>'s diff` item; a
  recorded `sample-result:` drops it.
- **AC9 (B12, B18)** — `scripts/scan-lib.test.mjs`: `sampleDue` for
  `auto-delivered` fires on the 2nd, 4th …; a by-auto delivered review no
  longer counts in `auto`; `qualityByRun` has an `auto-delivered` row;
  `gateShares` counts `auto`.
- **AC10 (B16)** — `scripts/claim-lib.test.mjs` (§111's, once merged): the
  refusal over an auto-delivered merge names `push main`.
- **AC11 (B17)** — `tools/orchestrator/orchestrator-lib.test.mjs`: the level
  write produces B2's self-written form and commits with the Accept; "Lower"
  writes `supervised` with a comment; no push route exists.
- **AC12 (B19)** — `scripts/gate-forms-docs.test.mjs`: "What does not count"
  is still word for word; the new bullet exists once in `intents/README.md`; each
  file B19 names mentions `autonomy` and points at it; no file tells an agent to
  raise the level or to write `by-auto` on another field.
- **AC13 (B6, B8, B14 end to end)** — live check, `owner only` in part: in a
  disposable clone with push DISABLED, a probe intent at `deliver` whose live
  check is all-agent goes from `ready` to `delivered, push pending` in one
  `/drain`; a second, with one judged step, stops at `live check owed` and
  shows `autonomy: supervised    # lowered …`. The real `/drain` in a
  coordinator conversation is the owner's step (as §115's step 5 was).

## Non-functional

- **Engine/presentation split:** none touched; this is process tooling. The
  decisions are pure functions in `scripts/autonomy-lib.mjs` (new), with the
  git half in `scripts/deliver.mjs`. `src/` does not change.
- **Save format:** unchanged. `metadata.yml` gains `autonomy:`; no existing
  file is rewritten (empty means `supervised`).
- **Undo boundaries:** none in the game. The process's own "undo" is B14's
  revert, before the push only.
- **AI / harness:** none.
- **Tier of this change:** Reviewed (skills, `REVIEW-POLICY.md`). §116 itself
  can never auto-deliver, and its own review cannot use its level.
- **Size budget:** `deliver.mjs` and `deliver-lib.mjs` grow; the new modes go
  in `autonomy-lib.mjs` and a `deliver-push.mjs` if a file would pass 500
  lines.


### Amendment: the plan's gaps G1-G6 (2026-12-21, eric@new-lenovo: "take all recommendations for 116")

- **G1:** an undo (`deliver -- <id> --undo`) writes `auto_stopped: undone, rebase needed`. A maintainer's "rebase <id>" replays the branch onto `main`. Then a new review round and a normal delivery follow.
- **G2:** a real `deliver <id>` stops at `start` while auto-delivered merges wait to be pushed ("say `push main` first"). The dry run shows this only as a note.
- **G3:** `--push` empties `auto_stopped` for each id in the batch, in one record commit made before its push.
- **G4:** `--auto` does not fetch or check origin. It changes only local `main`, and `--push` does the one sync.
- **G5:** owed-read inbox items only for intents merged after §116's merge. `sdlc:scan` counts the older ones under "Sampled reads".
- **G6:** an orchestrator Auto click counts for B6/B8. For an intent at `deliver`, its confirm says the run may record the live check and merge into local `main`, never push.
- **A1** (2026-12-22T15:57Z, eric@new-lenovo: "/auto 116 F7 b, F8 a, F9 a", review round 1 F7 b): the undo of a delivery whose sampled read is recorded keeps `review.md` on `main` with its `sample-result:`. Changes B14.
- **A2** (same words, F8 a): `/deliver <id>` finishes an auto merge left unbooked by a red `verify`, without pushing, while a batch waits. An exception to G2, for that id only. Changes B14.
- **A3** (same words, F9 a): lowering empties a `by-auto` `live_checked:`; an undo empties any `live_checked:`. Changes B5 and B14.
- **A4** (2026-12-22T21:27Z, eric@new-lenovo: "/auto 116 F7 a, F8 a", review round 2 F7 a): an undone merge blocks no other delivery. `/deliver <id>` merges a moved `origin/main` and goes on when the only unpushed merges of other ids are undone ones, and "push main" verifies and sends undone merges when nothing else waits. Changes B14, and adds the case to §113's rule in `REVIEW-POLICY.md` → "Merging".
- **A5** (same words, F8 a): `--auto` stops at `start` while another id's merge is unbooked, naming it. Changes B8.
- **A6** (2026-12-23T10:29Z, eric@new-lenovo: "116 F2 a, F3 a, F5 b", review round 4 F2 a): `--auto` and both `autonomy -- check` kinds also read `origin/main` as last fetched, without fetching, and refuse an intent when it holds an undo of it that local `main` lacks. Changes B5 and G4; `--auto` still makes no network call.
- **A7** (same words, F3 a): under `autonomy: deliver`, and after a lowering or an undo, a recorded `live_checked:` of any form counts only when the `review.md` in the commit that gave it names the current `reviewed-commit`. Otherwise it reads as not recorded, for `--auto` and for a plain `/deliver`. An intent that never had the level is unchanged. Changes B8; §137 generalises it.
- **A8** (same words, F3 a): finishing an auto merge that a red `verify` left unbooked stops at `live-check` while the review owes a check and `main`'s record holds no approval that counts; `--live-checked` writes it to `main` first. Changes B14 (A2).
- **A9** (same words, F5 b): the level refuses a change to its own rules: every script that `deliver.mjs`, `autonomy.mjs` or `check-intent.mjs` imports, directly or not, those three and `verify-run.mjs`, `maintainers.yml`, `intents/README.md`, `CLAUDE.md`, and the `verify` line of `package.json`. A test derives the script list from the imports. Such an intent runs as `supervised` does; its tier does not change. Changes B7.
- **A10** (2026-12-23T11:52Z, eric@new-lenovo: "116 A9 a"): A9's list also holds `scripts/spawn-intent.mjs`, which a delivery runs to remove the worktree without importing it (the question called it `spawn.mjs`), and `scripts/verify-record-io.mjs`, which `verify-run.mjs` imports. Changes A9.

## Out of scope

- `full` (automatic `spec_accepted`) *(Q1)*.
- Pushing `main` automatically, or on a schedule.
- A ratchet that makes `/review` write e2e scenarios so more live checks become
  `not-needed` *(Q2's second half)*: a separate intent.
- Automatic revert on a red verify after merge (B15 reports, as today).
- Changing any tier, the live-check tags or when a live check is owed.
- The orchestrator's interactive terminal; a push button.

## Assumptions I made

- `blocked_by` should also hold **113** (delivery with a moving `main`: B8
  extends its deliver, B12 uses its B9 recompute, B14 its push loop and its B3
  refusal) and **112** (B14 removes remote branches through its B17). Building
  before them means rewriting `deliver` twice. This spec does not edit
  `metadata.yml`; the maintainer decides whether to add them.
- An adjustment or experiment, which has no live-check-owing paths in practice
  and a review like the others, may use `deliver`; the cap of five files is its
  own guard.
- `delivered, push pending` is written by the coordinator after `--auto`, like
  every other `auto_stopped`; it is not a gate.
- The step-line form of B10 is new; existing reviews are not rewritten, and an
  old-form section simply never qualifies.
- A level set before this spec merges is not possible (`check:intent` would fail
  it), so no intent changes behaviour on merge.

## Open questions

One round, with a recommendation each. The behaviours above follow the
recommendations.

**Answered (2026-12-21, eric@new-lenovo: "116 all recommended, spec accepted 116"):** every recommendation below is taken.

**Q1 — Which levels?**
(a) `supervised`, `deliver`, `full` as the intent proposes; (b) `supervised`
and `deliver` only, `full` deferred; (c) also a middle `live-check` level that
records the live check but stops at `ready` for `/deliver`.
**Recommend (b).** The spec is where design is decided; §108's acceptance had a
change, and a question-free `/spec` says nothing about whether the maintainer
would have changed it. (c) saves little: once the live check is automatic, the
delivery conditions are the same evidence. Revisit `full` after the scan shows
how auto-delivered changes fare (B18).

**Q2 — How strict is "every step `agent`", and is the run request needed?**
(a) strict, as B6, and acting only inside a current `/auto` or `/drain`;
(b) also allow `agent, owner judges` steps the checker passed; (c) strict, and
the level alone suffices (any coordinator session may act).
**Recommend (a).** Since §104 every Attested live check that was owed (§106,
§114, §117, §118, §120) had a judged step, so in practice `deliver` will mostly
apply to changes whose live check is `not-needed` (scripts, engine, docs, or e2e
standing in). That is the honest scope. (b) removes the one human judgement in
the chain; (c) is the standing instruction the policy excludes. The e2e ratchet
that would widen (a) is a separate intent.

**Q3 — Should `deliver` be refused outright for `src/scenes/`/`src/ui/` changes or for features?**
(a) no path or type rule, B6/B7 decide; (b) refuse `deliver` on any change
touching `src/scenes/**`, `src/ui/**`, `src/map-editor/**`; (c) fixes and
refactors only.
**Recommend (a).** A UI change only qualifies when its live check is all-agent
or e2e stands in under the existing rule, which is exactly when the absence of
a unit suite is covered. (b) would duplicate what B6 already does.

**Q4 — Which stops lower the level?**
(a) every stop except `blocked by`, `blocked_by record broken`, `spec drafted`
and `delivered` (B5); (b) only stops that need an answer or a red
(`NEEDS_ANSWER`, `RED`, `DIFF_READ`, `BY_HAND`), so an ineligible live check
stops but keeps the level for the delivery after a maintainer approves it;
(c) none: the conditions are re-checked each time anyway.
**Recommend (a).** Once a person has had to look, the person finishes: it is
the simplest rule to state and to test, and the cost is one `/deliver` per
lowered intent. Under (b) a maintainer's `live_checked` would be followed by a
delivery they did not ask for in that message.

**Q5 — How much of the orchestrator is in scope?**
(a) show the level, a level choice beside Accept, a Lower button (B17);
(b) show it only; (c) nothing.
**Recommend (a).** The intent says the level is set "with the same rule as a
gate: their own words in that conversation, or the orchestrator's button", so
the button is part of the outcome; Lower is cheap and only ever lowers.

**Q6 — The push batch and the undo.**
(a) as B14: "push main" runs `deliver --push`, refused while a sampled read is
owed; "undo §<id>" reverts before the push; worktrees kept until the push;
(b) the same without the read block; (c) no undo command (a revert by hand).
**Recommend (a).** The push is the release, so it is the natural place to make
the owed read happen (the intent asks "how … so it really happens"). Keeping
the worktree until the push makes the undo a return to work rather than a new
intent.

## Weak points

- B6 will rarely fire for UI work (see Q2): the feature's value comes mostly
  from B8 on `not-needed` changes. If that is not what the maintainer wants, the
  e2e ratchet is the real lever.
- B9's `check:intent` validation of the evidence depends on B10's new step-line
  form; `/live-check` is an agent writing that form, so a mis-written line
  fails safe (no automation) rather than unsafe.
- B14's push carries other work too: §113's "bring `main` up to date" and every
  unpushed record commit go out with the batch, as they do with any delivery
  today.
- B16 makes `/intent` claims refuse while a batch waits; with two computers this
  is the main friction, and it is deliberate.
- The interaction with §111–§113 is specified against their accepted specs, not
  merged code; if their plans change at build time, B14 and B16 follow them.
