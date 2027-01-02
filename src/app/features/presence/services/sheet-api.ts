import { HttpClient, httpResource, HttpResourceRef } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { map, Observable } from 'rxjs';
import { API_BASE_URL } from '@core/config/api-base-url';
import { toPresenceSheet } from '../mappers/presence-mappers';
import { PresenceSheet } from '../models/presence-sheet';
import { StatusChange } from '../models/status-change';

/** La feuille de présence d'une séance. Chaque écriture rend la feuille à jour. */
@Service()
export class SheetApi {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = inject(API_BASE_URL);

  sheetResource(sessionId: () => number): HttpResourceRef<PresenceSheet | undefined> {
    return httpResource(() => `${this.urlOf(sessionId())}/presence`, { parse: toPresenceSheet });
  }

  /** Crédite l'enseignant des heures de la signature (PRS-10). On ne peut pas la rouvrir. */
  open(sessionId: number, number: number, minutes: number): Observable<PresenceSheet> {
    return this.http
      .post(`${this.urlOf(sessionId)}/signatures/${number}/open`, { minutes })
      .pipe(map(toPresenceSheet));
  }

  /** Pour un téléphone qui ne marche pas, ou un étudiant parti après avoir signé (PRS-05). */
  mark(
    sessionId: number,
    number: number,
    studentId: number,
    present: boolean,
  ): Observable<PresenceSheet> {
    return this.http
      .put(`${this.urlOf(sessionId)}/signatures/${number}/students/${studentId}`, { present })
      .pipe(map(toPresenceSheet));
  }

  /** @param reason obligatoire une fois le délai d'un jour passé (GEN-04) */
  setStatuses(
    sessionId: number,
    students: readonly StatusChange[],
    reason: string | null,
  ): Observable<PresenceSheet> {
    return this.http
      .put(
        `${this.urlOf(sessionId)}/statuses`,
        reason === null ? { students } : { students, reason },
      )
      .pipe(map(toPresenceSheet));
  }

  justify(sessionId: number, studentId: number, reason: string): Observable<PresenceSheet> {
    return this.http
      .post(`${this.urlOf(sessionId)}/students/${studentId}/justification`, { reason })
      .pipe(map(toPresenceSheet));
  }

  private urlOf(sessionId: number): string {
    return `${this.baseUrl}/sessions/${sessionId}`;
  }
}
