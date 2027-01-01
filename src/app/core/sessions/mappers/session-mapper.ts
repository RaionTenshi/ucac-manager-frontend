import { schoolClockOf } from '@core/calendar/services/school-time';
import {
  InvalidResponseError,
  readItem,
  readList,
  readNumber,
  readOneOf,
  readOptional,
  readString,
} from '@core/http/services/response-reader';
import { readName } from '@core/people/mappers/name-reader';
import { PRESENCE_MODES } from '../models/presence-mode';
import {
  Session,
  SESSION_STATES,
  SessionActivity,
  SessionHost,
  SessionSignature,
} from '../models/session';

export function toSessions(value: unknown): readonly Session[] {
  return readList(value, toSession);
}

export function toSession(value: unknown): Session {
  const item = readItem(value);
  const [start, end] = [readMoment(item, 'start'), readMoment(item, 'end')];
  const { day, time: startTime } = schoolClockOf(start);
  return {
    id: readNumber(item, 'id'),
    activity: toActivity(item['activity']),
    day,
    startTime,
    endTime: schoolClockOf(end).time,
    start,
    end,
    state: readOneOf(SESSION_STATES)(item, 'state'),
    description: readOptional(item, 'description', readString),
    hosts: readList(item['hosts'], toHost),
    building: readOptional(item, 'building', (one, field) => {
      const building = readItem(one[field]);
      return { id: readNumber(building, 'id'), name: readString(building, 'name') };
    }),
    signatures: readList(item['signatures'], toSignature),
    reason: readOptional(item, 'cancellation', (one, field) =>
      readOptional(readItem(one[field]), 'reason', readString),
    ),
  };
}

function toActivity(value: unknown): SessionActivity {
  const item = readItem(value);
  return {
    id: readNumber(item, 'id'),
    name: readString(item, 'name'),
    typeName: readString(item, 'typeName'),
    presenceMode: readOneOf(PRESENCE_MODES)(item, 'presenceMode'),
    classNames: readList(item['classNames'], (name) => readString({ name }, 'name')),
    siteId: readNumber(item, 'siteId'),
    siteName: readString(item, 'siteName'),
    module: readOptional(item, 'moduleTitle', (one, field) => ({
      title: readString(one, field),
      titleEn: readOptional(one, 'moduleTitleEn', readString),
    })),
  };
}

function toHost(value: unknown): SessionHost {
  const item = readItem(value);
  return { personId: readNumber(item, 'personId'), ...readName(item) };
}

function toSignature(value: unknown): SessionSignature {
  const item = readItem(value);
  const timeOf = (field: string) => {
    const moment = readOptional(item, field, readMoment);
    return moment && schoolClockOf(moment).time;
  };
  return {
    id: readNumber(item, 'id'),
    hours: readNumber(item, 'hours'),
    from: timeOf('plannedStart'),
    to: timeOf('plannedEnd'),
  };
}

function readMoment(item: ReturnType<typeof readItem>, field: string): string {
  const moment = readString(item, field);
  if (Number.isNaN(Date.parse(moment))) {
    throw new InvalidResponseError(`Le champ « ${field} » n'est pas une date.`);
  }
  return moment;
}
