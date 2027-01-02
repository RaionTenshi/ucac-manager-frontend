import { BlockPhase, TimeBlock } from '@shared/models/time-block';
import { withStatuses } from './block-statuses';

const block = (id: number, phase: BlockPhase) =>
  ({
    id,
    phase,
    phaseText: 'Tenue',
    phaseIcon: 'check',
    phaseTone: 'neutral',
  }) as unknown as TimeBlock;

describe('withStatuses', () => {
  it('should only write a status on a finished session that has one', () => {
    const records = [
      { sessionId: 1, status: 'ABSENT' as const },
      { sessionId: 3, status: 'PRESENT' as const },
    ];
    const blocks = [block(1, 'past'), block(2, 'past'), block(3, 'running')];
    const shown = withStatuses(blocks, records, (key) => key);
    expect(shown.map((one) => one.phaseText)).toEqual(['presence.status.absent', 'Tenue', 'Tenue']);
    expect(shown[0]).toMatchObject({ phaseTone: 'danger', phaseIcon: 'x' });
  });
});
