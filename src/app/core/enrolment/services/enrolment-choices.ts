import { AcademicYear } from '@core/academic-years/models/academic-year';
import { Placement } from '@core/school-structure/models/placement';
import { Promotion } from '@core/school-structure/models/promotion';
import { SchoolClass } from '@core/school-structure/models/school-class';

export interface PromotionChoice {
  readonly id: number;
  /** « X2031 (X1) » */
  readonly label: string;
}

/** Les années où l'on peut encore inscrire (USR-04) : l'année ouverte d'abord, puis les prévues. */
export function enrolmentYears(years: readonly AcademicYear[]): readonly AcademicYear[] {
  return years
    .filter((year) => year.state !== 'CLOSED')
    .sort(
      (a, b) =>
        Number(b.state === 'OPEN') - Number(a.state === 'OPEN') || a.startYear - b.startYear,
    );
}

/** Les promotions qui ont une classe cette année-là, de la plus jeune à la plus avancée. */
export function promotionChoices(
  promotions: readonly Promotion[],
  classes: readonly SchoolClass[],
  placements: readonly Placement[],
): readonly PromotionChoice[] {
  return promotions
    .flatMap((promotion) => {
      const placement = placements.find((one) => one.promotionId === promotion.id);
      const schoolClass = classes.find((one) => one.id === placement?.classId);
      return placement
        ? [
            {
              id: promotion.id,
              label: schoolClass ? `${promotion.name} (${schoolClass.name})` : promotion.name,
              level: schoolClass?.level ?? 0,
            },
          ]
        : [];
    })
    .sort((a, b) => a.level - b.level)
    .map(({ id, label }) => ({ id, label }));
}
