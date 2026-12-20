<!-- generated-by: heraklios/review@0.3.0 -->
# §108 review: the original unit counters, redrawn as vector graphics

verdict: escalate
tier: reviewed
reviewed-commit: a5f38a8f206bb7cc84cb46423e90f2cb40c6514c
round: 2
sampled: yes
run: auto
live-check: owed
diff-read: not-needed

- **Tier: Reviewed.** The path table alone gives Attested. The `eslint.config.js` block turns `no-console` off for one file, and that loosens a rule, so the tier is Reviewed.
- **Verdict: `escalate`.** No finding needs rework. All of this round's findings are LOW and marked "worth a look". On the Reviewed tier the owner reads `## Read before approving`.
- **`diff-read: not-needed`**, so the run goes on to KonMari and then the live check.
- **`sampled: yes`.** `npm run sdlc:scan -- --sample-due auto --exclude 108` printed "nth approved auto change = 42, every 3, sampled: yes". A full read after the merge is due.

## The change

The branch is 41 files against `main`. It is 14 commits ahead and 52 behind, and `git merge-tree` shows a clean merge. The round-1 rework is `c47f8a0` (code and docs) and `23bb08b` (Progress). Round 1's "The change" below still describes it. The rework added:

- `tools/counter-trace/trace.mjs`:
  - the sheet's overlap tile now uses `halfMask(r.aligned.mean)`;
  - `report.crops` is built from the computed `failed` list.
- `tools/counter-trace/outputs.mjs`: `cropsOverlay`, which draws the four blocks at half scale with each cell's grid lines, green or red.
- `tools/counter-trace/browser.mjs`: a `jpeg()` encoder.
- `tools/counter-trace/measure.test.mjs`: three `checkCell` cases.
- `docs/counter-trace/crops.jpg` (228 KB, new) and a regenerated `sheet.png`.
- `src/ui/hexRender.ts`: `BOARD_COUNTER_WIDTH`, defined once and used by `standardUnits.ts` and `vectorCounters.ts`.
- `src/ui/counterArt/vectorCounters.test.ts`: a recording fake context, which proves the `'evenodd'` fill.
- `eslint.config.js`: the `§` re-saved as UTF-8.
- `README.md`: the licence block lists `silhouettes.ts`, `sheet.png` and `crops.jpg` as derived and not MIT (owner: "108 finding 5 a"), and the French text now reads "Pions:".

## Resolutions

| R1 finding | Fix | Holds? |
| --- | --- | --- |
| 1. The sheet compared against the wrong field | `trace.mjs:187` now uses `halfMask(r.aligned.mean)`; `sheet.png` regenerated | **Holds.** MF1 (put back) is killed by `--check`. |
| 2. AC9 was partial and its check unproven | `measure.test.mjs`; `crops` computed; `crops.jpg` | **Holds as worded.** MC1 is killed. MC2 and MC3 survive vitest but are killed by `--check` (finding A). The crops construction cannot run (finding B). |
| 3. Invalid UTF-8 | Re-saved as C2 A7 | **Holds.** All 39 changed text files decode strictly. |
| 4. The width was defined twice | `hexRender.ts:6`, imported in both places | **Holds.** MBW survives vitest and is killed by the e2e (finding C). |
| 5. Licence (owner chose "a") | The README licence block and the tool README | **Holds.** Option (a) is done, and `crops.jpg` is included. |
| 6. Lost detail understated | The Progress correction names the bow strings, the reins and the hulls | **Holds.** The likeness stays the owner's call in live-check step 1. |
| 7. M17, M18, M26 | M18 is now killed by `vectorCounters.test.ts` | **M18 holds.** M17 and M26 are left to the e2e and the live check. |
| 8. `sheet.png` size | Not addressed | Open, worth a look. |
| Nit "Pions :" | The README now reads "Pions:" | Holds. |
| Nit: module map | Not changed | Open nit. |

## Read before approving

- `eslint.config.js:164-170`:
  ```
  +  {
  +    // The counter-tracing CLI reports on stdout/stderr like a script (§108).
  +    files: ['tools/counter-trace/trace.mjs'],
  +    rules: {
  +      'no-console': 'off',
  +    },
  +  },
  ```
  - **What it does:** it turns `no-console` off for the tool's CLI entry only, copying the `orchestrator.mjs` block above it.
  - **Why it is safe:**
    - `trace.mjs` is the only file in `tools/counter-trace/` that calls `console`;
    - lint stays at 17 and the cap is unchanged;
    - nothing under `src/` imports `trace.mjs`;
    - the `§` is UTF-8 now.
  - **Second reading: agrees.**
    - It is justified and narrow: one file, and none of the library modules calls `console`.
    - It matches `plan.md:231` and the orchestrator precedent.
    - Every file in `tools/counter-trace/` and `eslint.config.js` decodes as strict UTF-8.

