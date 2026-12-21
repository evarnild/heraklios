<!-- generated-by: heraklios/review@0.3.0 -->
# §121 review: Delivery also removes the coordinator's live-check re-run folders

verdict: rework
tier: reviewed
reviewed-commit: b36e4f5
round: 1
sampled: yes
run: auto
live-check: not-needed
diff-read: not-needed

- **Tier: Reviewed.** `.claude/skills/live-check/SKILL.md` is a Reviewed path. The `scripts/**` files alone would be Attested.
- **Verdict: `rework`.**
  - The reviewer found the fix correct, with all five of the plan's mutants killed on the full suite, and gave `escalate` only for the Reviewed path.
  - The second reading objected to two of the skill hunks (H1, H3). An objection is a finding, so the verdict is `rework`.
  - Both are mechanical. Two small LOWs from the review go with them.
- **`sampled: yes`:** `npm run sdlc:scan -- --sample-due auto --exclude 121` printed "nth approved auto change = 48, every 3, sampled: yes". A post-merge full read is due.

## The change

- **`scripts/deliver-lib.mjs:239`:** `liveCheckFolders`' pattern changes from `^<id>-r\d+$` to `^<id>-r\d+(-coord)?$`, and the doc comment says so. Outcome 1, plan subtask 1.
- **`scripts/deliver-evidence.mjs`:** the header comment names `<id>-r<n>-coord`.
- **`scripts/deliver-lib.test.mjs`:** two `-coord` names that are picked, and five lookalikes that are not (`1100-r1-coord`, `100-r-coord`, `100-rx-coord`, `100-r1-coordx`, `100-r1-notes`). Outcome 2.
- **`scripts/deliver.test.mjs`** (the §109 test): a real `51-r1-coord`, named by the dry run and by the real run and deleted, and `151-r1-coord`, kept.
- **`.claude/skills/live-check/SKILL.md`:** step 1 names the sibling folder. The brief says delivery deletes it too. Step 2 puts the re-run's `HERAKLIOS_SAVES_DIR` under it. Outcome 3, plan subtask 2.

## Read before approving

- **H1. `.claude/skills/live-check/SKILL.md:40-41`:**
  ```
   Evidence folder: `../heraklios-wt/live-checks/<id>-r<round>/` relative to the main checkout
  -(create it; it is outside every repo and never committed). Launch one
  +(your own re-run of step 2 goes to its sibling `<id>-r<round>-coord/`; create it; it is outside every repo and never committed). Launch one
  ```
  *Second reading: objection.* "create it" now follows the sibling, so it reads as "create the `-coord` folder now". Fix: "(create it; it is outside every repo and never committed. Your own re-run in step 2 goes to its sibling `<id>-r<round>-coord/`, created then.)" → F1.
- **H2. `SKILL.md:49`:**
  ```
  -- the evidence folder (`npm run deliver` deletes it on delivery: copy
  +- the evidence folder (`npm run deliver` deletes it, and the `-coord` sibling, on delivery: copy
  ```
  *Second reading: agrees.*
- **H3. `SKILL.md:65-66`:**
  ```
   Re-run with the agent's setup: its script, and `HERAKLIOS_SAVES_DIR` set to
  -a temporary folder under the evidence folder, never the worktree's `saves/`
  +a temporary folder under your own `../heraklios-wt/live-checks/<id>-r<round>-coord/`, never the worktree's `saves/`
  ```
  *Second reading: objection.* Plan subtask 2 says "the re-run goes to … `<id>-r<round>-coord/`, with its `HERAKLIOS_SAVES_DIR` under that folder". The hunk moves only the saves, so step 2 never says where the re-run's screenshots and script output go. → F2.
- **H4. `scripts/deliver-lib.mjs:239`:**
  ```
  -  const own = new RegExp(`^${id}-r\\d+$`);
  +  const own = new RegExp(`^${id}-r\\d+(-coord)?$`);
  ```
  *Second reading: agrees.* It picks exactly `<id>-r<n>` and `<id>-r<n>-coord`:
  - the id is digits only (the guard above);
  - both ends are anchored;
  - `\d+` rejects `-r-coord` and `-rx-coord`.

## Passes

