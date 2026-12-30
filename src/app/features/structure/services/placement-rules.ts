import { AcademicYear } from '@core/academic-years/models/academic-year';
import { Placement } from '@core/school-structure/models/placement';
import { SchoolClass } from '@core/school-structure/models/school-class';

/** Pourquoi une classe ne peut pas être choisie. */
export type PlacementObstacle = 'level' | 'occupied';

export interface PlacementChoice {
  readonly schoolClass: SchoolClass;
  readonly obstacle: PlacementObstacle | null;
  /** La promotion qui occupe déjà la classe. */
  readonly occupantId: number | null;
}

export interface PlacementSituation {
  readonly promotionId: number;
  readonly year: AcademicYear;
  readonly years: readonly AcademicYear[];
  /** Les classes proposées. */
  readonly classes: readonly SchoolClass[];
  /** Les mêmes, plus les classes supprimées : elles comptent pour connaître le niveau atteint. */
  readonly allClasses: readonly SchoolClass[];
  readonly promotionPlacements: readonly Placement[];
  readonly yearPlacements: readonly Placement[];
}

/**
 * Le niveau attendu cette année-là. Une promotion monte d'une classe par an : une seule autre année
 * suffit donc pour le savoir. `null` si elle n'a jamais été placée ailleurs.
 */
export function expectedLevel(situation: PlacementSituation): number | null {
  for (const placement of situation.promotionPlacements) {
    const year = situation.years.find((one) => one.id === placement.academicYearId);
    const level = situation.allClasses.find((one) => one.id === placement.classId)?.level;
    if (year && level !== undefined && year.id !== situation.year.id) {
      return level + situation.year.startYear - year.startYear;
    }
  }
  return null;
}

/** Toutes les classes, avec ce qui empêche d'en choisir certaines. Le serveur vérifie aussi. */
export function placementChoices(situation: PlacementSituation): readonly PlacementChoice[] {
  const expected = expectedLevel(situation);
  return [...situation.classes]
    .sort((a, b) => a.level - b.level)
    .map((schoolClass) => {
      const occupantId =
        situation.yearPlacements.find(
          (one) => one.classId === schoolClass.id && one.promotionId !== situation.promotionId,
        )?.promotionId ?? null;
      let obstacle: PlacementObstacle | null = null;
      if (expected !== null && schoolClass.level !== expected) {
        obstacle = 'level';
      } else if (occupantId !== null) {
        obstacle = 'occupied';
      }
      return { schoolClass, obstacle, occupantId };
    });
}
