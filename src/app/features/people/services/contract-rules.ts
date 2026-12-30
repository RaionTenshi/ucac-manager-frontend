import { addDays } from '@core/calendar/services/calendar-day';
import { Contract, ContractType } from '../models/contract';
import { ContractGap } from '../models/incomplete-record';

/** La même durée que le rappel du backend. */
const SOON_DAYS = 30;

/** Un contrat en cours de saisie : ce qu'on ne sait pas encore est `null`. */
export interface ContractDraft {
  readonly type: ContractType;
  readonly startDate: string | null;
  readonly categoryId: number | null;
  readonly hourlyRate: number | null;
  readonly outsidePosition: string | null;
}

/** Ce qui manque à un ancien contrat. Un permanent n'a ni fin ni conditions : c'est normal. */
export function gapsOf(contract: Contract): readonly ContractGap[] {
  const gaps: ContractGap[] = contract.startDate === null ? ['START_DATE'] : [];
  if (contract.type === 'PERMANENT') {
    return gaps;
  }
  const { categoryId = null, outsidePosition = null, hourlyRate = null } = contract.terms ?? {};
  if (contract.endDate === null) gaps.push('END_DATE');
  if (categoryId === null) gaps.push('CATEGORY');
  if (outsidePosition === null) gaps.push('OUTSIDE_POSITION');
  if (hourlyRate === null) gaps.push('HOURLY_RATE');
  return gaps;
}

export function hasDateGap(contract: Contract): boolean {
  return gapsOf(contract).some((gap) => gap === 'START_DATE' || gap === 'END_DATE');
}

/**
 * - `finished` : terminé, ou sa fin est déjà notée ;
 * - `startMissing` : il faut d'abord savoir quand il a commencé.
 */
export type TerminationObstacle = 'finished' | 'startMissing';

export function terminationObstacleOf(contract: Contract): TerminationObstacle | null {
  const endNoted =
    contract.terminationReason !== null ||
    (contract.type === 'PERMANENT' && contract.endDate !== null);
  if (contract.state === 'ENDED' || endNoted) {
    return 'finished';
  }
  return contract.startDate === null ? 'startMissing' : null;
}

/** Vrai si un contrat en cours finit dans les 30 jours. */
export function endsSoon(contract: Contract, today: string): boolean {
  return (
    contract.state === 'ACTIVE' &&
    contract.endDate !== null &&
    contract.endDate <= addDays(today, SOON_DAYS)
  );
}

/** Renouveler (USR-10) : le même contrat, à partir du lendemain. Une valeur inconnue reste vide. */
export function renewalOf(contract: Contract): ContractDraft {
  return {
    type: contract.type,
    startDate: contract.endDate === null ? null : addDays(contract.endDate, 1),
    categoryId: contract.terms?.categoryId ?? null,
    hourlyRate: contract.terms?.hourlyRate ?? null,
    outsidePosition: contract.terms?.outsidePosition ?? null,
  };
}

/** Les contrats, le plus récent d'abord. Celui qui commence à une date inconnue vient en dernier. */
export function latestFirst(contracts: readonly Contract[]): readonly Contract[] {
  return [...contracts].sort((a, b) => (b.startDate ?? '').localeCompare(a.startDate ?? ''));
}
