import { PresenceStatus } from '@core/presence/models/presence-status';
import { Session } from '@core/sessions/models/session';
import { PersonName } from '@shared/models/person-name';

/** Une signature que l'enseignant a ouverte. */
export interface OpenedSignature {
  readonly number: number;
  readonly openedAt: string;
  readonly closesAt: string;
}

/** La réponse d'un étudiant à une signature. Sans réponse, il n'y a pas de ligne. */
export interface SignatureMark {
  readonly number: number;
  readonly present: boolean;
  readonly signedAt: string | null;
}

export interface SheetStudent extends PersonName {
  readonly personId: number;
  readonly marks: readonly SignatureMark[];
  /** Ce que les signatures laissent penser. `null` tant qu'aucune ne compte. */
  readonly suggested: PresenceStatus | null;
  /** Le statut enregistré. Le serveur l'écrit quelques minutes après la fin. */
  readonly status: PresenceStatus | null;
  /** Peut parler de santé : le serveur ne le donne qu'à certaines personnes. */
  readonly justification: string | null;
}

/** La feuille de présence d'une séance. */
export interface PresenceSheet {
  readonly session: Session;
  readonly openings: readonly OpenedSignature[];
  readonly students: readonly SheetStudent[];
}
