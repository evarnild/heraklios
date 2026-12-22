<!-- generated-by: heraklios/build-plan@0.2.0 -->
# §125 plan — `sdlc:scan` reports the four DORA metrics from the project's own records

Intent: [intent.md](intent.md) · Spec: [spec.md](spec.md) (feature only)

Approved before any code exists. If the plan turns out wrong mid-execution,
stop, fix the plan, and re-approve — don't push through. Written in §124's
plan shape: `## Decisions` first, Verified bounded, 350 lines at most.

## Decisions

What you decide: answer G1 (or say all recommended), then `plan_approved`.

### Gaps

**G1. What counts as a "recent" delivery in B12's last limit, "recent deliveries have had less time to show a failure", which B12 says is printed "with its count"?** (B12, AC8, S3)
a) a delivery less than 28 days old at the window's "to" · b) a delivery younger than the longest delivery-to-fix gap among the window's failures · c) a delivery younger than the median of those gaps, or 28 days when n < 5
Recommend a: it is fixed, can be explained in one line and can be tested. b and c would move with about 10 data points.

Lines that depend on G1 are marked *(G1)* and written as if a is taken.

### Weak points

- **Where §125 meets the other unmerged work.** Whichever merges second rebases:
  - **§113.** It adds `import { reviewsOnRef }` at `sdlc-scan.mjs:16`, rewrites `:68-70`, and adds `unionReviews` at the end of `scan-lib.mjs` and `scan-lib.test.mjs`. §125 adds its imports after `:17` and edits `:65`, `scan-lib.mjs:17-35` and a new block in `scan-lib.test.mjs`, so the hunks are separate. Both edit `.claude/skills/grid/SKILL.md`: §113 edits §5 without bumping the version; §125 edits §3, `:6` and `:19`.
  - **§123.** It adds `updateMergeCounts`/`outcomeChanges` to `scan-lib.mjs` and prints under Outcome (`sdlc-scan.mjs:173-175`). §125 prints its section at the end of the report, so those lines stay apart. If §123 lands first, `dora-lib.mjs` uses §123's update-merge matcher in place of its own `UPDATE_RE`.
  - **§124.** It does not touch `intents/_templates/metadata.yml`. It bumps `/intent`'s version and edits its step 4 item 2, while §125 edits item 3 and bumps the version too. §111 also bumps it, so the second to merge takes the highest version + 1. Its B20 keeps `parseReviewFields`' `tier` working, which B14 relies on.
- §113 B17 says the grid is edited "on `main` only". B18 (accepted) still has this branch add an empty table heading. That is a structure change, not a `/grid` run; review should read it that way.
- The draft time (B8 proxy) is the first commit that added `intents/<dir>/intent.md`, read with `--no-renames`. For a renamed folder this gives the rename time, which makes restore look shorter.
- AC12 is checked by eye against the spec's counts at `4438e19`. No test pins this repo's real figures, because they change with every delivery.

### Answers and amendments

- G1 → taken: a (eric@new-lenovo, 2026-12-21: "125 g1 a"); now in `spec.md` B12. The *(G1)* lines stand as written.
- Review round 1, F1 → a and F2 → a (eric@new-lenovo, 2026-12-21: "125 f1 a f2 a"); now in `spec.md` B14 and `## Amendments`. F1: the compact split line stays, every metric stays in `--json`. F2: the three readings stand as implemented, and the accepted lead times (`dora-lib.mjs:143-144`) also treat a negative duration as no data; one test for each reading (kills M11, M12, M13).
- Review round 2, F3 → a and F4 → a (eric@new-lenovo, 2026-12-22: "125 F3 a F4 a", answered "yes"); now in `spec.md` B12 and `## Amendments`. F3: each accepted group gets a `noData` count of the negative values it leaves out, printed `, no data k` by `withCounts` and carried in `--json`; the F2 a test asserts `noData: 1`. F4: the comment at `dora-lib.mjs:25` reads "less than 28 days old at the scan's instant `now`, F2 a (1)".

## Goal

`npm run sdlc:scan` prints, and `--json` carries, a DORA section built only from local `main` and `intents/`. It has four figures:
- deployment frequency;
- lead time, both from the first own commit and from acceptance;
- change failure rate;
- time to restore, both from `found:` and from the draft time.

Each figure states what it counts and its n, follows B11's small-count rule, is split by area and by tier, and has the limits that apply listed under it. Fix intents gain an optional `found:` that the scan and `check:intent` validate. `/intent --fix` writes it. `/grid` copies the section into a new Measures table.

