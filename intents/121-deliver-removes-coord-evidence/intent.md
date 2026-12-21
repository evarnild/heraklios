<!-- generated-by: heraklios/intent@0.1.5 -->
# §121 — Delivery also removes the coordinator's live-check re-run folders

**Type:** fix
**Originator:** the owner, after delivering §115, §117 and §119 ("draft the intent for the coord folder cleanup")
**Source:** this conversation. Five `<id>-r<n>-coord` folders were left behind and deleted by hand on 2026-12-21.

## Problem

`npm run deliver` deletes an intent's live-check evidence (§109), but only folders named exactly `<id>-r<n>`. `/live-check` step 2 has the coordinator re-run two of the checker's steps "with the agent's setup". The skill doesn't say where that run's output goes, and in practice it goes to a sibling folder, `live-checks/<id>-r<n>-coord/`.

Delivery never matches those folders, so they pile up. After §115, §117 and §119 were delivered, five were left: `115-r3-coord`, `117-r2-coord`, `117-r3-coord`, `119-r2-coord` and `119-r3-coord`. The owner had to approve deleting them by hand.

## Outcome

- Delivering §N deletes `live-checks/<N>-r<n>-coord` along with `<N>-r<n>`. The dry run names both.
- No other folder is touched:
  - not another intent's, such as `1<N>-r1-coord` or `<N>0-r1`;
  - not a plain file;
  - not a name that only looks similar, such as `<N>-r1-notes` or `<N>-rx-coord`.
- `/live-check` step 2 names the re-run's folder, `<id>-r<round>-coord/`, so the name delivery matches is the one the skill writes.

## Constraints

- §109's behaviour holds:
  - a folder that can't be deleted is reported as "delete … by hand" and does not stop the run;
  - a dry run deletes nothing;
  - a missing `live-checks/` gives no folders.
- The change is in `scripts/deliver-lib.mjs`'s `liveCheckFolders`, which owns the pattern, and `.claude/skills/live-check/SKILL.md` step 2. No game code is involved.
- The runbook's rule stands: an artefact worth keeping is copied to a committed folder before delivery.

## Type-specific questions

### Fix
- **What broke:**
  - **Observed:** delivery leaves `live-checks/<id>-r<n>-coord/` behind.
  - **Expected:** delivery removes every live-check folder the intent's run created.
- **Since when:** §109 (ecddd53, "deliver deletes the intent's live-check evidence folders"). Its pattern `^<id>-r\d+$` predates the `-coord` convention, which the skill never wrote down.
- **Impact:**
  - disk clutter outside the repo, a few MB per delivered intent;
  - an owner step to clean it up.
  - No game, save or repository state is affected.
- **Reproduction:** create `heraklios-wt/live-checks/51-r1/` and `51-r1-coord/` in the `deliver.test.mjs` sandbox, then run the delivery. `51-r1` is deleted and `51-r1-coord` stays.
- **The test that will fail first:** `scripts/deliver.test.mjs`, "deletes the intent's live-check evidence folders and no other, and a dry run only says so (§109)", extended with a `51-r1-coord` folder that must be deleted and named, beside the decoys that must stay (`151-r1-coord`, `51-r1-notes`). A `liveCheckFolders` unit case also covers this in `deliver-lib`'s tests.

## Assumptions I made

- **The suffix is exactly `-coord`.** That is the only one used so far. A wider pattern, `<id>-r<n>-*`, would also catch folders not made by a run, so it is left out.
- **The skill's text change is part of the fix.** Otherwise the convention stays unwritten and the next coordinator could choose another name.
- **`follows_up: 109`.** §109's pattern is where the gap is, though the `-coord` convention came after it.
