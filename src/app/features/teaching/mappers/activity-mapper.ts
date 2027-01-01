import {
  readBoolean,
  readItem,
  readList,
  readNumber,
  readOptional,
  readString,
} from '@core/http/services/response-reader';
import { readName } from '@core/people/mappers/name-reader';
import { Activity, ActivityClass, Named, TaughtModule } from '../models/activity';
import { ActivityHours } from '../models/activity-hours';
import { HostChoice } from '../models/host-choice';
import { Participant } from '../models/participant';
import { PrositGroup } from '../models/prosit-group';
import { toActivityType } from './activity-type-mapper';

export function toNamed(value: unknown): Named {
  const item = readItem(value);
  return { id: readNumber(item, 'id'), name: readString(item, 'name') };
}

export function toNamedList(value: unknown): readonly Named[] {
  return readList(value, toNamed);
}

export function toActivity(value: unknown): Activity {
  const item = readItem(value);
  return {
    id: readNumber(item, 'id'),
    name: readString(item, 'name'),
    type: toActivityType(item['type']),
    site: toNamed(item['site']),
    classes: readList(item['classes'], toActivityClass),
    groups: toNamedList(item['groups']),
    companies: toNamedList(item['companies']),
    module: readOptional(item, 'module', (one, field) => toTaughtModule(one[field])),
    plannedHours: readOptional(item, 'plannedHours', readNumber),
    deleted: readBoolean(item, 'archived'),
  };
}

export function toActivityHours(value: unknown): ActivityHours {
  const item = readItem(value);
  return {
    announced: readOptional(item, 'announced', readNumber),
    planned: readNumber(item, 'planned'),
    doneForStudents: readNumber(item, 'doneForStudents'),
    doneForStaff: readNumber(item, 'doneForStaff'),
  };
}

/** Les heures d'une activité dans la liste de l'année, avec son numéro. */
export function toNumberedHours(value: unknown): readonly [number, ActivityHours] {
  return [readNumber(readItem(value), 'activityId'), toActivityHours(value)];
}

export function toParticipants(value: unknown): readonly Participant[] {
  return readList(value, (one) => {
    const item = readItem(one);
    return {
      personId: readNumber(item, 'personId'),
      ...readName(item),
      matricule: readOptional(item, 'matricule', readString),
    };
  });
}

/** Les groupes que l'on peut encore choisir : un groupe supprimé n'en est plus un. */
export function toUsableGroups(value: unknown): readonly PrositGroup[] {
  return readList(value, (one) => {
    const item = readItem(one);
    return {
      id: readNumber(item, 'id'),
      name: readString(item, 'name'),
      placementId: readNumber(item, 'placementId'),
      deleted: readBoolean(item, 'archived'),
    };
  })
    .filter((one) => !one.deleted)
    .map(({ id, name, placementId }) => ({ id, name, placementId }));
}

/** Un membre du personnel, avec l'état de son contrat. */
export function toStaffChoice(value: unknown): HostChoice & { readonly ended: boolean } {
  const item = readItem(value);
  return {
    personId: readNumber(item, 'personId'),
    ...readName(item),
    ended: readString(item, 'contractState') === 'ENDED',
  };
}

function toActivityClass(value: unknown): ActivityClass {
  const item = readItem(value);
  return {
    placementId: readNumber(item, 'placementId'),
    className: readString(item, 'className'),
    promotionId: readNumber(item, 'promotionId'),
    promotionName: readString(item, 'promotionName'),
    departmentId: readNumber(item, 'departmentId'),
    yearId: readNumber(item, 'academicYearId'),
  };
}

function toTaughtModule(value: unknown): TaughtModule {
  const item = readItem(value);
  return {
    lineId: readNumber(item, 'lineId'),
    title: readString(item, 'title'),
    titleEn: readOptional(item, 'titleEn', readString),
    unitNumber: readString(item, 'unitNumber'),
  };
}
