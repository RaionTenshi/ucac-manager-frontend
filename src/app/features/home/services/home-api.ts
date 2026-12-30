import { httpResource, HttpResourceRef } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { toAcademicYears } from '@core/academic-years/mappers/academic-year-mapper';
import { AcademicYear } from '@core/academic-years/models/academic-year';
import { API_BASE_URL } from '@core/config/api-base-url';

/** Les seuls appels dont l'accueil a besoin. */
@Service()
export class HomeApi {
  private readonly baseUrl = inject(API_BASE_URL);

  /** À appeler en créant la page, comme toutes les fonctions qui finissent par `Resource`. */
  yearsResource(): HttpResourceRef<readonly AcademicYear[] | undefined> {
    return httpResource(() => `${this.baseUrl}/academic-years`, { parse: toAcademicYears });
  }
}
