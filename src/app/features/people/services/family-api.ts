import { HttpClient, httpResource, HttpResourceRef } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { map, Observable } from 'rxjs';
import { API_BASE_URL } from '@core/config/api-base-url';
import { toChildren, toParents } from '../mappers/family-mapper';
import { FamilyLink, ParentLinkRequest, ParentLinkValues } from '../models/family';

/** Les liens entre un étudiant et ses parents. Les liens terminés sont toujours lus avec les autres. */
@Service()
export class FamilyApi {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = inject(API_BASE_URL);

  parentsResource(
    studentId: () => number | undefined,
  ): HttpResourceRef<readonly FamilyLink[] | undefined> {
    return httpResource(
      () => {
        const id = studentId();
        return id === undefined
          ? undefined
          : { url: this.parentsUrl(id), params: { includeEnded: true } };
      },
      { parse: toParents },
    );
  }

  childrenResource(
    parentId: () => number | undefined,
  ): HttpResourceRef<readonly FamilyLink[] | undefined> {
    return httpResource(
      () => {
        const id = parentId();
        return id === undefined
          ? undefined
          : { url: `${this.baseUrl}/persons/${id}/children`, params: { includeEnded: true } };
      },
      { parse: toChildren },
    );
  }

  addParent(
    studentId: number,
    request: ParentLinkRequest,
    confirmDuplicate: boolean,
  ): Observable<void> {
    return this.http
      .post(this.parentsUrl(studentId), request, { params: { confirmDuplicate } })
      .pipe(map(() => undefined));
  }

  changeParent(studentId: number, parentId: number, values: ParentLinkValues): Observable<void> {
    return this.http
      .put(`${this.parentsUrl(studentId)}/${parentId}`, values)
      .pipe(map(() => undefined));
  }

  /** `newMainContactId` remplace le contact principal, si c'est lui qui s'en va. */
  endLink(studentId: number, parentId: number, newMainContactId: number | null): Observable<void> {
    return this.http
      .post(`${this.parentsUrl(studentId)}/${parentId}/end`, { newMainContactId })
      .pipe(map(() => undefined));
  }

  private parentsUrl(studentId: number): string {
    return `${this.baseUrl}/students/${studentId}/parents`;
  }
}