## Passes

| # | Pass | Result |
| --- | --- | --- |
| 1 | Intent and plan match | pass: AC9 "shown" is done by `crops.jpg` |
| 2 | Type check | FAIL, and the only error is the owed live check, which the owner clears |
| 3 | Rulebook fidelity | pass, unchanged |
| 4 | Tests prove the rule | findings (3, LOW): 14 mutants, 10 killed; MC2 and MC3 are killed by `--check`, MCR is equivalent, MBW is killed by the e2e |
| 5 | Boundary and conventions | pass |
| 6 | Numbers in prose | pass |
| 7 | Documentation | findings (1, LOW): finding B |
| 8 | Guardrails and hygiene | pass |
| 9 | Footguns | pass |
| 10 | Architecture | pass: round-1 finding 4 resolved; `cropsOverlay` is pure |

## Type check

```
> heraklios@0.1.0 check:intent
> node scripts/check-intent.mjs

type-check: FAIL (intent 108, feature)
  error: A live check is owed and not recorded. Do the steps in intents/108-vector-unit-counters/review.md → ## Live check, then set live_checked: <date> in intents/108-vector-unit-counters/metadata.yml.
  note:  38 file(s), 3365 line(s) changed outside intents/.
```

The only error is the owed live check. It is cleared by the owner's `live_checked`.

## Findings

- **A. LOW, worth a look. `measure.test.mjs`.**
  - The `a || b` in `checkCell` is not pinned by the unit tests: MC2 (`= a`) and MC3 (`= b`) pass vitest.
  - `--check` on the real scan kills both (22 and 51 cells not whole), but only on a machine that has the gitignored scan.
  - A synthetic weak line on a colour change, where only (b) holds, would pin it.
- **B. LOW, worth a look. `trace.mjs:93-97` vs `:135` and `outputs.mjs:141`.**
  - `main()` exits before `finish()` when any cell fails. So `failed` is always `[]` there: MCR is equivalent, and the red cell can never appear in a committed file.
  - Either write `crops.jpg` before refusing, or drop "red when not" from both READMEs.
- **C. LOW, worth a look. `hexRender.ts:6`.**
  - `BOARD_COUNTER_WIDTH` is not pinned by vitest: MBW passes.
  - The e2e `counter-style.spec.ts` kills it (4 failed; coordinator, below).
- **Nits:**
  - `README.md:16-17`, "the sheets built from them": `crops.jpg` is built from the scan, not from the silhouettes.
  - The green grid lines are hard to see on the green block.
  - Still open: the module map, and the size of `sheet.png`.

**Mutants this round** (reviewer):
- **Killed:**
  - MC1 by vitest;
  - MC2 and MC3 by `--check`;
  - M18 by vitest;
  - MOV1, MOV2, MOV3, MF1 and MJQ by `--check`.
- **Survived:**
  - MC2 and MC3 on vitest;
  - MCR, which is equivalent;
  - MBW on vitest;
  - M17 and M26, carried over.

## Not checked

- `npm run e2e` by the reviewer. The coordinator ran it below.
- Everything only a browser shows: the likeness (AC6), sharpness (B7), the font fallback, the overlays (B8), the Drawn view (B3), and the Menu switch (AC7). All of it goes to the live check.
- Whether `crops.jpg`, a lossy JPEG, is byte-stable across Chromium builds.
- `cropsOverlay`'s red branch with a real failure (finding B).
- `sampleBlockColors` and `cells.mjs`'s type table.

## Live check

**Owed:** rule 1 (`src/ui/**`, `src/scenes/**`) and rule 3 (visual). The smoke suite cannot stand in, because the behaviour is new and visual.

**Setup:**
- Run the dev server in the worktree on port 5208, and stop it when done.
- Use a scratch Playwright script outside the repo, with `deviceScaleFactor: 2`.
- Choose the style by setting `localStorage['heraklios.counterStyle']` in `addInitScript`, or with the Menu switch.
- Read `window.__heraklios.counterStyle()` for each image's key, style and display size.
- Never use a real `saves/`.

