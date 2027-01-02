import { Session } from '@core/sessions/models/session';
import { presenceLinkOf } from './presence-link';

describe('presenceLinkOf', () => {
  const session = (presenceMode = 'TEACHER', state = 'PLANNED') =>
    ({
      id: 4,
      state,
      start: '2027-01-12T08:00:00Z',
      end: '2027-01-12T10:00:00Z',
      hosts: [{ personId: 3, firstName: null, lastName: 'Essomba' }],
      activity: { presenceMode },
    }) as unknown as Session;
  const during = new Date('2027-01-12T09:00:00Z');
  const after = new Date('2027-01-12T11:00:00Z');
  const host = { personId: 3, isStudent: false, seesPresence: false };
  const student = { personId: 9, isStudent: true, seesPresence: false };

  it('should lead a host to the sheet, and a student to the signature', () => {
    expect(presenceLinkOf(session(), host, during)).toEqual({
      address: '/sessions/4/presence',
      key: 'presence.sheet.run',
    });
    expect(presenceLinkOf(session(), host, after)?.key).toBe('presence.sheet.see');
    expect(presenceLinkOf(session(), student, during)?.address).toBe('/sign');
    expect(presenceLinkOf(session(), student, after)).toBeNull();
  });

  it('should only show the sheet of others to who may see it', () => {
    const other = { personId: 9, isStudent: false, seesPresence: true };
    expect(presenceLinkOf(session(), other, after)?.key).toBe('presence.sheet.see');
    expect(presenceLinkOf(session(), { ...other, seesPresence: false }, after)).toBeNull();
  });

  it('should show nothing when no presence is taken', () => {
    expect(presenceLinkOf(session('NONE'), host, during)).toBeNull();
    expect(presenceLinkOf(session('TEACHER', 'CANCELLED'), host, during)).toBeNull();
  });
});
