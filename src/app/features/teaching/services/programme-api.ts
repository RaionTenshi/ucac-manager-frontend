import { HttpClient, httpResource, HttpResourceRef } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { map, Observable } from 'rxjs';
import { API_BASE_URL } from '@core/config/api-base-url';
import { toProgramme, toSemesters } from '../mappers/programme-mapper';
import { ProgrammePlace, ProgrammeUnit, Semester } from '../models/programme-unit';

/** Le programme d'une classe pour une année (PRG-03, PRG-04). Chaque changement rend le tout. */
@Service()
export class ProgrammeApi {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = inject(API_BASE_URL);

  /** À appeler en créant la page. Sans numéro, rien n'est demandé. */
  programmeResource(
    placementId: () => number | undefined,
  ): HttpResourceRef<readonly ProgrammeUnit[] | undefined> {
    return httpResource(
      () => {
        const id = placementId();
        return id === undefined ? undefined : this.urlOf(id);
      },
      { parse: toProgramme },
    );
  }

  semestersResource(needed: () => boolean): HttpResourceRef<readonly Semester[] | undefined> {
    return httpResource(() => (needed() ? `${this.baseUrl}/semesters` : undefined), {
      parse: toSemesters,
    });
  }

  add(
    placementId: number,
    unitId: number,
    place: ProgrammePlace,
  ): Observable<readonly ProgrammeUnit[]> {
    return this.http.post(this.urlOf(placementId), { unitId, place }).pipe(map(toProgramme));
  }

  move(
    placementId: number,
    unitId: number,
    place: ProgrammePlace,
  ): Observable<readonly ProgrammeUnit[]> {
    return this.http.put(`${this.urlOf(placementId)}/${unitId}`, place).pipe(map(toProgramme));
  }

  replace(
    placementId: number,
    unitId: number,
    newUnitId: number,
  ): Observable<readonly ProgrammeUnit[]> {
    return this.http
      .post(`${this.urlOf(placementId)}/${unitId}/replace`, { unitId: newUnitId })
      .pipe(map(toProgramme));
  }

  /** Pour l'utilisateur, l'UE quitte le programme. La base garde tout (GEN-01). */
  remove(placementId: number, unitId: number): Observable<readonly ProgrammeUnit[]> {
    return this.http
      .post(`${this.urlOf(placementId)}/${unitId}/archive`, null)
      .pipe(map(toProgramme));
  }

  private urlOf(placementId: number): string {
    return `${this.baseUrl}/placements/${placementId}/programme`;
  }
}
