import { PersonName } from '../models/person-name';

/** « Prénom Nom », avec ce qu'on connaît. Vide si on ne connaît rien. */
export function fullNameOf(name: PersonName): string {
  return [name.firstName, name.lastName]
    .map((part) => part?.trim())
    .filter(Boolean)
    .join(' ');
}
