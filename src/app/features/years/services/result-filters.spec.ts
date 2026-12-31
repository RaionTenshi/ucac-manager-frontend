import { Progression } from '@core/progressions/models/progression';
import { matchesFilters, resultAddressOf, resultFiltersFrom } from './result-filters';

describe('result filters', () => {
  it('should keep the same filters through the address', () => {
    const filters = { promotionId: 31, result: 'PROMOTED', only: 'confirm' } as const;
    expect(resultFiltersFrom(resultAddressOf(filters))).toEqual(filters);
    expect(resultAddressOf({ promotionId: null, result: null, only: 'all' })).toEqual({});
  });

  it('should ignore an address written by hand', () => {
    expect(resultFiltersFrom({ promotion: '../1', result: 'PAUSED', only: 'x' })).toEqual({
      promotionId: null,
      result: null,
      only: 'all',
    });
  });

  it('should keep the students that match every filter', () => {
    const line = {
      result: 'PROMOTED',
      toConfirm: false,
      hasSpecialties: true,
      trainingPath: null,
    } as Progression;
    expect(matchesFilters(line, { result: 'PROMOTED', only: 'noPath' })).toBe(true);
    expect(matchesFilters(line, { result: 'LEFT', only: 'all' })).toBe(false);
    expect(matchesFilters(line, { result: null, only: 'confirm' })).toBe(false);
  });
});
