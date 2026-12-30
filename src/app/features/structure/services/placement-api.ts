import { HttpClient, httpResource, HttpResourceRef } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { map, Observable } from 'rxjs';
import { API_BASE_URL } from '@core/config/api-base-url';
import { readList } from '@core/http/services/response-reader';
import { toPlacement } from '@core/school-structure/mappers/school-structure-mappers';
import { Placement } from '@core/school-structure/models/placement';

const toPlacements = (response: unknown) => readList(response, toPlacement);

/** Dans quelle classe est une promotion, chaque année, et comment le changer. */
@Service()
export class PlacementApi {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = inject(API_BASE_URL);

  promotionPlacementsResource(
    promotionId: () => number,
  ): HttpResourceRef<readonly Placement[] | undefined> {
    return httpResource(() => `${this.baseUrl}/promotions/${promotionId()}/placements`, {
      parse: toPlacements,
    });
  }

  /** Place la promotion, ou corrige sa classe si elle est déjà placée cette année-là. */
  place(promotionId: number, yearId: number, classId: number): Observable<Placement> {
    return this.http
      .put(`${this.baseUrl}/promotions/${promotionId}/placements/${yearId}`, { classId })
      .pipe(map(toPlacement));
  }

  withdraw(promotionId: number, yearId: number): Observable<void> {
    return this.http
      .post(`${this.baseUrl}/promotions/${promotionId}/placements/${yearId}/withdraw`, null)
      .pipe(map(() => undefined));
  }
}
