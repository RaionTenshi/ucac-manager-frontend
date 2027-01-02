import { PresenceStatus } from '@core/presence/models/presence-status';

/** Les statuts que l'on choisit à la main. « Justifié » a son propre envoi, avec un motif (PRS-08). */
export const CHOSEN_STATUSES = ['PRESENT', 'LATE', 'ABSENT'] as const;
export type ChosenStatus = (typeof CHOSEN_STATUSES)[number];

export interface StatusChange {
  readonly personId: number;
  readonly status: ChosenStatus;
}

/** Un changement à relire avant de l'envoyer. */
export interface NamedChange {
  readonly personId: number;
  readonly name: string;
  readonly before: PresenceStatus | null;
  readonly after: ChosenStatus;
}
