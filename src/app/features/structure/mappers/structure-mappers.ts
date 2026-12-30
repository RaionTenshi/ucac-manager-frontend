import { readItem, readNumber, readString } from '@core/http/services/response-reader';
import { readNamedItem } from '@core/school-structure/mappers/school-structure-mappers';
import { Building } from '../models/building';
import { Specialty } from '../models/specialty';

/* Les éléments que seul ce module utilise. Les autres sont dans `core/school-structure`. */

export function toBuilding(value: unknown): Building {
  const item = readItem(value);
  return {
    ...readNamedItem(item),
    latitude: readNumber(item, 'latitude'),
    longitude: readNumber(item, 'longitude'),
    signingRadiusMeters: readNumber(item, 'signingRadiusMeters'),
  };
}

export function toSpecialty(value: unknown): Specialty {
  const item = readItem(value);
  return { ...readNamedItem(item), acronym: readString(item, 'acronym') };
}
