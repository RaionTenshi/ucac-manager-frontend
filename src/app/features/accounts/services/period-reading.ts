import { Span } from '@shared/ui/organisms/span-timeline/place-spans';
import { RolePeriod } from '../models/role-period';
import { firstDayOf, lastDayOf } from './period-days';

/** En cours ou à venir : on peut encore l'arrêter. */
export function isOpenPeriod({ state }: RolePeriod): boolean {
  return state === 'CURRENT' || state === 'PLANNED';
}

/** Pour la ligne de temps. Un rôle annulé n'a jamais été tenu : il n'y a rien à dessiner. */
export function spansOf(
  periods: readonly RolePeriod[],
  labelOf: (period: RolePeriod) => string,
): readonly Span[] {
  return periods
    .filter((one) => one.state !== 'CANCELLED')
    .map((one, id) => ({
      id,
      label: labelOf(one),
      start: firstDayOf(one.start),
      end: one.end === null ? null : lastDayOf(one.end),
    }));
}

/** Tenu au moins un jour entre ces deux-là, compris. Un rôle annulé n'a pas été tenu. */
export function isHeldBetween(period: RolePeriod, firstDay: string, lastDay: string): boolean {
  return (
    period.state !== 'CANCELLED' &&
    firstDayOf(period.start) <= lastDay &&
    (period.end === null || lastDayOf(period.end) >= firstDay)
  );
}
