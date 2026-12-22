<!-- generated-by: heraklios/spec@0.1.0 -->
# §125 spec: `sdlc:scan` reports the four DORA metrics from the project's own records

Accepted intent: [intent.md](intent.md)

Written against `main` at `4438e19`.

The spec decides what gets built. Each B rule below is written as if the
recommendation of its open question (end of file) is taken. A "no" to a
recommendation changes only the B rules that question names.

## Sources that apply

| Source | What it settles |
| --- | --- |
| `intent.md` → Problem | "A deployment is a delivery: `npm run deliver` merging an intent into `main` and pushing it (the owner: "I would not use heraklios-stable update, just deliver"). Updating `heraklios-stable` is not a deployment and is not recorded." |
| `scripts/deliver-lib.mjs:252` | the merge subject: ``commitMessage(`Merge §${id}: ${title}`, trailers)`` |
| `scripts/deliver-lib.mjs:210-213` | "`merged:`, `delivered:` (the stamp of the person who asked) and `status: done` (§110 B6)", written into `metadata.yml` by the bookkeeping commit `§<id>: merged (<hash>); status done; delivered by <who>` (`scripts/deliver.mjs:274`) |
| `scripts/deliver.mjs` steps | merge (`git merge --no-ff`), verify, bookkeeping, push, in that order: the `delivered:` stamp is taken after a green verify and before the push |
| `scripts/sdlc-scan.mjs:79-89` | today's outcome reads "`git log --first-parent main --since=… --format=%h%x09%ad%x09%s --date=short`" and counts reverts as subjects matching `/^Revert\b/` |
| `scripts/scan-lib.mjs` `qualityByTier` | "A follow-up is a fix intent whose `follows_up:` names the intent whose change caused the defect; it counts against the tier that change was reviewed at. A revert counts against the tier of the § its subject names." |
| `scripts/scan-lib.mjs` `parseReviewFields` | `verdict`, `tier`, `round`, `sampled` by `^<key>:` anywhere; `run`, `diff-read`, `sample-result` from the header. The DORA split by tier uses this function's `tier` and nothing new |
| `scripts/intent-check-lib.mjs` `parseMetadata` | flat `key: value` reader; any key is accepted, so an absent `found:` is simply undefined |
| `scripts/intent-check-lib.mjs` `parseGate` | four recorded forms: `YYYY-MM-DD`, `YYYY-MM-DD by-agent`, `YYYY-MM-DDTHH:MMZ <handle>@<computer>`, `YYYY-MM-DDTHH:MMZ by-agent <handle>@<computer>` |
| `REVIEW-POLICY.md` → "Sampling" | "A defect found opens a fix intent with `follows_up: <id>`, as before. A sampled read is not a gate." |
| `REVIEW-POLICY.md` → "Quality per tier" | follow-up fixes and reverts per tier and run kind; "Time-to-approve is not tracked. Fast approval is not the goal." |
| `docs/sdlc-grid.md` → Measures | "Throughput is never read without the revert rate beside it." |
| `.claude/skills/grid/SKILL.md` §3 | "Copy the scan's outcome block into the grid's measures table with the date." |
| §113 spec B11 (accepted, unmerged) | a rejected push makes `Merge origin/main into main (§<id> delivery, <stamp>)` on `main`: it names a § and is not a delivery; the other computer's `Merge §<id>:` then sits on that merge's second parent, off `main`'s first-parent line |
| §123 spec B18 (accepted, unmerged) | update merges have the subject `§<id>: update from main (` and are "never [counted] as commits, rework or rounds" |
| §124 spec B20 (accepted, unmerged) | "Readers otherwise unchanged": `parseReviewHeader`/`parseReviewFields` keep working on the new `review.md` layout |

No rulebook passage applies (digital-only tooling). No "Known simplification" is removed.

### The records at `4438e19`

