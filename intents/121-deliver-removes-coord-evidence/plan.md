<!-- generated-by: heraklios/build-plan@0.2.0 -->
# §121 plan — Delivery also removes the coordinator's live-check re-run folders

Intent: [intent.md](intent.md)

Approved before any code exists. If the plan turns out wrong mid-execution,
stop, fix the plan, and re-approve — don't push through.

## Goal

`liveCheckFolders(id, names)` also picks `<id>-r<n>-coord`, so `npm run deliver` deletes the coordinator's re-run folder along with the checker's, and its dry run names both. `/live-check` step 2 names that folder, so the convention is written where it is made.

## Risks

- **Over-matching.** The new pattern must still reject:
  - another intent's folders (`1<id>-r1-coord`, `<id>0-r1-coord`);
  - other suffixes (`<id>-r2-old`, already in the unit test; `<id>-r1-notes`; `<id>-r1-coordx`);
  - a missing round number (`<id>-r-coord`, `<id>-rx-coord`).
  Use one anchored pattern, `^<id>-r\d+(-coord)?$`.
- **Tests that pass whatever the code does.** The unit test must include a `-coord` name that is picked *and* lookalikes that are not. The delivery test must create a real `51-r1-coord` folder and assert it is gone and named. A pattern left unchanged then fails both.
- **§109 behaviour regresses:** a folder that can't be deleted is reported for the owner and the run goes on; a dry run deletes nothing; plain files are never picked. These existing tests stay unchanged and green.
- **Stale line citations.** Re-read below at `9d83754`.
- **Lint cap 17.** One regex and two test lines; no new warnings. `scripts/deliver-lib.mjs` (241 lines) stays far under 500. Test files are outside the size budget.

## Verified against the codebase

Re-read on `main` at `9d83754`.

- `scripts/deliver-lib.mjs:236-241` — `liveCheckFolders(id, names)`. It returns `[]` for a non-digit id, otherwise filters `names` by `^${id}-r\d+$`. Its doc comment names `<id>-r<round>`.
- `scripts/deliver-evidence.mjs:1-3` — the header comment gives the path as `live-checks/<id>-r<n>` and says the choice of names is `liveCheckFolders`'s. `:10-19`: `evidenceFolders` lists only directories (`isDirectory()`) and passes their names to `liveCheckFolders`. `:22-34`: `removeEvidence` deletes each, and reports one that resists as "delete … by hand".
- `scripts/deliver.mjs:365-367` — the dry run's "would delete live-check evidence <names>" comes from the same `evidenceFolders`.
- `scripts/deliver-lib.test.mjs:313-321` — `describe('liveCheckFolders')`, "picks only the folders the id owns". Its names include `'100-r2-old'` and `'100-notes'`, and it expects `['100-r1', '100-r2']`.
- `scripts/deliver.test.mjs:232-254` — "deletes the intent's live-check evidence folders and no other, and a dry run only says so (§109)". It creates `51-r1`, `5-r1` and `510-r1`, plus a plain file `51-r2`. It asserts the dry-run text and that only `51-r1` is deleted.
- `.claude/skills/live-check/SKILL.md:40` — "Evidence folder: `../heraklios-wt/live-checks/<id>-r<round>/`". `:49`: "`npm run deliver` deletes it on delivery". `:62-66`: step 2 re-runs "with the agent's setup … `HERAKLIOS_SAVES_DIR` set to a temporary folder under the evidence folder", and names no output folder.

## Where this goes

- **Modules touched:**
  - `scripts/deliver-lib.mjs` (the pattern and its doc comment);
  - `scripts/deliver-evidence.mjs` (header comment);
  - `scripts/deliver-lib.test.mjs` and `scripts/deliver.test.mjs` (tests);
  - `.claude/skills/live-check/SKILL.md` (steps 1 and 2).
- **New modules:** none.
- **Why there:** the names an intent owns are decided in one pure function, which `deliver-evidence.mjs`'s I/O and the dry run already share (`docs/architecture.md` principle 6, one source of truth). The skill is where the coordinator's re-run folder is made.
- **Budget lines:** none.

## Subtasks

