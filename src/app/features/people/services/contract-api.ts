import { HttpClient, httpResource, HttpResourceRef } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { map, Observable } from 'rxjs';
import { API_BASE_URL } from '@core/config/api-base-url';
import { PAGE_SIZE, toPage } from '@core/http/mappers/page-mapper';
import { Page } from '@core/http/models/page';
import { listParams, ListRequest } from '@core/http/services/list-params';
import { readItem, readList } from '@core/http/services/response-reader';
import {
  toBlockingSessions,
  toContract,
  toContracts,
  toEndingContract,
  toStaffMember,
} from '../mappers/contract-mapper';
import { toLabelled, toPerson } from '../mappers/person-mapper';
import {
  BlockingSession,
  Contract,
  ContractDates,
  ContractValues,
  EndingContract,
  StaffMember,
  StaffRequest,
  TerminationValues,
  TermsValues,
} from '../models/contract';
import { Labelled } from '../models/labelled';
import { Person } from '../models/person';

/** Ce qu'il faut pour savoir quelles séances resteraient après la fin d'un contrat. */
export interface TerminationCheck {
  readonly contractId: number;
  readonly endDate: string;
}

/** Le personnel et ses contrats. */
@Service()
export class ContractApi {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = inject(API_BASE_URL);

  staffResource(
    request: () => ListRequest | undefined,
  ): HttpResourceRef<Page<StaffMember> | undefined> {
    return httpResource(
      () => {
        const asked = request();
        return asked && { url: `${this.baseUrl}/staff`, params: listParams(asked) };
      },
      { parse: toPage(toStaffMember) },
    );
  }

  /** Les contrats qui finissent dans les 30 jours : c'est le backend qui fixe cette durée. */
  endingContractsResource(
    needed: () => boolean,
  ): HttpResourceRef<Page<EndingContract> | undefined> {
    return httpResource(
      () =>
        needed()
          ? { url: `${this.baseUrl}/contracts/ending`, params: { size: PAGE_SIZE } }
          : undefined,
      { parse: toPage(toEndingContract) },
    );
  }

  contractsResource(
    personId: () => number | undefined,
  ): HttpResourceRef<readonly Contract[] | undefined> {
    return httpResource(
      () =>
        personId() === undefined ? undefined : `${this.baseUrl}/persons/${personId()}/contracts`,
      { parse: toContracts },
    );
  }

  categoriesResource(needed: () => boolean): HttpResourceRef<readonly Labelled[] | undefined> {
    return httpResource(() => (needed() ? `${this.baseUrl}/vacataire-categories` : undefined), {
      parse: (response) => readList(response, toLabelled),
    });
  }

  blockingSessionsResource(
    check: () => TerminationCheck | undefined,
  ): HttpResourceRef<readonly BlockingSession[] | undefined> {
    return httpResource(
      () => {
        const asked = check();
        return (
          asked && {
            url: `${this.contractUrl(asked.contractId)}/blocking-sessions`,
            params: { endDate: asked.endDate },
          }
        );
      },
      { parse: toBlockingSessions },
    );
  }

  /** La personne et son contrat ensemble : les deux sont créés, ou rien. */
  createStaff(request: StaffRequest, confirmDuplicate: boolean): Observable<Person> {
    return this.http
      .post(`${this.baseUrl}/staff`, request, { params: { confirmDuplicate } })
      .pipe(map((response) => toPerson(readItem(response)['person'])));
  }

  /** Aussi pour renouveler : l'ancien contrat ne change pas (USR-10). */
  createContract(personId: number, values: ContractValues): Observable<Contract> {
    return this.http
      .post(`${this.baseUrl}/persons/${personId}/contracts`, values)
      .pipe(map(toContract));
  }

  updateTerms(contractId: number, values: TermsValues): Observable<Contract> {
    return this.http
      .put(`${this.contractUrl(contractId)}/vacataire-terms`, values)
      .pipe(map(toContract));
  }

  completeDates(contractId: number, values: ContractDates): Observable<Contract> {
    return this.http.put(`${this.contractUrl(contractId)}/dates`, values).pipe(map(toContract));
  }

  terminate(contractId: number, values: TerminationValues): Observable<Contract> {
    return this.http
      .post(`${this.contractUrl(contractId)}/terminate`, values)
      .pipe(map(toContract));
  }

  private contractUrl(id: number): string {
    return `${this.baseUrl}/contracts/${id}`;
  }
}