## Risks

- **Tests that pass whatever the code does.** Every B rule's fixture holds a near miss next to the hit:
  - `Merge origin/main into main (§12 delivery, …)` contains `§12`;
  - a main commit brought in by an update merge is older than the branch's first commit;
  - a denominator of 19 and one of 20;
  - n = 4 and n = 5.

  The Tests table names the mutant each one kills.
- **Timezones.** Git's `%ad` is local time, and §122's merge reads 15:44 +0100. All times are read as `%aI`/`%cI` and turned into UTC `Date`s. Months and date-only gates use UTC dates. A test uses a `+0100` commit near midnight.
- **Short hashes.** `merged:` values are 7 characters, while `git log` gives `%H`. Matching is by prefix, and a hash that matches no commit on `main` is skipped (`metadataProblems` already reports it).
- **Buffer.** `execFileSync`'s 1 MB default `maxBuffer` can be too small for the batched file list. `dora-io.mjs` sets its own (64 MB).
- **Read-only (B16).** `dora-io.mjs` runs `log` only, never `fetch`/`push` and never `origin/`. AC10 compares refs and `git status` before and after the run, in a repo with no remote.
- **Git in tests.** `sdlc-scan-dora.test.mjs` works in an `mkdtemp` sandbox. Its `git` and `scan` helpers call `inSandbox(cwd)`, which throws unless `realpathSync.native(cwd)` is inside `realpathSync.native(sandbox)`. `beforeAll` asserts the sandbox is inside `realpathSync.native(tmpdir())` (Windows 8.3 names).
- **Size and lint.** `dora-lib.mjs` is estimated at 380 lines; if it passes 480, the formatter moves to `dora-format.mjs`, and its tests stay in `dora-lib.test.mjs`. Functions stay ≤ 80 lines and complexity ≤ 20. Counting the four metrics per split is one function applied to subsets, not four copies. The lint cap (17) is never raised. `console` appears only in `sdlc-scan.mjs`: the lib and io return values.
- **Stale line citations.** Subtask 0 re-reads every entry below.
- **Drift-machine fall-through.** Not involved: no `src/` change.

## Verified against the codebase

Re-read on `main` at `4f553f0`.

- `scripts/sdlc-scan.mjs:26` — `git` helper, `execFileSync` with no `maxBuffer`. `:49` — skips `_`-dirs and folders without `metadata.yml`. `:62-65` — the intent record pushed (`dir, id, type, …, delivered`), with no `found` (S1, S4)
- `scripts/sdlc-scan.mjs:68-74` — `--sample-due` exits before the outcome is computed (S4, B13)
- `scripts/sdlc-scan.mjs:79-89` — the first-parent `--date=short` log, and `reverts` as `/^Revert\b/` (S4: DORA reads its own all-parent log, and this stays as is)
- `scripts/sdlc-scan.mjs:123-150` — the `report` object. `:152-153` — JSON print. `:155-185` — the text sections, ending with run kind (S4)
- `scripts/scan-lib.mjs:17-35` — `metadataProblems`, which pushes `{id, field, value, why}` per problem (S1)
- `scripts/scan-lib.mjs:105` — the revert's `§` regex `/§\s?(\d+)/` (S3, B6)
- `scripts/scan-lib.mjs:160-177` — `parseReviewFields`, `tier` by `^tier:` (S3, B14)
- `scripts/intent-check-lib.mjs:47-71` — `parseMetadata`: an empty value becomes `[]`. `:119` — `isUnset` (S1)
- `scripts/intent-check-lib.mjs:106-117` — `parseGate`: `{date, time?}` for the four forms (S2: `delivered:` and `intent_accepted` times)
- `scripts/intent-check-lib.mjs:130-135` — `deliveredProblem`, the model for `foundProblem`. `:244` — `checkChange` calls `checkNamedFields`. `:273-278` — `checkNamedFields`. The file is 463 lines (S1)
- `scripts/scan-lib.test.mjs:4` — the `intent()` helper. `:27-40` — the `metadataProblems` maintainers block (S1)
- `scripts/intent-check-lib.test.mjs:15-34` — the `meta()`/`base()` helpers (S1)
- `scripts/sdlc-scan-people.test.mjs:12-21` — `GIT_ENV` and the `git` helper, with no cwd guard. `:24` — `mkdtempSync`. `:42` — `spawnSync(process.execPath, [SCAN, '--json'], { cwd: repo })` (S4)
- `scripts/deliver-lib.mjs:252` — ``commitMessage(`Merge §${id}: ${title}`, trailers)``. `scripts/deliver.mjs:274` — the bookkeeping subject `§${id}: merged (${hash}); …` (S2 fixtures)
- `git log main --diff-filter=A -- scripts/ship.mjs` → `f19bb2b 2026-10-22T13:09:13+02:00 §46: scripts/ship.mjs and npm run ship`. This is the "before `deliver` existed" boundary (S3, B12)
- `git log --no-walk=unsorted --diff-merges=first-parent --name-only --format=%x01%H <hash>` lists the merge's files against its first parent (git 2.47, tried on §122's merge) (S4)
- `intents/_templates/metadata.yml:24` — `follows_up:` line (S5)
- `intents/README.md:60-62` — the `follows_up:` paragraph. `sdlc.md:175` — the fix row (S5)
- `.claude/skills/intent/SKILL.md:6,19-21` — version and stamps 0.1.5. `:69-81` — step 4 item 3, with `follows_up:` at `:77-81` (S0, S5)
- `.claude/skills/grid/SKILL.md:6,19` — 0.1.2. `:57` — §3 "Copy the scan's outcome block into the grid's measures table with the date." (S5)
- `docs/sdlc-grid.md:1` — stamp `grid@0.1.1` (kept). `:59-73` — `## Measures`, with its one table and paragraph (S5)
- `scripts/gate-forms-docs.test.mjs:15,22` — scans every file in `intents/_templates/` for `OLD_FORM` (S5)
- `REVIEW-POLICY.md:38` — `.claude/skills/**` is Reviewed. `:98-104` — live-check rules 1 to 3 (Validation)

