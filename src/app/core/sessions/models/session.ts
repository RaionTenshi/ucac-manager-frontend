import { PersonName } from '@shared/models/person-name';
import { PresenceMode } from './presence-mode';

/** Prévue, en cours, finie, annulée avant son début, ou jamais tenue (PRG-12, PRG-13). */
export const SESSION_STATES = ['PLANNED', 'RUNNING', 'HELD', 'CANCELLED', 'NOT_HELD'] as const;
export type SessionState = (typeof SESSION_STATES)[number];

export interface SessionActivity {
  readonly id: number;
  readonly name: string;
  readonly typeName: string;
  readonly presenceMode: PresenceMode;
  readonly classNames: readonly string[];
  readonly siteId: number;
  readonly siteName: string;
  readonly module: { readonly title: string; readonly titleEn: string | null } | null;
}

export interface SessionHost extends PersonName {
  readonly personId: number;
}

/** Une signature prévue, et les heures qu'elle vaut (PRS-01). */
export interface SessionSignature {
  readonly id: number;
  /** Sa place dans la séance, à partir de 1. */
  readonly number: number;
  readonly hours: number;
  /** Seulement quand l'étudiant signe seul : « 08:00 ». */
  readonly from: string | null;
  readonly to: string | null;
}

/** Une séance, sur un seul jour. Le jour et les heures sont ceux de l'école. */
export interface Session {
  readonly id: number;
  readonly activity: SessionActivity;
  readonly day: string;
  readonly startTime: string;
  readonly endTime: string;
  /** Le moment exact, pour comparer et trier. */
  readonly start: string;
  readonly end: string;
  readonly state: SessionState;
  readonly description: string | null;
  readonly hosts: readonly SessionHost[];
  readonly building: { readonly id: number; readonly name: string } | null;
  readonly signatures: readonly SessionSignature[];
  /** Pourquoi elle est annulée ou non tenue. Le serveur ne le dit qu'au personnel. */
  readonly reason: string | null;
}
