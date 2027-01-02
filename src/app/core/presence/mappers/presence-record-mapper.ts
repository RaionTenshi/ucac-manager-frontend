import { schoolClockOf } from '@core/calendar/services/school-time';
import {
  readItem,
  readMoment,
  readNumber,
  readOneOf,
  readOptional,
  readString,
} from '@core/http/services/response-reader';
import { PresenceRecord, PresenceTotals } from '../models/presence-record';
import { PRESENCE_STATUSES } from '../models/presence-status';

export function toPresenceTotals(value: unknown): PresenceTotals {
  const item = readItem(value);
  return {
    present: readNumber(item, 'present'),
    late: readNumber(item, 'late'),
    absent: readNumber(item, 'absent'),
    justified: readNumber(item, 'justified'),
    countedHours: readNumber(item, 'countedHours'),
    sessionHours: readNumber(item, 'sessionHours'),
    rate: readOptional(item, 'rate', readNumber),
  };
}

export function toPresenceRecord(value: unknown): PresenceRecord {
  const item = readItem(value);
  const start = schoolClockOf(readMoment(item, 'start'));
  return {
    sessionId: readNumber(item, 'sessionId'),
    activityName: readString(item, 'activityName'),
    module: readOptional(item, 'moduleTitle', (one, field) => ({
      title: readString(one, field),
      titleEn: readOptional(one, 'moduleTitleEn', readString),
    })),
    day: start.day,
    startTime: start.time,
    endTime: schoolClockOf(readMoment(item, 'end')).time,
    sessionHours: readNumber(item, 'sessionHours'),
    countedHours: readNumber(item, 'countedHours'),
    status: readOneOf(PRESENCE_STATUSES)(item, 'status'),
  };
}

/** Le serveur met les totaux et la liste dans une même réponse. */
export function toReportTotals(value: unknown): PresenceTotals {
  return toPresenceTotals(readItem(value)['totals']);
}

export function sessionsPageOf(value: unknown): unknown {
  return readItem(value)['sessions'];
}
