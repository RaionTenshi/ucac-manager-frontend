import { httpResource, HttpResourceRef } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { toAcademicYears } from '@core/academic-years/mappers/academic-year-mapper';
import { AcademicYear } from '@core/academic-years/models/academic-year';
import { API_BASE_URL } from '@core/config/api-base-url';
import { toChildren } from '@core/people/mappers/child-mapper';
import { Child } from '@core/people/models/child';
import { toSignaturesToSign } from '@core/presence/mappers/signature-mapper';
import { SignatureToSign } from '@core/presence/models/signature-to-sign';
import { toSessions } from '@core/sessions/mappers/session-mapper';
import { Session } from '@core/sessions/models/session';
import { toOwnMonth } from '../mappers/own-month-mapper';
import { toSessionsToCheck } from '../mappers/session-to-check-mapper';
import { OwnMonth } from '../models/own-month';
import { SessionToCheck } from '../models/session-to-check';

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

  /** Les signatures ouvertes en ce moment pour moi. */
  openSignaturesResource(
    needed: () => boolean,
  ): HttpResourceRef<readonly SignatureToSign[] | undefined> {
    return httpResource(() => (needed() ? `${this.baseUrl}/me/signatures` : undefined), {
      parse: toSignaturesToSign,
    });
  }

  /** Mes séances finies dont les statuts peuvent encore changer (PRS-06). */
  sessionsToCheckResource(
    needed: () => boolean,
  ): HttpResourceRef<readonly SessionToCheck[] | undefined> {
    return httpResource(() => (needed() ? `${this.baseUrl}/me/sessions-to-check` : undefined), {
      parse: toSessionsToCheck,
    });
  }

  /** Mes heures prévues et faites, du premier au dernier jour compris. */
  ownHoursResource(
    period: () => { readonly from: string; readonly to: string } | undefined,
  ): HttpResourceRef<OwnMonth | undefined> {
    return httpResource(
      () => {
        const asked = period();
        return (
          asked && { url: `${this.baseUrl}/me/hours`, params: { ...asked, page: 0, size: 100 } }
        );
      },
      { parse: toOwnMonth },
    );
  }

  /** Les enfants du parent connecté. */
  childrenResource(needed: () => boolean): HttpResourceRef<readonly Child[] | undefined> {
    return httpResource(() => (needed() ? `${this.baseUrl}/me/children` : undefined), {
      parse: toChildren,
    });
  }
}
