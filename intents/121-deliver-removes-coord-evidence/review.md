<!-- generated-by: heraklios/review@0.3.0 -->
# §121 review, round 2: Delivery also removes the coordinator's live-check re-run folders

verdict: escalate
tier: reviewed
reviewed-commit: f5c1ff6
round: 2
sampled: yes
run: auto
live-check: not-needed
diff-read: not-needed

- **Verdict: `escalate`.**
  - F1 to F4 from round 1 are resolved as asked, and no finding needs rework or a decision.
  - The verdict is `escalate` only because `.claude/skills/**` is a Reviewed path. With `diff-read: not-needed`, the owner reads the hunks below.
  - The second reading agrees with all four.
- **`sampled: yes`:** `npm run sdlc:scan -- --sample-due auto --exclude 121` printed "nth approved auto change = 48, every 3, sampled: yes". A post-merge full read is due.

## The change

- **`scripts/deliver-lib.mjs:239`:** `liveCheckFolders` matches `^<id>-r\d+(-coord)?$`, and the doc comment says so.
- **`scripts/deliver-evidence.mjs:1-2`:** the header names `<id>-r<n>-coord`.
- **`scripts/deliver-lib.test.mjs`:** two `-coord` names that are picked, and five lookalikes that are not.
- **`scripts/deliver.test.mjs`** (the §109 test): a real `51-r1-coord`. The dry run names it and leaves it (F4); the real run names and deletes it. `151-r1-coord` is kept.
- **`.claude/skills/live-check/SKILL.md`:**
  - step 1 names the sibling `-coord` folder, created in step 2;
  - the brief says delivery deletes both;
  - step 2 sends everything the re-run writes to that folder.
- **`.claude/skills/deliver/SKILL.md:67-68`:** it names exactly the two folder names delivery deletes (F3).

## Read before approving

- **R1. `.claude/skills/live-check/SKILL.md:40-41` (F1):**
  ```
   Evidence folder: `../heraklios-wt/live-checks/<id>-r<round>/` relative to the main checkout
  -(your own re-run of step 2 goes to its sibling `<id>-r<round>-coord/`; create it; it is outside every repo and never committed). Launch one
  +(create it; it is outside every repo and never committed. Your own re-run in step 2 goes to its sibling `<id>-r<round>-coord/`, created then). Launch one
  ```
  *Second reading: agrees.*
- **R2. `SKILL.md:65-69` (F2):**
  ```
  -Re-run with the agent's setup: its script, and `HERAKLIOS_SAVES_DIR` set to
  -a temporary folder under your own `../heraklios-wt/live-checks/<id>-r<round>-coord/`, never the worktree's `saves/`
  +Re-run with the agent's setup: its script. Everything the re-run writes
  +(screenshots, script output, its `HERAKLIOS_SAVES_DIR`) goes under
  +`../heraklios-wt/live-checks/<id>-r<round>-coord/` (create it); where the
  +checker's script takes an output folder argument, pass the `-coord` folder;
  +still never the worktree's `saves/`
  ```
  *Second reading: agrees.* It notes that "its script." now reads a little clipped, but is not ambiguous.
- **R3. `.claude/skills/deliver/SKILL.md:67-68` (F3):**
  ```
  -  The same step deletes the intent's `../heraklios-wt/live-checks/<id>-r*`
  -  evidence folders; one it cannot delete shows as "delete … by hand", for
  +  The same step deletes the intent's `../heraklios-wt/live-checks/<id>-r<n>` and
  +  `<id>-r<n>-coord` evidence folders; one it cannot delete shows as "delete … by hand", for
  ```
  *Second reading: agrees.*
- **R4. `scripts/deliver-lib.mjs:239`:** `^${id}-r\d+(-coord)?$`.
  *Second reading: agrees.* It is the plan's pattern. Both ends are anchored, the id is digits only, and every lookalike the intent names is rejected.

## Passes

