import {
  readItem,
  readList,
  readNumber,
  readOneOf,
  readOptional,
  readString,
} from '@core/http/services/response-reader';
import { readName } from '@core/people/mappers/name-reader';
import {
  BlockingSession,
  Contract,
  CONTRACT_STATES,
  CONTRACT_TYPES,
  EndingContract,
  StaffMember,
  VacataireTerms,
} from '../models/contract';

const readType = readOneOf(CONTRACT_TYPES);
const readState = readOneOf(CONTRACT_STATES);

export function toContract(value: unknown): Contract {
  const item = readItem(value);
  return {
    id: readNumber(item, 'id'),
    personId: readNumber(item, 'personId'),
    type: readType(item, 'type'),
    state: readState(item, 'state'),
    startDate: readOptional(item, 'startDate', readString),
    endDate: readOptional(item, 'endDate', readString),
    terminationReason: readOptional(item, 'terminationReason', readString),
    terms: readOptional(item, 'vacataireTerms', (one, field) => toTerms(one[field])),
  };
}

export function toContracts(value: unknown): readonly Contract[] {
  return readList(value, toContract);
}

function toTerms(value: unknown): VacataireTerms {
  const item = readItem(value);
  return {
    categoryId: readOptional(item, 'categoryId', readNumber),
    category: readOptional(item, 'category', readString),
    hourlyRate: readOptional(item, 'hourlyRate', readNumber),
    outsidePosition: readOptional(item, 'outsidePosition', readString),
  };
}

export function toStaffMember(value: unknown): StaffMember {
  const item = readItem(value);
  return {
    personId: readNumber(item, 'personId'),
    ...readName(item),
    email: readOptional(item, 'primaryEmail', readString),
    contractState: readState(item, 'contractState'),
    contractType: readType(item, 'contractType'),
    contractEndDate: readOptional(item, 'contractEndDate', readString),
  };
}

export function toEndingContract(value: unknown): EndingContract {
  const item = readItem(value);
  return {
    contractId: readNumber(item, 'contractId'),
    personId: readNumber(item, 'personId'),
    ...readName(item),
    type: readType(item, 'type'),
    endDate: readString(item, 'endDate'),
  };
}

export function toBlockingSessions(value: unknown): readonly BlockingSession[] {
  return readList(value, (one) => {
    const item = readItem(one);
    return {
      id: readNumber(item, 'id'),
      activityName: readString(item, 'activityName'),
      day: readString(item, 'day'),
      start: readString(item, 'start'),
      end: readString(item, 'end'),
    };
  });
}
