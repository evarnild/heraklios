<!-- generated-by: heraklios/review@0.4.1 -->
# Round 1 (history) — Larger, bolder numbers on the counters

**What changed.** The numbers on the Vector counters are 20% higher and a little thicker. Nothing else about the values or the rules changed.

**Verdict.** rework — 2 findings need rework, 1 of them your decision (F2).

**You.** Nothing open: F2 is answered (a). F1 and F4 go to the rework, then round 2.

- verdict: rework
- tier: attested
- reviewed-commit: 5b7e1cf9
- round: 1
- sampled: no
- run: auto
- live-check: owed
- diff-read: not-needed

## Findings

**F1 · LOW** `src/ui/counterArt/vectorCounters.ts:48` — the outline sets `lineJoin = 'round'`, and it is still set when the border is drawn, so the four outer corners of every counter's border are now slightly rounded.
It is about one texture pixel per corner, on all 56 counters. Nobody asked for it, and no test sees it.
Needs rework: keep the round join to the digits (save and restore around the text loop, or `ctx.lineJoin = 'miter'` before the border's `strokeRect`), with an assertion in `vectorCounters.test.ts` that the join at `strokeRect` is not `round`. Round 2 runs mutant **R1**, which takes that line out again; the new test must fail on it.

**F2 · MEDIUM** `src/ui/counterArt/counterLayout.ts:70` and `:94`, and the intent's "Room measured" list — the parentheses of the middle value now overlap the drawing on four land types, and touch it on a fifth.
The intent measured the top row as ending at 20.2 units. That is right for digits, but parentheses hang lower: they end at 25.1 (22.7 before), and the bow, the helmet and the horse start at about 20 to 23. The 20% was accepted on that measurement.

| Type | Overlap before (square units) | Now | Part of that parenthesis |
| --- | --- | --- | --- |
| Heavy chariots | 0.38 | 16.77 | 18.9% of `)` |
| Archers | 1.06 | 8.20 | 9.3% of `(` |
| Infantry-archers | 0 | 8.11 | 9.2% of `(` |
| Heavy infantry | 0 | 3.32 | 3.7% of `)` |
| Light chariots | 0 | 0.02 | touches only |

No digit overlaps a drawing on any type, and `(0)` and `(2)` can be read at zoom 1.5 and 2.5. The foot of the parenthesis runs into the drawing, because the two colours are almost the same.
Needs decision:
a) Accept the overlap: no code change. · b) Larger digits, but parentheses at their old size: the overlap goes back to about what it was, at the cost of a second font size inside one value. · c) A step smaller than 20% for all the numbers.
Recommend a: every digit stays clear and the parentheses still read as parentheses; b adds code for a small gain, and c gives up part of what you asked for. → taken: a (eric@new-lenovo: "/auto 136 F2 a, keep the larger brackets")

**F3 · LOW** `src/ui/counterArt/counterLayout.ts:72` — the outline is 0.5 units, not the 0.8 the intent starts from, because at 0.8 the round digits of the bottom row would enter the border by 0.113 units.
At 0.5 they clear it by 0.037 units, which no eye can see (0.03 px at zoom 2.5): the bottom digits look as if they stand on the border. That comes from the 20%, not from the outline. The gain in thickness comes mostly from the size: a stem of 1 goes from 3.75 to 5.00 units (+33%), of which the outline is 0.5.
Worth a look.

**F4 · LOW** `src/ui/counterArt/counterLayout.ts:11-13` — the comment still says the digits differ from the print only in their lettering; they now differ in size too.
Worth a look: the rework of F1 can correct the words.

## The change

- `src/ui/counterArt/counterLayout.ts` — the digits are 1.2 times the print's height on the same row centres, and a new constant holds the outline's width (outcomes 1 and 3).
- `src/ui/counterArt/vectorCounters.ts` — each value is also outlined in its own colour (outcome 2). Side effect: F1.
- `counterLayout.test.ts`, `vectorCounters.test.ts` — the size, every value inside the border and off its neighbours, and the outline.
- `README.md` — one phrase about the lettering.

## Live check

