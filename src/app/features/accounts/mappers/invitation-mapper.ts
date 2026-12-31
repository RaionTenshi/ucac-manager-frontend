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
import { INVITATION_OBSTACLES, InvitationResult, Invitee } from '../models/invitation';

export function toInvitee(value: unknown): Invitee {
  const item = readItem(value);
  return {
    personId: readNumber(item, 'personId'),
    ...readName(item),
    email: readOptional(item, 'email', readString),
    obstacle: readOptional(item, 'obstacle', readOneOf(INVITATION_OBSTACLES)),
  };
}

export const toInvitationResults = (value: unknown): readonly InvitationResult[] =>
  readList(value, (one) => {
    const item = readItem(one);
    return {
      personId: readNumber(item, 'personId'),
      accountId: readOptional(item, 'accountId', readNumber),
      sent: readBoolean(item, 'sent'),
      errorCode: readOptional(item, 'errorCode', readString),
      errorMessage: readOptional(item, 'errorMessage', readString),
    };
  });