| # | Pass | Result |
| --- | --- | --- |
| 1 | Intent and plan match | pass: subtask 2 is complete |
| 2 | Type check | pass |
| 3 | Rulebook fidelity | not applicable |
| 4 | Tests prove the rule | pass. The `(-coord)?`-dropped mutant (the old code) is killed by 2 tests. F4's assertion would fail if the dry run deleted `51-r1-coord` |
| 5 | Boundary and conventions | pass |
| 6 | Numbers in prose | pass |
| 7 | Documentation | pass: F1 to F3 fixed; F5 left, as round 1 allowed |
| 8 | Guardrails | pass: lint 0 errors and 17 warnings |
| 9 | Footguns | not applicable |
| 10 | Architecture | pass |

## Type check

```
type-check: PASS (intent 121, fix)
  note:  6 file(s), 32 line(s) changed outside intents/.
```

## Findings

- **F1 to F4 (round 1): resolved.** R1, R2 and R3 above, and the assertion at `scripts/deliver.test.mjs:246`.
- **F5 (round 1, LOW):** `REVIEW-POLICY.md:155` still names only the checker's folder. It is still true, and the file is outside the plan's scope. Worth a look.
- **F6, LOW, an observation.** R2 covers a checker script that takes an output folder argument. Its general rule ("Everything the re-run writes … goes under `-coord`") also covers a script that hard-codes its output folder, but the text doesn't name that case. Optional wording: "…pass the `-coord` folder (or run a copy of the script that writes there)". Worth a look.

## Mutants

| Mutant | Target | Killed by |
| --- | --- | --- |
| `(-coord)?` dropped | `scripts/deliver-lib.mjs:239` | `deliver-lib.test.mjs` "liveCheckFolders > picks only the folders the id owns"; `deliver.test.mjs` "npm run deliver > deletes the intent's live-check evidence folders and no other, and a dry run only says so (§109)". Result: 2 failed, 2198 passed |
| A dry run that deletes `51-r1-coord` | `deliver.test.mjs:246` | Confirmed by reading: the `existsSync(…'51-r1-coord'…)` assertion comes after the dry run and before the real run |

No mutant survived. Round 1's other four mutants target the unchanged regex line.

## Not checked

- A real delivery against the real `live-checks/`. The sandboxed `npm run deliver` stands in for it.
- Whether coordinators will write their re-runs to `-coord`. The skill says so, and nothing enforces it.

## Live check

Not needed. Only `scripts/**` and `.claude/skills/**` changed. The delivery test drives the real `npm run deliver` against a sandbox. No e2e is called for.

## Verified myself vs. taken on trust

**The reviewer (round 2) verified:**
- HEAD f5c1ff6.
- `npm run verify`: 140 files, 2200 passed and 2 skipped, lint 0 errors and 17 warnings.
- `check:intent`: PASS.
- The rework diff `bf87546..cb00ffd`, read line by line.
- That the folder names are consistent across `deliver-lib.mjs`, `deliver-evidence.mjs`, `deliver/SKILL.md`, `REVIEW-POLICY.md`, `docs/runbook.md`, `/auto` step 10 and the live-checker agent files.
- The mutant.
- `main` untouched, and nothing pushed.

**The second reading:** answers under `## Read before approving`.

**Coordinator, re-run:**
- `npm run verify` at f5c1ff6: 140 files, 2200 passed and 2 skipped (2202), lint 0 errors and 17 warnings. This matches.
- `npm run check:intent`: PASS, 6 files and 32 lines. This matches.
- `(-coord)?` dropped: killed, 2 failed and 2198 passed, by the same two tests. This matches. The file was restored by copy, and `git status --short` was clean.
- No e2e: no `src/` or `e2e/` path changed.

**Taken on trust:** nothing new.

## KonMari check

- **The record:** `konmari.md` (6773022), `outcome: nothing to tidy`, `base: ed33195`.
  - No tidy-up commits.
  - The one code change (the regex) is already the single source of the names.
  - The skill sentences were left unwrapped, to avoid churning the lines around them.
- **Coordinator, re-run:** `git log ed33195..HEAD` holds only the record commit. `npm run check:intent`: PASS, 6 files and 32 lines, unchanged. `git status --short` is clean.
- **Not needed with no tidy-up commit:** a new `verify`, e2e, a mutant re-run, the size baseline, and the reviewer's read of the KonMari commits. The KonMari agent's own `verify` before the record gave 140 files, 2200 passed and 2 skipped, lint 17.

---


