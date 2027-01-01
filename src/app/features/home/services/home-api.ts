import { httpResource, HttpResourceRef } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { toAcademicYears } from '@core/academic-years/mappers/academic-year-mapper';
import { AcademicYear } from '@core/academic-years/models/academic-year';
import { API_BASE_URL } from '@core/config/api-base-url';
import { toChildren } from '@core/people/mappers/child-mapper';
import { Child } from '@core/people/models/child';
import { toSessions } from '@core/sessions/mappers/session-mapper';
import { Session } from '@core/sessions/models/session';

/** Les seuls appels dont l'accueil a besoin. */
@Service()
export class HomeApi {
  private readonly baseUrl = inject(API_BASE_URL);

  /** À appeler en créant la page, comme toutes les fonctions qui finissent par `Resource`. */
  yearsResource(): HttpResourceRef<readonly AcademicYear[] | undefined> {
    return httpResource(() => `${this.baseUrl}/academic-years`, { parse: toAcademicYears });
  }

  /** Mes séances, du premier au dernier jour compris. */
  ownSessionsResource(
    period: () => { readonly from: string; readonly to: string } | undefined,
  ): HttpResourceRef<readonly Session[] | undefined> {
    return httpResource(
      () => {
        const asked = period();
        return asked && { url: `${this.baseUrl}/me/timetable`, params: { ...asked } };
      },
      { parse: toSessions },
    );
  }

  /** Les enfants du parent connecté. */
  childrenResource(needed: () => boolean): HttpResourceRef<readonly Child[] | undefined> {
    return httpResource(() => (needed() ? `${this.baseUrl}/me/children` : undefined), {
      parse: toChildren,
    });
  }
}
