import { Placement } from '@core/school-structure/models/placement';
import { Promotion } from '@core/school-structure/models/promotion';
import { SchoolClass } from '@core/school-structure/models/school-class';

/** Une promotion à côté de sa classe, pendant une année. */
export interface PlacedPromotion {
  readonly promotionId: number;
  readonly promotionName: string;
  /** `null` si la classe a été supprimée depuis. */
  readonly className: string | null;
}

/** De la première classe à la dernière. */
export function placedPromotions(
  placements: readonly Placement[],
  promotions: readonly Promotion[],
  classes: readonly SchoolClass[],
): readonly PlacedPromotion[] {
  const levelOf = (placement: Placement) =>
    classes.find((one) => one.id === placement.classId)?.level ?? Number.MAX_SAFE_INTEGER;
  return [...placements]
    .sort((a, b) => levelOf(a) - levelOf(b))
    .flatMap((placement) => {
      const promotion = promotions.find((one) => one.id === placement.promotionId);
      return promotion
        ? [
            {
              promotionId: promotion.id,
              promotionName: promotion.name,
              className: classes.find((one) => one.id === placement.classId)?.name ?? null,
            },
          ]
        : [];
    });
}
