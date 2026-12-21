<!-- generated-by: heraklios/intent@0.1.5 -->
# §125 — `sdlc:scan` reports the four DORA metrics from the project's own records

**Type:** feature
**Originator:** the owner ("Could I compute DORA metrics on this project?")
**Source:** this conversation (2026-12-21)

## Problem

The owner wants the standard DORA measures (deployment frequency, lead time
for changes, change failure rate, time to restore) for heraklios, and today
nothing computes them. Most of the raw data already exists, scattered:

- **Deployments:** 109 first-parent merges on `main` since 2026-07-16, each a
  `deliver` run (merge, verify, push); 82 intents carry a `merged:` hash.
- **Lead time:** the branch's first commit, the gates in `metadata.yml`
  (`intent_accepted`, `plan_approved`), the merge commit, and since §110 a
  `delivered:` stamp (on 1 intent so far). Gates before §110 are dates
  without a time.
- **Failures:** 10 fix intents name their cause with `follows_up: <id>`;
  1 revert on `main`. `sdlc:scan` already counts follow-ups and reverts by
  tier and run kind.

Two things are missing outright:

- **The real release is not recorded.** Updating `heraklios-stable` (the
  owner's playable copy) is the closest thing to a production deploy, and it
  leaves no trace in the repository.
- **Nothing records when a defect was found**, only when it was fixed, so
  "time to restore" can today only be "time to fix", counting idle days.

## Outcome

- `npm run sdlc:scan` prints a DORA section over its window: deployment
  frequency, lead time (median and spread), change failure rate and time to
  restore, each stating what it counts as a deployment, a failure and a
  restore, and how many data points it rests on.
- The figures can be split game vs. kit tooling (and by tier), as the scan
  already splits other counts.
- An update of `heraklios-stable` leaves a record the scan can read, and a fix
  intent can carry when its defect was found, so the two weak measures become
  measurable from then on. Old data is reported with its known limits (date-only
  gates, no found time), never silently mixed.
- `--json` carries the same numbers; `docs/sdlc-grid.md` cites them under
  Deploy and Maintain.

## Constraints

- Tooling only: `scripts/` (pure logic in `scan-lib.mjs` with tests, git in
  the CLI), the metadata template, the `/grid` skill and the docs that
  describe new fields. No `src/` change.
- `scan-lib.mjs` is 210 lines and `sdlc-scan.mjs` 186; a new pure module is
  likely (file ≤500, function ≤80, lint cap 17 never raised).
- Read-only: the scan never fetches, pushes or writes; a new record (the
  stable update, the found time) is written by the step that causes it.
- Existing metadata stays valid; `check:intent` accepts old files without the
  new fields.
- Links, not blockers: §113 changes how `deliver` merges and pushes (a
  deployment's definition), §123 adds update merges that must not count as
  deployments, §124 changes `review.md`'s layout (the scan reads it).

## Type-specific questions

### Feature
- **Users:** the owner (and any maintainer) judging how the workflow performs;
  `/grid`.
- **Rulebook basis:** digital-only — no print rule.
- **Known simplification it removes:** none.
- **Open design questions:**
  1. What counts as a deployment: a merge on `main` pushed to origin, an update
     of `heraklios-stable`, or both reported separately?
  2. Lead time from what: first commit on the branch (DORA's definition),
     `intent_accepted`, or both?
  3. What counts as a failure: a later fix with `follows_up`, a revert, a red
     `verify` on `main` after a merge, a `sample-result: found`, or a set of
     these?
  4. How the found time is recorded (a `found:` field on a fix intent, the
     intent's draft time as a proxy, or both) and how the stable update is
     recorded (a tag, a log file in the repo, or a line in `OVERVIEW.md`).
  5. Window and grouping: the scan's window, per week or month, and the
     game/tooling split by paths or by intent.
  6. Small numbers: how to show a rate resting on ~10 events (counts beside
     rates, no percentage under a threshold?).

## Assumptions I made

- Feature, not adjustment: a new metric module, new metadata fields, a skill
  and docs, past 5 files / 60 lines.
- Tier left empty for the path table (likely Attested: `scripts/` and docs,
  unless a skill edit raises it).
- The counts above are from `git log --first-parent --merges main` and a grep
  of `intents/*/metadata.yml` on main at 0c75a19.
- No external DORA tool or service: the numbers come from git and the
  metadata only.