| # | Pass | Result |
| --- | --- | --- |
| 1 | Intent and plan match | F2: subtask 2 is only half done in step 2. No `.codex/` file repeats the folder name |
| 2 | Type check | pass |
| 3 | Rulebook fidelity | not applicable |
| 4 | Tests prove the rule | pass: 5 of 5 mutants killed on the full suite. Mutant 1 is the old code, and it fails both extended tests |
| 5 | Boundary and conventions | pass |
| 6 | Numbers in prose | pass |
| 7 | Documentation | F1, F2, F3 |
| 8 | Guardrails | pass: lint 0 errors and 17 warnings |
| 9 | Footguns | not applicable |
| 10 | Architecture | pass: one pattern for delivery and the dry run (principle 6) |

## Type check

```
type-check: PASS (intent 121, fix)
  note:  5 file(s), 22 line(s) changed outside intents/.
```

## Findings

- **F1, LOW, `.claude/skills/live-check/SKILL.md:41`** (second reading, H1). "create it" now reads as the `-coord` folder.
  **Needs rework:** "(create it; it is outside every repo and never committed. Your own re-run in step 2 goes to its sibling `<id>-r<round>-coord/`, created then.)"
- **F2, LOW, `SKILL.md:65-66`** (second reading, H3; plan subtask 2). Step 2 names the folder for the saves only.
  **Needs rework:** "Re-run with the agent's setup, writing everything (screenshots, script output) to `../heraklios-wt/live-checks/<id>-r<round>-coord/` (create it): its script, and `HERAKLIOS_SAVES_DIR` set to a temporary folder under that folder, never the worktree's `saves/`." Where the checker's script hard-codes its output folder, say to pass the `-coord` folder as its output argument.
- **F3, LOW, `.claude/skills/deliver/SKILL.md:67`.** It says delivery deletes "`../heraklios-wt/live-checks/<id>-r*`". That glob is broader than the real pattern: it suggests `<id>-r1-notes` would go too.
  **Needs rework:** name `<id>-r<n>` and `<id>-r<n>-coord`. This is the same convention as Outcome 3, written where delivery is described.
- **F4, LOW, `scripts/deliver.test.mjs:241-245`.** After the dry run, the test checks that `51-r1/result.md` still exists, but not `51-r1-coord`.
  **Needs rework:** add the same `existsSync` assertion for `51-r1-coord`.
- **F5, LOW, `REVIEW-POLICY.md:153-155`.** It says "`npm run deliver` deletes the folder when the intent is delivered", naming only the checker's folder. That is still true, and the file is outside the plan's scope. Worth a look, not rework.

## Mutants

Each was applied to `scripts/deliver-lib.mjs:239`, run on the full `npx vitest run`, and restored from a copy. `git status --short` was clean.

| Mutant | Killed by |
| --- | --- |
| `(-coord)?` dropped | `deliver-lib.test.mjs` "liveCheckFolders > picks only the folders the id owns"; `deliver.test.mjs` "deletes the intent's live-check evidence folders and no other, and a dry run only says so (§109)" |
| `$` dropped | "picks only the folders the id owns" |
| `-coord` → `-\w+` | "picks only the folders the id owns" |
| `\d+` → `\d*` | "picks only the folders the id owns" |
| `^` dropped | "picks only the folders the id owns"; the §109 delivery test |

No mutant survived.

## Not checked

- A real delivery against the real `live-checks/`. The sandboxed `npm run deliver` in `deliver.test.mjs` stands in for it.
- Whether coordinators will write their re-runs to `-coord`. The skill says so, and nothing enforces it.

## Live check

Not needed. Only `scripts/**` and `.claude/skills/**` changed, so no path in rule 1 or 2. The delivery test drives the real `npm run deliver` against a sandbox.

## Verified myself vs. taken on trust

**The reviewer verified:**
- HEAD b36e4f5.
- `npm run verify`: exit 0, 140 files, 2200 passed and 2 skipped, lint 0 errors and 17 warnings.
- `check:intent`: PASS.
- The 5 mutants on the full suite. Its first mutation harness corrupted the file through `$` expansion, so 4 runs were redone with a fixed harness, and the table holds only valid runs.
- The grep for other mentions of the evidence folder (F3, F5).
- The sampling line.
- That the branch is not pushed.

**The second reading:** answers under `## Read before approving`.

**Coordinator, re-run:**
- `npm run verify` at b36e4f5: 140 files, 2200 passed and 2 skipped (2202), lint 0 errors and 17 warnings. This matches.
- `npm run check:intent`: PASS, 5 files and 22 lines. This matches.
- No e2e: no `src/` or `e2e/` path changed.
- No mutant survived, and none is claimed newly killed by a rework, so there was no mutant re-run.

**Taken on trust:** the implementer's statement that the tests failed before the fix. The reviewer's `(-coord)?`-dropped mutant, which is the old code, confirms it.

---
