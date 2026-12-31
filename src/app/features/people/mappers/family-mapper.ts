import {
  readBoolean,
  readItem,
  readList,
  readNumber,
  readOneOf,
} from '@core/http/services/response-reader';
import { readName } from '@core/people/mappers/name-reader';
import { FamilyLink, PARENT_KINDS } from '../models/family';

/** Les parents d'un étudiant. */
export function toParents(value: unknown): readonly FamilyLink[] {
  return readList(value, (one) => toLink(one, 'parentId'));
}

/** Les enfants d'un parent. */
export function toChildren(value: unknown): readonly FamilyLink[] {
  return readList(value, (one) => toLink(one, 'studentId'));
}

function toLink(value: unknown, idField: 'parentId' | 'studentId'): FamilyLink {
  const item = readItem(value);
  return {
    personId: readNumber(item, idField),
    ...readName(item),
    kind: readOneOf(PARENT_KINDS)(item, 'kind'),
    mainContact: readBoolean(item, 'mainContact'),
    active: readBoolean(item, 'active'),
  };
}
