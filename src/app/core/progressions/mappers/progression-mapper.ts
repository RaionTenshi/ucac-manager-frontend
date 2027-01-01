import {
  readBoolean,
  readItem,
  readList,
  readNumber,
  readOneOf,
  readOptional,
  readString,
} from '@core/http/services/response-reader';
import { readName } from '@core/people/mappers/name-reader';
import { Departure, Progression, TrainingPath, YEAR_RESULTS } from '../models/progression';

export function toProgressions(value: unknown): readonly Progression[] {
  return readList(value, toProgression);
}

export function toProgression(value: unknown): Progression {
  const item = readItem(value);
  const student = readItem(item['student']);
  const year = readItem(item['year']);
  const place = readItem(item['place']);
  return {
    id: readNumber(item, 'id'),
    personId: readNumber(student, 'personId'),
    ...readName(student),
    matricule: readOptional(student, 'matricule', readString),
    yearId: readNumber(year, 'id'),
    yearStart: readString(year, 'startDate'),
    yearEnd: readString(year, 'endDate'),
    placementId: readNumber(place, 'placementId'),
    className: readString(place, 'className'),
    level: readNumber(place, 'level'),
    hasSpecialties: readBoolean(place, 'hasSpecialties'),
    departmentId: readNumber(place, 'departmentId'),
    promotionId: readNumber(place, 'promotionId'),
    promotionName: readString(place, 'promotionName'),
    siteId: readNumber(place, 'siteId'),
    siteName: readString(place, 'siteName'),
    result: readOneOf(YEAR_RESULTS)(item, 'result'),
    toConfirm: readBoolean(item, 'toConfirm'),
    trainingPath: readOptional(item, 'trainingPath', (one, field) => toTrainingPath(one[field])),
    departures: readList(item['departures'], toDeparture),
  };
}

export function toTrainingPath(value: unknown): TrainingPath {
  const item = readItem(value);
  return {
    id: readNumber(item, 'id'),
    name: readString(item, 'name'),
    specialtyId: readNumber(item, 'specialtyId'),
    specialtyName: readString(item, 'specialtyName'),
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
