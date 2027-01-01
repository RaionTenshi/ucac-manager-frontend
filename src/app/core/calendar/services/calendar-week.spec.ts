import { calendarDayFrom, mondayOf, weekOf } from './calendar-week';

describe('calendar week', () => {
  it('should start a week on Monday, even for a Sunday', () => {
    expect(mondayOf('2027-01-12')).toBe('2027-01-11');
    expect(mondayOf('2027-01-11')).toBe('2027-01-11');
    expect(mondayOf('2027-01-17')).toBe('2027-01-11');
    expect(weekOf('2027-01-01')).toEqual([
      '2026-12-28',
      '2026-12-29',
      '2026-12-30',
      '2026-12-31',
      '2027-01-01',
      '2027-01-02',
      '2027-01-03',
    ]);
  });

  it('should ignore a day that does not exist', () => {
    expect(calendarDayFrom('2027-01-12')).toBe('2027-01-12');
    for (const text of ['2027-02-31', '2027-13-01', '12/01/2027', '', null, undefined]) {
      expect(calendarDayFrom(text)).toBeNull();
    }
  });
});
