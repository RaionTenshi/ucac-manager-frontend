import { AccessTarget } from '@core/auth/models/grant';
import { PERMISSIONS } from '@core/auth/models/permission';
import { Session, SessionState } from '@core/sessions/models/session';
import { Activity } from '../models/activity';
import { groupOf, locksOf } from './activity-locks';
import { coversActivity, sessionActionsOf, SessionReader } from './session-actions';

describe('session actions', () => {
  const schoolClass = { placementId: 1, className: 'X1', promotionName: 'P', yearId: 3 };
  const activity = {
    site: { id: 1, name: 'Douala' },
    classes: [
      { ...schoolClass, promotionId: 7, departmentId: 1 },
      { ...schoolClass, promotionId: 8, departmentId: 1 },
    ],
  } as unknown as Activity;
  const end = '2027-01-12T10:00:00+01:00';
  const session = (state: SessionState): Session =>
    ({ state, end, hosts: [{ personId: 5 }] }) as unknown as Session;
  const reader = (...permissions: readonly string[]): SessionReader => ({
    personId: 9,
    can: (permission) => permissions.includes(permission),
  });
  const now = new Date('2027-01-12T09:30:00+01:00');
  const all = reader(...Object.values(PERMISSIONS));

  it('should move or cancel before the start, then only correct or declare', () => {
    expect(sessionActionsOf(session('PLANNED'), activity, 'OPEN', all, now)).toEqual({
      change: true,
      correct: false,
      cancel: true,
      markNotHeld: false,
    });
    expect(sessionActionsOf(session('HELD'), activity, 'OPEN', all, now)).toEqual({
      change: false,
      correct: true,
      cancel: false,
      markNotHeld: true,
    });
  });

  it('should offer nothing once cancelled, in a closed year, or without the activity', () => {
    const offered = [
      sessionActionsOf(session('CANCELLED'), activity, 'OPEN', all, now),
      sessionActionsOf(session('NOT_HELD'), activity, 'OPEN', all, now),
      sessionActionsOf(session('PLANNED'), activity, 'CLOSED', all, now),
      sessionActionsOf(session('PLANNED'), null, 'OPEN', all, now),
    ];
    expect(offered.flatMap((one) => Object.values(one))).not.toContain(true);
  });

  it('should let a host say that it was not held, until one day after', () => {
    const host = { ...reader(), personId: 5 };
    const late = new Date('2027-01-13T10:00:00+01:00');
    const canDeclare = (who: SessionReader, when: Date) =>
      sessionActionsOf(session('HELD'), activity, 'OPEN', who, when).markNotHeld;
    expect([canDeclare(host, now), canDeclare(host, late), canDeclare(reader(), now)]).toEqual([
      true,
      false,
      false,
    ]);
  });

  it('should need every class of the activity, not only one', () => {
    const onlyFirst = (_permission: string, target: AccessTarget) => target.promotionId === 7;
    expect(coversActivity(onlyFirst, PERMISSIONS.planTeaching, activity)).toBe(false);
  });

  it('should lock the type at the first session, and the rest once one has started', () => {
    expect(locksOf([])).toEqual({ type: false, participants: false });
    expect(locksOf([session('CANCELLED')])).toEqual({ type: true, participants: false });
    expect(locksOf([session('RUNNING')])).toEqual({ type: true, participants: true });
    expect(groupOf(session('NOT_HELD'))).toBe('missed');
  });
});
