import { PersonName } from '@shared/models/person-name';

export const PERIOD_STATES = ['CURRENT', 'PLANNED', 'ENDED', 'CANCELLED'] as const;
export type PeriodState = (typeof PERIOD_STATES)[number];

/** Un rôle tenu par un compte pendant un temps. La période reste après sa fin (ACC-09). */
export interface RolePeriod extends PersonName {
  readonly accountId: number;
  readonly personId: number;
  readonly roleId: number;
  readonly roleName: string;
  readonly staffOnly: boolean;
  /** Un moment précis : « 2027-01-12T00:00:00+01:00 ». */
  readonly start: string;
  readonly end: string | null;
  /** D'après les dates seulement. */
  readonly state: PeriodState;
  /** Faux si le rôle ne donne pas ses droits, par exemple parce que le compte est désactivé. */
  readonly inForce: boolean;
}

/** Ce qu'on saisit : des jours. `null` : dès maintenant, ou sans fin connue. */
export interface RolePeriodValues {
  readonly roleId: number;
  readonly firstDay: string | null;
  readonly lastDay: string | null;
}
