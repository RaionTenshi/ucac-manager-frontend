import { TimeBlock } from '@shared/models/time-block';
import { hourMarks, hoursAround, inColumns, percentOf } from './block-columns';

const block = (id: number, start: number, end: number) => ({ id, start, end }) as TimeBlock;
const places = (blocks: readonly TimeBlock[]) =>
  inColumns(blocks).map(({ block: { id }, column, columns }) => [id, column, columns]);

describe('block columns', () => {
  it('should give the whole width to blocks that follow each other', () => {
    expect(places([block(2, 600, 720), block(1, 480, 600)])).toEqual([
      [1, 0, 1],
      [2, 0, 1],
    ]);
  });

  it('should put blocks of the same time side by side', () => {
    expect(places([block(1, 480, 600), block(2, 540, 660), block(3, 600, 720)])).toEqual([
      [1, 0, 2],
      [2, 1, 2],
      [3, 0, 2],
    ]);
  });

  it('should show a school day, and more hours when a block needs them', () => {
    expect(hoursAround([])).toEqual({ from: 7, to: 18 });
    expect(hoursAround([block(1, 330, 1125)])).toEqual({ from: 5, to: 19 });
    expect(hourMarks({ from: 7, to: 10 })).toEqual([7, 8, 9]);
    expect(percentOf(540, { from: 8, to: 10 })).toBe(50);
  });
});
