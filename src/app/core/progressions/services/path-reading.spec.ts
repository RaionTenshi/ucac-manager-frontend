import { Progression } from '../models/progression';
import { studentTargetOf, withoutReasons } from './path-reading';

const line = (yearStart: string, promotionId: number) =>
  ({
    yearStart,
    promotionId,
    departmentId: 1,
    siteId: 2,
    departures: [
      { date: '2026-11-10', reason: 'Voyage', returnDate: '2026-12-01', returnReason: 'Retour' },
    ],
  }) as unknown as Progression;

describe('path reading', () => {
  it('should place a student where they were last', () => {
    const path = [line('2025-10-01', 7), line('2026-10-01', 8)];
    expect(studentTargetOf(path)).toEqual({ promotionId: 8, departmentId: 1, siteId: 2 });
    expect(studentTargetOf([])).toEqual({});
  });

  it('should keep the dates of a departure, but not its reasons', () => {
    expect(withoutReasons([line('2026-10-01', 8)])[0]?.departures).toEqual([
      { date: '2026-11-10', reason: null, returnDate: '2026-12-01', returnReason: null },
    ]);
  });
});
