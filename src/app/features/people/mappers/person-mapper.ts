import { Situation } from '@core/auth/models/current-user';
import {
  readItem,
  readList,
  readNumber,
  readOneOf,
  readOptional,
  readString,
} from '@core/http/services/response-reader';
import { Labelled } from '../models/labelled';
import { Person, PersonName, PersonSummary, SEXES } from '../models/person';

const SITUATIONS: readonly Situation[] = ['STUDENT', 'STAFF', 'PARENT'];

type Item = ReturnType<typeof readItem>;

export function readName(item: Item): PersonName {
  return {
    firstName: readOptional(item, 'firstName', readString),
    lastName: readOptional(item, 'lastName', readString),
  };
}

export function toPersonSummary(value: unknown): PersonSummary {
  const item = readItem(value);
  return {
    id: readNumber(item, 'id'),
    ...readName(item),
    birthDate: readOptional(item, 'birthDate', readString),
    email: readOptional(item, 'primaryEmail', readString),
    situations: readSituations(item),
  };
}

export function toPerson(value: unknown): Person {
  const item = readItem(value);
  return {
    id: readNumber(item, 'id'),
    ...readName(item),
    sex: readOptional(item, 'sex', readOneOf(SEXES)),
    birthDate: readOptional(item, 'birthDate', readString),
    birthPlace: readOptional(item, 'birthPlace', readString),
    primaryEmail: readOptional(item, 'primaryEmail', readString),
    secondaryEmail: readOptional(item, 'secondaryEmail', readString),
    phone1: readOptional(item, 'phone1', readString),
    phone2: readOptional(item, 'phone2', readString),
    nationalityIds: readList(item['nationalityIds'], (id) => readNumber({ id }, 'id')),
    situations: readSituations(item),
  };
}

/** Toujours dans le même ordre : le serveur ne le garantit pas. */
function readSituations(item: Item): readonly Situation[] {
  const found = readList(item['situations'], (one) => readOneOf(SITUATIONS)({ one }, 'one'));
  return SITUATIONS.filter((one) => found.includes(one));
}

export function toLabelled(value: unknown): Labelled {
  const item = readItem(value);
  return { id: readNumber(item, 'id'), label: readString(item, 'label') };
}

/** Pour l'utilisateur, une nationalité est le nom de la nationalité, pas celui du pays. */
export function toNationality(value: unknown): Labelled {
  const item = readItem(value);
  return { id: readNumber(item, 'id'), label: readString(item, 'name') };
}
