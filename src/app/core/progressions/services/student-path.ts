import { httpResource, HttpResourceRef } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { API_BASE_URL } from '@core/config/api-base-url';
import { toProgressions } from '../mappers/progression-mapper';
import { Progression } from '../models/progression';

/** Lit le parcours d'un étudiant. La fiche d'une personne et le module « Années » s'en servent. */
@Service()
export class StudentPath {
  private readonly baseUrl = inject(API_BASE_URL);

  /** À appeler en créant la page. Sans numéro, rien n'est demandé. */
  pathResource(
    personId: () => number | undefined,
  ): HttpResourceRef<readonly Progression[] | undefined> {
    return httpResource(
      () => {
        const id = personId();
        return id === undefined ? undefined : `${this.baseUrl}/students/${id}/progressions`;
      },
      { parse: toProgressions },
    );
  }
}
