/** Une réponse du serveur n'a pas la forme prévue. */
export class InvalidResponseError extends Error {
  override readonly name = 'InvalidResponseError';
}

type Item = Readonly<Record<string, unknown>>;

/*
 * Ces fonctions lisent une réponse champ par champ. Une réponse vient de l'extérieur : TypeScript ne
 * peut pas la vérifier. Le message d'erreur donne le nom du champ, jamais sa valeur.
 */

export function readItem(value: unknown): Item {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new InvalidResponseError('Un objet était attendu.');
  }
  return value as Item;
}

export function readList<T>(value: unknown, readOne: (value: unknown) => T): readonly T[] {
  if (!Array.isArray(value)) {
    throw new InvalidResponseError('Une liste était attendue.');
  }
  return value.map((one) => readOne(one));
}

export function readString(item: Item, field: string): string {
  const value = item[field];
  if (typeof value !== 'string') {
    throw new InvalidResponseError(`Le champ « ${field} » n'est pas un texte.`);
  }
  return value;
}

export function readNumber(item: Item, field: string): number {
  const value = item[field];
  if (typeof value !== 'number') {
    throw new InvalidResponseError(`Le champ « ${field} » n'est pas un nombre.`);
  }
  return value;
}

export function readBoolean(item: Item, field: string): boolean {
  const value = item[field];
  if (typeof value !== 'boolean') {
    throw new InvalidResponseError(`Le champ « ${field} » n'est pas un oui ou non.`);
  }
  return value;
}

/** Un moment précis, comme « 2027-01-12T08:00:00+01:00 ». */
export function readMoment(item: Item, field: string): string {
  const moment = readString(item, field);
  if (Number.isNaN(Date.parse(moment))) {
    throw new InvalidResponseError(`Le champ « ${field} » n'est pas une date.`);
  }
  return moment;
}

/** Pour un champ qui peut être vide ou absent : `readOptional(item, 'email', readString)`. */
export function readOptional<T>(
  item: Item,
  field: string,
  read: (item: Item, field: string) => T,
): T | null {
  return item[field] === null || item[field] === undefined ? null : read(item, field);
}

/** Pour un champ qui n'accepte que quelques mots : `readOneOf(['MALE', 'FEMALE'])(item, 'sex')`. */
export function readOneOf<T extends string>(
  allowed: readonly T[],
): (item: Item, field: string) => T {
  return (item, field) => {
    const found = allowed.find((one) => one === item[field]);
    if (found === undefined) {
      throw new InvalidResponseError(`Le champ « ${field} » contient un mot inconnu.`);
    }
    return found;
  };
}
