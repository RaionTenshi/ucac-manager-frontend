import { HttpClient, httpResource, HttpResourceRef } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { map, Observable } from 'rxjs';
import { API_BASE_URL } from '@core/config/api-base-url';
import { toPage } from '@core/http/mappers/page-mapper';
import { Page } from '@core/http/models/page';
import { listParams, ListRequest } from '@core/http/services/list-params';
import { LongList, longList } from '@core/http/services/long-list';
import { toNationality, toPerson, toPersonSummary } from '../mappers/person-mapper';
import { Labelled } from '../models/labelled';
import { Person, PersonSummary, PersonValues } from '../models/person';

/**
 * Les identités. Les fonctions `...Resource` s'appellent en créant la page. Quand ce qu'elles
 * attendent est `undefined`, rien n'est demandé.
 */
@Service()
export class PersonApi {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = inject(API_BASE_URL);
  private readonly url = `${this.baseUrl}/persons`;

  peopleResource(
    request: () => ListRequest | undefined,
  ): HttpResourceRef<Page<PersonSummary> | undefined> {
    return httpResource(
      () => {
        const asked = request();
        return asked && { url: this.url, params: listParams(asked) };
      },
      { parse: toPage(toPersonSummary) },
    );
  }

  personResource(id: () => number | undefined): HttpResourceRef<Person | undefined> {
    return httpResource(() => (id() === undefined ? undefined : `${this.url}/${id()}`), {
      parse: toPerson,
    });
  }

  person(id: number): Observable<Person> {
    return this.http.get(`${this.url}/${id}`).pipe(map(toPerson));
  }

  /** La liste des nationalités envoyée remplace l'ancienne. */
  update(id: number, values: PersonValues): Observable<Person> {
    return this.http.put(`${this.url}/${id}`, values).pipe(map(toPerson));
  }

  nationalities(needed: () => boolean): LongList<Labelled> {
    return longList(needed, `${this.baseUrl}/nationalities`, toNationality);
  }
}
