import { httpResource, HttpResourceRef } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { toAcademicYears } from '@core/academic-years/mappers/academic-year-mapper';
import { AcademicYear } from '@core/academic-years/models/academic-year';
import { API_BASE_URL } from '@core/config/api-base-url';
import { readItem, readList, readNumber } from '@core/http/services/response-reader';
import { readName } from '@core/people/mappers/name-reader';
import { Child } from '../models/child';

const toChildren = (response: unknown): readonly Child[] =>
  readList(response, (one) => {
    const item = readItem(one);
    return { personId: readNumber(item, 'personId'), ...readName(item) };
  });

/** Les seuls appels dont l'accueil a besoin. */
@Service()
export class HomeApi {
  private readonly baseUrl = inject(API_BASE_URL);

  /** À appeler en créant la page, comme toutes les fonctions qui finissent par `Resource`. */
  yearsResource(): HttpResourceRef<readonly AcademicYear[] | undefined> {
    return httpResource(() => `${this.baseUrl}/academic-years`, { parse: toAcademicYears });
  }

  /** Les enfants du parent connecté. */
  childrenResource(needed: () => boolean): HttpResourceRef<readonly Child[] | undefined> {
    return httpResource(() => (needed() ? `${this.baseUrl}/me/children` : undefined), {
      parse: toChildren,
    });
  }
}
