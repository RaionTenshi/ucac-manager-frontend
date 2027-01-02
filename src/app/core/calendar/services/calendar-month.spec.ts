import { calendarMonthFrom, daysOfMonth, monthsBetween, weeksOfMonth } from './calendar-month';

describe('calendar month', () => {
  it('should find the last day, leap years included', () => {
    expect(daysOfMonth('2026-11')).toEqual({ from: '2026-11-01', to: '2026-11-30' });
    expect(daysOfMonth('2026-12').to).toBe('2026-12-31');
    expect(daysOfMonth('2027-02').to).toBe('2027-02-28');
    expect(daysOfMonth('2028-02').to).toBe('2028-02-29');
  });

  it('should list the months of a school year, across the new year', () => {
    expect(monthsBetween('2026-10-15', '2027-02-01')).toEqual([
      '2026-10',
      '2026-11',
      '2026-12',
      '2027-01',
      '2027-02',
    ]);
  });

  it('should lay out full weeks from Monday, without the days of other months', () => {
    const weeks = weeksOfMonth('2026-11');
    // Le 1er novembre 2026 est un dimanche.
    expect(weeks[0]).toEqual([null, null, null, null, null, null, '2026-11-01']);
    expect(weeks.at(-1)?.[0]).toBe('2026-11-30');
    expect(weeks.flat().filter((one) => one !== null)).toHaveLength(30);
    expect(weeksOfMonth('2027-02')).toHaveLength(4);
  });

  it('should ignore a wrong month in the address', () => {
    expect(calendarMonthFrom('2026-11')).toBe('2026-11');
    for (const text of ['2026-13', '2026-1', 'abc', '', null]) {
      expect(calendarMonthFrom(text)).toBeNull();
    }
  });
});
