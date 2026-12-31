import {
  readItem,
  readList,
  readNumber,
  readOneOf,
  readOptional,
  readString,
} from '@core/http/services/response-reader';
import { readName } from '@core/people/mappers/name-reader';
import { Departure, Progression, Student, StudentSummary, YEAR_RESULTS } from '../models/student';

export function toStudentSummary(value: unknown): StudentSummary {
  const item = readItem(value);
  return {
    ...toStudent(value),
    promotionName: readOptional(item, 'promotionName', readString),
    className: readOptional(item, 'className', readString),
    result: readOptional(item, 'result', readOneOf(YEAR_RESULTS)),
  };
}

export function toStudent(value: unknown): Student {
  const item = readItem(value);
  return {
    personId: readNumber(item, 'personId'),
    ...readName(item),
    matricule: readOptional(item, 'matricule', readString),
  };
}

export function toProgressions(value: unknown): readonly Progression[] {
  return readList(value, toProgression);
}

function toProgression(value: unknown): Progression {
  const item = readItem(value);
  const year = readItem(item['year']);
  const place = readItem(item['place']);
  return {
    id: readNumber(item, 'id'),
    yearStart: readString(year, 'startDate'),
    yearEnd: readString(year, 'endDate'),
    className: readString(place, 'className'),
    departmentId: readNumber(place, 'departmentId'),
    promotionId: readNumber(place, 'promotionId'),
    promotionName: readString(place, 'promotionName'),
    siteId: readNumber(place, 'siteId'),
    siteName: readString(place, 'siteName'),
    result: readOneOf(YEAR_RESULTS)(item, 'result'),
    trainingPath: readOptional(item, 'trainingPath', (one, field) =>
      readString(readItem(one[field]), 'name'),
    ),
    departures: readList(item['departures'], toDeparture),
  };
}

function toDeparture(value: unknown): Departure {
  const item = readItem(value);
  return {
    date: readString(item, 'date'),
    reason: readString(item, 'reason'),
    returnDate: readOptional(item, 'returnDate', readString),
    returnReason: readOptional(item, 'returnReason', readString),
  };
}
