import { ACCOUNT_STATES, AccountState } from '@core/accounts/models/account';
import { pageFrom, pageTo, wholeNumber } from '@core/routing/address-number';

/** Ce que montre la liste des comptes. Tout est dans l'adresse, sauf le nom cherché (SEC-03). */
export interface AccountFilters {
  readonly state: AccountState | null;
  readonly roleId: number | null;
  /** La première page est 0. */
  readonly page: number;
}

export function accountFiltersFrom(
  params: Readonly<Record<string, string | undefined>>,
): AccountFilters {
  return {
    state: ACCOUNT_STATES.find((one) => one === params['state']) ?? null,
    roleId: wholeNumber(params['role'], 1),
    page: pageFrom(params['page']),
  };
}

export function accountAddressOf(filters: AccountFilters): Record<string, string | null> {
  return {
    state: filters.state,
    role: filters.roleId === null ? null : String(filters.roleId),
    page: pageTo(filters.page),
  };
}