**Steps:**
1. **[agent, owner judges] The trace sheets and the AC6 side-by-side.**
   - Record `sheet.png` and `crops.jpg`. The crops should show all four blocks with a grid line on every cell and no red cell.
   - Screenshot all 56 Vector counters at zoom 1 and 2.5, each beside `public/markers/<color>/<type>.png`.
   - Each counter should be square-on with a whole border and the same size, with the print's colours and digits. Ships read `20 2` or `25 2`.
   - Call out the bow strings, the reins, the four ships' hulls, and the blue block's white ink.
2. **[agent, owner judges] The Board in Test mode, at zoom 0.4 and 2.5, in both styles.**
   - Edges should be sharp, with no shimmer.
   - Width should be about 35.2 px at zoom 1.
   - Each counter should sit in the same place in both styles.
3. **[agent] Overlays over a Vector counter:** the facing mark, the status marks, the selection ring and highlight, and the tooltip are all on top.
4. **[agent, owner judges] The Army builder, in both styles:** a 60 px counter per row in the player's colour, with everything else at the same position.
5. **[agent, owner judges] Placement:**
   - list counters fit in 22×30;
   - a staged unit (a ship included, with its facing mark) is about 35.2 px wide in the chosen style.
6. **[agent] The Menu switch and reload:**
   - "Counters: Vector | Scanned", with Vector the default;
   - Scanned persists after a reload, and Test mode then shows `marker-…` textures;
   - in French it reads "Pions:" and "Vectoriel | Numérisé".
7. **[agent] The Drawn view is unchanged in both styles** (pixel diff 0).

**Result (round 2, commit a2e9e00, after KonMari):**

result: pass pending owner

- 1 [agent, owner judges]: owner judges. The measured part passes: 400/400 crops whole, 56 counters of one size, ship values as printed, near-white ink on the blue counters. To judge: there are no bow strings on archers and foot archers; light cavalry has only a stub of reins; on triremes and quinqueremes the hull shows only as fragments.
- 2 [agent, owner judges]: owner judges. The measured part passes: every counter is 35.2 px wide in both styles, the keys follow the style, the positions are identical (0 px), and the diff covers only the counters. To judge: sharpness and shimmer, from the screenshots and the two videos.
- 3 [agent]: pass. All overlays are on top. Minor: the status dot covers the top-left digit, in both styles.
- 4 [agent, owner judges]: owner judges. The measured part passes: 60 px counters in the seat's colour, and nothing else moved.
- 5 [agent, owner judges]: owner judges. The measured part passes: list counters fit in 22×30, and the placed units are 35.2 px wide. Noted: a staged ship shows no counter until its facing is confirmed, in both styles. §108 does not change `PlacementScene.ts`, so this is earlier behaviour.
- 6 [agent]: pass. **Coordinator re-run**: the same readings (default Vector; Scanned survives a reload; Test mode shows `marker-…`; the French labels).
- 7 [agent]: pass. **Coordinator re-run**: 0 pixels differ.
- **Coordinator re-run, step 4:** the same sizes and keys as the agent's.
- Evidence page (private): https://claude.ai/artifact/QYeMc7x2BD787uasVf9EvR. The evidence folder is `../heraklios-wt/live-checks/108-r2/`.

## Verified myself vs. taken on trust

**Reviewer, read-only:**
- HEAD is `a5f38a8`.
- `npm run verify` exited 0: 136 files, 2083 passed, 2 skipped; lint 17.
- `check:intent` gave its only error, the owed live check.
- `trace.mjs --check` exited 0 with "files on disk match a fresh run"; the 14 scores match.
- `report.json` has crops 400/400.
- The strict UTF-8 decode was clean.
- The licence block was checked, and `sheet.png` and `crops.jpg` were viewed.
- 14 mutants, each backed up and restored by copy, with `git status` clean.
- The branch merges cleanly with `main`.

**Coordinator, re-run:**
- `npm run verify`: 136 files, 2083 passed, 2 skipped; lint 0 errors, 17 warnings.
- `npm run check:intent`: FAIL, with only the owed live check (38 files, 3365 lines).
- `node tools/counter-trace/trace.mjs --check`: "files on disk match a fresh run".
- `npm run e2e`:
  - The first two full runs each had 1 failure out of 87 (4.1 and 3.7 min), both times `e2e/score-panel.spec.ts:282`, "an in-place load of a save with fewer players …" (46 s). Other heavy jobs (§110 mutants, §109 rework) were running at the time.
  - That spec alone passed 7/7 on §108 (18.5 s) and on `main` (17.9 s).
  - A full run on a quiet machine gave **87 passed (1.7 min)**.
  - Judged a load flake, not a regression; §108 does not touch the score panel or saves.
