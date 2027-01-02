import { toHoursLine, toStudentWeeks, toSummaryLine } from './report-mappers';

const totals = {
  present: 2,
  late: 1,
  absent: 1,
  justified: 0,
  countedHours: 6.5,
  sessionHours: 8,
  rate: 75,
};

describe('report mappers', () => {
  it('should keep an unknown rate unknown', () => {
    const line = { id: 1, name: 'X1', nameEn: null, totals: { ...totals, rate: null } };
    expect(toSummaryLine(line).totals.rate).toBeNull();
    expect(() => toSummaryLine({ ...line, totals: null })).toThrow();
  });

  it('should never show a missing name as a word', () => {
    const named = (name: string) => toStudentWeeks([{ personId: 1, name, weeks: [] }])[0]?.name;
    expect(named('null null')).toBeNull();
    expect(named('Ada null')).toBe('Ada');
    const line = { id: 1, name: 'nonrenseigne Bo', nameEn: null, totals };
    expect(toSummaryLine(line).name).toBe('Bo');
  });

  it('should read the weeks and the hours', () => {
    const weeks = [{ monday: '2026-10-05', totals }];
    expect(toStudentWeeks([{ personId: 1, name: 'Ada', weeks }])[0]?.weeks).toEqual(weeks);
    const hours = {
      personId: 1,
      firstName: 'Ada',
      lastName: null,
      activityId: 2,
      activityName: 'Anglais',
      planned: 4,
      done: 3.5,
      sessions: 2,
    };
    expect(toHoursLine(hours)).toEqual(hours);
  });
});
