// What the stroke pass looks for (§114 T6): per type, each thin printed detail the
// fill trace loses, where to look (rectangles in counter units, 100 wide) and, for
// ships, what to expect. No stroke is written here: the scan decides every point.
// Regions keep clear of the digit zones, the sails and the decks, which are the
// fill's. `reach`, `contrast`, `close` and `minLength` tune the ridge search of
// one detail (strokes.mjs; defaults in `PARAMS`); `slant` is an oar's direction in
// degrees from the x axis (y down) and `tolerance` how far a line may turn from it.
//
// Ships (`banks` is what the tool checks; oars per bank are reported, §114 decision 2a). A hull is one closed outline round the ink of the hull and the ridge
// (`form: 'outline'`: stroked at the printed line's width; `'solid'`: filled, for a
// hull the print draws as solid ink; all four ships are drawn as outlines on the
// average). Oars and banks were counted on the averaged crop at 6x, then confirmed
// by the tool: a bank is a group of oars along the hull, set apart from the next by
// a gap over 1.5 times the median gap (`countOars`); oars are the slanted lines
// the ridge search finds in the oar region. The scan is the sheet's 73-pixel-wide
// counter, so the hatching of the trireme's and quinquereme's banks is at the limit
// of what it holds: the banks are certain (3 and 2), the number of lines in each
// is the tool's reading, not an independent count.

export const DETAILS = {
  'archers': [
    {
      name: 'bow string',
      kind: 'line',
      regions: [
        { x0: 17.3, y0: 33.4, x1: 31.7, y1: 65.9 },
        { x0: 33.4, y0: 71.0, x1: 65.9, y1: 81.3 },
      ],
      minLength: 14,
      close: 2,
    },
  ],
  'fantassins-archers': [
    {
      name: 'bow string',
      kind: 'line',
      regions: [
        { x0: 43.6, y0: 53.9, x1: 77.9, y1: 81.3 },
      ],
      minLength: 14,
      close: 2,
    },
  ],
  'cavalerie-legere': [
    {
      name: 'reins',
      kind: 'line',
      regions: [
        { x0: 29.9, y0: 63.1, x1: 61.8, y1: 98.4 },
      ],
      reach: 4,
      contrast: 0.05,
      minLength: 12,
      close: 2,
    },
  ],
  'elephants': [
    {
      name: 'tusk',
      kind: 'outline',
      regions: [
        { x0: 29.9, y0: 71.7, x1: 69.3, y1: 81.3 },
      ],
      form: 'outline',
      reach: 7,
      contrast: 0.05,
      close: 4,
      minLength: 6,
    },
  ],
  'galeres': [
    {
      name: 'hull',
      kind: 'hull',
      regions: [
        { x0: 7.0, y0: 35.1, x1: 95.0, y1: 64.9 },
      ],
      form: 'outline',
      contrast: 0.08,
      close: 5,
    },
    {
      name: 'oars',
      kind: 'oars',
      regions: [
        { x0: 12.8, y0: 65.2, x1: 72.7, y1: 74.4 },
      ],
      slant: 95,
      tolerance: 40,
      reach: 9,
      contrast: 0.1,
      close: 2,
      minLength: 8,
      banks: 1,
    },
  ],
  'biremes': [
    {
      name: 'hull',
      kind: 'hull',
      regions: [
        { x0: 7.7, y0: 55.6, x1: 95.0, y1: 67.9 },
        { x0: 7.7, y0: 40.2, x1: 29.9, y1: 67.9 },
        { x0: 74.4, y0: 48.8, x1: 95.0, y1: 67.9 },
      ],
      form: 'outline',
      contrast: 0.08,
      close: 5,
    },
    {
      name: 'oars',
      kind: 'oars',
      regions: [
        { x0: 12.8, y0: 68.6, x1: 72.7, y1: 82.3 },
      ],
      slant: 105,
      tolerance: 40,
      reach: 9,
      contrast: 0.1,
      close: 3,
      minLength: 14,
      banks: 1,
    },
  ],
  'triremes': [
    {
      name: 'hull',
      kind: 'hull',
      regions: [
        { x0: 7.7, y0: 48.1, x1: 95.0, y1: 68.6 },
        { x0: 7.7, y0: 33.4, x1: 28.2, y1: 69.3 },
        { x0: 74.4, y0: 36.8, x1: 95.0, y1: 69.3 },
      ],
      form: 'outline',
      contrast: 0.08,
      close: 5,
    },
    {
      name: 'oars',
      kind: 'oars',
      regions: [
        { x0: 12.8, y0: 51.5, x1: 74.4, y1: 65.2 },
      ],
      slant: -62,
      tolerance: 30,
      reach: 5,
      contrast: 0.04,
      close: 2,
      minLength: 14,
      banks: 3,
    },
  ],
  'quintiremes': [
    {
      name: 'hull',
      kind: 'hull',
      regions: [
        { x0: 8.4, y0: 41.2, x1: 94.0, y1: 71.4 },
      ],
      form: 'outline',
      contrast: 0.08,
      close: 6,
    },
    {
      name: 'oars',
      kind: 'oars',
      regions: [
        { x0: 12.8, y0: 47.1, x1: 81.3, y1: 67.6 },
      ],
      slant: -62,
      tolerance: 35,
      reach: 5,
      contrast: 0.04,
      close: 2,
      minLength: 12,
      banks: 2,
    },
  ],
};
