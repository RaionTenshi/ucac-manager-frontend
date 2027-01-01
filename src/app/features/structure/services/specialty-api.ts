import { HttpClient } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { map, Observable } from 'rxjs';
import { API_BASE_URL } from '@core/config/api-base-url';
import { toSpecialty } from '@core/school-structure/mappers/school-structure-mappers';
import { Specialty, SpecialtyValues } from '@core/school-structure/models/specialty';

/** Modifie les spécialités. `SchoolStructure` les lit. */
@Service()
export class SpecialtyApi {
  private readonly http = inject(HttpClient);
  private readonly url = `${inject(API_BASE_URL)}/specialties`;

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
