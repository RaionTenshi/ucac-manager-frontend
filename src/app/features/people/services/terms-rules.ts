import {
  maxLength,
  min,
  required,
  SchemaPath,
  SchemaPathTree,
  validate,
} from '@angular/forms/signals';
import { TermsValues, VacataireTerms } from '../models/contract';

/** Les limites de l'API. */
const LONGEST_POSITION = 200;

/** Les conditions d'un vacataire pendant la saisie. Une liste de choix ne donne que du texte. */
export interface TermsDraft {
  readonly categoryId: string;
  readonly outsidePosition: string;
  readonly hourlyRate: number | null;
}

/** Ce qui manque reste vide : on n'invente jamais une valeur (MIG-02). */
export function termsDraftOf(
  terms: Pick<VacataireTerms, 'categoryId' | 'outsidePosition' | 'hourlyRate'> | null,
): TermsDraft {
  return {
    categoryId: terms?.categoryId ? String(terms.categoryId) : '',
    outsidePosition: terms?.outsidePosition ?? '',
    hourlyRate: terms?.hourlyRate ?? null,
  };
}

/** À appeler quand le formulaire est valable. `null` s'il manque quelque chose. */
export function termsValuesOf(draft: TermsDraft): TermsValues | null {
  const { categoryId, outsidePosition, hourlyRate } = draft;
  return categoryId === '' || hourlyRate === null
    ? null
    : { categoryId: Number(categoryId), outsidePosition: outsidePosition.trim(), hourlyRate };
}

/** Le serveur veut les trois champs ensemble (USR-07). `asked` : seulement pour un vacataire. */
export function termsRules(
  path: SchemaPathTree<TermsDraft>,
  asked: () => boolean = () => true,
): void {
  required(path.categoryId, { when: asked });
  required(path.outsidePosition, { when: asked });
  notBlank(path.outsidePosition, asked);
  maxLength(path.outsidePosition, LONGEST_POSITION);
  required(path.hourlyRate, { when: asked });
  min(path.hourlyRate, 1);
  // Un franc CFA n'a pas de centimes.
  validate(path.hourlyRate, ({ value }) =>
    value() === null || Number.isInteger(value()) ? undefined : { kind: 'integer' },
  );
}

function notBlank(path: SchemaPath<string>, asked: () => boolean): void {
  validate(path, ({ value }) =>
    asked() && value() !== '' && value().trim() === '' ? { kind: 'blank' } : undefined,
  );
}
