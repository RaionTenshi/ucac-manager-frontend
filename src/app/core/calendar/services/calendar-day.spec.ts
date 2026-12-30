import { addDays, calendarDayOf } from './calendar-day';

describe('calendar days', () => {
  it('should write the day of the clock, with two digits everywhere', () => {
    expect(calendarDayOf(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05');
  });

  it('should change month and year, and know leap years', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29');
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
  });
});
