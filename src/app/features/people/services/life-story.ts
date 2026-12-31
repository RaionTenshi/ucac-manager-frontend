import { Progression, YearResult } from '@core/progressions/models/progression';
import { Contract, ContractType } from '../models/contract';

/** Un moment de la vie d'une personne à l'école. `date` est `null` si on ne la connaît pas. */
export type LifeEvent =
  | {
      readonly kind: 'enrolment';
      readonly id: string;
      readonly date: string;
      readonly className: string;
      readonly promotionName: string;
      readonly siteName: string;
      readonly trainingPath: string | null;
      readonly result: YearResult;
      readonly yearEnd: string;
    }
  | {
      readonly kind: 'departure' | 'return';
      readonly id: string;
      readonly date: string;
      readonly reason: string | null;
    }
  | {
      readonly kind: 'contractStart' | 'contractEnd';
      readonly id: string;
      readonly date: string | null;
      readonly type: ContractType;
      readonly reason: string | null;
      /** Vrai si la date n'est pas encore passée. */
      readonly planned: boolean;
    };

/** Toute l'histoire, du plus récent au plus ancien. Ce qui n'a pas de date vient à la fin. */
export function lifeStoryOf(
  progressions: readonly Progression[],
  contracts: readonly Contract[],
  today: string,
): readonly LifeEvent[] {
  const events = [
    ...progressions.flatMap((one) => progressionEvents(one)),
    ...contracts.flatMap((one) => contractEvents(one, today)),
  ];
  return events.sort((a, b) => (b.date ?? '').localeCompare(a.date ?? ''));
}

function progressionEvents(progression: Progression): readonly LifeEvent[] {
  const { id, departures, yearStart, yearEnd } = progression;
  const { className, promotionName, siteName, trainingPath, result } = progression;
  return [
    ...departures.flatMap((one, index): LifeEvent[] => [
      ...(one.returnDate === null
        ? []
        : [
            {
              kind: 'return' as const,
              id: `return-${id}-${index}`,
              date: one.returnDate,
              reason: one.returnReason,
            },
          ]),
      { kind: 'departure', id: `departure-${id}-${index}`, date: one.date, reason: one.reason },
    ]),
    {
      kind: 'enrolment',
      id: `enrolment-${id}`,
      date: yearStart,
      yearEnd,
      className,
      promotionName,
      siteName,
      trainingPath: trainingPath?.name ?? null,
      result,
    },
  ];
}

function contractEvents(contract: Contract, today: string): readonly LifeEvent[] {
  const { id, type, startDate, endDate, terminationReason } = contract;
  const start: LifeEvent = {
    kind: 'contractStart',
    id: `start-${id}`,
    date: startDate,
    type,
    reason: null,
    planned: startDate !== null && startDate > today,
  };
  return endDate === null
    ? [start]
    : [
        {
          kind: 'contractEnd',
          id: `end-${id}`,
          date: endDate,
          type,
          reason: terminationReason,
          planned: endDate >= today,
        },
        start,
      ];
}
