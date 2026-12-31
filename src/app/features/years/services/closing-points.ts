import { AcademicYear } from '@core/academic-years/models/academic-year';
import { ClosingCheck } from '../models/transition';
import { leavesGap, nextPlanned } from './year-rules';

/** Un point à regarder avant de fermer une année. */
export interface ClosingPoint {
  readonly kind:
    | 'allDecided'
    | 'undecided'
    | 'toConfirm'
    | 'gap'
    | 'unpublished'
    | 'sessions'
    | 'early'
    | 'noNextYear';
  readonly level: 'ready' | 'warning' | 'blocking';
  readonly count: number;
  /** Le jour dont parle le point, s'il y en a un. */
  readonly day: string | null;
}

/** D'abord ce qui empêche la fermeture, puis ce qu'il faut savoir (YEA-03, YEA-04). */
export function closingPoints(
  check: ClosingCheck,
  year: AcademicYear,
  years: readonly AcademicYear[],
  today: string,
): readonly ClosingPoint[] {
  const point = (
    kind: ClosingPoint['kind'],
    level: ClosingPoint['level'],
    count = 0,
    day: string | null = null,
  ): ClosingPoint => ({ kind, level, count, day });

  const { undecided, toConfirm, unfinishedSessions, evaluations } = check;
  return [
    ...(undecided > 0 ? [point('undecided', 'blocking', undecided)] : []),
    ...(toConfirm > 0 ? [point('toConfirm', 'blocking', toConfirm)] : []),
    ...(undecided + toConfirm === 0 ? [point('allDecided', 'ready')] : []),
    ...(leavesGap(year, years) ? [point('gap', 'blocking')] : []),
    ...(evaluations.length > 0 ? [point('unpublished', 'warning', evaluations.length)] : []),
    ...(unfinishedSessions > 0 ? [point('sessions', 'warning', unfinishedSessions)] : []),
    ...(today < year.endDate ? [point('early', 'warning', 0, year.endDate)] : []),
    ...(nextPlanned(years) ? [] : [point('noNextYear', 'warning')]),
  ];
}
