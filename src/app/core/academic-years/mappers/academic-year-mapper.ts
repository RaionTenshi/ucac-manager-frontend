import {
  InvalidResponseError,
  readItem,
  readList,
  readNumber,
  readString,
} from '@core/http/services/response-reader';
import { AcademicYear, AcademicYearState } from '../models/academic-year';

const STATES: readonly AcademicYearState[] = ['PLANNED', 'OPEN', 'CLOSED'];
const CALENDAR_DATE = /^\d{4}-\d{2}-\d{2}$/;

/** Les années, de la plus récente à la plus ancienne. */
export function toAcademicYears(response: unknown): readonly AcademicYear[] {
  return [...readList(response, toAcademicYear)].sort((a, b) =>
    b.startDate.localeCompare(a.startDate),
  );
}

function toAcademicYear(value: unknown): AcademicYear {
  const item = readItem(value);
  const startDate = toCalendarDate(readString(item, 'startDate'));
  const endDate = toCalendarDate(readString(item, 'endDate'));
  const state = STATES.find((one) => one === item['state']);
  if (!state) {
    throw new InvalidResponseError("État d'année inconnu.");
  }
  const startYear = Number(startDate.slice(0, 4));
  return {
    id: readNumber(item, 'id'),
    startDate,
    endDate,
    state,
    name: `${startYear}-${endDate.slice(0, 4)}`,
    startYear,
  };
}

function toCalendarDate(value: string): string {
  if (!CALENDAR_DATE.test(value)) {
    throw new InvalidResponseError('Une date a une forme inconnue.');
  }
  return value;
}
