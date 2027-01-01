import { AcademicYear } from '@core/academic-years/models/academic-year';
import { Placement } from '@core/school-structure/models/placement';
import { SchoolClass } from '@core/school-structure/models/school-class';
import { occupantsOf, unplacedAmong } from './class-occupants';
import { expectedLevel, placementChoices, PlacementSituation } from './placement-rules';

function year(id: number, startYear: number): AcademicYear {
  return {
    id,
    startYear,
    startDate: `${startYear}-10-01`,
    endDate: `${startYear + 1}-06-30`,
    name: `${startYear}-${startYear + 1}`,
    state: 'OPEN',
  };
}

function schoolClass(level: number, deleted = false): SchoolClass {
  return { id: level, name: `X${level}`, level, cycle: 1, hasSpecialties: false, deleted };
}

function placement(academicYearId: number, classId: number, promotionId = 7): Placement {
  return { id: academicYearId * 10 + classId, academicYearId, classId, promotionId };
}

const YEARS = [year(26, 2026), year(25, 2025), year(23, 2023)];
const CLASSES = [5, 3, 1, 2, 4].map((level) => schoolClass(level));

function situation(change: Partial<PlacementSituation> = {}): PlacementSituation {
  return {
    promotionId: 7,
    year: year(26, 2026),
    years: YEARS,
    classes: CLASSES,
    allClasses: CLASSES,
    promotionPlacements: [],
    yearPlacements: [],
    ...change,
  };
}

const free = (one: PlacementSituation) =>
  placementChoices(one)
    .filter((choice) => choice.obstacle === null)
    .map((choice) => choice.schoolClass.name);

describe('placement rules', () => {
  it('should offer every free class to a promotion never placed', () => {
    expect(free(situation())).toEqual(['X1', 'X2', 'X3', 'X4', 'X5']);
  });

  it('should only offer the next class the year after', () => {
    expect(free(situation({ promotionPlacements: [placement(25, 2)] }))).toEqual(['X3']);
  });

  it('should count the years, even with a hole between them', () => {
    expect(expectedLevel(situation({ promotionPlacements: [placement(23, 1)] }))).toBe(4);
  });

  it('should go down one class for an earlier year', () => {
    const earlier = situation({ year: year(25, 2025), promotionPlacements: [placement(26, 3)] });
    expect(free(earlier)).toEqual(['X2']);
  });

  it('should offer nothing after the last class', () => {
    expect(free(situation({ promotionPlacements: [placement(25, 5)] }))).toEqual([]);
  });

  it('should name who is already in a class', () => {
    const choices = placementChoices(situation({ yearPlacements: [placement(26, 1, 8)] }));
    expect(choices[0]).toMatchObject({ obstacle: 'occupied', occupantId: 8 });
  });

  it('should let the only placement of a promotion be corrected', () => {
    const own = [placement(26, 1)];
    expect(free(situation({ promotionPlacements: own, yearPlacements: own }))).toHaveLength(5);
  });

  it('should know the level of a deleted class, without offering it', () => {
    const old = { ...schoolClass(2, true), id: 99 };
    const choices = situation({
      allClasses: [...CLASSES, old],
      promotionPlacements: [placement(25, 99)],
    });
    expect(free(choices)).toEqual(['X3']);
  });
});

describe('class occupants', () => {
  const promotions = [
    { id: 7, departmentId: 1, name: 'X2026', deleted: false },
    { id: 8, departmentId: 1, name: 'X2027', deleted: false },
    { id: 9, departmentId: 1, name: 'X2010', deleted: true },
  ];

  it('should put each promotion on its class, from the lowest', () => {
    const occupants = occupantsOf(CLASSES, promotions, [placement(26, 3), placement(26, 1, 50)]);
    expect(occupants.map((one) => one.schoolClass.name)).toEqual(['X1', 'X2', 'X3', 'X4', 'X5']);
    expect(occupants[2]?.promotion?.name).toBe('X2026');
    expect(occupants[0]).toMatchObject({ promotionId: 50, promotion: null });
    expect(occupants[1]?.promotionId).toBeNull();
  });

  it('should only show a deleted class in a year when it was used', () => {
    const deleted = [schoolClass(1, true)];
    expect(occupantsOf(deleted, promotions, [])).toEqual([]);
    expect(occupantsOf(deleted, promotions, [placement(26, 1)])).toHaveLength(1);
  });

  it('should list the promotions without a class, but not the deleted ones', () => {
    expect(unplacedAmong(promotions, [placement(26, 3)]).map((one) => one.name)).toEqual(['X2027']);
  });
});
