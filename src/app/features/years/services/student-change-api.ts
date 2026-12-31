import { HttpClient, httpResource, HttpResourceRef } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { map, Observable } from 'rxjs';
import { API_BASE_URL } from '@core/config/api-base-url';
import { readList } from '@core/http/services/response-reader';
import { toTrainingPath } from '@core/progressions/mappers/progression-mapper';
import { TrainingPath } from '@core/progressions/models/progression';

/** Un départ ou un retour : le jour et le motif. */
export interface AbsenceValues {
  readonly date: string;
  readonly reason: string;
}

export interface ReenrolmentValues {
  readonly academicYearId: number;
  readonly promotionId: number;
  readonly siteId: number;
}

const toTrainingPaths = (response: unknown) => readList(response, toTrainingPath);

/** Ce qui change dans le parcours d'un étudiant : départ, retour, réinscription et PFI. */
@Service()
export class StudentChangeApi {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = inject(API_BASE_URL);

  trainingPathsResource(
    needed: () => boolean,
  ): HttpResourceRef<readonly TrainingPath[] | undefined> {
    return httpResource(() => (needed() ? `${this.baseUrl}/training-paths` : undefined), {
      parse: toTrainingPaths,
    });
  }

  leave(personId: number, values: AbsenceValues): Observable<void> {
    return this.send(this.http.post(this.urlOf(personId, 'departure'), values));
  }

  comeBack(personId: number, values: AbsenceValues): Observable<void> {
    return this.send(this.http.post(this.urlOf(personId, 'return'), values));
  }

  enrol(personId: number, values: ReenrolmentValues): Observable<void> {
    return this.send(this.http.post(this.urlOf(personId, 'enrolments'), values));
  }

  chooseTrainingPath(personId: number, trainingPathId: number): Observable<void> {
    return this.send(this.http.put(this.urlOf(personId, 'training-path'), { trainingPathId }));
  }

  private urlOf(personId: number, action: string): string {
    return `${this.baseUrl}/students/${personId}/${action}`;
  }

  /** La page relit ensuite le parcours : la réponse ne sert pas. */
  private send(call: Observable<unknown>): Observable<void> {
    return call.pipe(map(() => undefined));
  }
}
