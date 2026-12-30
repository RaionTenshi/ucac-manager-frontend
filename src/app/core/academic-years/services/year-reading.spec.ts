import { toAcademicYears } from '../mappers/academic-year-mapper';
import { currentYearOf, progressOf } from './year-reading';

const OLD = { id: 1, startDate: '2025-10-01', endDate: '2026-06-30', state: 'CLOSED' };
const OPEN = { id: 2, startDate: '2026-10-01', endDate: '2027-06-30', state: 'OPEN' };
const NEXT = { id: 3, startDate: '2027-10-01', endDate: '2028-06-30', state: 'PLANNED' };

describe('academic years', () => {
  it('should be named by their two years, the most recent first', () => {
    expect(toAcademicYears([OLD, NEXT, OPEN]).map((year) => year.name)).toEqual([
      '2027-2028',
      '2026-2027',
      '2025-2026',
    ]);
  });

  it('should refuse an unknown state or date', () => {
    expect(() => toAcademicYears([{ ...OLD, state: 'PAUSED' }])).toThrow();
    expect(() => toAcademicYears([{ ...OLD, startDate: '01/10/2025' }])).toThrow();
  });

  it('should choose the open year, then the last closed one, then a planned one', () => {
    expect(currentYearOf(toAcademicYears([OLD, OPEN, NEXT]))?.id).toBe(2);
    expect(currentYearOf(toAcademicYears([OLD, NEXT]))?.id).toBe(1);
    expect(currentYearOf(toAcademicYears([NEXT]))?.id).toBe(3);
    expect(currentYearOf([])).toBeNull();
  });

  it('should count the days of the year, without leaving its limits', () => {
    const [year] = toAcademicYears([OPEN]);
    if (!year) {
      throw new Error('année absente');
    }
    expect(progressOf(year, new Date(2026, 9, 1, 23, 30))).toEqual({ day: 1, totalDays: 273 });
    expect(progressOf(year, new Date(2026, 11, 30))).toEqual({ day: 91, totalDays: 273 });
    expect(progressOf(year, new Date(2026, 7, 1)).day).toBe(0);
    expect(progressOf(year, new Date(2028, 0, 1)).day).toBe(273);
  });
});
