import { PresenceStatus } from './presence-status';

/** Des présences additionnées. Le serveur fait les calculs (PRS-09). */
export interface PresenceTotals {
  readonly present: number;
  readonly late: number;
  readonly absent: number;
  /** À part : une absence justifiée ne compte pas contre l'étudiant. */
  readonly justified: number;
  readonly countedHours: number;
  readonly sessionHours: number;
  /** De 0 à 100. `null` quand il n'y a rien à compter : surtout pas « 0 % ». */
  readonly rate: number | null;
}

/** Une séance finie, pour un étudiant. Le jour et les heures sont ceux de l'école. */
export interface PresenceRecord {
  readonly sessionId: number;
  readonly activityName: string;
  readonly module: { readonly title: string; readonly titleEn: string | null } | null;
  readonly day: string;
  readonly startTime: string;
  readonly endTime: string;
  readonly sessionHours: number;
  readonly countedHours: number;
  readonly status: PresenceStatus;
}
