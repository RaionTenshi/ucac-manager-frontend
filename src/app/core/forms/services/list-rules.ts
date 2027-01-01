import { SchemaPath, validate } from '@angular/forms/signals';

/** Au moins un élément choisi, et pas plus que ce que l'API accepte. */
export function chosenItems(path: SchemaPath<readonly number[]>, most: number): void {
  validate(path, ({ value }) =>
    value().length === 0
      ? { kind: 'required' }
      : value().length > most
        ? { kind: 'tooMany', most }
        : undefined,
  );
}
