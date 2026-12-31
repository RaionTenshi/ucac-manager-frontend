import { AcademicYearState } from '@core/academic-years/models/academic-year';
import { YearResult } from '@core/progressions/models/progression';
import { StatusLook } from '@shared/models/status-look';

/*
 * Le texte à traduire pour chaque mot que donne l'API. Des tableaux complets : ainsi TypeScript
 * signale un oubli.
 */

export const YEAR_STATE_LOOKS: Readonly<Record<AcademicYearState, StatusLook>> = {
  PLANNED: { key: 'years.state.planned', tone: 'info', icon: 'clock' },
  OPEN: { key: 'years.state.open', tone: 'success', icon: 'check-circle' },
  CLOSED: { key: 'years.state.closed', tone: 'inactive', icon: 'lock' },
};

/** Le nom d'une branche ou d'une colonne : au pluriel, sauf pour ce qui reste à faire. */
export const RESULT_GROUP_KEYS: Readonly<Record<YearResult, string>> = {
  ENROLLED: 'years.groups.enrolled',
  PROMOTED: 'years.groups.promoted',
  REPEATING: 'years.groups.repeating',
  GRADUATED: 'years.groups.graduated',
  LEFT: 'years.groups.left',
};

/** Pourquoi le serveur refuse un résultat à un étudiant. */
const REFUSAL_KEYS: Readonly<Record<string, string>> = {
  NOT_ENROLLED: 'years.refusal.notEnrolled',
  ALREADY_LEFT: 'years.refusal.alreadyLeft',
  WRONG_LEVEL: 'years.refusal.wrongLevel',
  LATER_ENROLMENT_EXISTS: 'years.refusal.laterEnrolment',
};

export function refusalKeyOf(code: string | null | undefined): string {
  return REFUSAL_KEYS[code ?? ''] ?? 'years.refusal.other';
}
