import { signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { ApiFailure } from '@core/http/models/api-failure';
import { toApiFailure } from '@core/http/services/to-api-failure';
import { Person } from '../models/person';
import { PersonApi } from './person-api';

const DUPLICATE_CODE = 'PERSON_PROBABLE_DUPLICATE';
const EXISTING_PERSON_FIELD = 'existingPersonId';

/** Les numéros des personnes qui ressemblent, donnés par le serveur dans son refus. */
export function duplicateIdsOf(failure: ApiFailure): readonly number[] {
  if (failure.code !== DUPLICATE_CODE) {
    return [];
  }
  return failure.details
    .filter((detail) => detail.field === EXISTING_PERSON_FIELD)
    .map((detail) => Number(detail.message))
    .filter((id) => Number.isInteger(id) && id > 0);
}

/**
 * Quelqu'un a déjà ce nom et cette date de naissance (USR-01). Lit les fiches trouvées, pour que
 * l'utilisateur dise si c'est la même personne. Chaque page crée le sien.
 */
export class DuplicateCheck {
  private readonly found = signal<readonly Person[]>([]);
  private readonly problem = signal<ApiFailure | null>(null);

  readonly people = this.found.asReadonly();
  /** Les fiches n'ont pas pu être lues. */
  readonly failure = this.problem.asReadonly();

  constructor(private readonly api: PersonApi) {}

  /** Vrai si le refus parle d'un doublon. */
  static concerns(failure: ApiFailure | null): boolean {
    return failure?.code === DUPLICATE_CODE;
  }

  async examine(failure: ApiFailure): Promise<void> {
    this.clear();
    try {
      this.found.set(
        await Promise.all(duplicateIdsOf(failure).map((id) => firstValueFrom(this.api.person(id)))),
      );
    } catch (error) {
      this.problem.set(toApiFailure(error));
    }
  }

  clear(): void {
    this.found.set([]);
    this.problem.set(null);
  }
}
