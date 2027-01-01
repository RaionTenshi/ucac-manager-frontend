import { AcademicYear } from '@core/academic-years/models/academic-year';
import { Progression } from '@core/progressions/models/progression';
import { classesOfPath, classesOfYear } from './programme-classes';

const YEAR: AcademicYear = {
  id: 12,
  startDate: '2026-10-01',
  endDate: '2027-06-30',
  state: 'OPEN',
  name: '2026-2027',
  startYear: 2026,
};
const schoolClass = (level: number) => ({
  id: level,
  name: `X${level}`,
  level,
  cycle: 1,
  hasSpecialties: level > 3,
  deleted: false,
});
const placement = (id: number, classId: number, promotionId: number) => ({
  id,
  academicYearId: 12,
  classId,
  promotionId,
});
const promotion = (id: number) => ({ id, name: `P${id}`, departmentId: 5, deleted: false });

describe('programme classes', () => {
  it('should list the classes of a year from the first to the last', () => {
    const classes = classesOfYear(
      YEAR,
      [placement(31, 4, 1), placement(32, 1, 2)],
      [schoolClass(4), schoolClass(1)],
      [promotion(1), promotion(2)],
    );
    expect(classes.map((one) => one.className)).toEqual(['X1', 'X4']);
    expect(classes[1]).toMatchObject({
      placementId: 31,
      hasSpecialties: true,
      target: { promotionId: 1, departmentId: 5 },
    });
  });

  it('should keep the programme of a class that was deleted since', () => {
    const [found] = classesOfYear(YEAR, [placement(31, 9, 1)], [], [promotion(1)]);
    expect(found).toMatchObject({ placementId: 31, className: 'P1', hasSpecialties: false });
  });

  it('should show the latest class of a student first, and lock a year it does not know', () => {
    const line = (yearId: number, startYear: number) =>
      ({
        yearId,
        yearStart: `${startYear}-10-01`,
        yearEnd: `${startYear + 1}-06-30`,
        placementId: yearId * 10,
        className: 'X1',
        promotionName: 'X2030',
        level: 1,
        hasSpecialties: false,
        promotionId: 1,
        departmentId: 5,
      }) as Progression;
    const classes = classesOfPath([line(11, 2025), line(12, 2026)], [YEAR]);
    expect(classes.map((one) => [one.placementId, one.yearState, one.yearName])).toEqual([
      [120, 'OPEN', '2026-2027'],
      [110, 'CLOSED', '2025-2026'],
    ]);
  });
});
