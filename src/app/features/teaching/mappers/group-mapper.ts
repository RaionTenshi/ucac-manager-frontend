import {
  readBoolean,
  readItem,
  readList,
  readNumber,
  readString,
} from '@core/http/services/response-reader';
import { readName } from '@core/people/mappers/name-reader';
import { ClassGroup } from '../models/class-group';

/** Les groupes d'une classe, sans ceux qui sont supprimés. */
export function toClassGroups(value: unknown): readonly ClassGroup[] {
  return readList(value, (one) => ({
    deleted: readBoolean(readItem(one), 'archived'),
    group: toClassGroup(one),
  })).flatMap(({ deleted, group }) => (deleted ? [] : [group]));
}

export function toClassGroup(value: unknown): ClassGroup {
  const item = readItem(value);
  return {
    id: readNumber(item, 'id'),
    name: readString(item, 'name'),
    placementId: readNumber(item, 'placementId'),
    members: readList(item['members'], (one) => {
      const member = readItem(one);
      return { personId: readNumber(member, 'personId'), ...readName(member) };
    }),
    units: readList(item['units'], (one) => {
      const unit = readItem(one);
      return { id: readNumber(unit, 'id'), number: readString(unit, 'number') };
    }),
  };
}
