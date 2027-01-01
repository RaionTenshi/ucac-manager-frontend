import { PersonName } from '@shared/models/person-name';

/** Un étudiant qui participe. Le serveur le calcule : personne ne le choisit (PRG-09). */
export interface Participant extends PersonName {
  readonly personId: number;
  readonly matricule: string | null;
}
