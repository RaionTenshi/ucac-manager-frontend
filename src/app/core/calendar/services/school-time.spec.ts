import { isOnSchoolTime, schoolClockOf, toSchoolMoment } from './school-time';

describe('school time', () => {
  it('should read a moment on the clock of the school, whatever its offset', () => {
    expect(schoolClockOf('2027-01-12T08:00:00+01:00')).toEqual({
      day: '2027-01-12',
      time: '08:00',
    });
    expect(schoolClockOf('2027-01-12T23:30:00Z')).toEqual({ day: '2027-01-13', time: '00:30' });
  });

  it('should write a time of the school with its offset, and read it back', () => {
    expect(toSchoolMoment('2027-07-01', '00:15')).toBe('2027-07-01T00:15:00+01:00');
    expect(schoolClockOf(toSchoolMoment('2027-07-01', '00:15')).time).toBe('00:15');
  });

  it('should notice a device set to another time', () => {
    const summer = new Date('2027-07-01T10:00:00Z');
    expect(isOnSchoolTime(summer, 'Africa/Brazzaville')).toBe(true);
    expect(isOnSchoolTime(summer, 'Europe/Paris')).toBe(false);
  });
});
