import { PersonName } from '@shared/models/person-name';

/** Quelqu'un qui peut animer une séance : il a, ou aura, un contrat. */
export interface HostChoice extends PersonName {
  readonly personId: number;
}
