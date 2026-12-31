import { YearResult } from '@core/progressions/models/progression';

/** Combien d'étudiants d'une promotion ont ce résultat. Un résultat que personne n'a est absent. */
export interface ResultCount {
  readonly promotionId: number;
  readonly promotionName: string;
  readonly className: string;
  readonly result: YearResult;
  readonly count: number;
}
