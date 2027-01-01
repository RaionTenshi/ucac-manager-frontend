/** Ce qui a déjà lieu à l'heure demandée. */
export interface TimeConflict {
  readonly otherActivity: string;
  readonly otherStart: string;
  readonly otherEnd: string;
  /** L'intervenant ou la classe déjà pris. Jamais le nom d'un étudiant. */
  readonly who: string;
}

/** Une précision dans un refus : le champ en faute, ou ce qui bloque l'action. */
export interface ApiFailureDetail {
  readonly field: string | null;
  /** La ligne en faute, quand on envoie un fichier. */
  readonly line: number | null;
  /** La raison en un mot, si le serveur la donne : « WRONG_LEVEL ». */
  readonly code?: string | null;
  readonly message: string;
  /** Pour deux séances en même temps (PRG-10). */
  readonly overlap?: TimeConflict;
}

/** Le texte de l'app à montrer quand le serveur n'en donne pas. */
export type ApiFailureKey = 'errors.offline' | 'errors.timeout' | 'errors.unexpected';

/** Un appel à l'API qui a échoué, sous une seule forme pour toute l'app. */
export interface ApiFailure {
  /** Pour décider quoi faire. `null` quand le serveur n'a pas répondu comme prévu. */
  readonly code: string | null;
  /** Écrit par le serveur pour l'utilisateur, dans sa langue : à montrer tel quel. */
  readonly message: string | null;
  /** À traduire et à montrer quand `message` est `null`. */
  readonly fallbackKey: ApiFailureKey;
  /** La règle qui refuse, par exemple « STR-05 ». */
  readonly requirement: string | null;
  readonly details: readonly ApiFailureDetail[];
}
