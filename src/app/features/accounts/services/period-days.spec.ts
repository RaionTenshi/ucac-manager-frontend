import { endOfDay, firstDayOf, lastDayOf, startOfDay } from './period-days';

describe('period days', () => {
  it('should give back the days it was given', () => {
    expect(firstDayOf(startOfDay('2027-01-12'))).toBe('2027-01-12');
    expect(lastDayOf(endOfDay('2027-06-30'))).toBe('2027-06-30');
  });

  it('should end the day before when the end is midnight sharp', () => {
    expect(lastDayOf(startOfDay('2027-07-01'))).toBe('2027-06-30');
  });
});
