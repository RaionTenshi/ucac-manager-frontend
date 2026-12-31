import { PersonName } from '@shared/models/person-name';
import { PersonReference } from './person';

export const CONTRACT_TYPES = ['PERMANENT', 'VACATAIRE'] as const;
export type ContractType = (typeof CONTRACT_TYPES)[number];

export const CONTRACT_STATES = ['ACTIVE', 'PLANNED', 'ENDED'] as const;
export type ContractState = (typeof CONTRACT_STATES)[number];

/** Les conditions d'un vacataire. Dans les anciennes données, chacune peut manquer. */
export interface VacataireTerms {
  readonly categoryId: number | null;
  readonly category: string | null;
  /** En francs CFA par heure. */
  readonly hourlyRate: number | null;
  readonly outsidePosition: string | null;
}

export interface Contract {
  readonly id: number;
  readonly personId: number;
  readonly type: ContractType;
  readonly state: ContractState;
  /** Une date `null` n'est pas connue. Pour un permanent, une fin `null` veut dire « pas de fin ». */
  readonly startDate: string | null;
  readonly endDate: string | null;
  readonly terminationReason: string | null;
  /** `null` pour un permanent. */
  readonly terms: VacataireTerms | null;
}

export interface TermsValues {
  readonly categoryId: number;
  readonly hourlyRate: number;
  readonly outsidePosition: string;
}

export interface ContractValues {
  readonly type: ContractType;
  readonly startDate: string;
  readonly endDate: string | null;
  readonly vacataireTerms: TermsValues | null;
}

export interface ContractDates {
  readonly startDate: string;
  readonly endDate: string | null;
}

export interface TerminationValues {
  readonly endDate: string;
  readonly reason: string;
}

/** Un contrat qui finit bientôt, et que rien ne suit. */
export interface EndingContract extends PersonName {
  readonly contractId: number;
  readonly personId: number;
  readonly type: ContractType;
  readonly endDate: string;
}

/** Une séance qui empêche de terminer un contrat. */
export interface BlockingSession {
  readonly id: number;
  readonly activityName: string;
  readonly day: string;
  /** Des moments précis : « 2027-01-12T08:00:00+01:00 ». */
  readonly start: string;
  readonly end: string;
}

/** Une ligne de l'annuaire du personnel, avec le contrat qui le résume. */
export interface StaffMember extends PersonName {
  readonly personId: number;
  readonly email: string | null;
  readonly contractState: ContractState;
  readonly contractType: ContractType;
  readonly contractEndDate: string | null;
}

export type StaffRequest = { readonly contract: ContractValues } & PersonReference;