- Mutants, each on the full suite and restored by copy:
  - **MC1** killed (2 failed);
  - **MC2** survived vitest and was killed by `--check` ("crops not whole");
  - **MC3** survived vitest and was killed by `--check`;
  - **M18** killed (1 failed);
  - **MCR** survived vitest and `--check`, so it is equivalent;
  - **MBW** survived vitest and was killed by `npm run e2e -- e2e/counter-style.spec.ts` (4 failed, "difference 2.2").
  - All match the reviewer, and settle MBW.
- **An incident, recorded:** the first mutant script crashed on a console encoding error with MC1 still applied. I restored `measure.mjs` from its backup copy, checked `git status --short` was clean, and fixed the script to restore in a `finally`. The re-run ended clean.
- `git status --short` was clean at the end.

**Second reading:** a fresh reviewer, given only the spec, the plan and the hunk. Its answer is under the hunk.

**Taken on trust:** the Progress figures from before round 1, and `cells.mjs`'s reading of the scan.

# Round 1 (history)


verdict: rework
tier: reviewed
reviewed-commit: d0baa8587a2d8576fcf4080158e0d6ee316671f8
round: 1
sampled: no
run: auto
live-check: owed
diff-read: not-needed

- **Tier: Reviewed.** The path table gives Attested for `src/ui/**` and `src/scenes/**`. The new `eslint.config.js` block turns `no-console` off for one file, which counts as "an eslint.config.js change that loosens a rule". `metadata.yml` has no `review_tier:`.
- **Verdict: `rework`.** Three findings are "Needs rework:" and one is "Needs decision:" (finding 5, licence scope), so the auto run stops for the owner. No finding is HIGH or CRITICAL.
- **`sampled:`** applies only to an attest or escalate verdict, so a later round sets it.

## The change

- **`tools/counter-trace/` (new; 9 modules, README, 5 test files).** A one-off tool, run by hand. It finds the grid of each of the scan's four colour blocks and checks that every crop is whole. It averages the yellow copies of each type, traces each silhouette, and scores the trace's IoU against the plain average. It also samples the colours and the digit layout. Serves T1–T4, AC8, AC9 and the amendment.
- **`src/ui/counterArt/silhouettes.ts`** (generated, 70 lines, 141 KB): the 14 SVG paths, the printed colours, `TRACE_SCORES` and `PRINT_METRICS`. Serves B4, I4, AC3, AC8.
- **`docs/counter-trace/report.json` and `sheet.png`** (1.18 MB): the tool's report, and a contact sheet per type (scan average, Vector, overlap). Serves T4, AC6 and AC8.
- **`src/ui/counterArt/counterLayout.ts` and its test** (pure code):
  - the value strings from `units.ts`: land `a (r) rng / d m`, ships `a rng / d m`;
  - their positions, and the box at the print's 1.0364 aspect, with the border inside it;
  - the texture size, and the per-player spec.

  Serves B5, B6, B7, AC1, AC2, AC3, AC8.
- **`src/ui/counterArt/vectorCounters.ts`:** a 176×182 canvas texture per counter, built once in `MenuScene.create`. Serves B4 and B7.
- **`src/ui/counterStylePreference.ts` and its test:** `'vector' | 'scanned'`, stored under `heraklios.counterStyle`. Serves B1, B2, AC4.
- **`MenuScene.ts` and the `i18n` files:** the "Counters: Vector | Scanned" switch. Serves B2 and B9.
- **`armyBuilderLayout.ts` and its test, `standardUnits.ts`:** `counterTextureKey` follows the chosen style and falls back to the other style. Serves B3 and B8.
- **`devHookCounters.ts`, `devHook.ts` (500 lines), `e2e/counter-style.spec.ts`, `e2e/dev-hook-members.spec.ts`:** a read-only `counterStyle()` hook and its e2e. Serves AC5 and AC7.
- **`eslint.config.js`:** `no-console` off for `trace.mjs`.
- **`README.md`:** a new section "Unit counters: Vector and Scanned", and the module map.

## Read before approving

