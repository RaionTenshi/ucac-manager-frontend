import { HttpClient, httpResource, HttpResourceRef } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { EMPTY, expand, map, Observable, reduce } from 'rxjs';
import { API_BASE_URL } from '@core/config/api-base-url';
import { PAGE_SIZE, toPage } from '@core/http/mappers/page-mapper';
import { Page } from '@core/http/models/page';
import { ListRequest, listParams } from '@core/http/services/list-params';
import { toInvitationResults, toInvitee } from '../mappers/invitation-mapper';
import { InvitationResult, Invitee } from '../models/invitation';

/** Cinquante emails partent l'un après l'autre avant la réponse : 30 secondes ne suffiraient pas. */
export const INVITATION_TIMEOUT_MS = 120_000;

/** Ceux qu'on peut inviter, ou ceux dont l'email est à corriger. */
export type InviteeList = 'invitable' | 'not-invitable';

const toInvitees = toPage(toInvitee);

@Service()
export class InvitationApi {
  private readonly http = inject(HttpClient);
  private readonly url = `${inject(API_BASE_URL)}/accounts`;

  inviteesResource(
    list: InviteeList,
    request: () => ListRequest | undefined,
  ): HttpResourceRef<Page<Invitee> | undefined> {
    return httpResource(
      () => {
        const asked = request();
        return asked && { url: `${this.url}/${list}`, params: listParams(asked) };
      },
      { parse: toInvitees },
    );
  }

  /** Toute une promotion, page après page. */
  allOfPromotion(promotionId: number): Observable<readonly Invitee[]> {
    const read = (page: number) =>
      this.http
        .get(`${this.url}/invitable`, {
          params: listParams({ page, size: PAGE_SIZE, filters: { promotionId } }),
        })
        .pipe(map((response) => ({ page, ...toInvitees(response) })));
    return read(0).pipe(
      expand(({ page, total }) => ((page + 1) * PAGE_SIZE < total ? read(page + 1) : EMPTY)),
      reduce<{ items: readonly Invitee[] }, readonly Invitee[]>(
        (all, { items }) => [...all, ...items],
        [],
      ),
    );
  }

  /** 50 personnes au plus. Chacune a sa réponse : un refus n'empêche pas les autres. */
  invite(
    personIds: readonly number[],
    roleId: number | null,
  ): Observable<readonly InvitationResult[]> {
    const body = roleId === null ? { personIds } : { personIds, roleId };
    return this.http
      .post(`${this.url}/invitations`, body, { timeout: INVITATION_TIMEOUT_MS })
      .pipe(map(toInvitationResults));
  }

  sendAgain(accountId: number): Observable<void> {
    return this.http.post(`${this.url}/${accountId}/invitation`, null).pipe(map(() => undefined));
  }
}
