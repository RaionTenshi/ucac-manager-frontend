import { PersonName } from '@shared/models/person-name';

/** Un enfant du parent connecté. */
export interface Child extends PersonName {
  readonly personId: number;
}
