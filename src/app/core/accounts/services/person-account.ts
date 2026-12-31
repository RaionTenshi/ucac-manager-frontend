import { httpResource, HttpResourceRef } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { API_BASE_URL } from '@core/config/api-base-url';
import { toPage } from '@core/http/mappers/page-mapper';
import { Page } from '@core/http/models/page';
import { toAccount } from '../mappers/account-mapper';
import { Account } from '../models/account';

/** Le compte d'une personne, lu par sa fiche. Une personne a un compte au plus. */
@Service()
export class PersonAccount {
  private readonly baseUrl = inject(API_BASE_URL);

  /** La liste est vide pour quelqu'un qui n'a jamais eu de compte. Sans numéro, rien n'est lu. */
  accountResource(personId: () => number | undefined): HttpResourceRef<Page<Account> | undefined> {
    return httpResource(
      () => {
        const id = personId();
        return id === undefined
          ? undefined
          : { url: `${this.baseUrl}/accounts`, params: { personId: id, size: 1 } };
      },
      { parse: toPage(toAccount) },
    );
  }
}
