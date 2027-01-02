import { readItem, readOptional, readString } from '@core/http/services/response-reader';
import { PersonName } from '@shared/models/person-name';
import { knownText } from '../services/known-text';

/**
 * Lit le prénom et le nom, présents dans toutes les réponses qui parlent d'une personne. Une partie
 * écrite « nonrenseigne » dans la base est une partie qui manque : on ne l'affiche pas.
 */
export function readName(item: ReturnType<typeof readItem>): PersonName {
  return {
    firstName: knownText(readOptional(item, 'firstName', readString)),
    lastName: knownText(readOptional(item, 'lastName', readString)),
  };
}
