import { AcademicYear } from '@core/academic-years/models/academic-year';
import { enrolmentYears, promotionChoices } from './enrolment-choices';

describe('enrolment choices', () => {
  const year = (startYear: number, state: AcademicYear['state']): AcademicYear => ({
    id: startYear,
    startDate: '',
    endDate: '',
    name: '',
    startYear,
    state,
  });

  it('should never offer a closed year, and put the open one first', () => {
    const years = [year(2027, 'PLANNED'), year(2026, 'OPEN'), year(2025, 'CLOSED')];
    expect(enrolmentYears(years).map((one) => one.id)).toEqual([2026, 2027]);
  });

  it('should only offer the promotions that have a class that year', () => {
    const classes = [2, 1].map((level) => ({
      id: level,
      name: `X${level}`,
      level,
      cycle: 1,
      hasSpecialties: false,
      deleted: false,
    }));
    const promotions = [7, 8, 9].map((id) => ({
      id,
      departmentId: 1,
      name: `P${id}`,
      deleted: false,
    }));
    const placements = [
      { id: 1, academicYearId: 12, classId: 2, promotionId: 7 },
      { id: 2, academicYearId: 12, classId: 1, promotionId: 9 },
    ];
    expect(promotionChoices(promotions, classes, placements)).toEqual([
      { id: 9, label: 'P9 (X1)' },
      { id: 7, label: 'P7 (X2)' },
    ]);
  });
});
