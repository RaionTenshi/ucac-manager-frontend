import { hoursBetween, hoursOf, SessionValues, toSessionDraft, weeklyDays } from './session-series';

describe('session series', () => {
  const values: SessionValues = {
    startTime: '08:00',
    endTime: '12:00',
    description: '  ',
    hostIds: [3],
    buildingId: 9,
    signatures: [],
  };

  it('should repeat the same day of the week, the last one included', () => {
    expect(weeklyDays('2027-02-22', '2027-03-08')).toEqual([
      '2027-02-22',
      '2027-03-01',
      '2027-03-08',
    ]);
    expect(weeklyDays('2027-03-08', '2027-02-22')).toEqual([]);
    expect(weeklyDays('', '2027-02-22')).toEqual([]);
  });

  it('should count hours with two decimals, like the server', () => {
    expect(hoursBetween('08:00', '09:30')).toBe(1.5);
    expect(hoursBetween('08:00', '08:20')).toBe(0.33);
    expect(hoursBetween('', '09:30')).toBe(0);
    const rows = [0.1, 0.2, null].map((hours) => ({ hours, from: '', to: '' }));
    expect(hoursOf(rows)).toBe(0.3);
  });

  it('should let the server make the single signature of a teacher', () => {
    expect(toSessionDraft('2027-02-22', values, 'TEACHER')).toEqual({
      start: '2027-02-22T08:00:00+01:00',
      end: '2027-02-22T12:00:00+01:00',
      description: null,
      hostIds: [3],
      buildingId: null,
      signatures: [],
    });
  });

  it('should send 3 h + 1 h without times when the teacher opens them', () => {
    const rows = [3, 1].map((hours) => ({ hours, from: '08:00', to: '' }));
    expect(
      toSessionDraft('2027-02-22', { ...values, signatures: rows }, 'TEACHER').signatures,
    ).toEqual([3, 1].map((hours) => ({ hours, plannedStart: null, plannedEnd: null })));
  });

  it('should give a place and times when students sign alone', () => {
    const draft = toSessionDraft('2027-02-22', values, 'SELF_SIGNED');
    expect(draft.buildingId).toBe(9);
    expect(draft.signatures).toEqual([
      {
        hours: 4,
        plannedStart: '2027-02-22T08:00:00+01:00',
        plannedEnd: '2027-02-22T12:00:00+01:00',
      },
    ]);
  });
});
