import {
  readBoolean,
  readItem,
  readNumber,
  readOptional,
  readString,
} from '@core/http/services/response-reader';
import { Building } from '../models/building';
import { Department } from '../models/department';
import { Placement } from '../models/placement';
import { Promotion } from '../models/promotion';
import { SchoolClass } from '../models/school-class';
import { Site } from '../models/site';
import { Specialty } from '../models/specialty';

/*
 * Chaque fonction vérifie une réponse de l'API et la transforme pour l'app. Un élément avec une date
 * d'archivage est « supprimé » pour l'utilisateur.
 */

type Item = ReturnType<typeof readItem>;

/** Ce que tous les éléments de la structure ont en commun. */
export function readNamedItem(item: Item): { id: number; name: string; deleted: boolean } {
  return {
    id: readNumber(item, 'id'),
    name: readString(item, 'name'),
    deleted: readOptional(item, 'archivedAt', readString) !== null,
  };
}

export function toSite(value: unknown): Site {
  const item = readItem(value);
  return { ...readNamedItem(item), timeZone: readString(item, 'timeZone') };
}

export function toDepartment(value: unknown): Department {
  return readNamedItem(readItem(value));
}

export function toSchoolClass(value: unknown): SchoolClass {
  const item = readItem(value);
  return {
    ...readNamedItem(item),
    level: readNumber(item, 'level'),
    cycle: readNumber(item, 'cycle'),
    hasSpecialties: readBoolean(item, 'hasSpecialties'),
  };
}

export function toPromotion(value: unknown): Promotion {
  const item = readItem(value);
  return { ...readNamedItem(item), departmentId: readNumber(item, 'departmentId') };
}

export function toSpecialty(value: unknown): Specialty {
  const item = readItem(value);
  return { ...readNamedItem(item), acronym: readString(item, 'acronym') };
}

export function toBuilding(value: unknown): Building {
  const item = readItem(value);
  return {
    ...readNamedItem(item),
    latitude: readNumber(item, 'latitude'),
    longitude: readNumber(item, 'longitude'),
    signingRadiusMeters: readNumber(item, 'signingRadiusMeters'),
  };
}

export function toPlacement(value: unknown): Placement {
  const item = readItem(value);
  return {
    id: readNumber(item, 'id'),
    academicYearId: readNumber(item, 'academicYearId'),
    classId: readNumber(item, 'classId'),
    promotionId: readNumber(item, 'promotionId'),
  };
}
