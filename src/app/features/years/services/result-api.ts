import { HttpClient, httpResource, HttpResourceRef } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { map, Observable } from 'rxjs';
import { API_BASE_URL } from '@core/config/api-base-url';
import { longList, LongList } from '@core/http/services/long-list';
import { toProgression } from '@core/progressions/mappers/progression-mapper';
import { Progression, YearResult } from '@core/progressions/models/progression';
import { toResultCounts } from '../mappers/year-mappers';
import { ResultCount } from '../models/result-count';

/** Une promotion pendant une année. */
export interface YearPromotion {
  readonly yearId: number;
  readonly promotionId: number;
}

/** Les résultats d'une année : combien, qui, et les décider. */
@Service()
export class ResultApi {
  private readonly http = inject(HttpClient);
  private readonly url = `${inject(API_BASE_URL)}/academic-years`;

  countsResource(
    yearId: () => number | undefined,
  ): HttpResourceRef<readonly ResultCount[] | undefined> {
    return httpResource(
      () => {
        const id = yearId();
        return id === undefined ? undefined : `${this.url}/${id}/result-counts`;
      },
      { parse: toResultCounts },
    );
  }

  /** Tous les étudiants d'une promotion, que l'utilisateur a le droit de voir. */
  promotionLines(wanted: () => YearPromotion | undefined): LongList<Progression> {
    return longList(
      () => wanted() !== undefined,
      () => `${this.url}/${wanted()?.yearId}/progressions`,
      toProgression,
      () => ({ promotionId: wanted()?.promotionId ?? 0 }),
    );
  }

  /** Tout le groupe, ou personne. Renvoyer le même résultat le confirme (YEA-09). */
  decide(yearId: number, studentIds: readonly number[], result: YearResult): Observable<void> {
    return this.http
      .put(`${this.url}/${yearId}/results`, { studentIds, result })
      .pipe(map(() => undefined));
  }
}
