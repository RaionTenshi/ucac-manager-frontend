import { Params } from '@angular/router';
import { Progression, YEAR_RESULTS, YearResult } from '@core/progressions/models/progression';
import { wholeNumber } from '@core/routing/address-number';
import { needsPath } from './path-rules';

export const LINE_FILTERS = ['all', 'confirm', 'noPath'] as const;
/** Toute la promotion, les résultats à confirmer, ou les étudiants sans PFI. */
export type LineFilter = (typeof LINE_FILTERS)[number];

/** Ce que montre la page « Résultats ». Tout est dans l'adresse : on peut la garder ou l'envoyer. */
export interface ResultFilters {
  readonly promotionId: number | null;
  readonly result: YearResult | null;
  readonly only: LineFilter;
}

/** Une adresse peut être écrite à la main : une valeur inconnue est ignorée. */
export function resultFiltersFrom(params: Params): ResultFilters {
  return {
    promotionId: wholeNumber(params['promotion'], 1),
    result: YEAR_RESULTS.find((one) => one === params['result']) ?? null,
    only: LINE_FILTERS.find((one) => one === params['only']) ?? 'all',
  };
}

export function resultAddressOf({ promotionId, result, only }: ResultFilters): Params {
  return {
    ...(promotionId === null ? {} : { promotion: promotionId }),
    ...(result === null ? {} : { result }),
    ...(only === 'all' ? {} : { only }),
  };
}

export function matchesFilters(
  line: Progression,
  { result, only }: Pick<ResultFilters, 'result' | 'only'>,
): boolean {
  if (result !== null && line.result !== result) {
    return false;
  }
  return only === 'all' || (only === 'confirm' ? line.toConfirm : needsPath(line));
}
