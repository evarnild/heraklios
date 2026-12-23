<!-- generated-by: heraklios/review@0.4.1 -->
# §136 review, round 2 — Larger, bolder numbers on the counters

**What changed.** The counter borders have square corners again, and one comment is corrected. The numbers are as in round 1: 20% higher and a little thicker.

**Verdict.** attest — no finding needs rework; approve if you agree (Attested tier: this report is the review).

**You.** Judge the pictures of the live check: zoom 1 (the 5 and the 0), green, and the ships. Then approve, or say what to change.

verdict: attest
tier: attested
reviewed-commit: 14ccc339
round: 2
sampled: no
run: auto
live-check: owed
diff-read: not-needed

## Findings

None new. Round 1's F1 and F4 are fixed, F2 is decided a (the larger brackets stay), and F3 needed no change.

Two notes, no change asked for: `vectorCounters.test.ts:87-89` has one dense 208-character line, and the change stands exactly at the adjustment's limit of 60 lines.

## The change

- `src/ui/counterArt/counterLayout.ts` — the digits are 1.2 times the print's height on the same row centres, with an outline 0.5 units wide (outcomes 1 and 3); the header comment says how the digits differ from the print (F4).
- `src/ui/counterArt/vectorCounters.ts` — each value is also outlined in its own colour (outcome 2); the join goes back to `miter` before the border is drawn (F1).
- `counterLayout.test.ts`, `vectorCounters.test.ts` — the size, every value inside the border and off its neighbours, the outline, and the border's square corners.
- `README.md` — one phrase about the lettering.

## Live check

- owed: rule 1 (`src/ui/**`), and the change is visual.
- setup: in the worktree, with `HERAKLIOS_SAVES_DIR` set to a scratch folder, `npm run dev -- --port 5236 --strictPort --host 127.0.0.1`. English, Counters: Vector.
- steps:
  1. [agent, owner judges] Menu → "Combat test mode (units face to face, 2 hexes)" → close-ups of heavy cavalry, phalanxes, heavy chariots and archers at zoom 1, 1.5 and 2.5, beside the same shots from `main` — you should see: larger, thicker digits, with 4, 6, 8 and 0 still open.
  2. [agent, owner judges] zoom 2.5 → heavy chariots, archers, infantry-archers and heavy infantry — you should see: `(0)` and `(2)` still read as such, the larger brackets running into the drawing is accepted (F2 a).
  3. [agent, owner judges] zoom 2.5 → a counter with its activity dot, once with a one-digit defence and once on a galley (`10` and `8`) — you should see: the dot touches neither value, and the bottom digits do not run into the border (they stand very close to it; that is expected, F3).
  4. [agent, owner judges] Menu → "Figure gallery (dev)", Standard view → the same type in all four colours — you should see: digits you can read on each colour; look hardest at green.
  5. [agent] zoom 2.5 → one corner of a counter — you should see: a square corner (F1).
  6. [agent, owner judges] Menu → "2" → the army builder's 14 rows; then "Use default army" and "Confirm army" for both players → Placement's list — you should see: the same larger digits, nothing cut off.

result: pass pending owner

Run by a fresh live checker on 2026-12-23 at 9b5c5764, against `main` at 191f715a. Page: https://claude.ai/artifact/LFGct5GxvV8mJ93pZMoZTx (private). Copy: [`live-check/result.md`](live-check/result.md).

