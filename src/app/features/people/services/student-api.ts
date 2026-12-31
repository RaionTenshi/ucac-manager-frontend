import { HttpClient, httpResource, HttpResourceRef } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { map, Observable } from 'rxjs';
import { API_BASE_URL } from '@core/config/api-base-url';
import { toPage } from '@core/http/mappers/page-mapper';
import { Page } from '@core/http/models/page';
import { listParams, ListRequest } from '@core/http/services/list-params';
import { readItem, readNumber } from '@core/http/services/response-reader';
import { toProgressions, toStudent, toStudentSummary } from '../mappers/student-mapper';
import { Progression, Student, StudentRequest, StudentSummary } from '../models/student';

/** Le serveur vérifie jusqu'à 500 lignes avant de répondre : 30 secondes ne suffiraient pas. */
export const IMPORT_TIMEOUT_MS = 120_000;

/** Les étudiants, leur parcours et leur arrivée, un par un ou par fichier. */
@Service()
export class StudentApi {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = inject(API_BASE_URL);
  private readonly url = `${this.baseUrl}/students`;

  studentsResource(
    request: () => ListRequest | undefined,
  ): HttpResourceRef<Page<StudentSummary> | undefined> {
    return httpResource(
      () => {
        const asked = request();
        return asked && { url: this.url, params: listParams(asked) };
      },
      { parse: toPage(toStudentSummary) },
    );
  }

  studentResource(id: () => number | undefined): HttpResourceRef<Student | undefined> {
    return httpResource(() => (id() === undefined ? undefined : `${this.url}/${id()}`), {
      parse: toStudent,
    });
  }

  progressionsResource(
    id: () => number | undefined,
  ): HttpResourceRef<readonly Progression[] | undefined> {
    return httpResource(
      () => (id() === undefined ? undefined : `${this.url}/${id()}/progressions`),
      { parse: toProgressions },
    );
  }

  /** `confirmDuplicate` : l'utilisateur a vu les fiches qui ressemblent, et c'est quelqu'un d'autre. */
  create(request: StudentRequest, confirmDuplicate: boolean): Observable<Student> {
    return this.http.post(this.url, request, { params: { confirmDuplicate } }).pipe(map(toStudent));
  }

  /** Seulement s'il manque : un matricule connu ne change plus (USR-05). */
  setMatricule(id: number, matricule: string): Observable<Student> {
    return this.http.put(`${this.url}/${id}/matricule`, { matricule }).pipe(map(toStudent));
  }

  /** Tout est créé, ou rien. Donne le nombre d'étudiants créés. */
  importFile(file: File, academicYearId: number): Observable<number> {
    const body = new FormData();
    body.append('file', file);
    return this.http
      .post(`${this.baseUrl}/imports/students`, body, {
        params: { academicYearId },
        timeout: IMPORT_TIMEOUT_MS,
      })
      .pipe(map((response) => readNumber(readItem(response), 'created')));
  }
}
