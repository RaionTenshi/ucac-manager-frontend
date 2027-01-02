import { monthWithin, periodFrom, usualMonthOf, yearFrom } from './period-address';

const YEAR = { from: '2026-10-15', to: '2027-08-31' };

describe('period address', () => {
  it('should ignore a wrong period', () => {
    expect(periodFrom({ from: '2026-11-01', to: '2026-11-30' })).toEqual({
      from: '2026-11-01',
      to: '2026-11-30',
    });
    for (const params of [
      { from: '2026-11-30', to: '2026-11-01' },
      { from: '2026-11-31', to: '2026-12-01' },
      { from: '2026-11-01' },
      { from: ['a'], to: 'b' },
      {},
    ]) {
      expect(periodFrom(params)).toBeNull();
    }
  });

  it('should fall back to the open year', () => {
    const year = (id: number, state: 'OPEN' | 'CLOSED') => ({
      id,
      state,
      startDate: '2026-10-01',
      endDate: '2027-08-31',
      name: '',
      startYear: 2026,
    });
    const years = [year(1, 'CLOSED'), year(2, 'OPEN')];
    expect(yearFrom(years, { year: '1' })?.id).toBe(1);
    expect(yearFrom(years, { year: '9' })?.id).toBe(2);
    expect(yearFrom(years, {})?.id).toBe(2);
    expect(yearFrom([], {})).toBeNull();
  });

  it('should never leave the year', () => {
    expect(monthWithin('2026-10', YEAR)).toEqual({ from: '2026-10-15', to: '2026-10-31' });
    expect(usualMonthOf(YEAR, '2027-01-02')).toEqual({ from: '2027-01-01', to: '2027-01-31' });
    expect(usualMonthOf(YEAR, '2028-01-02')).toEqual({ from: '2026-10-15', to: '2026-10-31' });
  });
});
