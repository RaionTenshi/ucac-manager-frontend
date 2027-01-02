import { Permission, PERMISSIONS } from '@core/auth/models/permission';
import { toSchoolMoment } from '@core/calendar/services/school-time';
import { Session } from '@core/sessions/models/session';
import { stateAt } from '@core/sessions/services/session-timing';
import { OpenedSignature, PresenceSheet } from '../models/presence-sheet';

/**
 * - `none` : aucune présence à prendre (annulée, non tenue, ou type sans présence) ;
 * - `before` : pas commencée ;
 * - `during` : en cours ;
 * - `after` : finie, et les statuts peuvent encore changer ;
 * - `final` : finie depuis plus d'un jour.
 */
export type SheetStage = 'none' | 'before' | 'during' | 'after' | 'final';

export interface SheetReader {
  readonly personId: number | undefined;
  readonly has: (permission: Permission) => boolean;
}

/** Ce que l'utilisateur peut faire maintenant. Un confort : le serveur vérifie toujours. */
export interface SheetActions {
  /** Ouvrir une signature, et pointer un étudiant (PRS-02, PRS-05). */
  readonly run: boolean;
  /** Fixer les statuts sans motif (PRS-06). */
  readonly set: boolean;
  /** Corriger les statuts définitifs, avec un motif (GEN-04). */
  readonly correct: boolean;
  readonly justify: boolean;
}

const DAY_MS = 86_400_000;

/** Le moment où les statuts deviennent définitifs (PRS-06). */
export function finalMomentOf(session: Session): Date {
  return new Date(Date.parse(session.end) + DAY_MS);
}

export function stageOf(session: Session, now: Date): SheetStage {
  const state = stateAt(session, now);
  if (session.activity.presenceMode === 'NONE' || state === 'CANCELLED' || state === 'NOT_HELD') {
    return 'none';
  }
  if (state === 'PLANNED') {
    return 'before';
  }
  if (state === 'RUNNING') {
    return 'during';
  }
  return now < finalMomentOf(session) ? 'after' : 'final';
}

export function isHostOf(session: Session, personId: number | undefined): boolean {
  return session.hosts.some((one) => one.personId === personId);
}

/**
 * Les signatures que l'on a pu faire jusqu'ici. Quand l'étudiant signe seul, personne ne les ouvre :
 * elles s'ouvrent à l'heure prévue, et le serveur ne donne donc aucune ouverture (PRS-04).
 */
export function openingsOf(
  { session, openings }: PresenceSheet,
  now: Date,
): readonly OpenedSignature[] {
  if (session.activity.presenceMode !== 'SELF_SIGNED') {
    return openings;
  }
  return session.signatures.flatMap(({ number, from, to }) => {
    if (from === null || to === null) {
      return [];
    }
    const openedAt = toSchoolMoment(session.day, from);
    return Date.parse(openedAt) <= now.getTime()
      ? [{ number, openedAt, closesAt: toSchoolMoment(session.day, to) }]
      : [];
  });
}

export function sheetActionsOf(
  { session, openings }: PresenceSheet,
  reader: SheetReader,
  yearOpen: boolean,
  now: Date,
): SheetActions {
  const stage = stageOf(session, now);
  const withTeacher = session.activity.presenceMode === 'TEACHER';
  const runsIt = withTeacher && isHostOf(session, reader.personId);
  const mayCorrect = reader.has(PERMISSIONS.correctPresence);
  // Avec un enseignant, les statuts attendent la dernière signature, ou la fin s'il y en a eu une.
  const ended = stage === 'after' || stage === 'final';
  const ready = withTeacher
    ? openings.length > 0 && (ended || openings.length >= session.signatures.length)
    : ended;
  const canWrite = yearOpen && stage !== 'none' && stage !== 'before';
  return {
    run: canWrite && runsIt && stage === 'during',
    set:
      canWrite &&
      ready &&
      stage !== 'final' &&
      (runsIt || mayCorrect || reader.has(PERMISSIONS.updatePresence)),
    correct: canWrite && ready && stage === 'final' && mayCorrect,
    justify: canWrite && ready && reader.has(PERMISSIONS.justifyPresence),
  };
}
