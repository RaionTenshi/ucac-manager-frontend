import { InvalidResponseError } from '@core/http/services/response-reader';
import { toSession } from './session-mapper';

const SESSION = {
  id: 42,
  activity: {
    id: 5,
    name: 'Algorithmique',
    typeName: 'Cours',
    presenceMode: 'SELF_SIGNED',
    classNames: ['X1', 'X2'],
    siteId: 1,
    siteName: 'Douala',
    moduleTitle: null,
    moduleTitleEn: null,
  },
  start: '2027-01-12T07:00:00Z',
  end: '2027-01-12T09:00:00Z',
  state: 'CANCELLED',
  description: null,
  hosts: [{ personId: 3, firstName: null, lastName: 'Essomba' }],
  building: { id: 9, name: 'Bâtiment A' },
  signatures: [
    { id: 1, number: 1, hours: 2, plannedStart: '2027-01-12T07:00:00Z', plannedEnd: null },
  ],
  cancellation: { declaredAt: '2027-01-10T08:00:00Z', reason: null },
};

describe('toSession', () => {
  it('should give the times of the school', () => {
    expect(toSession(SESSION)).toMatchObject({
      day: '2027-01-12',
      startTime: '08:00',
      endTime: '10:00',
      signatures: [{ hours: 2, from: '08:00', to: null }],
      building: { name: 'Bâtiment A' },
    });
  });

  it('should accept a cancellation whose reason is hidden, as for a student', () => {
    expect(toSession(SESSION)).toMatchObject({ state: 'CANCELLED', reason: null });
    const told = { ...SESSION, cancellation: { ...SESSION.cancellation, reason: 'Grève' } };
    expect(toSession(told).reason).toBe('Grève');
  });

  it('should refuse a state or a time that it does not understand', () => {
    expect(() => toSession({ ...SESSION, state: 'PAUSED' })).toThrow(InvalidResponseError);
    expect(() => toSession({ ...SESSION, start: 'demain' })).toThrow(InvalidResponseError);
  });
});
