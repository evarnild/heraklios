<!-- generated-by: heraklios/review@0.3.0 -->
# §108 review: the original unit counters, redrawn as vector graphics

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
