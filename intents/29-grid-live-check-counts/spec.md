<!-- generated-by: heraklios/spec@0.1.0 -->
# §29 spec — Count live checks in the SDLC scan and grid

Accepted intent: [intent.md](intent.md)

Written against `main` at `d2f67c4`.

The spec decides **what** gets built. It points at the policy and the scripts
and records the decisions that have no other home. The owner answered the
intent's open design questions on 2026-12-12; those answers are recorded
below as decided (D1–D4) and are not reopened.

## Sources that apply

| Source | What it settles |
| --- | --- |
| `REVIEW-POLICY.md:70` "Live checks" | When a check is owed: "`/review` sets `live-check: owed` when any of: …" rules 1–3; "Otherwise `live-check: not-needed`." |
| `REVIEW-POLICY.md:86-93` "When the smoke suite stands in" | "Then `/review` sets `live-check: not-needed`, naming the scenario and the run." The header value is the same as any other not-needed review. |
| `REVIEW-POLICY.md:101-105` "Who records it" | "`live_checked: <date>` in `metadata.yml` … If it finds a defect, leave the date empty and send the change back to rework (or open a fix intent if the defect is out of scope)." |
| `REVIEW-POLICY.md:224-283` "The report" | The header block (`verdict:` … `live-check: owed \| not-needed`) and the round rule: "the current round's header and report go at the top, earlier rounds move below a `# Round N (history)` heading with their header fields turned into list items, so the scan reads only the current verdict". |
| `REVIEW-POLICY.md:50` "Against rubber-stamping" | The section the live-check reading belongs beside: sampling and "Quality per tier", both counted by `npm run sdlc:scan`. |
| `scripts/intent-check-lib.mjs:285-293` `parseReviewHeader` | "The current round's header of a review.md: the `key: value` lines before its first `## ` section." It stops at `/^## \|^# Round\b/` and keeps every `^([a-z][\w-]*):` key, so a new `live-check-defect:` key is read with no change to it. |
| `scripts/intent-check-lib.mjs:257-277` `checkLiveCheck` | `check:intent` fails "A live check is owed and not recorded" before merge; it treats a `live_checked` that is not empty as recorded (`parseGate(...).state !== 'empty'`). |
| `scripts/scan-lib.mjs:149-159` `parseReviewFields` | Reads `verdict`, `tier`, `round`, `sampled` with its own `^key:` regex and `run` through `parseReviewHeader`. It stays (D3). |
| `scripts/scan-lib.mjs:85-86` `qualityByTier` | The window rule the other counts use: only intents with `mergedInWindow(i)` count. |
| `scripts/sdlc-scan.mjs:22`, `:107-110` | The window itself: `since = --since ?? isoDaysAgo(365)`; `mergedInWindow` is "`merged:` resolves to a commit whose date `>= since`". |
| `.claude/skills/auto/SKILL.md:275-277` step 7 | "Defect: the owner describes it and says to rework. Resume the implementer with that description and continue the loop at step 5 (it is the next round, against the same cap)." |
| `.claude/skills/review/SKILL.md:87-100` step 4 | Where `/review` decides `live-check:`; the new field's instruction goes beside it. |
| `docs/sdlc-grid.md:19-20` | Test and Deploy rows; Deploy already cites "Live checks owed and recorded before merge, enforced by `check:intent` (§28)". |
| `README.md` "Known simplifications" | None: this is process, no game rule. |
| `docs/research/` | Not involved: digital-only process. |

## Decided by the owner (2026-12-12)

- **D1 — the defect record is a review header line.** The rework round's
  `review.md` header gets `live-check-defect: yes`, written by the
  coordinator when the owner reports a live-check defect. It is read with
  the existing `parseReviewHeader`. Reviews without it count as "not
  recorded".
- **D2 — once per intent.** An intent with a live-check defect in any round
  counts as one.
- **D3 — only the live-check fields go through `parseReviewHeader`.**
  `parseReviewFields` keeps reading `verdict`, `tier`, `round`, `sampled` as
  today.
- **D4 — the window** is the one `sdlc:scan` already uses: `mergedInWindow`
  (`scripts/sdlc-scan.mjs:107-110`).

## Behaviour

### The record

