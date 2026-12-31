import { PersonName } from '@shared/models/person-name';

export const INVITATION_OBSTACLES = ['EMAIL_MISSING', 'EMAIL_SHARED'] as const;
export type InvitationObstacle = (typeof INVITATION_OBSTACLES)[number];

/** Quelqu'un qui ne peut pas encore se connecter. */
export interface Invitee extends PersonName {
  readonly personId: number;
  readonly email: string | null;
  /** Pourquoi on ne peut pas l'inviter, ou `null`. */
  readonly obstacle: InvitationObstacle | null;
}

/** La réponse du serveur pour une personne. */
export interface InvitationResult {
  readonly personId: number;
  readonly accountId: number | null;
  readonly sent: boolean;
  readonly errorCode: string | null;
  /** Écrit pour l'utilisateur, dans sa langue. */
  readonly errorMessage: string | null;
}
