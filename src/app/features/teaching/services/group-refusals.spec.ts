import { ApiFailure } from '@core/http/models/api-failure';
import { groupRefusalsOf } from './group-refusals';

describe('groupRefusalsOf', () => {
  const sent = [
    { groupId: 1, studentIds: [10] },
    { groupId: 2, studentIds: [11, 12] },
  ];
  const refusal = (field: string, message: string) =>
    ({ details: [{ field, line: null, message }] }) as unknown as ApiFailure;

  it('should find the student from their place in the sending', () => {
    expect(groupRefusalsOf(refusal('groups[1].studentIds[1]', 'Groupe C'), sent)).toEqual([
      { studentId: 12, text: 'Groupe C' },
    ]);
  });

  it('should keep the message when nobody is pointed at', () => {
    expect(groupRefusalsOf(refusal('member', 'Ada Essai'), sent)).toEqual([
      { studentId: null, text: 'Ada Essai' },
    ]);
    expect(groupRefusalsOf(null, sent)).toEqual([]);
  });
});
