import { RolePeriod } from '../models/role-period';
import { endOfDay, startOfDay } from './period-days';
import { isHeldBetween, isOpenPeriod, spansOf } from './period-reading';

const period = (change: Partial<RolePeriod> = {}): RolePeriod => ({
  accountId: 1,
  personId: 1,
  firstName: 'Amina',
  lastName: 'Abena',
  roleId: 2,
  roleName: 'Pilote',
  staffOnly: true,
  start: startOfDay('2026-10-01'),
  end: endOfDay('2027-06-30'),
  state: 'CURRENT',
  inForce: true,
  ...change,
});

describe('period reading', () => {
  it('should only let open periods be stopped', () => {
    const states = ['CURRENT', 'PLANNED', 'ENDED', 'CANCELLED'] as const;
    expect(states.map((state) => isOpenPeriod(period({ state })))).toEqual([
      true,
      true,
      false,
      false,
    ]);
  });

  it('should count a role held one single day of the year, and no more', () => {
    expect(isHeldBetween(period(), '2027-06-30', '2027-12-31')).toBe(true);
    expect(isHeldBetween(period(), '2027-07-01', '2027-12-31')).toBe(false);
    expect(isHeldBetween(period(), '2026-01-01', '2026-10-01')).toBe(true);
    expect(isHeldBetween(period({ end: null }), '2030-01-01', '2030-12-31')).toBe(true);
  });

  it('should never count or draw a cancelled period', () => {
    const cancelled = period({ state: 'CANCELLED' });
    expect(isHeldBetween(cancelled, '2026-10-01', '2027-06-30')).toBe(false);
    expect(spansOf([cancelled, period({ end: null })], (one) => one.roleName)).toEqual([
      { id: 0, label: 'Pilote', start: '2026-10-01', end: null },
    ]);
  });
});
