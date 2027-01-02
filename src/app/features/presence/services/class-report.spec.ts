import { PresenceTotals } from '@core/presence/models/presence-record';
import { classReportOf, isOnlyJustified, lowestFirst } from './class-report';

const totals = (rate: number | null, justified = 0): PresenceTotals => ({
  present: 1,
  late: 0,
  absent: 0,
  justified,
  countedHours: 1,
  sessionHours: 1,
  rate,
});

describe('class report', () => {
  it('should put the lowest rate first, and an unknown rate last, never as zero', () => {
    const lines = [null, 90, 0, null, 40].map((rate, id) => ({ id, totals: totals(rate) }));
    expect(lowestFirst(lines).map((one) => one.id)).toEqual([2, 4, 1, 0, 3]);
  });

  it('should line up the weeks, and keep an empty place for a missing one', () => {
    const week = (monday: string, rate: number) => ({ monday, totals: totals(rate) });
    const report = classReportOf(
      [
        { personId: 1, name: null, weeks: [week('2026-10-12', 50)] },
        { personId: 2, name: 'Bo', weeks: [week('2026-10-05', 80), week('2026-10-12', 90)] },
      ],
      [{ id: 1, name: 'Ada', nameEn: null, totals: totals(50) }],
    );
    expect(report.mondays).toEqual(['2026-10-05', '2026-10-12']);
    expect(report.students.map((one) => one.name)).toEqual(['Ada', 'Bo']);
    expect(report.students[0]?.weeks.map((one) => one?.rate ?? null)).toEqual([null, 50]);
    expect(report.students[1]?.totals).toBeNull();
  });

  it('should tell a justified week from an empty one', () => {
    expect(isOnlyJustified(totals(null, 2))).toBe(true);
    expect(isOnlyJustified(totals(null))).toBe(false);
    expect(isOnlyJustified(totals(50, 1))).toBe(false);
  });
});
