import { HttpClient, httpResource, HttpResourceRef } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { map, Observable } from 'rxjs';
import { API_BASE_URL } from '@core/config/api-base-url';
import { PAGE_SIZE, toPage } from '@core/http/mappers/page-mapper';
import { Page } from '@core/http/models/page';
import { toSpecialty } from '../mappers/structure-mappers';
import { Specialty, SpecialtyValues } from '../models/specialty';

@Service()
export class SpecialtyApi {
  private readonly http = inject(HttpClient);
  private readonly url = `${inject(API_BASE_URL)}/specialties`;

  /** À appeler en créant la page. */
  specialtiesResource(): HttpResourceRef<Page<Specialty> | undefined> {
    return httpResource(() => ({ url: this.url, params: { size: PAGE_SIZE } }), {
      parse: toPage(toSpecialty),
    });
  }

  create(values: SpecialtyValues): Observable<Specialty> {
    return this.http.post(this.url, values).pipe(map(toSpecialty));
  }

  update(id: number, values: SpecialtyValues): Observable<Specialty> {
    return this.http.put(`${this.url}/${id}`, values).pipe(map(toSpecialty));
  }

  /** Pour l'utilisateur, c'est une suppression. La base garde tout (GEN-01). */
  delete(id: number): Observable<Specialty> {
    return this.http.post(`${this.url}/${id}/archive`, null).pipe(map(toSpecialty));
  }
}