- **B1 — the field.** A review header may carry one line
  `live-check-defect: yes`, in the header block after `live-check:`. `yes`
  is its only value; when there is no defect the line is absent (there is no
  `no`). It is written in the header of the review round that follows a live
  check in which the owner reported a defect and sent the change back to
  rework (D1).
- **B2 — who writes it.** The coordinator writes it while writing that
  round's `review.md`: in an `/auto` run, step 5 item 4 after a step 7
  "Defect"; by hand, `/review` when the owner has said the previous round's
  live check found a defect. The implementer and the reviewer subagent never
  write it.
- **B3 — it is carried forward (proposed; see Open question Q1).** Once a
  round's header holds `live-check-defect: yes`, every later round of the
  same intent keeps the line in its header. The round moved below
  `# Round N (history)` keeps it as the list item `- live-check-defect: yes`,
  like the other fields. So the current header alone answers "did any
  round's live check find a defect", and `parseReviewHeader` (which stops at
  the first `# Round`) is enough (D2, D3).
- **B4 — a defect sent to a fix intent instead** (the policy's "or open a
  fix intent if the defect is out of scope") is not recorded by this field;
  the fix intent's `follows_up:` already links it, and the existing
  per-tier follow-up count covers it.

### The scan

- **B5 — who counts.** The live-check counts cover the merged intents in the
  window (D4): `mergedInWindow(i)` true, the same set `qualityByTier`
  counts. An intent without `review.md` is in no bucket (none exists today).
- **B6 — the live-check buckets**, from the current header's `live-check:`
  (read by `parseReviewHeader`, D3): `owed`; `not-needed`; and **not
  recorded** for a review with no `live-check:` line or any other value
  (§26, §27 and §30 today). Not recorded is never counted as not-needed.
- **B7 — owed with a date.** Of the `owed` intents, how many have
  `live_checked:` recorded (`parseGate(...).state === 'recorded'`, owner or
  `by-agent`).
- **B8 — merged without a live check, by name.** Every intent in B5 whose
  current header says `owed` and whose `live_checked:` is not recorded
  (empty or malformed) is listed by `§id`, with the line
  "merged with a live check owed and no `live_checked:` date". An empty list
  prints `none`. A malformed date also still shows under "Metadata
  problems" (`metadataProblems`, unchanged).
- **B9 — defects, once per intent.** Of the `owed` intents, the scan counts
  three buckets from the current header's `live-check-defect:`:
  - **defect** — the value is `yes`;
  - **no defect recorded** — the line is absent and the review was written
    after the convention existed (Interpretation I1);
  - **not recorded** — the line is absent and the review predates the
    convention.
  An intent counts once, whatever its round count (D2, B3).
- **B10 — a bad value.** A `live-check-defect:` value other than `yes`
  counts as no defect and is listed by `§id` and value under "Metadata
  problems", like a malformed gate, so a typo is seen rather than silently
  dropped.
- **B11 — output.** The text report gains a section
  `## Live checks (merged intents in the window)` with one line of counts
  (owed · owed with `live_checked:` · not-needed · not recorded) and one
  line of defect counts (defect · no defect recorded · not recorded), then
  the B8 list. `--json` gains a `liveChecks` object with the same numbers
  and the B8 ids. `--sample-due` output is unchanged.
- **B12 — the smoke-suite stand-in is not distinguished.** The header of a
  review where the smoke suite stood in says `live-check: not-needed`, like
  any other (`REVIEW-POLICY.md:91`); the only trace is prose in its
  `## Live check` section (§75's is the one case on `main`:
  `intents/75-devhook-split/review.md:98` "**Why the smoke suite stands
  in.**"). The scan does not parse prose, so these count as `not-needed`.
  Whether to add a header marker is Open question Q2.
- **B13 — nothing else changes.** `parseReviewFields`, the per-tier and
  per-run counts, sampling and the `reviews` list keep their output exactly.

### The documents

- **B14 — `REVIEW-POLICY.md`.** "The report" template shows the optional
  `live-check-defect: yes` line under `live-check:`, with one sentence on
  when it is written and that it is carried forward (B1, B3). "Live checks"
  → "Who records it" says that a defect sent back to rework is recorded in
  the next round's header as `live-check-defect: yes`. "Against
  rubber-stamping" gains a bullet for the live-check reading (B16).
- **B15 — the skills.** `/review` step 4 and step 0 (round handling) say when
  to write the line and to carry it forward; `/auto` step 7 "Defect" and
  step 5 item 4 say the coordinator writes it in the next round's header.
  Each skill's `version:` and the stamp it tells writers to copy are bumped
  (the `/review` bump is what I1 keys on). `/grid` step 3 says to copy the
  scan's live-check lines into the grid and apply B16. These are doc edits
  the plan must make; no code enforces them.
- **B16 — the grid.** `docs/sdlc-grid.md` shows the raw counts (not rates):
  under Measures, a "Live checks" table with one dated row (window, owed,
  owed with date, not-needed, not recorded, defect, no defect recorded,
  defect not recorded, merged without one), and the Deploy row's Evidence
  cites it. Beside it, the reading against rubber-stamping: owed checks that
  find no defect over about ten recorded checks (defect + no defect
  recorded ≥ 10, defect = 0) are a reason to narrow when a live check is
  owed; a defect found is evidence the checks earn their keep; any name in
  the B8 list means a merge happened without one and is read first. The
  reading is a prompt for the owner, never an automatic rule change.

## Interpretations

- **I1 — "older reviews" (D1).** A review counts as predating the
  convention when its `generated-by: heraklios/review@<version>` stamp is
  below the `/review` version that first carries the B15 instruction, or it
  has no stamp; at or above it, an absent line means "no defect recorded".
  Reason: the stamp is what the writing skill knew, it lives in the file
  itself, and it keeps the scan pure (no git lookup of §29's own merge). The
  plan names the version. Code comment at the implementation site.
- **I2 — "any round" (D2) with a header-only parser (D3).**
  `parseReviewHeader` stops at the first `# Round` (`intent-check-lib.mjs:288`),
  so a defect line in a history round is invisible to it. B3 resolves this by
  carrying the line forward rather than by reading history rounds, which
  would need the second parser the intent's Constraints rule out ("reuse
  §28's `parseReviewHeader` rather than a second parser"). Flagged as Q1.
  Code comment at the implementation site.
- **I3 — "found a defect" is the owner's report, not the review's.** A
  finding the reviewer makes in the round after a live check is not a
  live-check defect; only the owner's reported defect sets the field.

## Acceptance criteria

Unit tests go in `scripts/scan-lib.test.mjs` (in vitest's include,
`vitest.config.ts:13`), on a new pure function in `scripts/scan-lib.mjs`
fed fixture intents, the way `qualityByTier` is tested.

- **AC1 (B5, B6)** — owed, not-needed and not recorded are counted only for
  intents where `mergedInWindow` is true; a review with no `live-check:`
  line, and one with a junk value, land in "not recorded", never
  "not-needed". (test: `scan-lib.test.mjs`)
- **AC2 (B6)** — a `live-check: owed` that appears only in a
  `# Round N (history)` list item or in the report body below `## ` is not
  read as the current value. (test: `scan-lib.test.mjs`)
- **AC3 (B7, B8)** — an owed intent with `live_checked: 2026-10-20` and one
  with `2026-10-20 by-agent` both count as "with a date"; an owed intent
  with an empty or malformed `live_checked:` is listed by id; an owed intent
  outside the window is neither counted nor listed. (test:
  `scan-lib.test.mjs`)
- **AC4 (B9, D2, I1)** — `live-check-defect: yes` in the current header
  counts one defect for that intent whether its `round:` is 2 or 3; an
  absent line counts "no defect recorded" under a stamp at or above the
  I1 version and "not recorded" under a lower stamp or none; a not-needed
  intent is in no defect bucket. (test: `scan-lib.test.mjs`)
- **AC5 (B3)** — a three-round fixture where round 2's header had the line
  and round 3's header carries it counts one defect; the same fixture with
  the line only in the round-2 history list item counts none, documenting
  that carrying forward is required. (test: `scan-lib.test.mjs`)
- **AC6 (B10)** — `live-check-defect: no` (or any other value) counts no
  defect and is reported with its id and value. (test: `scan-lib.test.mjs`)
- **AC7 (B13)** — the existing `scan-lib.test.mjs` tests pass unchanged,
  and `parseReviewFields` still returns exactly `verdict`, `tier`, `round`,
  `sampled`, `run`. (test: the unchanged suite)
- **AC8 (B11)** — on `main` at the build commit, `npm run sdlc:scan` prints
  the new section and `npm run sdlc:scan -- --json` has `liveChecks`; with
  today's data the counts read owed 43 · with date 43 · not-needed 15 · not
  recorded 3 (§26, §27, §30), merged without one: none, defects 0 and every
  owed check "not recorded" (no review carries the field yet). The numbers
  move by whatever merges before the build. (manual check: the reviewer runs
  both commands and compares with a hand count, as the baseline above was
  made, against `parseReviewHeader`/`parseGate` over `intents/*`)
- **AC9 (B14, B15)** — `REVIEW-POLICY.md` "The report", "Live checks" and
  "Against rubber-stamping", `/review` steps 0 and 4, `/auto` steps 5 and 7,
  and `/grid` step 3 say what B14–B15 say, and each changed skill's version
  and stamp are bumped. (manual check: the reviewer reads the diff against
  B14–B15)
- **AC10 (B16)** — `docs/sdlc-grid.md` has the Live checks table with one
  row copied from the AC8 run, raw counts only, the reading text, and the
  Deploy row citing it. (manual check: compare the row with the AC8 output)
- **AC11** — `npm run verify` passes, and `npm run check:intent` passes on
  the branch. (`verify`; `check:intent`)

## Non-functional

- **Engine/presentation split:** not touched. All logic is in
  `scripts/scan-lib.mjs` (pure, tested); `scripts/sdlc-scan.mjs` only
  gathers the files and prints. Flat-text parsing, no YAML dependency.
- **Save format:** unchanged.
- **Undo boundaries:** none.
- **AI / harness:** none. `check:intent` is unchanged: it ignores the new
  key, and the merge rule (owed needs `live_checked:`) stays as §28 made it.
- **Live check:** no path from the live-check list is touched, and nothing
  in it is runtime-only, so `/review` should find `live-check: not-needed`
  unless the plan adds something.

## Out of scope

- Backfilling `live-check-defect:` into existing reviews, or reconstructing
  past defects from history prose (§33's and §35's resolutions mention
  re-checks; not mined).
- Reading `# Round N (history)` blocks (I2, unless Q1 says otherwise).
- Moving `verdict`, `tier`, `round`, `sampled` onto `parseReviewHeader` (D3).
- Making `check:intent` validate `live-check-defect:`.
- A header marker for the smoke-suite stand-in (Q2).
- Rates, trends or thresholds computed by the scan; the B16 reading is the
  grid's and the owner's.
- A full `/grid` refresh of the other stages; only the live-check additions.

## Open questions for the owner (answer at spec acceptance)

- **Q1 — carry forward or read history?** D1–D3 together mean a defect line
  written in round 2 drops out of the current header when round 3 is
  written, unless it is carried forward. This spec proposes carrying it
  forward (B3), which keeps one parser. The alternative is that the scan
  also reads the `- live-check-defect: yes` list items under every
  `# Round N (history)`, which needs a second, history-reading parser.
  Accepting the spec as written accepts B3.
- **Q2 — the smoke-suite stand-in.** The scan cannot tell a stand-in
  not-needed from any other (B12). If you want it counted, a header marker
  is needed (for example `live-check-by: e2e`), which is a change to the
  report format beyond D1. This spec leaves it out.

## Assumptions I made

- **A1 — the boundary for "older reviews" is the `/review` stamp version
  (I1)**, not §29's merge date or "every review without the line". Reason:
  without a boundary, every post-§29 review that found nothing would read
  "not recorded" forever, and the B16 reading would have no denominator.
- **A2 — `yes` is the only value and absence means no defect** (from the
  I1 version on), so a reviewer never has to write a `no` it cannot know:
  the review is written before the live check runs.
- **A3 — a bad value is reported, not fatal** (B10): the scan is a report,
  and `check:intent` is where merges are stopped.
- **A4 — the defect buckets count only `owed` intents**; a not-needed
  review has no live check to find anything.
- **A5 — the grid gets a dated row now** (B16) from the build commit's
  scan, so the outcome "`/grid` shows those counts" is visible on merge, not
  only at the next quarterly refresh; the skill change makes later refreshes
  keep it.
- **A6 — the reading also goes into `REVIEW-POLICY.md` "Against
  rubber-stamping"** (B14), because the grid cites the policy for the other
  rubber-stamping measures.
- **A7 — "about ten"** is ten owed checks with a recorded outcome (defect +
  no defect recorded), matching the intent's "over, say, 10 changes".
