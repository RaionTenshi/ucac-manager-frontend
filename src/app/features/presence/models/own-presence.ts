import { PresenceStatus } from '@core/presence/models/presence-status';

/** Une signature d'une séance, pour un seul étudiant (PRS-13). */
export interface OwnSignature {
  readonly number: number;
  readonly hours: number;
  /** Vrai dès qu'on a pu signer, même si c'est fini. */
  readonly opened: boolean;
  /** `null` : pas encore ouverte, ou l'étudiant n'était pas encore inscrit. */
  readonly status: PresenceStatus | null;
  readonly signedAt: string | null;
  /** L'app a vérifié qu'il était sur place. La position, elle, n'est pas gardée (PRS-14). */
  readonly positionChecked: boolean;
}
