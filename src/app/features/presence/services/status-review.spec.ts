import { SheetStudent } from '../models/presence-sheet';
import { changesOf, isLateForNothing, reviewGroupsOf, withDraft } from './status-review';

const student = (personId: number, changes: Partial<SheetStudent> = {}): SheetStudent => ({
  personId,
  firstName: null,
  lastName: `N${personId}`,
  marks: [],
  suggested: null,
  status: null,
  justification: null,
  ...changes,
});

describe('status review', () => {
  it('should put the exceptions first, and trust the recorded status over the suggested one', () => {
    const groups = reviewGroupsOf([
      student(1, { suggested: 'PRESENT' }),
      student(2, { suggested: 'ABSENT', status: 'PRESENT' }),
      student(3, { suggested: 'LATE' }),
      student(4),
      student(5, { status: 'JUSTIFIED' }),
    ]);
    expect(groups.map((one) => [one.status, one.students.map((who) => who.personId)])).toEqual([
      ['ABSENT', [4]],
      ['LATE', [3]],
      ['JUSTIFIED', [5]],
      ['PRESENT', [1, 2]],
    ]);
  });

  it('should only send what really changes', () => {
    const absent = student(1, { suggested: 'ABSENT' });
    const drafts = withDraft(new Map(), absent, 'PRESENT');
    expect(changesOf(drafts)).toEqual([{ personId: 1, status: 'PRESENT' }]);
    expect(changesOf(withDraft(drafts, absent, 'ABSENT'))).toEqual([]);
  });

  it('should warn that late without any signature counts no hour', () => {
    const signed = { marks: [{ number: 1, present: true, signedAt: null }] };
    expect(isLateForNothing(student(1), 'LATE')).toBe(true);
    expect(isLateForNothing(student(1, signed), 'LATE')).toBe(false);
    expect(isLateForNothing(student(1), 'ABSENT')).toBe(false);
  });
});
