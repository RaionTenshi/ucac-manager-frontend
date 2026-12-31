import { PersonName } from '@shared/models/person-name';
import { PersonReference } from './person';

export const YEAR_RESULTS = ['ENROLLED', 'PROMOTED', 'REPEATING', 'GRADUATED', 'LEFT'] as const;
/** Ce que devient un étudiant à la fin d'une année. `ENROLLED` : l'année n'est pas décidée. */
export type YearResult = (typeof YEAR_RESULTS)[number];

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

/** Un départ en cours d'année, et le retour s'il y en a eu un. */
export interface Departure {
  readonly date: string;
  readonly reason: string;
  readonly returnDate: string | null;
  readonly returnReason: string | null;
}

/** Une année d'un étudiant : sa classe, sa promotion, son site et son résultat. */
export interface Progression {
  readonly id: number;
  readonly yearStart: string;
  readonly yearEnd: string;
  readonly className: string;
  readonly departmentId: number;
  readonly promotionId: number;
  readonly promotionName: string;
  readonly siteId: number;
  readonly siteName: string;
  readonly result: YearResult;
  /** Le parcours choisi (PFI), s'il y en a un. */
  readonly trainingPath: string | null;
  readonly departures: readonly Departure[];
}

/** Où un nouvel étudiant arrive. */
export interface EnrolmentValues {
  readonly matricule: string;
  readonly promotionId: number;
  readonly siteId: number;
  readonly academicYearId: number;
}

export type StudentRequest = EnrolmentValues & PersonReference;
