import { YearResult } from '@core/progressions/models/progression';
import { PersonName } from '@shared/models/person-name';
import { PersonReference } from './person';

/** Une ligne de l'annuaire. Sans place dans l'année ouverte, tout ce qui en parle est `null`. */
export interface StudentSummary extends PersonName {
  readonly personId: number;
  readonly matricule: string | null;
  readonly promotionName: string | null;
  readonly className: string | null;
  readonly result: YearResult | null;
}

export interface Student extends PersonName {
  readonly personId: number;
  readonly matricule: string | null;
}

/** Où un nouvel étudiant arrive. */
export interface EnrolmentValues {
  readonly matricule: string;
  readonly promotionId: number;
  readonly siteId: number;
  readonly academicYearId: number;
}

export type StudentRequest = EnrolmentValues & PersonReference;
