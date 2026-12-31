import { readItem, readOptional, readString } from '@core/http/services/response-reader';
import { PersonName } from '@shared/models/person-name';

/** Lit le prénom et le nom, présents dans toutes les réponses qui parlent d'une personne. */
export function readName(item: ReturnType<typeof readItem>): PersonName {
  return {
    firstName: readOptional(item, 'firstName', readString),
    lastName: readOptional(item, 'lastName', readString),
  };
}
