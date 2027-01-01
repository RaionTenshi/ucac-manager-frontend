import { AcademicYear } from '@core/academic-years/models/academic-year';
import { Progression } from '@core/progressions/models/progression';
import { Placement } from '@core/school-structure/models/placement';
import { Promotion } from '@core/school-structure/models/promotion';
import { SchoolClass } from '@core/school-structure/models/school-class';
import { ProgrammeClass } from '../models/programme-class';

/**
 * Les classes d'une année qui ont une promotion, de la première à la dernière. Une classe supprimée
 * depuis garde son programme : elle prend le nom de sa promotion, et passe en dernier.
 */
export function classesOfYear(
  year: AcademicYear,
  placements: readonly Placement[],
  classes: readonly SchoolClass[],
  promotions: readonly Promotion[],
): readonly ProgrammeClass[] {
  return placements
    .flatMap((placement) => {
      const promotion = promotions.find((one) => one.id === placement.promotionId);
      const schoolClass = classes.find((one) => one.id === placement.classId);
      return promotion
        ? [
            {
              placementId: placement.id,
              yearId: year.id,
              yearName: year.name,
              yearState: year.state,
              className: schoolClass?.name ?? promotion.name,
              promotionName: promotion.name,
              level: schoolClass?.level ?? Number.MAX_SAFE_INTEGER,
              hasSpecialties: schoolClass?.hasSpecialties ?? false,
              target: { promotionId: promotion.id, departmentId: promotion.departmentId },
            },
          ]
        : [];
    })
    .sort((a, b) => a.level - b.level);
}

/** Les classes d'un étudiant, de la plus récente à la plus ancienne. */
export function classesOfPath(
  path: readonly Progression[],
  years: readonly AcademicYear[],
): readonly ProgrammeClass[] {
  return [...path]
    .sort((a, b) => b.yearStart.localeCompare(a.yearStart))
    .map((line) => {
      const year = years.find((one) => one.id === line.yearId);
      return {
        placementId: line.placementId,
        yearId: line.yearId,
        yearName: year?.name ?? `${line.yearStart.slice(0, 4)}-${line.yearEnd.slice(0, 4)}`,
        // Une année que l'app ne connaît pas se lit, sans rien proposer d'y changer.
        yearState: year?.state ?? 'CLOSED',
        className: line.className,
        promotionName: line.promotionName,
        level: line.level,
        hasSpecialties: line.hasSpecialties,
        target: { promotionId: line.promotionId, departmentId: line.departmentId },
      };
    });
}
