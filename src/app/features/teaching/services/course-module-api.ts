import { HttpClient, httpResource, HttpResourceRef } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { map, Observable } from 'rxjs';
import { API_BASE_URL } from '@core/config/api-base-url';
import { toPage } from '@core/http/mappers/page-mapper';
import { Page } from '@core/http/models/page';
import { listParams, ListRequest } from '@core/http/services/list-params';
import { LongList, longList } from '@core/http/services/long-list';
import { toCourseModule } from '../mappers/catalogue-mapper';
import { CourseModule, CourseModuleValues } from '../models/course-module';

/** Les modules du catalogue (PRG-01). */
@Service()
export class CourseModuleApi {
  private readonly http = inject(HttpClient);
  private readonly url = `${inject(API_BASE_URL)}/modules`;

  /** À appeler en créant la page. `undefined` : rien n'est demandé. */
  modulesResource(
    request: () => ListRequest | undefined,
  ): HttpResourceRef<Page<CourseModule> | undefined> {
    return httpResource(
      () => {
        const asked = request();
        return asked ? { url: this.url, params: listParams(asked) } : undefined;
      },
      { parse: toPage(toCourseModule) },
    );
  }

  /** Tous les modules, pour en choisir dans un formulaire. */
  everyModule(needed: () => boolean): LongList<CourseModule> {
    return longList(needed, this.url, toCourseModule);
  }

  create(values: CourseModuleValues): Observable<CourseModule> {
    return this.http.post(this.url, values).pipe(map(toCourseModule));
  }

  update(id: number, values: CourseModuleValues): Observable<CourseModule> {
    return this.http.put(`${this.url}/${id}`, values).pipe(map(toCourseModule));
  }

  /** Pour l'utilisateur, c'est une suppression. La base garde tout (GEN-01). */
  delete(id: number): Observable<CourseModule> {
    return this.http.post(`${this.url}/${id}/archive`, null).pipe(map(toCourseModule));
  }
}
