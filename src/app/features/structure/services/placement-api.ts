import { HttpClient, httpResource, HttpResourceRef } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { map, Observable } from 'rxjs';
import { toAcademicYears } from '@core/academic-years/mappers/academic-year-mapper';
import { AcademicYear } from '@core/academic-years/models/academic-year';
import { API_BASE_URL } from '@core/config/api-base-url';
import { readList } from '@core/http/services/response-reader';
import { toPlacement } from '../mappers/structure-mappers';
import { Placement } from '../models/placement';

const toPlacements = (response: unknown) => readList(response, toPlacement);

/** Les années, et quelle promotion est dans quelle classe chaque année. */
@Service()
export class PlacementApi {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = inject(API_BASE_URL);

  yearsResource(): HttpResourceRef<readonly AcademicYear[] | undefined> {
    return httpResource(() => `${this.baseUrl}/academic-years`, { parse: toAcademicYears });
  }

  /** Toute l'école en un appel. Sans numéro d'année, rien n'est demandé. */
  yearPlacementsResource(
    yearId: () => number | undefined,
  ): HttpResourceRef<readonly Placement[] | undefined> {
    return httpResource(
      () => {
        const id = yearId();
        return id === undefined ? undefined : `${this.baseUrl}/academic-years/${id}/placements`;
      },
      { parse: toPlacements },
    );
  }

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
