import { CourseModule } from '../models/course-module';
import { ProgrammeUnit, Semester } from '../models/programme-unit';
import { TeachingUnit } from '../models/teaching-unit';

const SEMESTERS_A_YEAR = 2;

/** « UE 1.10 » vient après « UE 1.9 », comme pour un humain. */
const byNumber = new Intl.Collator('fr', { numeric: true, sensitivity: 'base' });

/**
 * Les deux semestres d'une classe : 1 et 2 pour la première, 3 et 4 pour la deuxième. C'est vrai pour
 * tous les programmes déjà enregistrés, mais ce n'est pas une règle du serveur : on les propose
 * d'abord, sans interdire les autres.
 */
export function semestersOfLevel(
  semesters: readonly Semester[],
  level: number,
): readonly Semester[] {
  const first = (level - 1) * SEMESTERS_A_YEAR;
  return first < 0 ? [] : semesters.slice(first, first + SEMESTERS_A_YEAR);
}

export interface CreditCount {
  /** La somme des crédits connus. */
  readonly known: number;
  /** Combien d'éléments n'ont pas encore leurs crédits. Leur part n'est jamais devinée. */
  readonly missing: number;
}

export function countCredits(items: readonly { readonly credits: number | null }[]): CreditCount {
  return {
    known: items.reduce((sum, one) => sum + (one.credits ?? 0), 0),
    missing: items.filter((one) => one.credits === null).length,
  };
}

export interface SemesterProgramme {
  readonly semester: Semester;
  readonly units: readonly ProgrammeUnit[];
  readonly credits: CreditCount;
}

/** Le programme rangé par semestre. Les semestres attendus apparaissent même vides. */
export function bySemester(
  programme: readonly ProgrammeUnit[],
  semesters: readonly Semester[],
  level: number,
): readonly SemesterProgramme[] {
  const expected = semestersOfLevel(semesters, level);
  const others = programme
    .map((unit) => unit.semester)
    .filter((one, place, all) => all.findIndex((other) => other.id === one.id) === place)
    .filter((one) => !expected.some((other) => other.id === one.id));
  const placeOf = (semester: Semester) => semesters.findIndex((one) => one.id === semester.id);
  return [...expected, ...others]
    .sort((a, b) => placeOf(a) - placeOf(b))
    .map((semester) => {
      const units = programme
        .filter((unit) => unit.semester.id === semester.id)
        .sort((a, b) => byNumber.compare(a.number, b.number));
      return { semester, units, credits: countCredits(units) };
    });
}

/**
 * Les UE du catalogue que l'on peut mettre dans un programme. Celles qui y sont déjà n'y sont plus
 * proposées. Pour un remplacement, le même numéro passe d'abord : c'est sans doute la nouvelle
 * version, mais la base ne garde aucun lien, donc l'utilisateur choisit.
 */
export function unitChoices(
  catalogue: readonly TeachingUnit[],
  programme: readonly ProgrammeUnit[],
  replaced: ProgrammeUnit | null,
): readonly TeachingUnit[] {
  const first = (unit: TeachingUnit) => Number(unit.number === replaced?.number);
  return catalogue
    .filter((unit) => !programme.some((one) => one.unitId === unit.id))
    .sort((a, b) => first(b) - first(a) || byNumber.compare(a.number, b.number));
}

/** Le titre d'un module dans la langue affichée. Sans titre anglais, le titre français reste. */
export function moduleTitle(
  module: Pick<CourseModule, 'title' | 'titleEn'>,
  language: string,
): string {
  return language === 'en' ? (module.titleEn ?? module.title) : module.title;
}