- Step 1 [agent, owner judges]: done, for you to judge. Larger and thicker at every zoom; all openings clear at 2.5; at 1.5 the opening of the 4 is a tint. At zoom 1 the middle of the 0 is weaker than before, and the 5 fills in and can look like a 6 or an 8 ([five digits](live-check/step-01-zoom-1-single-digits.png), [zoom 1](live-check/step-01-zoom-1.png), [1.5](live-check/step-01-zoom-1.5.png), [2.5](live-check/step-01-zoom-2.5.png)).
- Step 2 [agent, owner judges]: done, for you to judge. `(0)` and `(2)` read as such ([picture](live-check/step-02-brackets-zoom-2.5.png)).
- Step 3 [agent, owner judges]: done, for you to judge. The dot touches no value (1.2 px at the nearest); the bottom digits stand on the border line. New: on the ships, the facing arrow's dark edge covers the right edge of the last digit of `10` and `25` ([picture](live-check/step-03-activity-dot-zoom-2.5.png)).
- Step 4 [agent, owner judges]: done, for you to judge. Readable in all four colours at 2.5; green has the least contrast ([green](live-check/step-04-green-large.png), [four colours](live-check/step-04-four-colours.png)).
- Step 5 [agent]: pass. The corner is square, as on `main`.
- Step 6 [agent, owner judges]: done, for you to judge. Nothing is cut off ([builder](live-check/step-06-army-builder.png), [Placement](live-check/step-06-placement-list.png)).
- Measured on all 56 counters: digits 23 to 24% higher with their outline, strokes 34 to 40% thicker, no digit over the border.
- **Coordinator, re-run:** steps 1 and 5 and the measurements, into another folder: the five pictures are identical, and so is every measurement.

## Not checked

- Whether the digits are bold and readable enough to your eye, above all on green. That is the live check.
- The running game by eye on this commit; it was looked at in round 1, and only the border's join changed since.
- A real screen at pixel ratio 2, other browsers and other operating systems.
- The intent's contrast ratios, and the print's measurements in `silhouettes.ts`.

## Earlier rounds

- r1: rework — F1 and F4 fixed; F2 decided a ("/auto 136 F2 a, keep the larger brackets"); F3 left (Worth a look)

---
Evidence: what the verdict rests on.

## Passes

| # | Pass | Result |
| --- | --- | --- |
| 1 | Intent match | pass; the brackets over the drawing are your F2 decision |
| 2 | Type check | pass: FAIL only on the owed live check |
| 3 | Rulebook fidelity | pass; no rule code |
| 4 | Tests | pass |
| 5 | Boundary and conventions | pass |
| 6 | Numbers in prose | pass |
| 7 | Documentation | pass |
| 8 | Guardrails | pass; 17 warnings, cap 17, no new dependency |
| 9 | Footguns | pass; none apply |
| 10 | Architecture | pass |

## Type check

```
type-check: FAIL (intent 136, adjustment)
  error: A live check is owed and not recorded. Do the steps in intents/136-larger-bolder-counter-numbers/review.md → ## Live check, then set live_checked: <stamp> in intents/136-larger-bolder-counter-numbers/metadata.yml.
  note:  5 file(s), 60 line(s) changed outside intents/.
  note:  updates from main: 1
```

## Mutants

| Mutant | Result |
| --- | --- |
| R1 `vectorCounters.ts:54` the reset to `miter` removed | killed by `outlines each value in its own colour, with round joins (§136)` |
| M4 `vectorCounters.ts:52` outline not drawn | killed by the same test |

M1, M2, M3 and M5 were killed in round 1; the lines they change and the assertions that killed them are the same.

## Verified myself vs. taken on trust

- Reviewer, ran: `npm run verify` (exit 0: 183 files, 2958 tests passed and 2 skipped, 17 warnings), `npm run e2e` (88 passed), `npm run check:intent`, both mutants, and a pixel comparison of all 56 counters through the real drawing code: the border differs from the one before §136 in 0 pixels.
- **Coordinator, record** — npm run verify not re-run: covered: 14ccc33 tree 4c0c07d, green, 183 files, 2960 tests, 17 warnings, 2026-12-23T10:14:16Z
- **Coordinator, re-run** — `npm run check:intent`: the text above.
- **Coordinator, re-run** — `npm run e2e`: 88 passed.
- **Coordinator, re-run** — R1, the mutant the rework says it kills: killed, by the same test.
- On trust: the pixel comparison, and round 1's measurements.
