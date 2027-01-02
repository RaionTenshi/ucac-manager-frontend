import {
  readBoolean,
  readItem,
  readList,
  readMoment,
  readNumber,
  readOneOf,
  readOptional,
  readString,
} from '@core/http/services/response-reader';
import { readName } from '@core/people/mappers/name-reader';
import { PRESENCE_STATUSES } from '@core/presence/models/presence-status';
import { toSession } from '@core/sessions/mappers/session-mapper';
import { OwnSignature } from '../models/own-presence';
import { PresenceSheet, SheetStudent } from '../models/presence-sheet';

const readStatus = readOneOf(PRESENCE_STATUSES);

export function toPresenceSheet(value: unknown): PresenceSheet {
  const item = readItem(value);
  return {
    session: toSession(item['session']),
    openings: readList(item['openings'], (one) => {
      const opening = readItem(one);
      return {
        number: readNumber(opening, 'number'),
        openedAt: readMoment(opening, 'openedAt'),
        closesAt: readMoment(opening, 'closesAt'),
      };
    }),
    students: readList(item['students'], toSheetStudent),
  };
}

function toSheetStudent(value: unknown): SheetStudent {
  const item = readItem(value);
  return {
    personId: readNumber(item, 'personId'),
    ...readName(item),
    marks: readList(item['signatures'], (one) => {
      const mark = readItem(one);
      return {
        number: readNumber(mark, 'number'),
        present: readStatus(mark, 'status') === 'PRESENT',
        signedAt: readOptional(mark, 'signedAt', readMoment),
      };
    }),
    suggested: readOptional(item, 'suggested', readStatus),
    status: readOptional(item, 'status', readStatus),
    justification: readOptional(item, 'justification', readString),
  };
}

export function toOwnSignatures(value: unknown): readonly OwnSignature[] {
  return readList(readItem(value)['signatures'], (one) => {
    const item = readItem(one);
    return {
      number: readNumber(item, 'number'),
      hours: readNumber(item, 'hours'),
      opened: readBoolean(item, 'opened'),
      status: readOptional(item, 'status', readStatus),
      signedAt: readOptional(item, 'signedAt', readMoment),
      positionChecked: readBoolean(item, 'positionChecked'),
    };
  });
}

/** L'heure où le serveur a reçu la signature. */
export function toSignedAt(value: unknown): string {
  return readMoment(readItem(value), 'signedAt');
}
