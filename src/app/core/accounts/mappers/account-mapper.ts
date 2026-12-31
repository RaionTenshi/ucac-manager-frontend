import {
  readItem,
  readNumber,
  readOneOf,
  readOptional,
  readString,
} from '@core/http/services/response-reader';
import { readName } from '@core/people/mappers/name-reader';
import { DEFAULT_LANGUAGE, isLanguage } from '@shared/models/language';
import { Account, ACCOUNT_STATES } from '../models/account';

export function toAccount(value: unknown): Account {
  const item = readItem(value);
  const language = readString(item, 'language');
  return {
    id: readNumber(item, 'id'),
    personId: readNumber(item, 'personId'),
    ...readName(item),
    email: readOptional(item, 'email', readString),
    language: isLanguage(language) ? language : DEFAULT_LANGUAGE,
    state: readOneOf(ACCOUNT_STATES)(item, 'state'),
  };
}
