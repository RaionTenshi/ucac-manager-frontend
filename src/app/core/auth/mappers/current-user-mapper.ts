import {
  InvalidResponseError,
  readBoolean,
  readItem,
  readList,
  readNumber,
  readOptional,
  readString,
} from '@core/http/services/response-reader';
import { DEFAULT_LANGUAGE, isLanguage } from '@shared/models/language';
import { CurrentUser, Situation } from '../models/current-user';
import { Grant, Scope, SCOPES } from '../models/grant';

const SITUATIONS: readonly Situation[] = ['STUDENT', 'STAFF', 'PARENT'];

/** Vérifie la réponse de `GET /me` et la transforme pour l'app. */
export function toCurrentUser(response: unknown): CurrentUser {
  const item = readItem(response);
  const language = readString(item, 'language');
  return {
    accountId: readNumber(item, 'accountId'),
    personId: readNumber(item, 'personId'),
    firstName: readOptional(item, 'firstName', readString),
    lastName: readOptional(item, 'lastName', readString),
    email: readOptional(item, 'email', readString),
    language: isLanguage(language) ? language : DEFAULT_LANGUAGE,
    situations: readList(item['situations'], toSituation),
    administrator: readBoolean(item, 'administrator'),
    grants: readList(item['permissions'], toGrant),
  };
}

function toSituation(value: unknown): Situation {
  const situation = SITUATIONS.find((one) => one === value);
  if (!situation) {
    throw new InvalidResponseError('Situation inconnue.');
  }
  return situation;
}

function toGrant(value: unknown): Grant {
  const item = readItem(value);
  return {
    permission: readString(item, 'permission'),
    scope: toScope(readString(item, 'scope')),
    targetId: readOptional(item, 'targetId', readNumber),
  };
}

function toScope(value: string): Scope {
  const scope = SCOPES.find((one) => one === value);
  if (!scope) {
    throw new InvalidResponseError('Portée inconnue.');
  }
  return scope;
}