- owed: rule 1 (`src/ui/**`), and the change is visual. It runs after the rework.
- setup: in the worktree, with `HERAKLIOS_SAVES_DIR` set to a scratch folder, `npm run dev -- --port 5236 --strictPort --host 127.0.0.1`. English, Counters: Vector.
- steps:
  1. [agent, owner judges] Menu → "Combat test mode (units face to face, 2 hexes)" → close-ups of heavy cavalry, phalanxes, heavy chariots and archers at zoom 1, 1.5 and 2.5, beside the same shots from `main` — you should see: larger, thicker digits, with 4, 6, 8 and 0 still open.
  2. [agent, owner judges] zoom 2.5 → heavy chariots, archers, infantry-archers and heavy infantry — you should see: `(0)` and `(2)` still read as such, in line with the answer to F2.
  3. [agent, owner judges] zoom 2.5 → a counter with its activity dot, once with a one-digit defence and once on a galley (`10` and `8`) — you should see: the dot touches neither value, and the bottom digits do not run into the border.
  4. [agent, owner judges] Menu → "Figure gallery (dev)", Standard view → the same type in all four colours — you should see: digits you can read on each colour; look hardest at green.
  5. [agent] zoom 2.5 → one corner of a counter — you should see: a square corner (F1).
  6. [agent, owner judges] Menu → "2" → the army builder's 14 rows; then "Use default army" and "Confirm army" for both players → Placement's list — you should see: the same larger digits, nothing cut off.

## Not checked

- Whether the digits are bold and readable enough to your eye, above all on green. That is the live check.
- A real screen at pixel ratio 2, other browsers and other operating systems. Fallback fonts were forced in Chromium on Windows only; there every value stays inside the border.
- Pictures from the running game of archers at zoom 1 and 1.5 and of infantry-archers at zoom 1. The canvas renderings cover archers at all three.
- The intent's contrast ratios, and the print's measurements in `silhouettes.ts`.

---
Evidence: what the verdict rests on.

## Passes

| # | Pass | Result |
| --- | --- | --- |
| 1 | Intent match | findings (F1 is not asked for, F2 is a wrong measurement in the intent) |
| 2 | Type check | pass |
| 3 | Rulebook fidelity | pass; no rule code, the values still come from `units.ts` |
| 4 | Tests | findings (no test sees F1) |
| 5 | Boundary and conventions | pass |
| 6 | Numbers in prose | findings (F2) |
| 7 | Documentation | pass, one note (F4) |
| 8 | Guardrails | pass; 17 warnings, cap 17, no new dependency |
| 9 | Footguns | pass; none apply |
| 10 | Architecture | pass; sizes stay in the pure layout module, drawing in the renderer |

## Type check

```
type-check: PASS (intent 136, adjustment)
  note:  5 file(s), 56 line(s) changed outside intents/.
  note:  updates from main: 1
```

## Mutants

| Mutant | Result |
| --- | --- |
| M1 `counterLayout.ts:72` outline 0.5 → 0.8 | killed by `keep every value of the 14 types…` and one more |
| M2 `counterLayout.ts:70` height 1.2 → 1.25 | killed by `are 1.2 times the print's height…` and one more |
| M3 `counterLayout.ts:85` baseline from the old height | killed by `are 1.2 times the print's height…` and one more |
| M4 `vectorCounters.ts:52` outline not drawn | killed by `outlines each value in its own colour…` |
| M5 `vectorCounters.ts:48` outline in the drawing's colour | killed by `outlines each value in its own colour…` |

## Verified myself vs. taken on trust

- Reviewer, ran: `npm run verify` (exit 0: 183 files, 2958 tests passed and 2 skipped, 17 warnings), `npm run check:intent`, `npm run e2e` (88 passed), the five mutants, renderings of all 14 types through the real drawing code before and after, the overlap areas, the glyph numbers from the font file, and the running game on port 5236.
- **Coordinator, record** — npm run verify not re-run: covered: 5b7e1cf tree a01796b, green, 183 files, 2960 tests, 17 warnings, 2026-12-23T09:20:07Z
- **Coordinator, re-run** — `npm run check:intent`: PASS, as above.
- **Coordinator, re-run** — `npm run e2e`: 88 passed. No mutant survived, so none was re-run.
- **Coordinator, looked at** — the before and after pictures of F1 and F2, and the drawing code: the round join is set before the border is drawn.
- On trust: the overlap areas and the stem widths.