- 86 merge commits reachable from `main` have a subject matching
  `^Merge §\d+:` (all on the first-parent line today). 79 of them are named by
  an intent's `merged:`; 7 (§17, §18, §19, §21, §22, §24, §25) predate the
  intent folders and have no `metadata.yml`. 3 `merged:` values point at
  commits of another form: §30 (a non-merge commit, "§30: land the probe
  findings on main"), §31 and §34 (merges titled "§31: merge feat/…", "§34:
  merge English game text"). The first `Merge §` is §18 on 2026-08-18.
- Before that, deliveries were "Merge feat/…" and "Merge pull request #…"
  merges, and direct commits on `main` (repo start 2026-07-16).
- `delivered:` is set on 1 intent (§122: `2026-12-21T14:46Z`; its merge commit
  is `2026-12-21 15:44 +0100`, i.e. 14:44Z). Git's `%ad` is local time; every
  figure here is computed in UTC.
- First own commit to merge, over the 86 `Merge §` deliveries (author time of
  the oldest non-merge commit in `M^1..M^2`): median about 6 h, quartiles
  about 0 h and 18 h, longest 404 h (§85).
- Gates: `intent_accepted` has 89 date-only values and 4 stamped
  (§122-§125); `plan_approved` 73 date-only, 2 stamped.
- Fixes: 22 fix intents; 10 carry `follows_up:`, naming 8 distinct delivered
  intents (§32 and §45 twice); 12 name no cause.
- Reverts: 0 commits on `main` match `^Revert` (the intent's "1 revert" was
  §50's subject, which contains the word). `sample-result:` is recorded on
  no review yet.

## Behaviour

### What is counted

- **B1 — A deployment is a delivery commit on `main`.** The scan reads every
  commit reachable from local `main` (all parents, not `--first-parent`)
  whose subject matches `^Merge §(\d+):`, plus every commit an intent's
  `merged:` names that is on `main` and is not already in that set; one
  deployment per commit hash. The § id is the subject's (or the `merged:`
  intent's). Not deployments, and never counted: `Merge origin/main into main
  (…)` (§113 B11), `§<id>: update from main (…)` (§123), the bookkeeping
  commit, "Merge feat/…" and "Merge pull request" merges, direct commits, and
  anything about `heraklios-stable`. Two delivery commits for one § are two
  deployments.
- **B2 — A deployment's time.** The intent's `delivered:` stamp when it is set
  and that intent has one delivery commit; otherwise the delivery commit's
  committer time, in UTC. Each deployment records which source gave its time.
- **B3 — Deployment frequency.** Deployments in the window: the count, per
  week (count / window weeks, window as in B13), and per calendar month (UTC).
- **B4 — Lead time for changes (DORA's, "commit → deployed").** Per
  deployment that is a merge: from the author time of the oldest non-merge
  commit in `M^1..M^2` (the branch's own commits; `main`'s commits brought
  in by an update merge are reachable from `M^1` and so excluded) to the
  deployment time. A deployment with no own commit (§30's form) has no lead
  time and is counted under "no data".
- **B5 — Lead time from acceptance ("accepted → deployed"), beside B4.** Per
  deployment whose intent records `intent_accepted`: with a stamped gate,
  hours from the stamp to the deployment time; with a date-only gate, whole
  days from that date to the deployment's UTC date. The two are reported as
  two separate groups, each with its own count, never one median.
- **B6 — A failed deployment.** A deployment in the window is failed when a
  fix intent's `follows_up:` names its § or a commit on `main` whose subject
  matches `^Revert\b` names its § (`§\s?(\d+)`, as `qualityByTier` reads it).
  The rate counts distinct failed deployments, not fixes: two fixes against
  one delivery are one failure. A § delivered twice gives the failure to its
  last delivery before the fix's delivery (or the revert).
- **B7 — Change failure rate.** Failed deployments / deployments, both over
  deployments whose time is in the window, whenever the fix came. Printed
  beside it: the number of fixes and reverts behind it, and "fixes naming no
  cause: n" (fix intents in the window with no `follows_up:`), because
  those defects are real but cannot be charged to a deployment.
  `sample-result: found` and a red `verify` after a merge are not failures
  (Interpretations I2, I3); the existing "Sampled reads" line stays as is.
- **B8 — Time to restore.** Per delivered fix intent whose deployment is in
  the window (with or without `follows_up:`): from when its defect was found
  to the fix's deployment time. "Found" is the `found:` field (B10) when set;
  otherwise the author time of the first commit that added the intent's
  `intent.md` (`git log --diff-filter=A`), labelled "drafted (proxy)". The
  two groups are reported apart, each with its count.

### What is shown

- **B9 — The DORA section.** `npm run sdlc:scan` prints, after "Outcome", a
  section `## DORA (deliveries on main, window <from> → <to>)` with four
  blocks, each opening with a one-line definition of what it counts:
  - `deployment frequency: <n> deliveries · <x> per week · by month: …`
    and `not counted: <k> Merge origin/main, <u> update-from-main merges`;
  - `lead time (first own commit → delivered): median <t> · p25–p75 <t>–<t> ·
    longest <t> (§<id>) · n=<n>, no data <k>`; then the B5 line(s);
  - `change failure rate: <f> of <n> deliveries (<p>%) · from <a> follow-up
    fix(es), <r> revert(s) · fixes naming no cause: <c>`;
  - `time to restore (found → fix delivered): … n=<n>` and
    `time to restore (drafted (proxy) → fix delivered): … n=<n>`.
  Durations under 48 h print in hours, longer in days, one decimal.
  Under the blocks, a `limits:` list states which limits apply to this window
  (B12).
- **B10 — `found:` on a fix.** `metadata.yml` gains an optional key
  `found:` (fix only): `YYYY-MM-DDTHH:MMZ` (UTC) or `YYYY-MM-DD` when only the
  day is known. `/intent --fix` writes it on every new fix: the earliest
  time the material gives (a review's or report's date, the owner's words),
  else the drafting time. It is a fact, not a gate: no person, no
  `by-agent`. Empty or absent is valid everywhere. A malformed value is
  listed under the scan's "Metadata problems" and fails `check:intent` on
  that branch; `found:` on a non-fix intent is a metadata problem too. A
  date-only `found:` counts as 00:00Z of that day and is reported in the
  "found" group with a note.
- **B11 — Small counts are shown as counts.** Every rate prints its counts
  (`3 of 41`); the percentage is added only when the denominator is at least
  20. A median and its p25–p75 spread are printed only when n ≥ 5; below
  that, the values themselves are listed (`4 h, 1.5 d, 9 d`). A group with
  n = 0 prints `none`. The same rule applies to every split (B14).
- **B12 — Known limits, stated, never silently mixed.** The `limits:` list
  under the section names each one that applies to the window, with its count:
  - deliveries before §110 have no `delivered:`: their time is the merge
    commit's, a few minutes before the push (verify runs in between);
  - deliveries before `deliver` existed were merged by hand; whether and when
    they were pushed is not recorded;
  - deliveries before the first `Merge §` (2026-08-18) are not counted; the
    window's "from" says so when `--since` reaches before it;
  - date-only gates (B5) give whole days only;
  - fixes before §125 have no `found:`: their restore time is from drafting
    (B8), which misses the time between finding and drafting;
  - recent deliveries have had less time to show a failure (recent: less
    than 28 days old at the window's "to", *settled G1 a*; *amended, review
    F2 a: from the scan's instant `now`*).
- **B13 — Window.** The DORA section uses the scan's window (`--since`, default
  365 days) and the same `window.from`/`to` logic, with "from" no earlier than
  the first counted deployment. `--sample-due` does not compute it.
- **B14 — Splits.** Each of the four metrics is also given per area and per
  tier, under the totals, as one line per split (*amended, review F1 a*):
  deliveries, lead time (first own commit), change failure and restore, each
  figure under B11's rule; `--json` carries every metric for each split:
  - **area**: `game` when the delivery's diff against its first parent
    (`M^1..M`; for a non-merge `merged:` commit, its own diff) touches
    `src/`, `server/`, `unity/`, `public/`, `index.html`, `map-editor.html`
    or `vite.config.ts`; otherwise `tooling`;
  - **tier**: the intent's `review.md` `tier:` as `parseReviewFields` reads
    it; `no review` when the intent has no `review.md` or no folder.
  A failure and a restore are split by the area and tier of the deployment
  they are charged to (B6) and of the fix (B8) respectively.
- **B15 — `--json`.** The report gains a `dora` key with the same numbers:
  `deployments` (each `{id, hash, time, timeSource, area, tier}`),
  `frequency`, `leadTime` (`commit`, `acceptedStamped`, `acceptedDateOnly`),
  `changeFailure`, `restore` (`found`, `proxy`), `byArea`, `byTier`,
  `limits`, `notCounted`. Durations are numbers in hours; times are ISO UTC.
  Values the text hides under B11 are still present in the JSON, with their n.
- **B16 — Read-only.** The DORA figures come from local `main` and the working
  tree's `intents/` only. The scan never fetches, pushes, writes a file or
  reads `origin/main` for them (§113's `--sample-due` union is unchanged).

### Docs and skills

- **B17 — Template and docs.** `intents/_templates/metadata.yml` gains
  `found:` next to `follows_up:` with a one-line comment;
  `intents/README.md` (where it describes `follows_up:`) and `sdlc.md`'s fix
  row say what `found:` holds and who writes it; `.claude/skills/intent/SKILL.md`
  step 3 says `/intent --fix` writes it (B10).
- **B18 — The grid reads the section.** `.claude/skills/grid/SKILL.md` §3 says
  to copy the DORA section into `docs/sdlc-grid.md` → Measures (a second
  table: date, window, deliveries per week, lead time median, change failure
  "k of n", restore median with its group) and to cite it in the Deploy and
  Maintain evidence, never a rate without its counts. This branch adds that
  table's heading and columns to `docs/sdlc-grid.md` with no row; the first
  `/grid` run on an up-to-date `main` fills it (§113 B17).

## Interpretations

Each becomes a comment where it is implemented.

- **I1 — "Deployment" is the merge, timed at `delivered:`.** `deliver` pushes
  seconds after the bookkeeping commit, and nothing records the push. The
  `delivered:` stamp is the nearest record of "it went out"; the merge commit
  is the fallback for older deliveries (B2, B12).
- **I2 — A sampled read that found something is not a failure in itself.** By
  `REVIEW-POLICY.md` "A defect found opens a fix intent with `follows_up:
  <id>`", so the defect is counted once, through the fix. Counting
  `sample-result: found` too would count it twice.
- **I3 — A red `verify` on `main` after the merge is not a failure.** `deliver`
  stops before the push ("Nothing was undone, pushed or removed"), so it was
  not deployed, and the red run is recorded nowhere the scan can read.
- **I4 — All parents, not first-parent.** After §113 B11 a delivery from the
  other computer can sit on the second parent of `Merge origin/main into
  main`; reading only the first-parent line would lose it. Subjects are
  anchored at `^Merge §\d+:`, so neither that merge nor §123's update merges
  match.
- **I5 — Lead time starts at the branch's first own commit,** by author time,
  which survives a rebase (§110 was rebased twice). For a feature that commit
  is usually the spec draft; artefacts committed on `main` before the branch
  (intent draft, acceptance) are outside it, which is why B5 exists.
- **I6 — A failure belongs to the deployment's window, not the fix's,** so the
  rate is "of the deliveries in this window, how many needed a fix" (DORA's
  reading). That is why recent windows under-count (B12).
- **I7 — Time to restore covers every delivered fix,** not only those with
  `follows_up:`: a defect in production is restored whether or not its
  cause is known.

## Acceptance criteria

- **AC1 (B1, B2, I4)** — `scripts/dora-lib.test.mjs` (new): from a fixture
  list of commits, `Merge §<id>:` commits on either parent line count once
  each; `Merge origin/main into main (§12 delivery, …)`, `§12: update from main
  (abc1234)`, the bookkeeping commit, "Merge feat/x" and "Merge pull request"
  never count; a `merged:` non-merge commit counts once; a § delivered twice
  is two deployments; the time is `delivered:` when set, else the committer
  time, with `timeSource` set.
- **AC2 (B3, B13)** — `dora-lib.test.mjs`: per week and per month over a fixed
  window; "from" is clamped to the first deployment.
- **AC3 (B4, B5)** — `dora-lib.test.mjs`: lead time from the oldest own
  commit's author time; a deployment with no own commit is "no data"; a
  stamped and a date-only `intent_accepted` land in separate groups, the
  date-only one in whole days.
- **AC4 (B6, B7)** — `dora-lib.test.mjs`: two fixes naming one § are one
  failure; a `Revert "…§7…"` fails §7; a re-delivered § gives the failure to
  its last delivery before the fix; a fix without `follows_up:` is counted
  under "naming no cause"; `sampleResult: 'found'` changes nothing.
- **AC5 (B8, B10)** — `dora-lib.test.mjs`: restore from `found:` (stamp and
  date-only) and from the draft time, in separate groups.
- **AC6 (B10)** — `scripts/scan-lib.test.mjs`: `metadataProblems` lists a
  malformed `found:` and a `found:` on a non-fix, and nothing for absent or
  empty; `scripts/intent-check-lib.test.mjs`: `checkChange` fails a malformed
  `found:` and passes a metadata file with no `found:` line (today's files).
- **AC7 (B11)** — `dora-lib.test.mjs`: the formatter prints `3 of 12` with no
  percentage, `5 of 25 (20%)` with one, lists values for n < 5, `none` for
  n = 0.
- **AC8 (B12)** — `dora-lib.test.mjs`: each limit appears exactly when its
  condition holds in the fixture (a delivery without `delivered:`, a
  date-only gate, a fix without `found:`).
- **AC9 (B14)** — `dora-lib.test.mjs`: a delivery touching `src/` and
  `scripts/` is `game`; one touching only `scripts/` and `intents/` is
  `tooling`; a missing review is `no review`.
- **AC10 (B9, B15, B16)** — `scripts/sdlc-scan-dora.test.mjs` (new, in a
  throwaway repository like `sdlc-scan-people.test.mjs`): two deliveries, one
  update merge, one `Merge origin/main` and one fix with `follows_up:` give the
  expected `## DORA` lines and `dora` JSON; the repo has no remote and the
  scan succeeds (no fetch).
- **AC11 (B17, B18)** — review reads the diff: the template, `intents/README.md`,
  `sdlc.md`, the intent and grid skills, and the empty Measures table in
  `docs/sdlc-grid.md`; `npm run verify` green (the gate-forms docs test still
  passes on the template).
- **AC12 (all)** — manual: `npm run sdlc:scan` on this repo prints the section
  with numbers in line with "The records at `4438e19`" above (as of the
  branch's `main`), and `--sample-due auto` output is unchanged.

## Non-functional

- **Engine/presentation split:** no `src/` change. Pure logic in a new
  `scripts/dora-lib.mjs` (with `dora-lib.test.mjs`), taking plain records
  (commits, intents, reviews) and returning numbers and lines; git reads in
  `sdlc-scan.mjs` or a small I/O helper it imports (the plan decides).
  `scan-lib.mjs` gets only the `found:` problem check. Files ≤ 500 lines,
  functions ≤ 80; the lint cap (17) is not raised.
- **Save format:** unchanged.
- **Undo boundaries:** none.
- **AI / harness:** none.
- **Cost:** a bounded number of git calls (one log of delivery commits, one
  range read per delivery, one `--diff-filter=A` per fix); the scan should
  stay a few seconds on this repo.
- **Compatibility:** every existing `metadata.yml` stays valid; `found:` is
  optional; the existing report keys and lines are unchanged (the section is
  added, not mixed into "Outcome").

## Out of scope

- DORA performance bands ("elite", "high", …): the scan reports numbers, not
  grades (Q7).
- Any record of the push itself, or of `heraklios-stable` updates.
- Rewriting old metadata (backfilling `found:` or `delivered:`).
- Changing today's "Outcome" or "Quality per review tier" figures, and the
  rework count of §123 B18.
- Reading `origin/main` or the other computer's unfetched deliveries.
- Filling `docs/sdlc-grid.md`'s new table (the next `/grid` run does).

## Assumptions I made

- One new module rather than growing `scan-lib.mjs` (210 lines) and
  `sdlc-scan.mjs` (186), per the intent's constraint.
- The area paths (B14) mirror what CLAUDE.md calls the game and its servers;
  `e2e/` counts as tooling, since a change only there does not change what
  ships. The plan may align the list with `REVIEW-POLICY.md`'s path table.
- `found:` is written by `/intent --fix` only, never by `deliver` or the scan,
  matching the intent: "the found time is written by the step that drafts the
  fix".
- The tier split reuses `parseReviewFields`' `tier`, so a §124 layout change
  that keeps `tier:` readable (its B20) keeps this split working.
- This spec does not depend on §113, §123 or §124 being merged; its tests use
  their commit subjects as fixtures only.
- No `blocked_by`: nothing here needs those intents' code.

## Open questions

**Answered (2026-12-21, eric@new-lenovo: "125 all recommended"):** every recommendation below is taken.

One round. The B rules above take every recommendation.

1. **Which commits are deliveries?** (B1, B2) a) first-parent `Merge §<id>:`
   only; b) any `Merge §<id>:` reachable from `main`, plus `merged:` hashes of
   other forms; c) only intents with `delivered:`.
   Recommend **b**: it survives §113's second-parent deliveries and keeps §30,
   §31 and §34; c would leave 1 data point.
2. **Lead time from what?** (B4, B5) a) first own commit; b) `intent_accepted`;
   c) both, as separate lines.
   Recommend **c**: a is DORA's definition, b shows the time spent on spec and
   plan, which a mostly misses.
