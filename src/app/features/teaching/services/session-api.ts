import { HttpClient, httpResource, HttpResourceRef } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { map, Observable } from 'rxjs';
import { API_BASE_URL } from '@core/config/api-base-url';
import { longList, LongList } from '@core/http/services/long-list';
import { toSession, toSessions } from '@core/sessions/mappers/session-mapper';
import { Session } from '@core/sessions/models/session';
import { SessionDraft } from '../models/session-draft';

/** Les séances (PRG-10 à PRG-13, PRG-19). Une séance ne s'efface jamais : elle s'annule. */
@Service()
export class SessionApi {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = inject(API_BASE_URL);

  /** Toutes les séances d'une activité, annulées comprises. */
  sessionsOf(activityId: () => number, needed: () => boolean): LongList<Session> {
    return longList(needed, () => this.seriesUrl(activityId()), toSession);
  }

  sessionResource(id: () => number): HttpResourceRef<Session | undefined> {
    return httpResource(() => this.urlOf(id()), { parse: toSession });
  }

  /** Tout est enregistré, ou rien. */
  plan(activityId: number, sessions: readonly SessionDraft[]): Observable<readonly Session[]> {
    return this.http.post(this.seriesUrl(activityId), { sessions }).pipe(map(toSessions));
  }

  /** Une séance commencée demande un motif : c'est alors une correction (GEN-04). */
  change(id: number, session: SessionDraft, reason: string | null): Observable<Session> {
    const body = reason === null ? { session } : { session, reason };
    return this.http.put(this.urlOf(id), body).pipe(map(toSession));
  }

  cancel(id: number, reason: string): Observable<Session> {
    return this.http.post(`${this.urlOf(id)}/cancel`, { reason }).pipe(map(toSession));
  }

  markNotHeld(id: number, reason: string): Observable<Session> {
    return this.http.post(`${this.urlOf(id)}/not-held`, { reason }).pipe(map(toSession));
  }

  private seriesUrl(activityId: number): string {
    return `${this.baseUrl}/activities/${activityId}/sessions`;
  }

  private urlOf(id: number): string {
    return `${this.baseUrl}/sessions/${id}`;
  }
}
