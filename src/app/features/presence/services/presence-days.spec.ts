import { PresenceRecord } from '@core/presence/models/presence-record';
import { firstMonthOf, presenceMonths } from './presence-days';

const record = (day: string, countedHours: number, changes: Partial<PresenceRecord> = {}) =>
  ({
    sessionId: 1,
    activityName: 'Anglais',
    module: null,
    day,
    startTime: '08:00',
    endTime: '12:00',
    sessionHours: 4,
    countedHours,
    status: countedHours === 0 ? 'ABSENT' : 'PRESENT',
    ...changes,
  }) satisfies PresenceRecord;
const YEAR = { from: '2026-10-01', to: '2026-12-31' };
const dayOf = (records: readonly PresenceRecord[], day: string) =>
  presenceMonths(records, YEAR)
    .flatMap((one) => one.weeks.flat())
    .find((one) => one?.day === day);

describe('presence days', () => {
  it('should be darker when more hours count, on the scale of the whole year', () => {
    const records = [
      record('2026-10-05', 4),
      record('2026-10-05', 4),
      record('2026-11-10', 3),
      record('2026-11-11', 0),
    ];
    expect(dayOf(records, '2026-10-05')).toMatchObject({
      level: 5,
      countedHours: 8,
      sessionHours: 8,
    });
    expect(dayOf(records, '2026-11-10')?.level).toBe(2);
    expect(dayOf(records, '2026-11-11')).toMatchObject({ level: 0, absences: 1 });
    expect(dayOf(records, '2026-11-12')?.records).toEqual([]);
  });

  it('should not count a justified absence as an absence', () => {
    const justified = record('2026-10-05', 0, { status: 'JUSTIFIED' });
    expect(dayOf([justified], '2026-10-05')?.absences).toBe(0);
  });

  it('should open on the last month with something, or on today', () => {
    const months = presenceMonths([], YEAR).map((one) => one.month);
    expect(months).toEqual(['2026-10', '2026-11', '2026-12']);
    expect(firstMonthOf(months, [], '2026-12-03')).toBe('2026-12');
    const records = [record('2026-11-10', 3), record('2026-10-05', 3)];
    expect(firstMonthOf(months, records, '2026-12-03')).toBe('2026-11');
    expect(firstMonthOf(months, [], '2028-01-01')).toBe('2026-10');
  });
});
