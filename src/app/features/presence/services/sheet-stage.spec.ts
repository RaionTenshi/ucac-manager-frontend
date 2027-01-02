import { Permission, PERMISSIONS } from '@core/auth/models/permission';
import { Session } from '@core/sessions/models/session';
import { PresenceSheet } from '../models/presence-sheet';
import { openingsOf, sheetActionsOf, stageOf } from './sheet-stage';

const session = (changes: Partial<Session> = {}, mode = 'TEACHER') =>
  ({
    id: 1,
    state: 'PLANNED',
    start: '2027-01-12T08:00:00Z',
    end: '2027-01-12T12:00:00Z',
    hosts: [{ personId: 3, firstName: 'Paul', lastName: null }],
    signatures: [
      { id: 1, number: 1, hours: 3, from: null, to: null },
      { id: 2, number: 2, hours: 1, from: null, to: null },
    ],
    activity: { presenceMode: mode },
    ...changes,
  }) as Session;
const opening = (number: number) => ({ number, openedAt: '', closesAt: '' });
const at = (time: string) => new Date(`2027-01-${time}:00Z`);

describe('sheet stage', () => {
  it('should follow the time of the session', () => {
    expect(stageOf(session(), at('12T07:59'))).toBe('before');
    expect(stageOf(session(), at('12T08:00'))).toBe('during');
    expect(stageOf(session(), at('13T11:59'))).toBe('after');
    expect(stageOf(session(), at('13T12:00'))).toBe('final');
  });

  it('should have no presence for a cancelled session, or a type without presence', () => {
    expect(stageOf(session({ state: 'CANCELLED' }), at('12T09:00'))).toBe('none');
    expect(stageOf(session({}, 'NONE'), at('12T09:00'))).toBe('none');
  });
});

describe('openings', () => {
  const sheet = (mode: string) =>
    ({
      session: session(
        {
          day: '2027-01-12',
          signatures: [
            { id: 1, number: 1, hours: 2, from: '09:00', to: '09:30' },
            { id: 2, number: 2, hours: 2, from: '12:00', to: '12:30' },
          ],
        },
        mode,
      ),
      openings: [],
      students: [],
    }) as PresenceSheet;

  it('should open by themselves, at the planned time, when students sign alone', () => {
    // 09:00 à Douala, c'est 08:00 UTC.
    expect(openingsOf(sheet('SELF_SIGNED'), at('12T07:59'))).toEqual([]);
    const opened = openingsOf(sheet('SELF_SIGNED'), at('12T08:00'));
    expect(opened.map((one) => one.number)).toEqual([1]);
    expect(Date.parse(opened[0]?.closesAt ?? '')).toBe(Date.parse('2027-01-12T08:30:00Z'));
    expect(openingsOf(sheet('SELF_SIGNED'), at('12T13:00'))).toHaveLength(2);
  });

  it('should only count what the teacher opened otherwise', () => {
    expect(openingsOf(sheet('TEACHER'), at('12T13:00'))).toEqual([]);
  });
});

describe('sheet actions', () => {
  const actions = (
    time: string,
    openings: number,
    who: { personId?: number; permissions?: readonly Permission[] } = { personId: 3 },
    mode = 'TEACHER',
    yearOpen = true,
  ) =>
    sheetActionsOf(
      {
        session: session({}, mode),
        openings: [1, 2].slice(0, openings).map(opening),
        students: [],
      } as PresenceSheet,
      { personId: who.personId, has: (one) => who.permissions?.includes(one) ?? false },
      yearOpen,
      at(time),
    );

  it('should let only a host open a signature, whatever the permissions', () => {
    expect(actions('12T09:00', 0).run).toBe(true);
    const all = Object.values(PERMISSIONS);
    expect(actions('12T09:00', 0, { personId: 9, permissions: all }).run).toBe(false);
    expect(actions('12T07:00', 0).run).toBe(false);
    expect(actions('12T13:00', 1).run).toBe(false);
  });

  it('should wait for the last signature or the end before setting the statuses', () => {
    expect(actions('12T09:00', 1).set).toBe(false);
    expect(actions('12T09:00', 2).set).toBe(true);
    expect(actions('12T13:00', 1).set).toBe(true);
    expect(actions('12T13:00', 0).set).toBe(false);
  });

  it('should close the statuses to the host after a day', () => {
    expect(actions('14T09:00', 2)).toEqual({
      run: false,
      set: false,
      correct: false,
      justify: false,
    });
    const correct = { permissions: [PERMISSIONS.correctPresence] };
    expect(actions('14T09:00', 2, correct)).toMatchObject({ set: false, correct: true });
  });

  it('should not let a host change what the app works out alone', () => {
    expect(actions('12T13:00', 0, { personId: 3 }, 'SELF_SIGNED').set).toBe(false);
    const update = { permissions: [PERMISSIONS.updatePresence] };
    expect(actions('12T13:00', 0, update, 'SELF_SIGNED').set).toBe(true);
  });

  it('should ask for the permission to justify, and for an open year', () => {
    const justify = { permissions: [PERMISSIONS.justifyPresence] };
    expect(actions('14T09:00', 2, justify).justify).toBe(true);
    expect(actions('14T09:00', 2).justify).toBe(false);
    expect(actions('12T09:00', 0, { personId: 3 }, 'TEACHER', false).run).toBe(false);
  });
});
