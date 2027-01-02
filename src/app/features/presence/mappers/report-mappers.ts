import {
  readItem,
  readList,
  readNumber,
  readOptional,
  readString,
} from '@core/http/services/response-reader';
import { readName } from '@core/people/mappers/name-reader';
import { knownName } from '@core/people/services/known-text';
import { toPresenceTotals } from '@core/presence/mappers/presence-record-mapper';
import { StudentWeeks, SummaryLine } from '../models/presence-summary';
import { HoursLine } from '../models/staff-hours';

export function toSummaryLine(value: unknown): SummaryLine {
  const item = readItem(value);
  return {
    id: readNumber(item, 'id'),
    name: knownName(readOptional(item, 'name', readString) ?? '') || null,
    nameEn: readOptional(item, 'nameEn', readString),
    totals: toPresenceTotals(item['totals']),
  };
}

export function toStudentWeeks(value: unknown): readonly StudentWeeks[] {
  return readList(value, (one) => {
    const item = readItem(one);
    return {
      personId: readNumber(item, 'personId'),
      // Une personne sans nom y est écrite « null null ».
      name: knownName(readString(item, 'name')) || null,
      weeks: readList(item['weeks'], (week) => {
        const line = readItem(week);
        return { monday: readString(line, 'monday'), totals: toPresenceTotals(line['totals']) };
      }),
    };
  });
}

export function toHoursLine(value: unknown): HoursLine {
  const item = readItem(value);
  return {
    personId: readNumber(item, 'personId'),
    ...readName(item),
    activityId: readNumber(item, 'activityId'),
    activityName: readString(item, 'activityName'),
    planned: readNumber(item, 'planned'),
    done: readNumber(item, 'done'),
    sessions: readNumber(item, 'sessions'),
  };
}
