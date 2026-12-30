import { AcademicYear } from '../models/academic-year';

const DAY_MS = 86_400_000;

export interface YearProgress {
  /** Jours déjà passés, le premier compris. */
  readonly day: number;
  readonly totalDays: number;
}

/** L'année ouverte. Sinon la plus récente fermée, puis la première prévue. */
export function currentYearOf(years: readonly AcademicYear[]): AcademicYear | null {
  return (
    years.find((year) => year.state === 'OPEN') ??
    years.find((year) => year.state === 'CLOSED') ??
    years.at(-1) ??
    null
  );
}

/** Où en est une année. Avant son début : 0. Après sa fin : le nombre total de jours. */
export function progressOf(year: AcademicYear, today: Date): YearProgress {
  const start = Date.parse(year.startDate);
  const totalDays = Math.round((Date.parse(year.endDate) - start) / DAY_MS) + 1;
  // Le jour affiché par l'horloge de l'utilisateur, compté comme les dates de l'année.
  const now = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate());
  const day = Math.round((now - start) / DAY_MS) + 1;
  return { day: Math.min(Math.max(day, 0), totalDays), totalDays };
}
