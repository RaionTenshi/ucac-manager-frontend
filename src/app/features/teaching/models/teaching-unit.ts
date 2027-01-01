import { CourseModule } from './course-module';

/** Une UE (unité d'enseignement) et sa liste de modules. */
export interface TeachingUnit {
  readonly id: number;
  /** Le numéro que les classes connaissent : « UE 1.1 ». Le même dans toutes ses versions. */
  readonly number: string;
  readonly code: string | null;
  readonly prerequisite: string | null;
  /** La somme des modules. `null` tant qu'un module n'a pas ses crédits. */
  readonly credits: number | null;
  readonly modules: readonly CourseModule[];
}

export type TeachingUnitDetails = Pick<TeachingUnit, 'number' | 'code' | 'prerequisite'>;