## Where this goes

- **Modules touched:**
  - `scripts/intent-check-lib.mjs` (463, +14: `foundProblem` and one call in `checkNamedFields`);
  - `scripts/scan-lib.mjs` (210, +2);
  - `scripts/sdlc-scan.mjs` (186, +18: `found` on the record, the DORA wiring, a `dora` key, one print loop);
  - `scripts/scan-lib.test.mjs`, `scripts/intent-check-lib.test.mjs`;
  - `intents/_templates/metadata.yml`, `intents/README.md`, `sdlc.md`, `docs/sdlc-grid.md`;
  - `.claude/skills/{intent,grid}/SKILL.md`.
- **New modules:**
  - `scripts/dora-lib.mjs` — turns plain commit, intent and review records into the four DORA metrics, their splits and limits, and their text lines;
  - `scripts/dora-io.mjs` — reads the three git records the lib needs from local `main`, read-only;
  - `scripts/dora-lib.test.mjs` — AC1 to AC5 and AC7 to AC9;
  - `scripts/sdlc-scan-dora.test.mjs` — AC10, in a guarded throwaway repo.
- **Why there:** this is kit tooling, outside the game (principle 4). The metric logic is pure and tested without git (principle 15), and the git reads sit in a small `*-io.mjs`, the way `maintainers-io.mjs` and `inbox-io.mjs` already do. `scan-lib.mjs` and `sdlc-scan.mjs` get only wiring, so neither grows into the DORA module's job (principle 12). The `found:` check sits next to `deliveredProblem`, because `check:intent` and the scan both call it. All files stay ≤ 500 lines (principle 13).
- **Budget lines:** none.

## Subtasks

0. **Re-read.**
   - On the branch's base, re-read every Verified entry. Note a moved line in `## Progress`; a changed meaning stops (`spec or plan amendment needed`).
   - Check which of §111, §113, §123 and §124 have merged, and apply the matching Weak-points rebase note. If §123 is in, import its update-merge matcher.
   - Set `/intent`'s version to main's + 1, and `/grid`'s to main's + 1.
   - Outside the repo, save the output of `npm run sdlc:scan`, `npm run sdlc:scan -- --json` and `npm run sdlc:scan -- --sample-due auto`, for S6.
1. **`found:` (B10; AC6).**
   - `intent-check-lib.mjs`: add `export function foundProblem(value, type)`:
     - unset → `null`;
     - not `^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2}Z)?$`, or not a real UTC date (it must survive a round trip through `toISOString`) → `'must be empty, YYYY-MM-DDTHH:MMZ (UTC) or YYYY-MM-DD'`;
     - `type !== 'fix'` → `'fix only'`.

     A comment says it is a fact, not a gate: it names no person and has no `by-agent`. `checkNamedFields` pushes `${intentDir}/metadata.yml: found ${why}; got …`.
   - `scan-lib.mjs` `metadataProblems`: push `{field: 'found'}` from `foundProblem(i.found, i.type)`.
   - `sdlc-scan.mjs:65`: add `found: meta.found` to the record.
   - Add the tests (Tests table, B10 rows).
