import { HttpClient, httpResource, HttpResourceRef } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { map, Observable } from 'rxjs';
import { API_BASE_URL } from '@core/config/api-base-url';
import { longList, LongList } from '@core/http/services/long-list';
import { toProgression } from '@core/progressions/mappers/progression-mapper';
import { Progression } from '@core/progressions/models/progression';
import { toClassGroup, toClassGroups } from '../mappers/group-mapper';
import { ClassGroup, GroupMembers, GroupValues } from '../models/class-group';

/** Les groupes de Prosit d'une classe (PRG-16, PRG-17). */
@Service()
export class GroupApi {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = inject(API_BASE_URL);

  /** Un étudiant ne reçoit que le sien. À appeler en créant la page. */
  groupsResource(
    placementId: () => number | undefined,
  ): HttpResourceRef<readonly ClassGroup[] | undefined> {
    return httpResource(
      () => {
        const id = placementId();
        return id === undefined ? undefined : this.groupsUrl(id);
      },
      { parse: toClassGroups },
    );
  }

  /** La même lecture, une seule fois : pour vérifier juste avant d'enregistrer. */
  readGroups(placementId: number): Observable<readonly ClassGroup[]> {
    return this.http.get(this.groupsUrl(placementId)).pipe(map(toClassGroups));
  }

  /** Les étudiants d'une promotion pendant une année. Demande le droit de voir les parcours. */
  students(
    wanted: () => { readonly yearId: number; readonly promotionId: number } | undefined,
  ): LongList<Progression> {
    return longList(
      () => wanted() !== undefined,
      () => `${this.baseUrl}/academic-years/${wanted()?.yearId}/progressions`,
      toProgression,
      () => ({ promotionId: wanted()?.promotionId ?? 0 }),
    );
  }

  create(placementId: number, values: GroupValues): Observable<ClassGroup> {
    return this.http.post(this.groupsUrl(placementId), values).pipe(map(toClassGroup));
  }

  update(id: number, values: GroupValues): Observable<ClassGroup> {
    return this.http.put(`${this.baseUrl}/groups/${id}`, values).pipe(map(toClassGroup));
  }

  /** Pour l'utilisateur, c'est une suppression. La base garde tout (GEN-01). */
  delete(id: number): Observable<ClassGroup> {
    return this.http.post(`${this.baseUrl}/groups/${id}/archive`, null).pipe(map(toClassGroup));
  }

  /** Tous les groupes sont enregistrés, ou aucun. */
  saveMembers(
    placementId: number,
    groups: readonly GroupMembers[],
  ): Observable<readonly ClassGroup[]> {
    return this.http
      .put(`${this.groupsUrl(placementId)}/members`, { groups })
      .pipe(map(toClassGroups));
  }

  private groupsUrl(placementId: number): string {
    return `${this.baseUrl}/placements/${placementId}/groups`;
  }
}
