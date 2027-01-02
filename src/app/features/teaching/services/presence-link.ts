import { Session } from '@core/sessions/models/session';
import { stateAt } from '@core/sessions/services/session-timing';

export interface PresenceReader {
  readonly personId: number;
  readonly isStudent: boolean;
  /** A le droit de voir les présences. */
  readonly seesPresence: boolean;
}

/** Où mène le bouton de présence d'une séance, et son texte. `null` s'il n'a pas de sens. */
export function presenceLinkOf(
  session: Session,
  { personId, isStudent, seesPresence }: PresenceReader,
  now: Date,
): { readonly address: string; readonly key: string } | null {
  const state = stateAt(session, now);
  const { presenceMode } = session.activity;
  if (presenceMode === 'NONE' || state === 'CANCELLED' || state === 'NOT_HELD') {
    return null;
  }
  const sheet = `/sessions/${session.id}/presence`;
  if (session.hosts.some((one) => one.personId === personId)) {
    const runs = presenceMode === 'TEACHER' && state === 'RUNNING';
    return { address: sheet, key: runs ? 'presence.sheet.run' : 'presence.sheet.see' };
  }
  if (isStudent && state === 'RUNNING') {
    return { address: '/sign', key: 'presence.sign.title' };
  }
  return seesPresence ? { address: sheet, key: 'presence.sheet.see' } : null;
}
