import { HttpClient, httpResource, HttpResourceRef } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { map, Observable } from 'rxjs';
import { API_BASE_URL } from '@core/config/api-base-url';
import { toChildren } from '@core/people/mappers/child-mapper';
import { Child } from '@core/people/models/child';
import { toSignaturesToSign } from '@core/presence/mappers/signature-mapper';
import { SignatureToSign } from '@core/presence/models/signature-to-sign';
import { toSessions } from '@core/sessions/mappers/session-mapper';
import { Session } from '@core/sessions/models/session';
import { Coordinates } from '@shared/models/coordinates';
import { toOwnSignatures, toSignedAt } from '../mappers/presence-mappers';
import { OwnSignature } from '../models/own-presence';

/** Signer sa présence, et relire ses signatures (PRS-02 à PRS-04, PRS-13). */
@Service()
export class SigningApi {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = inject(API_BASE_URL);

  /** Les signatures ouvertes en ce moment pour l'utilisateur. */
  openSignaturesResource(): HttpResourceRef<readonly SignatureToSign[] | undefined> {
    return httpResource(() => `${this.baseUrl}/me/signatures`, { parse: toSignaturesToSign });
  }

  ownSessionsResource(
    period: () => { readonly from: string; readonly to: string },
  ): HttpResourceRef<readonly Session[] | undefined> {
    return httpResource(() => ({ url: `${this.baseUrl}/me/timetable`, params: { ...period() } }), {
      parse: toSessions,
    });
  }

  /** Les enfants du parent connecté. */
  childrenResource(needed: () => boolean): HttpResourceRef<readonly Child[] | undefined> {
    return httpResource(() => (needed() ? `${this.baseUrl}/me/children` : undefined), {
      parse: toChildren,
    });
  }

  /** Les signatures d'un étudiant dans une séance, faites ou non. */
  ownSignaturesResource(
    request: () => { readonly personId: number; readonly sessionId: number } | undefined,
  ): HttpResourceRef<readonly OwnSignature[] | undefined> {
    return httpResource(
      () => {
        const asked = request();
        return (
          asked && `${this.baseUrl}/students/${asked.personId}/sessions/${asked.sessionId}/presence`
        );
      },
      { parse: toOwnSignatures },
    );
  }

  /**
   * Rend l'heure de la signature. Signer deux fois rend la première : on peut donc appuyer encore
   * après une réponse perdue. La position sert une seule fois et n'est gardée nulle part (PRS-14).
   */
  sign(signatureId: number, position: Coordinates | null): Observable<string> {
    const body = position ? { latitude: position.latitude, longitude: position.longitude } : {};
    return this.http
      .post(`${this.baseUrl}/me/signatures/${signatureId}`, body)
      .pipe(map(toSignedAt));
  }
}
