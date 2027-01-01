import { CourseModule } from './course-module';

export interface Semester {
  readonly id: number;
  readonly name: string;
}

/** Une spécialité qui suit une UE. */
export interface FollowingSpecialty {
  readonly id: number;
  readonly name: string;
}

/** Un module dans le programme d'une classe. Son `lineId` sert aux activités et aux évaluations. */
export interface ProgrammeModule extends CourseModule {
  readonly lineId: number;
}

/** Une UE dans le programme d'une classe, pour une année. */
export interface ProgrammeUnit {
  readonly unitId: number;
  readonly number: string;
  readonly code: string | null;
  readonly credits: number | null;
  readonly semester: Semester;
  /** Vide : toute la classe suit l'UE. */
  readonly specialties: readonly FollowingSpecialty[];
  readonly modules: readonly ProgrammeModule[];
  /** L'UE n'est plus en vigueur. C'est normal pour une année passée (PRG-02). */
  readonly outdated: boolean;
}

/** Où placer une UE : son semestre, et qui la suit. */
export interface ProgrammePlace {
  readonly semesterId: number;
  readonly specialtyIds: readonly number[];
}
