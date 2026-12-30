import { Placement } from '@core/school-structure/models/placement';
import { Promotion } from '@core/school-structure/models/promotion';
import { SchoolClass } from '@core/school-structure/models/school-class';

export interface ClassOccupant {
  readonly schoolClass: SchoolClass;
  /** `null` : la classe est vide cette année-là. */
  readonly promotionId: number | null;
  /** `null` alors que `promotionId` est connu : l'utilisateur ne peut pas lire son nom. */
  readonly promotion: Promotion | null;
}

/**
 * Les classes d'une année, de la plus basse à la plus haute. Une classe supprimée n'apparaît que si
 * une promotion y était cette année-là.
 */
export function occupantsOf(
  classes: readonly SchoolClass[],
  promotions: readonly Promotion[],
  placements: readonly Placement[],
): readonly ClassOccupant[] {
  return classes
    .map((schoolClass) => {
      const placement = placements.find((one) => one.classId === schoolClass.id);
      return {
        schoolClass,
        promotionId: placement?.promotionId ?? null,
        promotion: promotions.find((one) => one.id === placement?.promotionId) ?? null,
      };
    })
    .filter((one) => !one.schoolClass.deleted || one.promotionId !== null)
    .sort((a, b) => a.schoolClass.level - b.schoolClass.level);
}

/** Les promotions qui n'ont pas de classe dans ces placements. */
export function unplacedAmong(
  promotions: readonly Promotion[],
  placements: readonly Placement[],
): readonly Promotion[] {
  const placed = new Set(placements.map((one) => one.promotionId));
  return promotions.filter((one) => !one.deleted && !placed.has(one.id));
}
