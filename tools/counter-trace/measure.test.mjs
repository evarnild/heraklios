import { describe, expect, it } from 'vitest';
import { checkCell } from './measure.mjs';

// A synthetic scan: one cell of 60 x 40 px at (10, 10), paper 200, with a 2 px dark line on each side.
const W = 100;
const H = 80;
const nominal = { w: 60, h: 40 };
const grid = { xs: [[10, 70], [10, 70]], ys: [[10, 10], [50, 50]] };
const levels = { paper: 200, contrast: 60 };

function scan({ skip = [], shiftGrid = 0 } = {}) {
  const gray = new Float32Array(W * H).fill(200);
  const dark = (x, y) => {
    gray[y * W + x] = 40;
  };
  for (let t = -1; t <= 0; t++) {
    for (let x = 10; x <= 70; x++) {
      if (!skip.includes('top')) dark(x, 10 + t);
      if (!skip.includes('bottom')) dark(x, 50 + t);
    }
    for (let y = 10; y <= 50; y++) {
      if (!skip.includes('left')) dark(10 + t, y);
      if (!skip.includes('right')) dark(70 + t, y);
    }
  }
  const g = shiftGrid === 0 ? grid : { xs: [[10 + shiftGrid, 70 + shiftGrid], [10 + shiftGrid, 70 + shiftGrid]], ys: grid.ys };
  return { src: { gray, w: W, h: H }, grid: g };
}

describe('checkCell', () => {
  it('accepts a cell whose four lines are where the grid says', () => {
    const s = scan();
    const r = checkCell(s.src, s.grid, nominal, 0, 0, levels);
    expect(r.sides).toEqual({ top: true, right: true, bottom: true, left: true });
    expect(r.ok).toBe(true);
  });

  it('rejects a cell with no line on its right side, and says which side', () => {
    const s = scan({ skip: ['right'] });
    const r = checkCell(s.src, s.grid, nominal, 0, 0, levels);
    expect(r.ok).toBe(false);
    expect(r.sides).toEqual({ top: true, right: false, bottom: true, left: true });
  });

  it('rejects a grid 4 px off the printed lines (left and right)', () => {
    const s = scan({ shiftGrid: 4 });
    const r = checkCell(s.src, s.grid, nominal, 0, 0, levels);
    expect(r.ok).toBe(false);
    expect(r.sides.left).toBe(false);
    expect(r.sides.right).toBe(false);
  });
});
