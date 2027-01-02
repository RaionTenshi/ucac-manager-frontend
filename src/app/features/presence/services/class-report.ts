import { PresenceTotals } from '@core/presence/models/presence-record';
import { StudentWeeks, SummaryLine } from '../models/presence-summary';

export interface ReportStudent {
  readonly personId: number;
  readonly name: string | null;
  readonly totals: PresenceTotals | null;
  /** Une place par semaine du tableau. `null` : rien d'enregistré cette semaine-là. */
  readonly weeks: readonly (PresenceTotals | null)[];
}

/** Le taux le plus bas d'abord. Un taux inconnu n'est pas un taux de 0 : il vient à la fin. */
export function lowestFirst<T extends { readonly totals: PresenceTotals | null }>(
  lines: readonly T[],
): readonly T[] {
  const rank = (one: T) => one.totals?.rate ?? Number.POSITIVE_INFINITY;
  return [...lines].sort((a, b) => (rank(a) === rank(b) ? 0 : rank(a) - rank(b)));
}

/** Réunit les deux rapports d'une classe : les semaines, et le total de chaque étudiant. */
export function classReportOf(
  weeks: readonly StudentWeeks[],
  students: readonly SummaryLine[],
): { readonly mondays: readonly string[]; readonly students: readonly ReportStudent[] } {
  const mondays = [...new Set(weeks.flatMap((one) => one.weeks.map((week) => week.monday)))].sort();
  const lines = weeks.map(({ personId, name, weeks: own }) => {
    const total = students.find((one) => one.id === personId);
    return {
      personId,
      name: total?.name ?? name,
      totals: total?.totals ?? null,
      weeks: mondays.map((monday) => own.find((one) => one.monday === monday)?.totals ?? null),
    };
  });
  return { mondays, students: lowestFirst(lines) };
}

/** Il n'y a que des absences justifiées : aucun taux, mais ce n'est pas vide non plus. */
export function isOnlyJustified({ rate, justified }: PresenceTotals): boolean {
  return rate === null && justified > 0;
}
