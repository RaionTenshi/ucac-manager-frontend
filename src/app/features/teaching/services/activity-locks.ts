import { Session } from '@core/sessions/models/session';

/** Ce qui ne change plus dans une activité, à cause de ses séances (GEN-03). */
export interface ActivityLocks {
  /** Dès qu'une séance existe, même annulée. */
  readonly type: boolean;
  /** Dès qu'une séance a commencé : classes, site, module, groupes et entreprises. */
  readonly participants: boolean;
}

export function locksOf(sessions: readonly Session[]): ActivityLocks {
  const started = sessions.some((one) => one.state === 'RUNNING' || one.state === 'HELD');
  return { type: sessions.length > 0, participants: started };
}

export const SESSION_GROUPS = ['toCome', 'held', 'missed'] as const;
/** À venir ou en cours, finies, ou jamais tenues. */
export type SessionGroup = (typeof SESSION_GROUPS)[number];

export function groupOf(session: Session): SessionGroup {
  switch (session.state) {
    case 'PLANNED':
    case 'RUNNING':
      return 'toCome';
    case 'HELD':
      return 'held';
    case 'CANCELLED':
    case 'NOT_HELD':
      return 'missed';
  }
}

export function inOrder(sessions: readonly Session[]): readonly Session[] {
  return [...sessions].sort((a, b) => Date.parse(a.start) - Date.parse(b.start));
}