3. **What is a failure?** (B6, B7) a) a `follows_up:` fix or a revert; b) a)
   plus `sample-result: found`; c) b) plus a red verify after a merge.
   Recommend **a**: a sampled defect already becomes a `follows_up:` fix, and
   a red verify is never pushed or recorded.
4. **How is "found" recorded?** (B8, B10) a) a `found:` field written by
   `/intent --fix`; b) the draft time as a proxy only; c) both: the field from
   now on, the proxy for old fixes, reported apart.
   Recommend **c**: it measures new fixes and still says something about the
   22 old ones.
5. **Window and grouping?** (B3, B13, B14) a) the scan's window, by month,
   area by paths; b) the same, by week; c) area by intent type or a field.
   Recommend **a**: weeks hold 0 to 10 deliveries, too noisy; paths need no
   new field.
6. **Small numbers?** (B11) a) always counts, % only from n ≥ 20, medians only
   from n ≥ 5; b) always %; c) counts only.
   Recommend **a**: honest at today's ~10 failures and keeps rates once data
   grows.
7. **DORA performance bands (elite, high, medium, low)?** (Out of scope) a) no;
   b) yes, beside each metric.
   Recommend **a**: bands are calibrated on team deployment pipelines, not a
   two-person hotseat game; they would read as a grade.