1. **Failing-first tests, then the pattern.**
   - **The unit test:** add `'100-r1-coord'` and `'100-r2-coord'` (picked), plus `'1100-r1-coord'`, `'100-r-coord'`, `'100-rx-coord'`, `'100-r1-coordx'` and `'100-r1-notes'` (not picked), to `liveCheckFolders`'s test. The expected list becomes `['100-r1', '100-r2', '100-r1-coord', '100-r2-coord']`, in input order.
   - **The delivery test:** in `deliver.test.mjs`'s §109 test, also create `51-r1-coord` (deleted, and named by both the dry run and the real run) and `151-r1-coord` (kept).
   - **The pattern:** `^${id}-r\d+(-coord)?$`. Update the doc comments in `deliver-lib.mjs:236` and `deliver-evidence.mjs:1-3`.
   - `npm run verify` green.
2. **The skill.** In `live-check/SKILL.md`:
   - step 1's evidence-folder line names the coordinator's sibling folder;
   - step 2 says the re-run goes to `../heraklios-wt/live-checks/<id>-r<round>-coord/`, with its `HERAKLIOS_SAVES_DIR` under that folder;
   - say that `npm run deliver` deletes both.
   - If the Codex twin (`.codex/`) of this skill or of the live checker repeats the folder name, keep it in step.

## Tests

- **Failing first** (`deliver-lib.test.mjs`, "picks only the folders the id owns", extended): it fails today, because `100-r1-coord` and `100-r2-coord` are not picked.
- **Failing first** (`deliver.test.mjs` §109 test, extended): `51-r1-coord` exists after the real run today. After the fix it is gone, and the dry run's line contains `51-r1-coord`.
- **Mutants:**

  | Mutant | Killed by |
  | --- | --- |
  | `(-coord)?` dropped | both tests |
  | `$` anchor dropped | `100-r1-coordx`, `100-r1-notes` and `100-r2-old` would be picked; the unit test |
  | `-coord` → `-\w+` | `100-r1-notes` and `100-r2-old`; the unit test |
  | `\d+` → `\d*` | `100-r-coord`; the unit test |
  | `^` dropped | `1100-r1-coord`; the unit test, and `151-r1-coord` in the delivery test |

- The other §109 tests ("cannot delete … left for the owner", a missing `live-checks/`) run unchanged.

## Validation

- `npm run verify` green, lint at the cap of 17 or below.
- `npm run check:intent` PASS.
- No e2e: no `src/`, `e2e/` or scene path changes.
- Live check: none owed. No path in the rule changes, and the delivery test drives the real `npm run deliver` against a sandbox.

## Assumptions I made

- **The order.** `liveCheckFolders` keeps the input order (it is a filter), so the dry run lists folders in directory order, as today.
- **The Codex twin.** Only edit a `.codex/` file if it repeats the evidence-folder name; otherwise it is out of scope.

## Progress

<!-- The implementer appends here, one entry per phase: date, commits, what
shipped, test counts, anything that diverged from the plan. Nothing above
this line is the implementer's to edit. -->

### 2026-12-21 — implementation

- Commit `8b93569`: tests extended failing-first (both failed before the fix), pattern `^${id}-r\d+(-coord)?$`, doc comments in `deliver-lib.mjs` and `deliver-evidence.mjs`, `live-check/SKILL.md` steps 1 and 2. Subtasks 1 and 2 share one commit. No `.codex/` file repeats the folder name, so none changed.
- `npm run verify` green: 140 files, 2200 passed, 2 skipped; lint cap 17 unchanged. `npm run check:intent` PASS.
- Mutants (run on the two script test files): `(-coord)?` dropped, killed by both tests; `$` dropped, by the unit test; `-coord` to `-\w+`, by the unit test; `\d+` to `\d*`, by the unit test; `^` dropped, by both tests.
- Divergence: none.

### 2026-12-21 — round-1 rework

- F1 and F2: `live-check/SKILL.md` steps 1 and 2 reworded (the `-coord` folder is created in step 2 and holds everything the re-run writes). F3: `deliver/SKILL.md` names `<id>-r<n>` and `<id>-r<n>-coord`. F4: the §109 test asserts `51-r1-coord` survives the dry run. F5 left alone.
- `npm run verify` green: 140 files, 2200 passed, 2 skipped; lint 17 warnings (cap 17). `npm run check:intent` PASS.
