import { Page } from '@core/http/models/page';
import { YearResult } from '@core/progressions/models/progression';
import { PersonName } from '@shared/models/person-name';

export interface YearDates {
  readonly startDate: string;
  readonly endDate: string;
}

/** Un étudiant qui empêche la fermeture : sans résultat, ou avec un résultat à confirmer. */
export interface BlockingStudent extends PersonName {
  readonly personId: number;
  readonly promotionName: string;
  readonly className: string;
  readonly reason: 'UNDECIDED' | 'TO_CONFIRM';
}

export interface UnpublishedEvaluation {
  readonly evaluationId: number;
  readonly name: string;
  readonly promotionName: string;
  readonly className: string;
  readonly unitNumber: string;
  /** `null` si aucune note n'a jamais été importée. */
  readonly sessionName: string | null;
}

/** Peut-on fermer l'année, et qui l'empêche ? */
export interface ClosingCheck {
  readonly possible: boolean;
  readonly undecided: number;
  readonly toConfirm: number;
  readonly unfinishedSessions: number;
  readonly students: Page<BlockingStudent>;
  readonly evaluations: readonly UnpublishedEvaluation[];
}

/**
 * Un étudiant sans place dans l'année qui se prépare. `PLACEMENT` : sa promotion n'a pas de classe.
 * `ENROLMENT` : elle en a une, il manque seulement son inscription.
 */
export interface MissingEnrolment extends PersonName {
  readonly personId: number;
  /** Sa promotion et sa classe de l'année d'avant. */
  readonly promotionName: string;
  readonly className: string;
  readonly result: YearResult;
  readonly missing: 'PLACEMENT' | 'ENROLMENT';
}

export interface PreparationCheck {
  readonly complete: boolean;
  readonly missing: Page<MissingEnrolment>;
}

/** Ce que la préparation vient d'ajouter. */
export interface PreparationResult {
  readonly placements: number;
  readonly enrolments: number;
}
