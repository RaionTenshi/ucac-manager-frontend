import { HttpClient, httpResource, HttpResourceRef } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { map, Observable } from 'rxjs';
import { Grant } from '@core/auth/models/grant';
import { API_BASE_URL } from '@core/config/api-base-url';
import { toRights, toRole, toRolePeriods, toRoles } from '../mappers/role-mapper';
import { Right, Role, RoleValues } from '../models/role';
import { RolePeriod } from '../models/role-period';

/** Les rôles et leurs droits. Quand ce qu'elle attend est faux ou absent, une lecture ne part pas. */
@Service()
export class RoleApi {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = inject(API_BASE_URL);
  private readonly url = `${this.baseUrl}/roles`;

  /** `includeArchived` donne aussi les rôles supprimés. */
  rolesResource(
    needed: () => boolean,
    includeArchived: () => boolean = () => false,
  ): HttpResourceRef<readonly Role[] | undefined> {
    return httpResource(
      () =>
        needed() ? { url: this.url, params: { includeArchived: includeArchived() } } : undefined,
      { parse: toRoles },
    );
  }

  roleResource(id: () => number | undefined): HttpResourceRef<Role | undefined> {
    return httpResource(() => (id() === undefined ? undefined : `${this.url}/${id()}`), {
      parse: toRole,
    });
  }

  rightsResource(
    needed: () => boolean = () => true,
  ): HttpResourceRef<readonly Right[] | undefined> {
    return httpResource(() => (needed() ? `${this.baseUrl}/permissions` : undefined), {
      parse: toRights,
    });
  }

  /** Toutes les périodes depuis le début, d'un coup : l'API ne les donne pas page par page. */
  holdersResource(
    roleId: () => number | undefined,
  ): HttpResourceRef<readonly RolePeriod[] | undefined> {
    return httpResource(
      () => (roleId() === undefined ? undefined : `${this.url}/${roleId()}/holders`),
      { parse: toRolePeriods },
    );
  }

  role(id: number): Observable<Role> {
    return this.http.get(`${this.url}/${id}`).pipe(map(toRole));
  }

  create(values: RoleValues, grants: readonly Grant[]): Observable<Role> {
    return this.http
      .post(this.url, { ...values, permissions: grants.map(toRequest) })
      .pipe(map(toRole));
  }

  rename(id: number, name: string): Observable<Role> {
    return this.http.put(`${this.url}/${id}`, { name }).pipe(map(toRole));
  }

  /** La liste envoyée remplace l'ancienne : un droit qui n'y est plus est retiré. */
  replaceGrants(id: number, grants: readonly Grant[]): Observable<Role> {
    return this.http
      .put(`${this.url}/${id}/permissions`, { permissions: grants.map(toRequest) })
      .pipe(map(toRole));
  }

  /** Pour l'utilisateur, c'est « Supprimer ». L'historique du rôle reste lisible. */
  delete(id: number): Observable<Role> {
    return this.http.post(`${this.url}/${id}/archive`, null).pipe(map(toRole));
  }
}

/** L'API ne veut pas de cible vide : elle doit être absente. */
function toRequest({ permission, scope, targetId }: Grant): object {
  return targetId === null ? { permission, scope } : { permission, scope, targetId };
}
