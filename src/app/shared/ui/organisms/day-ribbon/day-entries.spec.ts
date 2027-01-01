import { BlockPhase, TimeBlock } from '@shared/models/time-block';
import { dayEntriesOf } from './day-entries';

const block = (id: number, start: number, end: number, phase: BlockPhase = 'upcoming') =>
  ({ id, start, end, phase }) as TimeBlock;
const shape = (blocks: readonly TimeBlock[], now: number | null = null) =>
  dayEntriesOf(blocks, now).map((one) =>
    one.kind === 'free' ? one.minutes : one.kind === 'now' ? 'now' : `#${one.block.id}`,
  );

describe('day entries', () => {
  it('should write the free time between two blocks, but not a short break', () => {
    expect(shape([block(2, 720, 780), block(1, 480, 600), block(3, 790, 800)])).toEqual([
      '#1',
      120,
      '#2',
      '#3',
    ]);
  });

  it('should count a cancelled block as free time', () => {
    const day = [block(1, 480, 600), block(2, 600, 720, 'cancelled'), block(3, 720, 780)];
    expect(shape(day)).toEqual(['#1', '#2', 120, '#3']);
  });

  it('should place the current time before, between and after the blocks', () => {
    const day = [block(1, 480, 600), block(2, 720, 780)];
    expect(shape(day, 400)).toEqual(['now', '#1', 120, '#2']);
    expect(shape(day, 650)).toEqual(['#1', 120, 'now', '#2']);
    expect(shape(day, 900)).toEqual(['#1', 120, '#2', 'now']);
  });

  it('should let a running block show the time itself', () => {
    expect(shape([block(1, 480, 600), block(2, 720, 780)], 500)).toEqual(['#1', 120, '#2']);
    expect(shape([], 500)).toEqual([]);
  });
});
