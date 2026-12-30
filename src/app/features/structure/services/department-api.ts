import { HttpClient, httpResource, HttpResourceRef } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { map, Observable } from 'rxjs';
import { API_BASE_URL } from '@core/config/api-base-url';
import { PAGE_SIZE, toPage } from '@core/http/mappers/page-mapper';
import { Page } from '@core/http/models/page';
import { toDepartment, toPromotion, toSchoolClass } from '../mappers/structure-mappers';
import { Department } from '../models/department';
import { Promotion } from '../models/promotion';
import { SchoolClass, SchoolClassValues } from '../models/school-class';

/**
 * Les départements, leurs classes et leurs promotions. Les fonctions `...Resource` s'appellent en
 * créant la page. Quand leur numéro est `undefined`, rien n'est demandé.
 */
@Service()
export class DepartmentApi {
  private readonly http = inject(HttpClient);
  private readonly url = `${inject(API_BASE_URL)}/departments`;

  departmentsResource(): HttpResourceRef<Page<Department> | undefined> {
    return httpResource(() => ({ url: this.url, params: { size: PAGE_SIZE } }), {
      parse: toPage(toDepartment),
    });
  }

  departmentResource(id: () => number): HttpResourceRef<Department | undefined> {
    return httpResource(() => `${this.url}/${id()}`, { parse: toDepartment });
  }

  classesResource(
    departmentId: () => number | undefined,
  ): HttpResourceRef<Page<SchoolClass> | undefined> {
    return httpResource(() => this.listRequest(departmentId(), 'classes', false), {
      parse: toPage(toSchoolClass),
    });
  }

  promotionsResource(
    departmentId: () => number | undefined,
  ): HttpResourceRef<Page<Promotion> | undefined> {
    return httpResource(() => this.listRequest(departmentId(), 'promotions', false), {
      parse: toPage(toPromotion),
    });
  }

  /** Les classes supprimées, pour lire une année passée. Demande le droit de supprimer. */
  deletedClassesResource(
    departmentId: () => number | undefined,
  ): HttpResourceRef<Page<SchoolClass> | undefined> {
    return httpResource(() => this.listRequest(departmentId(), 'classes', true), {
      parse: toPage(toSchoolClass),
    });
  }

  deletedPromotionsResource(
    departmentId: () => number | undefined,
  ): HttpResourceRef<Page<Promotion> | undefined> {
    return httpResource(() => this.listRequest(departmentId(), 'promotions', true), {
      parse: toPage(toPromotion),
    });
  }

  promotionResource(
    departmentId: () => number,
    id: () => number,
  ): HttpResourceRef<Promotion | undefined> {
    return httpResource(() => `${this.url}/${departmentId()}/promotions/${id()}`, {
      parse: toPromotion,
    });
  }

  createDepartment(name: string): Observable<Department> {
    return this.http.post(this.url, { name }).pipe(map(toDepartment));
  }

  renameDepartment(id: number, name: string): Observable<Department> {
    return this.http.put(`${this.url}/${id}`, { name }).pipe(map(toDepartment));
  }

  /** Pour l'utilisateur, c'est une suppression. La base garde tout (GEN-01). */
  deleteDepartment(id: number): Observable<Department> {
    return this.http.post(`${this.url}/${id}/archive`, null).pipe(map(toDepartment));
  }

  createClass(departmentId: number, values: SchoolClassValues): Observable<SchoolClass> {
    return this.http.post(`${this.url}/${departmentId}/classes`, values).pipe(map(toSchoolClass));
  }

  updateClass(
    departmentId: number,
    id: number,
    values: SchoolClassValues,
  ): Observable<SchoolClass> {
    return this.http
      .put(`${this.url}/${departmentId}/classes/${id}`, values)
      .pipe(map(toSchoolClass));
  }

  deleteClass(departmentId: number, id: number): Observable<SchoolClass> {
    return this.http
      .post(`${this.url}/${departmentId}/classes/${id}/archive`, null)
      .pipe(map(toSchoolClass));
  }

  createPromotion(departmentId: number, name: string): Observable<Promotion> {
    return this.http
      .post(`${this.url}/${departmentId}/promotions`, { name })
      .pipe(map(toPromotion));
  }

  renamePromotion(departmentId: number, id: number, name: string): Observable<Promotion> {
    return this.http
      .put(`${this.url}/${departmentId}/promotions/${id}`, { name })
      .pipe(map(toPromotion));
  }

  deletePromotion(departmentId: number, id: number): Observable<Promotion> {
    return this.http
      .post(`${this.url}/${departmentId}/promotions/${id}/archive`, null)
      .pipe(map(toPromotion));
  }

  private listRequest(
    departmentId: number | undefined,
    list: 'classes' | 'promotions',
    archived: boolean,
  ) {
    return departmentId === undefined
      ? undefined
      : { url: `${this.url}/${departmentId}/${list}`, params: { size: PAGE_SIZE, archived } };
  }
}
