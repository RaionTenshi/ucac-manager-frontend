import { ParamMap } from '@angular/router';
import { pageFrom, wholeNumber } from '@core/routing/address-number';

/** Ce que montre la liste des activités. Tout est dans l'adresse : un lien rouvre la même liste. */
export interface ActivityListAddress {
  readonly query: string;
  readonly yearId: number | null;
  readonly placementId: number | null;
  readonly typeId: number | null;
  readonly page: number;
}

export function readActivityListAddress(params: ParamMap | undefined): ActivityListAddress {
  const number = (name: string) => wholeNumber(params?.get(name) ?? undefined, 1);
  return {
    query: params?.get('query')?.trim() ?? '',
    yearId: number('year'),
    placementId: number('class'),
    typeId: number('type'),
    page: pageFrom(params?.get('page') ?? undefined),
  };
}
