import {
  readItem,
  readNumber,
  readOneOf,
  readOptional,
  readString,
} from '@core/http/services/response-reader';
import { readName } from '@core/people/mappers/name-reader';
import { YEAR_RESULTS } from '@core/progressions/models/progression';
import { Student, StudentSummary } from '../models/student';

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
