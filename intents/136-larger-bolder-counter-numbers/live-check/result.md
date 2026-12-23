# Live check §136, larger, bolder numbers on the counters

- Commit checked ("after"): 9b5c5764d2376b8ed7e99daeca96d6643bae9a6b. "Before": `main` at 191f715a.
- Date: 2026-12-23. Chromium through Playwright, viewport 1100x750, device pixel ratio 1, English, Counters: Vector.
- Zoom 1.5 is 1.4984, the nearest the mouse wheel reaches. Zoom 1 and 2.5 are exact. No page or console error on either side.
- Re-run: `node lc136.mjs <output folder> [1 2 3 4 5 6 m]`. It starts and stops both servers itself.

| Step | Tag | Did | Saw | Result | Files |
|---|---|---|---|---|---|
| 1 | agent, owner judges | Combat test mode; heavy cavalry, phalanxes, heavy chariots, archers, yellow and red, zoom 1, 1.5, 2.5, against `main` | Digits larger and thicker at every zoom. Zoom 2.5: 4, 6, 8, 0 fully open. Zoom 1.5: 6, 8, 0 open; the 4's opening is a tint in the bottom left digit (34 to 53% of the background, before 61 to 74%). Zoom 1: every opening is still lighter or darker than its digit, but the 0 is weaker than before (42 to 58% of the background, before 100%), and the 5 closes up and looks like a 6 or an 8 | done, owner judges | step-01-zoom-1.png, step-01-zoom-1-single-digits.png, step-01-zoom-1.5.png, step-01-zoom-2.5.png |
| 2 | agent, owner judges | Zoom 2.5; heavy chariots, archers, infantry-archers, heavy infantry | I read `(0)` and `(2)` as such on all four. The bracket feet reach the drawing on all four | done, owner judges | step-02-brackets-zoom-2.5.png |
| 3 | agent, owner judges | Zoom 2.5, movement phase, green dot; heavy chariots and heavy cavalry (one-digit defence), galley (`10`, `8`), quinquereme (`25`, `4`) | The dot touches neither value (nearest value over all types: 1.2 screen px). Bottom digits stop at the border line with no clear background row between them. On the ships the yellow facing arrow's dark outline now covers the right edge of the `0` of `10` and the `5` of `25`; before it stopped just short | done, owner judges | step-03-activity-dot-zoom-2.5.png |
| 4 | agent, owner judges | Figure gallery, Standard view; all 56 counters, zoom 1 and 2.5 | At zoom 2.5 I could read the digits on all four colours. Green has the least contrast (near-black on dark green, colours unchanged from `main`), better than before because larger. At zoom 1 green is the hardest to read | done, owner judges | step-04-four-colours.png, step-04-green-large.png, step-04-all-56-after.png (on the page only) |
| 5 | agent | Zoom 2.5, top left corner of a phalanx counter | A square corner, the corner pixel in the border colour; same as `main` | pass | step-05-corner-zoom-2.5.png (on the page only) |
| 6 | agent, owner judges | Menu, 2; the builder's 14 rows; default army and Confirm for both players; Placement's list | Builder: 14 counters with larger digits, none cut off. Placement: 10 rows (the default army has 10 types), larger digits, none cut off. At the list's counter size (about 21 px) the digits are only marks, before and after | done, owner judges | step-06-army-builder.png, step-06-placement-list.png |

## Measured (facts-123456m.json; drawn by the code each server serves, all 14 types in 4 colours)

| | Expected | Before | After |
|---|---|---|---|
| Digit height, zoom 1 | about 4.5 px, +20% | 3.8 to 3.9 px | 4.65 to 4.8 px, +23 to 24% |
| Digit height, zoom 2.5 | about 11.3 px | 9.4 to 9.7 px | 11.6 to 12.0 px |
| Mean stroke, zoom 1 | visibly thicker | 0.76 to 0.97 px | 1.04 to 1.34 px, +34 to 40% |
| Row centre, digits | same | | moved at most 0.03 of 100 counter units |
| Row centre, bracketed value | same | 14.0 | 14.4 units (0.1 px at zoom 1) |
| Left and right margins | same | | within 0.25 units |
| Smallest gap to the border, bottom | does not touch | 1.7 units | 0.05 units (0.04 px at zoom 2.5) |
| Smallest gap to the border, top | does not touch | 1.9 units | 0.3 units (0.2 px at zoom 2.5) |
| Smallest gap to the dot | does not touch | 1.9 units | 1.7 units (1.2 px at zoom 2.5) |
| Smallest gap between two values | does not touch | 18.6 units | 13.3 units |

The heights include the digits' outline.