- `eslint.config.js:164-170` (the `§` is committed as the Latin-1 byte 0xA7, shown as `\xA7`):
  ```
  +  {
  +    // The counter-tracing CLI reports on stdout/stderr like a script (\xA7108).
  +    files: ['tools/counter-trace/trace.mjs'],
  +    rules: {
  +      'no-console': 'off',
  +    },
  +  },
  ```
  - **What it does.** It turns `no-console` off for the tool's CLI entry only, copying the `tools/orchestrator/orchestrator.mjs` block above it. Without it, `trace.mjs` would push lint past `--max-warnings 17`. The cap is unchanged, and nothing under `src/` imports `trace.mjs`.
  - **What is wrong.** The comment's byte makes the file invalid UTF-8 (finding 3).
  - **Second reading: objection, on the bytes only.** The rule change itself "is justified and narrow". It names the only file in `tools/counter-trace/` that calls `console`, and it is the block the plan's amendment promises. The 0xA7 byte makes `eslint.config.js` invalid UTF-8, which is the same as finding 3: "Needs rework".

## Passes

| # | Pass | Result |
| --- | --- | --- |
| 1 | Intent and plan match | findings (1): AC9 "shown on the sheet" not done (finding 2) |
| 2 | Type check | pass (34 files, 3208 lines) |
| 3 | Rulebook fidelity | pass: values from `units.ts`; ships show attack and range only (B5). All 14 types' digits on `sheet.png` agree with `units.ts`. |
| 4 | Tests prove the rule | findings: 27 mutants, 23 killed (plus MT1 by `--check`); M17, M18 and M26 survive in glue; `checkCell` has no test (finding 2) |
| 5 | Boundary and conventions | pass: nothing under `src/engine`, `src/data`, `server` or `docs/research` |
| 6 | Numbers in prose | findings (1): Progress understates the lost detail (finding 6) |
| 7 | Documentation | findings (1): licence block (finding 5) |
| 8 | Guardrails and hygiene | findings (1): encoding (finding 3); lint 17 warnings, cap unchanged; no new dependency |
| 9 | Footguns | pass |
| 10 | Architecture | findings (1): duplicated board counter width (finding 4) |

## Type check

```
> heraklios@0.1.0 check:intent
> node scripts/check-intent.mjs

type-check: PASS (intent 108, feature)
  note:  34 file(s), 3208 line(s) changed outside intents/.
```

## Findings

1. **MEDIUM. The sheet's overlap tile compares against the wrong field** (`tools/counter-trace/trace.mjs:184`).
   - It compares against `halfMask(r.sil.field)`, the deblurred field the trace follows.
   - The score uses the plain average, `halfMask(r.aligned.mean)` (`:122`), and so do the README and the amendment.
   - **Needs rework:** pass `target: halfMask(r.aligned.mean)` to `typeTiles`, re-run the tool, commit the new `sheet.png`, and check that `--check` is byte-identical.
2. **MEDIUM. AC9 is only partly delivered, and its check is unproven.**
   - `sheet.png` shows no crop or grid view.
   - `trace.mjs:135` writes `crops: { total: 400, whole: 400, failed: [] }` as a literal, so the `counterLayout.test.ts:549` test is a tautology.
   - `checkCell` (`measure.mjs:86-106`) has no test, and MC1 (`sides[side] = true`) survives.
   - The reviewer probed `checkCell` with synthetic cells outside the repo, and it works.
   - **Needs rework:**
     - add `tools/counter-trace/measure.test.mjs` with three cases: a whole cell, a missing right line, and a grid 4 px off;
     - build `crops` from the computed `failed` list;
     - show the crops, as a grid overlay or a crops contact sheet beside `sheet.png`.
   - This kills MC1.