8. **Does this branch fill the grid?** (B18) a) skill edit plus an empty table;
   b) also one row of figures measured on the branch.
   Recommend **a**: a branch's figures are stale at merge, and §113 B17 has the
   grid edited on an up-to-date `main` only.

## Amendments

- 2026-12-21, eric@new-lenovo: "125 g1 a" — the plan's gap G1: a "recent" delivery in B12 is one less than 28 days old at the window's "to".
- 2026-12-21, eric@new-lenovo: "125 f1 a f2 a" — review round 1. F1 a: B14's splits print one line each (deliveries, lead time from the first own commit, change failure, restore), and `--json` carries every metric per split. F2 a: (1) "recent" (B12, G1) is measured from the scan's instant `now`, not from the window's `to` date; (2) a follow-up whose target has no delivery before the charge time is charged to the target's last delivery; (3) a negative duration counts as no data in every duration group (lead time from the first own commit, both accepted lead times, restore).
- 2026-12-22, eric@new-lenovo: "125 F3 a F4 a" (answered "yes") — review round 2. F3 a: each accepted lead-time group has a `noData` count of the negative values it leaves out, printed `, no data k` like the other groups, so F2 a (3) holds as written. F4 a: B12 annotated in place ("recent" from `now`), and the code comment says the same.
