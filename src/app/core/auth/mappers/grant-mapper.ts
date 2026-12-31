import {
  readItem,
  readNumber,
  readOneOf,
  readOptional,
  readString,
} from '@core/http/services/response-reader';
import { Grant, SCOPES } from '../models/grant';

/** Un droit et sa portée : ceux de l'utilisateur, ou ceux d'un rôle. */
export function toGrant(value: unknown): Grant {
  const item = readItem(value);
  return {
    permission: readString(item, 'permission'),
    scope: readOneOf(SCOPES)(item, 'scope'),
    targetId: readOptional(item, 'targetId', readNumber),
  };
}
