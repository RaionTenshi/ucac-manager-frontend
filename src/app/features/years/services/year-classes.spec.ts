import { SchoolClass } from '@core/school-structure/models/school-class';
import { placedPromotions } from './year-classes';

const schoolClass = (id: number, level: number): SchoolClass => ({
  id,
  name: `X${level}`,
  level,
  cycle: 1,
  hasSpecialties: false,
  deleted: false,
});
const promotion = (id: number) => ({ id, departmentId: 1, name: `P${id}`, deleted: false });
const placement = (promotionId: number, classId: number) => ({
  id: promotionId,
  academicYearId: 1,
  promotionId,
  classId,
});

describe('placedPromotions', () => {
  it('should go from the first class to the last, with a deleted class at the end', () => {
    const placed = placedPromotions(
      [placement(1, 99), placement(2, 20), placement(3, 10)],
      [promotion(1), promotion(2), promotion(3)],
      [schoolClass(20, 2), schoolClass(10, 1)],
    );
    expect(placed.map((one) => [one.promotionName, one.className])).toEqual([
      ['P3', 'X1'],
      ['P2', 'X2'],
      ['P1', null],
    ]);
  });
});
