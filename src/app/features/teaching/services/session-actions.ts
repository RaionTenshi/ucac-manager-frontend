import { AcademicYearState } from '@core/academic-years/models/academic-year';
import { AccessTarget } from '@core/auth/models/grant';
import { PERMISSIONS } from '@core/auth/models/permission';
import { Session } from '@core/sessions/models/session';
import { Activity } from '../models/activity';

/** Ce que l'utilisateur peut faire maintenant avec une séance. */
export interface SessionActions {
  /** La déplacer ou la changer, avant son début. */
  readonly change: boolean;
  /** La corriger après son début, avec un motif (GEN-04). */
  readonly correct: boolean;
  readonly cancel: boolean;
  readonly markNotHeld: boolean;
}

export interface SessionReader {
  readonly personId: number | undefined;
  readonly can: (permission: string, target: AccessTarget) => boolean;
}

const NOTHING: SessionActions = {
  change: false,
  correct: false,
  cancel: false,
  markNotHeld: false,
};
/** Un intervenant garde ses droits un jour après la séance (ACC-10). */
const HOST_DELAY_MS = 86_400_000;

/** Vrai si le droit va jusqu'à toutes les classes de l'activité, pas seulement une. */
export function coversActivity(
  can: SessionReader['can'],
  permission: string,
  activity: Activity,
): boolean {
  return (
    activity.classes.length > 0 &&
    activity.classes.every(({ promotionId, departmentId }) =>
      can(permission, { promotionId, departmentId, siteId: activity.site.id }),
    )
  );
}

/** Un confort seulement : le serveur vérifie toujours, avec sa propre horloge. */
export function sessionActionsOf(
  session: Session,
  activity: Activity | null,
  yearState: AcademicYearState | null,
  reader: SessionReader,
  now: Date,
): SessionActions {
  const over = session.state === 'CANCELLED' || session.state === 'NOT_HELD';
  if (!activity || yearState === null || yearState === 'CLOSED' || over) {
    return NOTHING;
  }
  const may = (permission: string) => coversActivity(reader.can, permission, activity);
  if (session.state === 'PLANNED') {
    return {
      ...NOTHING,
      change: may(PERMISSIONS.createSessions),
      cancel: may(PERMISSIONS.cancelSessions),
    };
  }
  const isHost =
    session.hosts.some((one) => one.personId === reader.personId) &&
    now.getTime() < Date.parse(session.end) + HOST_DELAY_MS;
  return {
    ...NOTHING,
    correct: may(PERMISSIONS.correctSessions),
    markNotHeld: isHost || may(PERMISSIONS.cancelSessions),
  };
}
