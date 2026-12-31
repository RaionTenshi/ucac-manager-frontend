import { toGrant } from '@core/auth/mappers/grant-mapper';
import { SCOPES } from '@core/auth/models/grant';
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
import { Right, Role } from '../models/role';
import { PERIOD_STATES, RolePeriod } from '../models/role-period';

export function toRole(value: unknown): Role {
  const item = readItem(value);
  return {
    id: readNumber(item, 'id'),
    name: readString(item, 'name'),
    allRights: readBoolean(item, 'allRights'),
    staffOnly: readBoolean(item, 'staffOnly'),
    deleted: readOptional(item, 'archivedAt', readString) !== null,
    grants: readList(item['permissions'], toGrant),
  };
}

export const toRoles = (value: unknown): readonly Role[] => readList(value, toRole);

export const toRights = (value: unknown): readonly Right[] =>
  readList(value, (one) => {
    const item = readItem(one);
    return {
      code: readString(item, 'code'),
      description: readString(item, 'description'),
      scopes: readList(item['scopes'], (scope) => readOneOf(SCOPES)({ scope }, 'scope')),
      used: readBoolean(item, 'used'),
    };
  });

export const toRolePeriods = (value: unknown): readonly RolePeriod[] =>
  readList(value, (one) => {
    const item = readItem(one);
    return {
      accountId: readNumber(item, 'accountId'),
      personId: readNumber(item, 'personId'),
      ...readName(item),
      roleId: readNumber(item, 'roleId'),
      roleName: readString(item, 'roleName'),
      staffOnly: readBoolean(item, 'staffOnly'),
      start: readString(item, 'start'),
      end: readOptional(item, 'end', readString),
      state: readOneOf(PERIOD_STATES)(item, 'state'),
      inForce: readBoolean(item, 'inForce'),
    };
  });
