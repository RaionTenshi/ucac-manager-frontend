import { AcademicYear } from '@core/academic-years/models/academic-year';
import { YearDates } from '../models/transition';

/** Ce que l'école a à faire maintenant dans son calendrier. */
export type YearStepKind = 'create' | 'decide' | 'close' | 'start';

export interface YearStep {
  readonly kind: YearStepKind;
  /** L'année concernée. `null` pour en créer une. */
  readonly year: AcademicYear | null;
}

export interface StepSituation {
  readonly years: readonly AcademicYear[];
  /** Les étudiants sans résultat dans l'année ouverte. `null` si on ne peut pas le savoir. */
  readonly undecided: number | null;
  readonly canDo: (kind: YearStepKind) => boolean;
}

/** La première étape à faire, parmi celles que l'utilisateur a le droit de faire. */
export function nextStep({ years, undecided, canDo }: StepSituation): YearStep | null {
  const open = years.find((year) => year.state === 'OPEN');
  const next = nextPlanned(years);
  const steps: YearStep[] = [];
  if (open) {
    if (undecided !== null && undecided > 0) {
      steps.push({ kind: 'decide', year: open });
    }
    if (!next) {
      steps.push({ kind: 'create', year: null });
    }
    // Avec des étudiants sans résultat, fermer serait refusé : ce n'est pas encore l'étape.
    if (!undecided) {
      steps.push({ kind: 'close', year: open });
    }
  } else {
    steps.push(next ? { kind: 'start', year: next } : { kind: 'create', year: null });
  }
  return steps.find((step) => canDo(step.kind)) ?? null;
}

/** La dernière année ouverte un jour, qu'elle le soit encore ou non. */
export function lastOpened(years: readonly AcademicYear[]): AcademicYear | null {
  return latest(years.filter((year) => year.state !== 'PLANNED'));
}

/** L'année prévue qui vient juste après la dernière ouverte. */
export function nextPlanned(years: readonly AcademicYear[]): AcademicYear | null {
  const last = lastOpened(years);
  const later = years.filter(
    (year) => year.state === 'PLANNED' && (!last || year.startDate > last.startDate),
  );
  return [...later].sort((a, b) => a.startDate.localeCompare(b.startDate))[0] ?? null;
}

/** Ce qui empêche de préparer ou d'ouvrir une année. */
export type StartObstacle = 'closed' | 'previousOpen' | 'skipped' | 'laterOpened';

/**
 * Une promotion monte d'une classe par an : une année se prépare donc à partir de celle d'avant, une
 * fois fermée. L'année ouverte se prépare aussi : une classe a pu être placée en retard.
 */
export function startObstacle(
  year: AcademicYear,
  years: readonly AcademicYear[],
): StartObstacle | null {
  if (year.state === 'CLOSED') {
    return 'closed';
  }
  const others = years.filter((one) => one.id !== year.id && one.state !== 'PLANNED');
  if (others.some((one) => one.startDate > year.startDate)) {
    return 'laterOpened';
  }
  const previous = latest(others);
  if (previous?.state === 'OPEN') {
    return 'previousOpen';
  }
  return previous && year.startYear !== previous.startYear + 1 ? 'skipped' : null;
}

/** L'année qui suit laisse un trou : la fermeture serait refusée (`YEAR_SKIPPED`). */
export function leavesGap(open: AcademicYear, years: readonly AcademicYear[]): boolean {
  const next = nextPlanned(years);
  return next !== null && next.startYear !== open.startYear + 1;
}

/** La suite logique : les mêmes jours que la dernière année, un an plus tard. */
export function suggestedDates(years: readonly AcademicYear[]): YearDates {
  const last = latest(years);
  return last
    ? { startDate: oneYearLater(last.startDate), endDate: oneYearLater(last.endDate) }
    : { startDate: '', endDate: '' };
}

/** Une année qui partage au moins un jour avec ces dates (YEA-01). */
export function overlappingYear(
  dates: YearDates,
  years: readonly AcademicYear[],
): AcademicYear | null {
  return (
    years.find((year) => dates.startDate <= year.endDate && dates.endDate >= year.startDate) ?? null
  );
}

function latest(years: readonly AcademicYear[]): AcademicYear | null {
  return [...years].sort((a, b) => b.startDate.localeCompare(a.startDate))[0] ?? null;
}

function oneYearLater(day: string): string {
  const next = `${Number(day.slice(0, 4)) + 1}${day.slice(4)}`;
  // Le 29 février n'existe pas chaque année.
  return next.endsWith('-02-29') ? next.replace('-02-29', '-02-28') : next;
}
