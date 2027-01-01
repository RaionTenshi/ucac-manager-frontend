import { HttpClient, httpResource, HttpResourceRef } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { map, Observable } from 'rxjs';
import { API_BASE_URL } from '@core/config/api-base-url';
import { toPage } from '@core/http/mappers/page-mapper';
import { Page } from '@core/http/models/page';
import { listParams, ListRequest } from '@core/http/services/list-params';
import { LongList, longList } from '@core/http/services/long-list';
import { toTeachingUnit } from '../mappers/catalogue-mapper';
import { TeachingUnit, TeachingUnitDetails } from '../models/teaching-unit';

/** Les UE du catalogue, et leurs versions (PRG-02). L'API ne liste que celles en vigueur. */
@Service()
export class TeachingUnitApi {
  private readonly http = inject(HttpClient);
  private readonly url = `${inject(API_BASE_URL)}/teaching-units`;

  /** À appeler en créant la page. `undefined` : rien n'est demandé. */
  unitsResource(
    request: () => ListRequest | undefined,
  ): HttpResourceRef<Page<TeachingUnit> | undefined> {
    return httpResource(
      () => {
        const asked = request();
        return asked ? { url: this.url, params: listParams(asked) } : undefined;
      },
      { parse: toPage(toTeachingUnit) },
    );
  }

  /** Toutes les UE, pour en choisir une dans un formulaire. */
  everyUnit(needed: () => boolean): LongList<TeachingUnit> {
    return longList(needed, this.url, toTeachingUnit);
  }

  create(details: TeachingUnitDetails, moduleIds: readonly number[]): Observable<TeachingUnit> {
    return this.http.post(this.url, { details, moduleIds }).pipe(map(toTeachingUnit));
  }

  /** Corrige ce qui ne touche pas aux modules. Pour eux, il faut une nouvelle version. */
  correct(id: number, details: TeachingUnitDetails): Observable<TeachingUnit> {
    return this.http.put(`${this.url}/${id}`, details).pipe(map(toTeachingUnit));
  }

  /** L'ancienne version reste dans les programmes qui l'ont déjà. */
  createVersion(id: number, moduleIds: readonly number[]): Observable<TeachingUnit> {
    return this.http.post(`${this.url}/${id}/versions`, { moduleIds }).pipe(map(toTeachingUnit));
  }

  /** Pour l'utilisateur, c'est une suppression. La base garde tout (GEN-01). */
  delete(id: number): Observable<TeachingUnit> {
    return this.http.post(`${this.url}/${id}/archive`, null).pipe(map(toTeachingUnit));
  }
}
