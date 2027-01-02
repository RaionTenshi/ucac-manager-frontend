import { PresenceTotals } from '@core/presence/models/presence-record';

/** Une ligne d'un rapport : un étudiant, une classe ou un module. */
export interface SummaryLine {
  readonly id: number;
  /** `null` pour un étudiant sans nom. */
  readonly name: string | null;
  readonly nameEn: string | null;
  readonly totals: PresenceTotals;
}

/** Les semaines d'un étudiant. Une semaine sans rien d'enregistré n'y est pas. */
export interface StudentWeeks {
  readonly personId: number;
  readonly name: string | null;
  readonly weeks: readonly { readonly monday: string; readonly totals: PresenceTotals }[];
}
