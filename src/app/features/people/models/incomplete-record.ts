import { PersonName } from '@shared/models/person-name';

export const STUDENT_GAPS = ['MATRICULE', 'PROGRESSION'] as const;
export type StudentGap = (typeof STUDENT_GAPS)[number];

export const CONTRACT_GAPS = [
  'START_DATE',
  'END_DATE',
  'CATEGORY',
  'OUTSIDE_POSITION',
  'HOURLY_RATE',
] as const;
export type ContractGap = (typeof CONTRACT_GAPS)[number];

/** Une valeur qui manque dans les anciennes données (MIG-02). */
export type Gap = StudentGap | ContractGap;

/** Un dossier où il manque quelque chose. `contractId` est `null` pour un étudiant. */
export interface IncompleteRecord extends PersonName {
  readonly personId: number;
  readonly contractId: number | null;
}
