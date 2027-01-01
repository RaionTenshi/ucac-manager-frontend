import { maxLength, required, SchemaPath, validate } from '@angular/forms/signals';

/** Un texte obligatoire, pas seulement des espaces, avec la longueur maximale de l'API. */
export function requiredText(
  path: SchemaPath<string>,
  longest: number | (() => number),
  when: () => boolean = () => true,
): void {
  required(path, { when });
  validate(path, ({ value }) =>
    when() && value() !== '' && value().trim() === '' ? { kind: 'blank' } : undefined,
  );
  maxLength(path, longest);
}
