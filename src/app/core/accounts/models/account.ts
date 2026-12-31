import { Language } from '@shared/models/language';
import { PersonName } from '@shared/models/person-name';

export const ACCOUNT_STATES = ['ACTIVE', 'INVITED', 'NOT_INVITED', 'DEACTIVATED'] as const;
export type AccountState = (typeof ACCOUNT_STATES)[number];

/** Le compte d'une personne dans l'app. Le mot de passe, lui, reste dans Keycloak. */
export interface Account extends PersonName {
  readonly id: number;
  readonly personId: number;
  readonly email: string | null;
  readonly language: Language;
  readonly state: AccountState;
}
