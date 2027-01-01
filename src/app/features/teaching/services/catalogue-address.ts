import { ParamMap } from '@angular/router';
import { pageFrom } from '@core/routing/address-number';

export const CATALOGUE_VIEWS = ['units', 'modules'] as const;
export type CatalogueView = (typeof CATALOGUE_VIEWS)[number];

/** Ce que montre le catalogue. Tout est dans l'adresse : un lien rouvre la même liste. */
export interface CatalogueAddress {
  readonly view: CatalogueView;
  readonly query: string;
  /** Seulement les modules sans crédits. */
  readonly missing: boolean;
  readonly page: number;
}

export function readCatalogueAddress(params: ParamMap | undefined): CatalogueAddress {
  const view = CATALOGUE_VIEWS.find((one) => one === params?.get('view')) ?? 'units';
  return {
    view,
    query: params?.get('query')?.trim() ?? '',
    missing: view === 'modules' && params?.get('credits') === 'missing',
    page: pageFrom(params?.get('page') ?? undefined),
  };
}