3. **LOW. Invalid UTF-8 in `eslint.config.js:165`.** The `§` is committed as the single byte 0xA7, so the blob is not valid UTF-8 (`main`'s copy is). **Needs rework:** re-save it as UTF-8 (C2 A7) and check that the file decodes strictly.
4. **LOW. The board counter width is defined twice.** `vectorCounters.ts:8` has `BOARD_COUNTER_WIDTH = HEX_SIZE * 1.6`, which copies `standardUnits.ts:36` (principle 6). **Needs rework:** export the constant from one module and use it in both.
5. **LOW. The licence block may not cover the new derived art.** `README.md:12-18` lists the non-MIT counter artwork, but not its derivatives: `docs/counter-trace/sheet.png` (averaged crops of the scan) and `src/ui/counterArt/silhouettes.ts` (traced from it). **Needs decision:** should the licence block also cover the traced silhouettes and the sheet? Options:
   - (a) both are listed as not MIT;
   - (b) only the sheet is listed, and the silhouettes are treated as MIT.
6. **MEDIUM. Lost detail, for the live check rather than rework.** Progress says "a little thicker and less detailed", but whole features are gone:
   - the archers' and fantassins-archers' bow strings;
   - the cavalerie-legere's reins;
   - the four ships' hull outlines (the trireme and quinquereme are mostly a dark mass).

   The 0.90 IoU against the plain average cannot see these lines. AC6's likeness is the owner's judgement, and the live check points at them in step 1.
7. **LOW, worth a look. Surviving mutants, all in glue left to the live check or e2e:**
   - M17, `standardUnits.ts:32`: no other-style fallback on the Board;
   - M18, `vectorCounters.ts:29`: nonzero fill instead of evenodd, which bears on T3. A recording fake context would kill it cheaply;
   - M26, `devHookCounters.ts:28`: the style classification flipped. The e2e should kill it; not run.
8. **LOW, worth a look. The size of `sheet.png`.** At 1.18 MB, every re-trace adds about 1.2 MB to history. A smaller encoding would do.

Nits:
- The French label reads "Pions:", but the README writes "Pions :".
- `counterTextureKey` lives in `armyBuilderLayout.ts` (the plan allowed this).
- `browser.mjs` requires the transitive dependency `playwright` (the plan accepted this).
- CLAUDE.md's module map lacks `src/ui/counterArt/` and `tools/counter-trace/`.

**Mutants** (reviewer, the full suite each):
- **Killed:** M1–M16, M19–M25, and MT1 (scoring against `r.sil.field`, caught by `--check`).
- **Survived:** M17, M18, M26, and MC1 (not run by the reviewer).
- **Rework is expected to kill:** MC1, and optionally M18.

## Not checked

- `npm run e2e` (reviewer). The coordinator ran it below.
- Anything only a browser shows:
  - likeness (AC6);
  - sharpness at DPR 2 from zoom 0.4 to 2.5 (B7);
  - the Arial Black fallback;
  - whether the evenodd and nonzero fills differ visibly;
  - overlays over a Vector counter (B8);
  - the Drawn view unchanged (B3).

  All of these go to the live check.
- Whether the tool is deterministic across Chromium builds.
- The historical Progress figures.
- `cells.mjs`'s type table, beyond the tool's own agreement check.
- `sampleBlockColors`, which has no unit test.

## Live check

**Owed:** rule 1 (`src/ui/**`, `src/scenes/**`) and rule 3 (visual). The smoke suite cannot stand in, because the behaviour is new and visual. The steps are below; they run after the rework.

**Setup:** start the dev server in the worktree on port 5208. Use Playwright with `deviceScaleFactor: 2`, and set the style with `localStorage['heraklios.counterStyle']` or with the Menu switch.

1. **[agent, owner judges] The AC6 sheet.**
   - Record `sheet.png`.
   - From the Figure gallery, take a side-by-side of all 56 counters at zoom 1 and zoom 2.5, Vector against `public/markers/<color>/<type>.png`.
   - Each Vector counter should be square-on, with a whole border and the same size, and its colours and digits should match the print. Ships read `20 2` or `25 2`.
   - Call out the bow strings, the reins, the ships' hulls, and the blue block's white ink.
2. **[agent, owner judges] The Board at zoom 0.4 and 2.5, in both styles.** Edges should be sharp, with no shimmer, about 35 px wide at zoom 1, and in the same place in both styles.
3. **[agent] Overlays over a Vector counter:** the facing mark, status mark, selection ring and highlight, and tooltip all draw on top.
4. **[agent, owner judges] The Army builder, in both styles:** a 60 px counter per row in the player's colour, and every other element at the same position in both.
5. **[agent, owner judges] Placement:** the list counters fit in 22×30, and a staged ship is drawn in the chosen style with its facing mark.
6. **[agent] The Menu switch and reload:**
   - the switch appears under the language switch, with Vector the default;
   - Scanned is remembered after a reload, and Test mode then shows PNG counters;
   - in French the switch reads "Pions" and "Vectoriel | Numérisé".
7. **[agent] The Drawn view is unchanged in both styles** (a pixel diff).

## Verified myself vs. taken on trust

**Reviewer, read-only, in the worktree:**
- HEAD is `d0baa85`.
- `npm run verify` exited 0: 134 files, 2079 passed, 2 skipped; lint at 17.
- `npm run check:intent` passed (34 files, 3208 lines).
- `trace.mjs --check` exited 0, and its 14 scores match `TRACE_SCORES` (phalanges is lowest at 0.9268, elephants highest at 0.9784).
- The score is the plain-average IoU, and the threshold is still 0.90.
- The mutation pass above, with backups restored by copy and `git status` clean.
- `checkCell` probed with synthetic cells.
- The bytes of `eslint.config.js`.
- `sheet.png` viewed.
- `devHook.ts` is 500 lines.

**Coordinator, re-run:**
- `npm run verify`: 134 files, 2079 passed, 2 skipped; lint 0 errors and 17 warnings.
- `npm run check:intent`: PASS, 34 files, 3208 lines.
- `node tools/counter-trace/trace.mjs --check`: "files on disk match a fresh run", and quintiremes scores 0.9277.
- `npm run e2e`: **87 passed** (2.0 min). This covers `counter-style.spec.ts`, which settles the e2e claim the reviewer took on trust.
- Mutants, each on the full `vitest run` and restored by copy: **M17**, **M18**, **M26** and **MC1** all survived (2079 passed). This matches the reviewer. MC1 had not been run before and survives as predicted.
- `git status --short` was clean.

**Second reading:** a fresh reviewer, given only the spec, the plan and the hunk. Its answer is recorded under the hunk.

**Taken on trust:** the historical Progress numbers, and `cells.mjs`'s reading of the scan.

## KonMari check

base: e241fb1. The tidy-ups are 80f26a9, 6d3fa23, a102367, 5227525 and 3247038, and the record is f17cf77. Outcome: **kept**.

**Coordinator, re-run** (one heavy command at a time):
- `npm run verify`: 136 files, 2083 passed, 2 skipped; lint 0 errors and 17 warnings. These match the review's counts, so the test count did not fall and the warning count did not rise.
- `npm run check:intent`: FAIL only on the live check, which is owed and not yet recorded (expected at this stage). 38 files and 3357 lines.
- `node tools/counter-trace/trace.mjs --check`: "files on disk match a fresh run".
- `npm run e2e`: **87 passed (1.8 m)**, run on a quiet machine. The earlier full run was made while another review's mutants loaded the machine: it had 2 failures in save-load scenarios, `end-move-warning.spec.ts:221` and `unit-status-markers.spec.ts:186`. The first rerun of those 2 alone also failed: one with "Could not take the save-scenario lock", and the other with a 30 s timeout. Four more reruns of those two specs passed 15/15, two on §108 and two on `main`, with similar timings (28–31 s on §108, 31 s–1.0 m on `main`). The failure was load, not the tidy-up.
- Killed mutants re-applied to the files the tidy-up changed, each restored by copy. All were still killed:
  - K12: `counterTextureKey` ignores the style; 2 tests failed.
  - K13: `exists` ignored; 1 failed.
  - K14: no fallback to the other style when scanned; 1 failed.
  - K22: IoU union uses `&&`; 1 failed.
  - MT1: the score uses the traced field; `--check` reports a diff in `silhouettes.ts` and `report.json`.
  - MF1: the sheet target is back on `r.sil.field`; `--check` reports a diff in `sheet.png`.
  - MOV1: the overlay's green is black; `--check` reports a diff in `crops.jpg`.
- `scripts/size-baseline.json`: no touched file is in the baseline, and no ceiling changed.
- `git status --short` was clean at the end.

**Reviewer's read** (a fresh `heraklios-reviewer`, given only `git log e241fb1..HEAD`): **keep**.
- Reach: every changed line is the intent's own, apart from `addLanguageSwitch`, which the intent's `addCounterStyleSwitch` duplicated line for line.
- Behaviour unchanged:
  - `toCounterUnits` with `pad = 0` is exact in IEEE arithmetic;
  - the `addSwitch` positions, styles, labels, setters and restart are identical;
  - `vectorCounterSpec(...)?.key` equals `vectorTextureKey`;
  - `origin` is the same formula;
  - nothing imports the removed re-exports.
- No test, dependency or `eslint-disable` was touched.
- Principles 5 to 12 are respected (principle 6 is improved).
- `konmari.md` is in the required format, in its own commit.
