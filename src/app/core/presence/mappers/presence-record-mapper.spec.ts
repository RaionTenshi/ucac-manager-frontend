import { toPresenceRecord } from './presence-record-mapper';

const record = {
  sessionId: 1,
  activityName: 'Anglais',
  moduleTitle: null,
  moduleTitleEn: null,
  start: '2026-10-05T23:30:00Z',
  end: '2026-10-06T01:30:00Z',
  sessionHours: 2,
  countedHours: 1,
  status: 'LATE',
};

describe('toPresenceRecord', () => {
  it('should use the day and the hours of the school, not of the phone', () => {
    expect(toPresenceRecord(record)).toMatchObject({
      day: '2026-10-06',
      startTime: '00:30',
      endTime: '02:30',
      module: null,
    });
  });

  it('should refuse an unknown status', () => {
    expect(() => toPresenceRecord({ ...record, status: 'MAYBE' })).toThrow();
  });
});