2. **Deployments, frequency and lead time (B1 to B5, B13; AC1 to AC3).** Create `dora-lib.mjs` with:
   - `DELIVERY_RE = /^Merge §(\d+):/`, `ORIGIN_MERGE_RE = /^Merge origin\/main into main \(/` and `UPDATE_RE = /^§\d+: update from main \(/`, each with an I4 comment;
   - `deployments({commits, intents})`, where a commit is `{hash, parents, authorTime, commitTime, subject}`:
     - every `DELIVERY_RE` commit, plus each intent's `merged:` that prefix-matches a commit in `commits` and is not already counted;
     - one entry per hash, with the § from the subject or from the `merged:` intent;
     - time from `delivered:` (`parseGate` date + time, as UTC) when set and the § has one delivery commit, otherwise `commitTime`. `timeSource` is `'delivered'` or `'merge'` (I1 comment);
   - `notCounted(commits)` → `{mergeOriginMain, updateMerges}`;
   - `ownCommits(byHash, merge)`: non-merge commits reachable from `parents[1]` and not from `parents[0]`, found by an in-memory walk; empty for a non-merge;
   - `doraWindow({since, now, deployments})`: from = max(`since`, first deployment's UTC date), to = `now`'s UTC date, weeks = max(1, days / 7) (as `sdlc-scan.mjs:94`);
   - `frequency(deps, window)` → `{count, perWeek, byMonth}`, with months in UTC;
   - `leadTimes(deps, byHash, intents)` → `{commit: {hours[], noData}, acceptedStamped: hours[], acceptedDateOnly: days[]}`. The commit lead time runs from the oldest own commit's `authorTime` (I5 comment). Date-only lead time is whole days between UTC dates.

   Add the AC1 to AC3 tests.
3. **Failures, restore, splits and limits (B6 to B8, B12, B14; AC4, AC5, AC8, AC9).** In `dora-lib.mjs`:
   - `failures(deps, intents, reverts)`:
     - a target is each fix's `follows_up:` (charged at the fix's first deployment time, or now if the fix is not delivered) and each `^Revert\b` commit's `§\s?(\d+)` (charged at its `commitTime`);
     - a target goes to that §'s last deployment before its charge time;
     - result: a set of failed deployment hashes, with `followUps`, `reverts`, and `noCause` (delivered fixes in the window with no `follows_up:`);
     - I6 and I2/I3 comments; `sampleResult` is never read.
   - `restores(deps, intents, drafted)`, where `drafted` maps a dir to the time `intent.md` was first added:
     - per delivered fix, at its first deployment in the window: from `found:` (a date-only value counts as 00:00Z and is flagged `dateOnly`), else from `drafted`, labelled `proxy`;
     - a fix with no draft time, or a negative duration, counts as `noData` in its group (I7 comment).
   - `AREA_PATHS` (B14's list) and `areaOf(files)` → `'game' | 'tooling'`. `tierOf(intent)` → `review.tier ?? 'no review'`.
   - `limits(...)` → `[{key, count, text}]`, holding only the limits whose count > 0:
     - `noDelivered` (`timeSource === 'merge'`);
     - `byHand` (deployments before `SCRIPTED_SINCE = '2026-10-22T11:09Z'`, the `f19bb2b` §46 `npm run ship` commit; comment cites it);
     - `clamped` (window from > `since`; its text names the first `Merge §`);
     - `dateOnlyGates`;
     - `noFound`;
     - `recent`: deployments less than 28 days old at `to` *(G1)*.
   - `computeDora(input)`: one `metricsFor(deps)` computes frequency, lead time, failure and restore for a set of deployments. It is applied to the total, to each area and to each tier. Restore entries are filtered by the fix's own deployment; failures by the charged deployment. The result has B15's shape, with durations in hours and times as ISO UTC.

   Add the AC4, AC5, AC8 and AC9 tests.
4. **Text, I/O and wiring (B9, B11, B15, B16; AC7, AC10).**
   - In `dora-lib.mjs`:
     - `duration(h)`: under 48 → `x.x h`, else `x.x d`;
     - `summary(values)`: n = 0 → `none`; n < 5 → the values listed; else `median … · p25–p75 …–… · longest …`;
     - `rate(k, n)`: `k of n`, with `(p%)` only when n ≥ 20;
     - `doraLines(dora)`: B9's heading, four blocks each opening with a one-line definition, the B5 and B8 group lines, each split line in the same format, then `limits:`.
   - `dora-io.mjs` `readDoraRecords(cwd, intents)` makes three calls, each through its own `execFileSync('git', …, {cwd, encoding, maxBuffer: 64 MB})`:
     - `git log main --format=%H%x09%P%x09%aI%x09%cI%x09%s`;
     - `git log --no-walk=unsorted --diff-merges=first-parent --name-only --format=%x01%H <delivery hashes>`;
     - `git log main --no-renames --diff-filter=A --format=%x01%aI --name-only -- intents/*/intent.md`, keeping the oldest time per dir.

     It returns `{commits, filesOf, drafted}`, the delivery hashes coming from `deployments()`. No `fetch`, `push`, `origin/` or write; the file-head comment says so (B16).
   - `sdlc-scan.mjs`, after `:74`: `const dora = computeDora({...readDoraRecords(process.cwd(), intents), intents, since, now: new Date()})`. `report.dora = dora`. At the end of the text branch: `for (const l of doraLines(report.dora)) console.log(l)`.
   - Create `sdlc-scan-dora.test.mjs` with its guard (Risks).
5. **Docs and skills (B17, B18; AC11).**
   - `_templates/metadata.yml`: add `found:` after `:24`, with the comment `# fix only: when the defect was found, YYYY-MM-DDTHH:MMZ (UTC) or YYYY-MM-DD; written by /intent --fix; a fact, not a gate`.
   - `intents/README.md`: one sentence after `:62` on what `found:` holds and who writes it. `sdlc.md:175`: add "and `found:`" to the fix row.
   - `/intent` step 4 item 3, after `:81`: "for a fix, `found:` — the earliest time the material gives (a review's or report's date, the owner's words), else now; UTC to the minute, or a date when only the day is known; never a person". Bump the version and stamps (S0).
   - `/grid`:
     - §3 adds "Copy the scan's `## DORA` section into the second Measures table (date, window, deliveries per week, lead time median, change failure `k of n`, restore median with its group), and cite it in the Deploy and Maintain evidence, never a rate without its counts";
     - bump `:6` and `:19`.
   - `docs/sdlc-grid.md` → Measures: add a `### DORA (from sdlc:scan)` heading, the header row and the separator, with no data row.
6. **Sweep (AC12).**
   - Run `npm run sdlc:scan` on this repo. Check against the spec's "The records at `4438e19`", allowing for deliveries since:
     - about 86 deliveries plus the §30/§31/§34 forms;
     - lead time median about 6 h;
     - failures coming from the 10 `follows_up:` fixes (8 distinct targets) and 0 reverts.
   - Compare with S0's captures: every pre-existing line and JSON key is unchanged apart from the new section and `dora`, and `--sample-due auto` prints the same.
   - Record the run time (a few seconds) and the counts in `## Progress`.

## Tests

| Line | Test that fails if it is mutated |
| --- | --- |
| B10 scan | `scan-lib.test.mjs` (AC6). `metadataProblems` lists `{field:'found'}` for `found: 2026-12-21T10:00` (no Z), `2026-13-01` and `yesterday` on a fix, and for a valid `found:` on a feature. It lists nothing for an absent, `''` or `[]` value, or for `2026-12-21` and `2026-12-21T10:00Z` on a fix |
| B10 check | `intent-check-lib.test.mjs` (AC6). `checkChange(base({metadata: meta({found: '21/12/2026'})}))` has an error naming `found`. `base()` (no `found`) has no `found` error. `meta({type:'feature', found:'2026-12-21'})` errors with "fix only" |
| B1 | `dora-lib.test.mjs` (AC1), with these fixture commits: `Merge §1:` (first parent), `Merge §3:` reached only through a second parent, `Merge origin/main into main (§12 delivery, …)`, `§12: update from main (abc1234)`, `§1: merged (…); status done…`, `Merge feat/x`, `Merge pull request #4`, `Merge §1 again` (no colon), a non-merge `merged:` commit for §30, and a `merged:` prefix naming the `Merge §1:` hash. Result: exactly §1, §3 and §30, counted once each. Dropping the anchor, using first parent only, or not deduplicating changes the count. A second `Merge §1:` gives two deployments |
| B1 notCounted | the same fixture gives `{mergeOriginMain: 1, updateMerges: 1}` |
| B2 | §5 has `delivered: 2026-12-21T14:46Z eric@desk` and a merge at `2026-12-21T15:44+01:00`, so its time is `14:46Z` with `timeSource: 'delivered'`. §1, with `delivered:` set and two delivery commits, takes each commit's time with `'merge'` |
| B13 | (AC2) with `since: '2026-01-01'`, the first deployment on 2026-08-18 and `now: 2026-09-15`: from is `2026-08-18`, 4 weeks; `perWeek` = count / 4, and the months are `2026-08`/`2026-09` in UTC. A `+02:00` commit at `00:30` on 09-01 goes to `2026-08` |
| B4 | (AC3) the branch's first own commit is at `t0`. A main commit at `t0 - 5 d`, brought into the branch by an update merge, is excluded, so the lead time runs from `t0`. With M^1 ancestors not excluded it would be 5 d longer. The update merge itself is ignored (non-merge only). §30 is `noData: 1` |
| B5 | a stamped `intent_accepted` `2026-12-01T10:00Z` with delivery `2026-12-02T12:00Z` gives 26 h in `acceptedStamped`. A date-only `2026-12-01` with delivery `2026-12-03T23:00Z` gives 2 days, not 2.96, in `acceptedDateOnly` |
| B6 | (AC4) two fixes naming §7 → 1 failure, 2 follow-ups. `Revert "Merge §8: …"` fails §8. §7 is delivered at t1 and t3: a fix delivered at t2 charges t1, and one at t4 charges t3. An undelivered fix charges the last delivery. A review with `sampleResult: 'found'` adds nothing |
| B7 | a failed deployment in the window whose fix landed after `to` still counts. A failure on a deployment before `from` is not in the numerator. A fix with no `follows_up:` → `noCause: 1` |
| B8 | (AC5) `found: 2026-12-20T08:00Z` → hours to the fix's deployment in `found`. `found: 2026-12-20` counts from 00:00Z, with `dateOnly`. No `found:` → `proxy` from `drafted`. No draft time → `proxy.noData` |
| B11 | (AC7) `rate(3,12)` is `3 of 12`. `rate(5,25)` is `5 of 25 (20%)`. `rate(4,19)` has no `%`. `summary` of 4 values lists them, of 5 values gives a median and p25–p75, and of none gives `none`. `duration(47.9)` is `47.9 h` and `duration(48)` is `2.0 d` |
| B12 | (AC8) each limit appears only when its fixture condition holds and is absent when it doesn't: a deployment without `delivered:`; one before `SCRIPTED_SINCE`; a clamped from; a date-only gate; a fix without `found:`; a deployment 27 days old (present) or 28 days old (absent) *(G1)* |
| B14 | (AC9) files `src/a.ts` + `scripts/b.mjs` → `game`; `scripts/b.mjs` + `intents/1-x/plan.md` → `tooling`; `index.html` alone → `game`; `e2e/x.spec.ts` → `tooling`. No review → `no review`. A failure is split by the charged deployment's area, a restore by the fix's |
| B15 | `computeDora` output has the keys `deployments` (each with `{id, hash, time, timeSource, area, tier}`), `frequency`, `leadTime.{commit,acceptedStamped,acceptedDateOnly}`, `changeFailure`, `restore.{found,proxy}`, `byArea`, `byTier`, `limits` and `notCounted`. A group with n = 3 keeps its three values |
| B9, B15, B16 | `sdlc-scan-dora.test.mjs` (AC10). The guarded repo has no remote, two `Merge §` deliveries (one through `Merge origin/main into main (§3 delivery, …)`), one `§1: update from main (…)` merge, and one fix §4 with `follows_up: 1`, all with fixed `GIT_*_DATE`. `--json` has `dora.deployments` = 3 (§1, §3, §4) and `notCounted` = `{1, 1}`. The text has `## DORA (deliveries on main, window …)`, `1 of 3 deliveries` and `not counted: 1 Merge origin/main, 1 update-from-main merges`. Exit 0. `git for-each-ref` and `git status --porcelain` are the same before and after. `--sample-due auto` output has no `DORA` |
| Guard | `sdlc-scan-dora.test.mjs`: `inSandbox(process.cwd())` throws, and `inSandbox(repo)` does not |
| Old forms | `gate-forms-docs.test.mjs` (unchanged) passes on the edited template (AC11) |
| AC11, AC12 | manual: review reads the docs diff. S6's sweep is recorded in Progress |

## Validation

- `npm run verify` green, warnings ≤ 17.
- `npm run check:intent` PASS (feature with spec and plan; tests changed), or ROUTE with a reason recorded in `review.md`.
- `npm run e2e`: not needed — no `src/`, `e2e/` or UI path.
- Live check: not owed — no rule 1 or rule 2 path (no `src/scenes|ui`, `index.html` or `.claude/settings.json`). AC12 is a command `/review` can run itself; whether it calls for rule 3 is `/review`'s decision.

## Assumptions I made

- Spec B17's "`/intent` … step 3" is step 4 item 3 (`.claude/skills/intent/SKILL.md:69-81`), where `follows_up:` is written.
- "After 'Outcome'" (B9) is met by printing the section at the end of the report. This keeps it apart from §123's lines under Outcome, and no existing line moves.
- "Before `deliver` existed" means before §46's `npm run ship` (`f19bb2b`), which was renamed to `deliver` later. It is a constant in `dora-lib.mjs`, with a comment that cites the commit.
- A fix's restore and its charge time use its first deployment. An undelivered fix with `follows_up:` still marks a failure, charged to the §'s last delivery.
- "Fixes naming no cause … in the window" (B7) means delivered fixes whose deployment is in the window: the same set B8 uses.
- `foundProblem` fails `check:intent` for "fix only" as well as for a malformed value: one rule serves the scan and the check.
- Lead time comes from one all-parents `git log` walked in memory, not one range read per delivery. This gives the same `M^1..M^2` set with three git calls in total.
- A restore with no draft time or a negative duration is "no data" in its group, as B4 does for lead time.
- The grid doc keeps its `grid@0.1.1` stamp (a hand edit keeps the stamp, as `intents/README.md` → "Stamps" says).

## Progress

<!-- The implementer appends here, one entry per phase: date, commits, what
shipped, test counts, anything that diverged from the plan. Nothing above
this line is the implementer's to edit. -->

### 2026-12-21 — all subtasks (0-6), one phase

Commits: fe5bf3d (subtask 1, `found:`), cfaffd1 (dora-lib, dora-format, dora-io, wiring), the tests commit (dora-lib.test.mjs, sdlc-scan-dora.test.mjs), the docs commit (subtask 5). See `git log feat/125-dora-metrics`.

Shipped: `foundProblem` in `intent-check-lib.mjs`, called by `checkNamedFields` and `metadataProblems`; `scripts/dora-lib.mjs` (deployments, own commits, window, frequency, lead time, failures, restores, area/tier, limits, `computeDora`); `scripts/dora-format.mjs` (text, B11); `scripts/dora-io.mjs` (three read-only `git log` calls, 64 MB buffer); `sdlc-scan.mjs` gains the `found` field, `report.dora` and the printed section at the end; template, `intents/README.md`, `sdlc.md`, `/intent` (0.1.6 -> 0.1.7) and `/grid` (0.1.2 -> 0.1.3), and the empty `### DORA (from sdlc:scan)` table in `docs/sdlc-grid.md`.

Subtask 0: base `536a60e` (§124 merged); the cited lines were still where the plan says (small drift only). §111, §113, §123 not merged, so nothing depends on them. §124's `/intent` 0.1.6 was applied by taking +1.

Tests: `scripts/` 764 passed before the final run; full `npm run verify` green: 154 files, 2392 passed, 2 skipped; lint 17 warnings (cap 17, unchanged); `check:intent` PASS. New: 24 in `dora-lib.test.mjs`, 3 in `sdlc-scan-dora.test.mjs`, 6 `found:` tests across the two existing files. Four mutants tried on the lib (own-commit exclusion, anchor, recent boundary, percent threshold in the wrong file): the first three are killed; the fourth targeted the wrong file and was not run on `dora-format.mjs`.

Subtask 6 sweep (this repo, read-only): 90 deliveries (window 2026-08-18 -> 2026-12-21, 5.01 per week); lead time median 6.2 h, p25-p75 0.7-18.4 h, longest 16.8 d (§85), n=89, no data 1; change failure 8 of 90 (9%) from 10 follow-up fixes and 0 reverts, fixes naming no cause 12; restore (drafted proxy) median 12.2 h, n=22; found: none yet. These match the spec's figures at `4438e19` (about 86 deliveries, median about 6 h, 10 follow-ups naming 8 targets, 0 reverts). The text and `--json` output before the section/key are identical to the captures taken before the change (only a blank separator line is the section's own), and `--sample-due auto` prints the same. `sdlc:scan` takes about 14 s here, of which about 0.2 s is the DORA section (the rest is existing `isCommit` calls, unchanged).

