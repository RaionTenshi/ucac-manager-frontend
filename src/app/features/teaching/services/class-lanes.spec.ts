import { Session } from '@core/sessions/models/session';
import { TimeBlock } from '@shared/models/time-block';
import { classLanes } from './class-lanes';

describe('classLanes', () => {
  it('should give a lane to a free class, and repeat a shared session', () => {
    const sessions = [
      { id: 1, activity: { classNames: ['X1', 'X2'] } },
      { id: 2, activity: { classNames: ['X9'] } },
    ] as unknown as Session[];
    const blocks = [{ id: 1 }, { id: 2 }] as TimeBlock[];
    const lanes = classLanes(['X1', 'X2', 'X3'], sessions, blocks);
    expect(lanes.map((one) => [one.label, one.blocks.map((block) => block.id)])).toEqual([
      ['X1', [1]],
      ['X2', [1]],
      ['X3', []],
      ['X9', [2]],
    ]);
  });
});
