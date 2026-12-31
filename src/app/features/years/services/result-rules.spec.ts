import { Progression, YearResult } from '@core/progressions/models/progression';
import { ResultCount } from '../models/result-count';
import {
  confirmationGroups,
  possibleResults,
  progressByPromotion,
  refusedStudents,
} from './result-rules';

const line = (personId: number, result: YearResult, toConfirm = true) =>
  ({ personId, result, toConfirm }) as Progression;

describe('progressByPromotion', () => {
  const count = (promotionId: number, result: YearResult, students: number): ResultCount => ({
    promotionId,
    promotionName: `X${promotionId}`,
    className: 'X1',
    result,
    count: students,
  });

  it('should add up each promotion, and read an absent result as zero', () => {
    const [first, second] = progressByPromotion([
      count(31, 'ENROLLED', 70),
      count(31, 'PROMOTED', 40),
      count(30, 'LEFT', 2),
    ]);
    expect(first).toMatchObject({ total: 110, decided: 40, undecided: 70 });
    expect(first?.counts.GRADUATED).toBe(0);
    expect(second).toMatchObject({ total: 2, decided: 2, undecided: 0 });
  });

  it('should accept a year without students', () => {
    expect(progressByPromotion([])).toEqual([]);
  });
});

describe('possibleResults', () => {
  const classes = [1, 2, 3, 4, 5].map((level) => ({ level }));

  it('should promote below the last class, and graduate only in it', () => {
    expect(possibleResults(1, classes)).toEqual(['PROMOTED', 'REPEATING', 'ENROLLED']);
    expect(possibleResults(5, classes)).toEqual(['REPEATING', 'GRADUATED', 'ENROLLED']);
  });

  it('should leave the choice to the server when the classes are unknown', () => {
    expect(possibleResults(5, null)).toEqual(['PROMOTED', 'REPEATING', 'GRADUATED', 'ENROLLED']);
  });
});

describe('confirmationGroups', () => {
  it('should make one call per result, also for a departure, and leave the others out', () => {
    const lines = [
      line(1, 'PROMOTED'),
      line(2, 'LEFT'),
      line(3, 'PROMOTED'),
      line(4, 'PROMOTED', false),
    ];
    expect(confirmationGroups(lines)).toEqual([
      { result: 'PROMOTED', studentIds: [1, 3] },
      { result: 'LEFT', studentIds: [2] },
    ]);
  });

  it('should cut a group that is too large for the server', () => {
    const lines = Array.from({ length: 201 }, (_one, id) => line(id, 'PROMOTED'));
    expect(confirmationGroups(lines).map((group) => group.studentIds.length)).toEqual([200, 1]);
  });
});

describe('refusedStudents', () => {
  const failure = (field: string | null) => ({
    code: 'RESULT_NOT_POSSIBLE',
    message: 'Impossible.',
    fallbackKey: 'errors.unexpected' as const,
    requirement: 'YEA-07',
    details: [{ field, line: null, code: 'WRONG_LEVEL', message: 'null null' }],
  });

  it('should find the student from their place in the request', () => {
    expect(refusedStudents(failure('studentIds[1]'), [8, 9])).toEqual([
      { personId: 9, code: 'WRONG_LEVEL' },
    ]);
  });

  it('should ignore a place that does not exist', () => {
    expect(refusedStudents(failure('studentIds[5]'), [8, 9])).toEqual([]);
    expect(refusedStudents(failure(null), [8])).toEqual([]);
  });
});
