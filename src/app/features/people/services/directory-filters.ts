import { CONTRACT_STATES, CONTRACT_TYPES, ContractState, ContractType } from '../models/contract';

export const DIRECTORY_VIEWS = ['students', 'staff', 'everyone'] as const;
export type DirectoryView = (typeof DIRECTORY_VIEWS)[number];

/** Ce que l'annuaire montre. Tout est dans l'adresse, sauf le nom cherché : il est personnel. */
export interface DirectoryFilters {
  readonly view: DirectoryView;
  /** Seulement les étudiants actuels. */
  readonly current: boolean;
  readonly promotionId: number | null;
  readonly contractState: ContractState | null;
  readonly contractType: ContractType | null;
  /** La première page est 0. */
  readonly page: number;
}

export type AddressParams = Readonly<Record<string, string | undefined>>;

/** Lit l'adresse. N'importe qui peut l'écrire : une valeur inconnue est ignorée. */
export function filtersFrom(
  params: AddressParams,
  allowedViews: readonly DirectoryView[],
): DirectoryFilters {
  const view = allowedViews.find((one) => one === params['view']) ?? allowedViews[0] ?? 'everyone';
  const isStudents = view === 'students';
  const isStaff = view === 'staff';
  return {
    view,
    current: isStudents && params['current'] === 'true',
    promotionId: isStudents ? wholeNumber(params['promotion'], 1) : null,
    contractState: isStaff
      ? (CONTRACT_STATES.find((one) => one === params['state']) ?? null)
      : null,
    contractType: isStaff ? (CONTRACT_TYPES.find((one) => one === params['type']) ?? null) : null,
    // Dans l'adresse, la première page s'écrit 1, comme pour un humain.
    page: (wholeNumber(params['page'], 1) ?? 1) - 1,
  };
}

/** Écrit l'adresse. Une valeur `null` disparaît de l'adresse. */
export function addressOf(filters: DirectoryFilters): Record<string, string | null> {
  return {
    view: filters.view,
    current: filters.current ? 'true' : null,
    promotion: filters.promotionId === null ? null : String(filters.promotionId),
    state: filters.contractState,
    type: filters.contractType,
    page: filters.page === 0 ? null : String(filters.page + 1),
  };
}

function wholeNumber(text: string | undefined, smallest: number): number | null {
  const value = Number(text);
  return text && Number.isSafeInteger(value) && value >= smallest ? value : null;
}
