import { PRESENCE_MODES } from '@core/sessions/models/presence-mode';
import {
  readBoolean,
  readItem,
  readList,
  readNumber,
  readOneOf,
  readString,
} from '@core/http/services/response-reader';
import { ActivityType } from '../models/activity-type';

export function toActivityTypes(value: unknown): readonly ActivityType[] {
  return readList(value, toActivityType);
}

export function toActivityType(value: unknown): ActivityType {
  const item = readItem(value);
  const behaviour = readItem(item['behaviour']);
  return {
    id: readNumber(item, 'id'),
    name: readString(item, 'name'),
    defence: readBoolean(item, 'defence'),
    behaviour: {
      withModule: readBoolean(behaviour, 'withModule'),
      inGroups: readBoolean(behaviour, 'inGroups'),
      withCompany: readBoolean(behaviour, 'withCompany'),
      withCost: readBoolean(behaviour, 'withCost'),
      grantedBudgetRequired: readBoolean(behaviour, 'grantedBudgetRequired'),
      presenceMode: readOneOf(PRESENCE_MODES)(behaviour, 'presenceMode'),
    },
  };
}
