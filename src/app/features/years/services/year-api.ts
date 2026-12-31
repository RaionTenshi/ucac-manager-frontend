import { HttpClient, httpResource, HttpResourceRef } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { map, Observable } from 'rxjs';
import { API_BASE_URL } from '@core/config/api-base-url';
import { listParams } from '@core/http/services/list-params';
import { toClosingCheck, toPreparationCheck, toPreparationResult } from '../mappers/year-mappers';
import { ClosingCheck, PreparationCheck, PreparationResult, YearDates } from '../models/transition';

/** Une liste de contrôle demandée : quelle année, et quelle page de noms. */
export interface CheckRequest {
  readonly yearId: number;
  readonly page: number;
}

/** Créer une année, la fermer, préparer la suivante et l'ouvrir. */
@Service()
export class YearApi {
  private readonly http = inject(HttpClient);
  private readonly url = `${inject(API_BASE_URL)}/academic-years`;

  closingCheckResource(
    request: () => CheckRequest | undefined,
  ): HttpResourceRef<ClosingCheck | undefined> {
    return httpResource(() => this.check(request(), 'closing-check'), { parse: toClosingCheck });
  }

  preparationResource(
    request: () => CheckRequest | undefined,
  ): HttpResourceRef<PreparationCheck | undefined> {
    return httpResource(() => this.check(request(), 'preparation'), { parse: toPreparationCheck });
  }

  create(dates: YearDates): Observable<void> {
    return this.http.post(this.url, dates).pipe(map(() => undefined));
  }

  /** Seulement pour une année jamais ouverte. */
  correctDates(yearId: number, dates: YearDates): Observable<void> {
    return this.http.put(`${this.url}/${yearId}`, dates).pipe(map(() => undefined));
  }

  /** Définitif : une année fermée ne se rouvre jamais (YEA-02). */
  close(yearId: number): Observable<void> {
    return this.http.post(`${this.url}/${yearId}/close`, null).pipe(map(() => undefined));
  }

  /** Peut être relancé : il ajoute seulement ce qui manque (YEA-10). */
  prepare(yearId: number): Observable<PreparationResult> {
    return this.http.post(`${this.url}/${yearId}/prepare`, null).pipe(map(toPreparationResult));
  }

  /** `confirmIncomplete` : ouvrir même si des étudiants n'ont pas encore de place. */
  open(yearId: number, confirmIncomplete: boolean): Observable<void> {
    return this.http
      .post(`${this.url}/${yearId}/open`, null, { params: { confirmIncomplete } })
      .pipe(map(() => undefined));
  }

  private check(request: CheckRequest | undefined, name: string) {
    return (
      request && {
        url: `${this.url}/${request.yearId}/${name}`,
        params: listParams({ page: request.page }),
      }
    );
  }
}