# Round 1 (history) — §121 review: Delivery also removes the coordinator's live-check re-run folders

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

### The change

- **`scripts/deliver-lib.mjs:239`:** `liveCheckFolders`' pattern changes from `^<id>-r\d+$` to `^<id>-r\d+(-coord)?$`, and the doc comment says so. Outcome 1, plan subtask 1.
- **`scripts/deliver-evidence.mjs`:** the header comment names `<id>-r<n>-coord`.
- **`scripts/deliver-lib.test.mjs`:** two `-coord` names that are picked, and five lookalikes that are not (`1100-r1-coord`, `100-r-coord`, `100-rx-coord`, `100-r1-coordx`, `100-r1-notes`). Outcome 2.
- **`scripts/deliver.test.mjs`** (the §109 test): a real `51-r1-coord`, named by the dry run and by the real run and deleted, and `151-r1-coord`, kept.
- **`.claude/skills/live-check/SKILL.md`:** step 1 names the sibling folder. The brief says delivery deletes it too. Step 2 puts the re-run's `HERAKLIOS_SAVES_DIR` under it. Outcome 3, plan subtask 2.

### Read before approving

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

### Passes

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

### Type check

```
type-check: PASS (intent 121, fix)
  note:  5 file(s), 22 line(s) changed outside intents/.
```

### Findings

- **F1, LOW, `.claude/skills/live-check/SKILL.md:41`** (second reading, H1). "create it" now reads as the `-coord` folder.
  **Needs rework:** "(create it; it is outside every repo and never committed. Your own re-run in step 2 goes to its sibling `<id>-r<round>-coord/`, created then.)"
- **F2, LOW, `SKILL.md:65-66`** (second reading, H3; plan subtask 2). Step 2 names the folder for the saves only.
  **Needs rework:** "Re-run with the agent's setup, writing everything (screenshots, script output) to `../heraklios-wt/live-checks/<id>-r<round>-coord/` (create it): its script, and `HERAKLIOS_SAVES_DIR` set to a temporary folder under that folder, never the worktree's `saves/`." Where the checker's script hard-codes its output folder, say to pass the `-coord` folder as its output argument.
- **F3, LOW, `.claude/skills/deliver/SKILL.md:67`.** It says delivery deletes "`../heraklios-wt/live-checks/<id>-r*`". That glob is broader than the real pattern: it suggests `<id>-r1-notes` would go too.
  **Needs rework:** name `<id>-r<n>` and `<id>-r<n>-coord`. This is the same convention as Outcome 3, written where delivery is described.
- **F4, LOW, `scripts/deliver.test.mjs:241-245`.** After the dry run, the test checks that `51-r1/result.md` still exists, but not `51-r1-coord`.
  **Needs rework:** add the same `existsSync` assertion for `51-r1-coord`.
- **F5, LOW, `REVIEW-POLICY.md:153-155`.** It says "`npm run deliver` deletes the folder when the intent is delivered", naming only the checker's folder. That is still true, and the file is outside the plan's scope. Worth a look, not rework.

### Mutants

Each was applied to `scripts/deliver-lib.mjs:239`, run on the full `npx vitest run`, and restored from a copy. `git status --short` was clean.

| Mutant | Killed by |
| --- | --- |
| `(-coord)?` dropped | `deliver-lib.test.mjs` "liveCheckFolders > picks only the folders the id owns"; `deliver.test.mjs` "deletes the intent's live-check evidence folders and no other, and a dry run only says so (§109)" |
| `$` dropped | "picks only the folders the id owns" |
| `-coord` → `-\w+` | "picks only the folders the id owns" |
| `\d+` → `\d*` | "picks only the folders the id owns" |
| `^` dropped | "picks only the folders the id owns"; the §109 delivery test |

No mutant survived.

### Not checked

- A real delivery against the real `live-checks/`. The sandboxed `npm run deliver` in `deliver.test.mjs` stands in for it.
- Whether coordinators will write their re-runs to `-coord`. The skill says so, and nothing enforces it.

### Live check

Not needed. Only `scripts/**` and `.claude/skills/**` changed, so no path in rule 1 or 2. The delivery test drives the real `npm run deliver` against a sandbox.

### Verified myself vs. taken on trust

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