Divergences: (1) the formatter is in `dora-format.mjs` from the start (the plan's fallback), its tests in `dora-lib.test.mjs`; (2) `README.md` has no `sdlc:scan` text, so nothing moved out of Known simplifications; the `found:` and DORA text is documented in `intents/README.md`, `sdlc.md` and the skills; (3) "recent" is measured against `now`'s instant, not the date's midnight; (4) the `byHand` limit and the window's clamp both read the in-window deployments only.

### 2026-12-21 — round 1 rework (review F1-F8)

Commits: e8a2bbb (code, tests), and the commit carrying this entry. See `git log feat/125-dora-metrics`.

Fixed: F1 a (no code change; the compact split line already carries what the amended B14 lists). F2 a: the accepted lead times (stamped, date-only) now treat a negative duration as no data (`leadOf`); one test (`treats a negative duration as no data in every group`) covers the commit lead, both accepted lead times and both restore groups, one covers the fallback charge. F3: fix §4 carries `found: 2026-12-09T10:00Z` in the AC10 repo and the test asserts `dora.restore.found.n === 1`. F4: AC10 asserts the areas (§1 game, §3 tooling, §5 game). F5: AC10 gets §6 (a fix) whose `intent.md` is added, removed and added again; the proxy restore is 264 h, from the first add. F6: `2026-02-30` added to the malformed `found:` list. F7: `feat('9', { followsUp: '7' })` case (no failure); in AC10 `Merge §5: five` sits on the `side` line and reaches `main` only through `Merge origin/main into main (…)`'s second parent, and §5 is asserted in `deployments`. F8: `rate(k, n, noun)` prints `8 of 90 deliveries (9%)`, used by the totals and the split lines; test added.

Tests: `npm run verify` green, 154 files, 2396 passed, 2 skipped; lint 17 (cap 17); `check:intent` PASS (14 files, 904 lines). New: 4 in `dora-lib.test.mjs` (feature follows_up, fallback charge, negative durations, word order inside the rate test), 1 in `sdlc-scan-dora.test.mjs`; AC10's repo has five deliveries now (§1, §3, §4, §5, §6).

Mutants (each run once on the full suite, restored by copy, `git status --short` clean): M7 killed by scan-lib "flags a malformed found: on a fix"; M8 killed by sdlc-scan-dora "counts the deliveries…"; M9 killed by sdlc-scan-dora "measures a proxy restore from the oldest add of intent.md"; M11, M12 killed by dora-lib "treats a negative duration as no data in every group"; M13 killed by "charges a follow-up whose target was delivered only after it…"; M14 killed by "does not count a feature's follows_up: as a failure"; M17 killed by sdlc-scan-dora "counts the deliveries…"; two more of my own (accepted lead, stamped and date-only, negative kept) killed by the negative-durations test.

Divergences: none from the plan.

- 2026-12-22, review round 2 rework (commit ada1cf3): F1 `dora-lib.test.mjs` "keeps an accepted lead time of zero" (stamped equal to delivery, date-only same day, both `[0]`); F2 "prints the counts of a section with 20 deliveries" (totals line `: k of n deliveries (p%) · from`, split line `failure k of n deliveries`); F3 a each accepted lead-time group has `noData` (negative values left out), printed `, no data k` by `withCounts`, in `--json`; the F2 a (3) test asserts `noData: 1` in both; F4 a the `RECENT_DAYS` comment now says `now`, F2 a (1). Mutants, full suite: M20 and M21 killed by the F2 test, M22 and M24 by the F1 test, dropping the stamped noData count killed by two tests, dropping the date-only count by the F2 a (3) test; each restored by copy. `npm run sdlc:scan` real figures unchanged (no negative accepted lead time in this repo, so no new "no data" text). 154 files, 2398 passed, 2 skipped, lint 17 warnings. No divergence from the plan. Not pushed (branch predates §112).

- 2026-12-22, review round 3, F1 fixed by hand (commit 2e4187f): the "20 deliveries" test in `dora-lib.test.mjs` now asserts `acceptedDateOnly.noData` is 0, `acceptedStamped.noData` is 1 and the date-only printed line has no "no data". M32 (line 248 date-only filter `days` to `stamped`) fails that test (28 passed, 1 failed on the file), restored by copy. 154 files, 2398 passed, 2 skipped, lint 17 warnings. Not pushed (branch predates §112).
