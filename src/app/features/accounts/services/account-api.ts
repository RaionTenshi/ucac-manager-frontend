import { HttpClient, httpResource, HttpResourceRef } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { map, Observable } from 'rxjs';
import { toAccount } from '@core/accounts/mappers/account-mapper';
import { Account } from '@core/accounts/models/account';
import { API_BASE_URL } from '@core/config/api-base-url';
import { toPage } from '@core/http/mappers/page-mapper';
import { Page } from '@core/http/models/page';
import { ListRequest, listParams } from '@core/http/services/list-params';
import { toRolePeriods } from '../mappers/role-mapper';
import { RolePeriod, RolePeriodValues } from '../models/role-period';
import { endOfDay, startOfDay } from './period-days';

/** Les comptes et leurs rôles. Quand ce qu'elle attend est `undefined`, une lecture ne part pas. */
@Service()
export class AccountApi {
  private readonly http = inject(HttpClient);
  private readonly url = `${inject(API_BASE_URL)}/accounts`;

  accountsResource(
    request: () => ListRequest | undefined,
  ): HttpResourceRef<Page<Account> | undefined> {
    return httpResource(
      () => {
        const asked = request();
        return asked && { url: this.url, params: listParams(asked) };
      },
      { parse: toPage(toAccount) },
    );
  }

  accountResource(id: () => number): HttpResourceRef<Account | undefined> {
    return httpResource(() => `${this.url}/${id()}`, { parse: toAccount });
  }

  periodsResource(
    accountId: () => number | undefined,
  ): HttpResourceRef<readonly RolePeriod[] | undefined> {
    return httpResource(
      () => (accountId() === undefined ? undefined : `${this.url}/${accountId()}/roles`),
      { parse: toRolePeriods },
    );
  }

  /** Les sessions ouvertes sont fermées tout de suite. Rien n'est effacé (ACC-17). */
  deactivate(id: number, reason: string): Observable<Account> {
    return this.http.post(`${this.url}/${id}/deactivate`, { reason }).pipe(map(toAccount));
  }

  reactivate(id: number): Observable<Account> {
    return this.http.post(`${this.url}/${id}/reactivate`, null).pipe(map(toAccount));
  }

  /** L'API veut des moments. Un premier jour vide n'est pas envoyé : le serveur prend « maintenant ». */
  giveRole(id: number, values: RolePeriodValues): Observable<readonly RolePeriod[]> {
    const { roleId, firstDay, lastDay } = values;
    return this.http
      .post(`${this.url}/${id}/roles`, {
        roleId,
        start: firstDay === null ? null : startOfDay(firstDay),
        end: lastDay === null ? null : endOfDay(lastDay),
      })
      .pipe(map(toRolePeriods));
  }

  /** Arrête la période en cours, et annule aussi celle qui est prévue. */
  endRole(id: number, roleId: number): Observable<readonly RolePeriod[]> {
    return this.http.post(`${this.url}/${id}/roles/${roleId}/end`, null).pipe(map(toRolePeriods));
  }
}
