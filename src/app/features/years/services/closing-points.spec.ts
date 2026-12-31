import { AcademicYear } from '@core/academic-years/models/academic-year';
import { ClosingCheck, UnpublishedEvaluation } from '../models/transition';
import { closingPoints } from './closing-points';

const year = (startYear: number, state: AcademicYear['state']): AcademicYear => ({
  id: startYear,
  startDate: `${startYear}-09-01`,
  endDate: `${startYear + 1}-08-31`,
  state,
  name: '',
  startYear,
});
const open = year(2026, 'OPEN');
const nothing: ClosingCheck = {
  possible: true,
  undecided: 0,
  toConfirm: 0,
  unfinishedSessions: 0,
  students: { items: [], total: 0 },
  evaluations: [],
};

describe('closingPoints', () => {
  const kinds = (check: ClosingCheck, years: AcademicYear[], today: string) =>
    closingPoints(check, open, years, today).map((one) => `${one.level}:${one.kind}`);

  it('should let a finished year close', () => {
    expect(kinds(nothing, [open, year(2027, 'PLANNED')], '2027-08-31')).toEqual([
      'ready:allDecided',
    ]);
  });

  it('should block on one student without a result, or one to confirm', () => {
    const years = [open, year(2027, 'PLANNED')];
    expect(kinds({ ...nothing, undecided: 1 }, years, '2027-09-01')).toEqual([
      'blocking:undecided',
    ]);
    expect(kinds({ ...nothing, toConfirm: 1 }, years, '2027-09-01')).toEqual([
      'blocking:toConfirm',
    ]);
  });

  it('should only warn about grades, sessions, dates and the next year', () => {
    const evaluations = [{} as UnpublishedEvaluation];
    expect(kinds({ ...nothing, evaluations, unfinishedSessions: 4 }, [open], '2026-12-31')).toEqual(
      [
        'ready:allDecided',
        'warning:unpublished',
        'warning:sessions',
        'warning:early',
        'warning:noNextYear',
      ],
    );
  });

  it('should block when the next year leaves a hole', () => {
    expect(kinds(nothing, [open, year(2028, 'PLANNED')], '2027-09-01')).toContain('blocking:gap');
  });
});
