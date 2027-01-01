import {
  readBoolean,
  readItem,
  readList,
  readNumber,
  readOptional,
  readString,
} from '@core/http/services/response-reader';
import { ProgrammeModule, ProgrammeUnit, Semester } from '../models/programme-unit';

export function toProgramme(value: unknown): readonly ProgrammeUnit[] {
  return readList(value, toProgrammeUnit);
}

export function toSemesters(value: unknown): readonly Semester[] {
  return readList(value, toNamed);
}

function toProgrammeUnit(value: unknown): ProgrammeUnit {
  const item = readItem(value);
  return {
    unitId: readNumber(item, 'unitId'),
    number: readString(item, 'number'),
    code: readOptional(item, 'code', readString),
    credits: readOptional(item, 'credits', readNumber),
    semester: { id: readNumber(item, 'semesterId'), name: readString(item, 'semesterName') },
    specialties: readList(item['specialties'], toNamed),
    modules: readList(item['lines'], toModule),
    outdated: readBoolean(item, 'archived'),
  };
}

function toModule(value: unknown): ProgrammeModule {
  const item = readItem(value);
  return {
    lineId: readNumber(item, 'id'),
    id: readNumber(item, 'moduleId'),
    title: readString(item, 'title'),
    titleEn: readOptional(item, 'titleEn', readString),
    credits: readOptional(item, 'credits', readNumber),
  };
}

function toNamed(value: unknown): { readonly id: number; readonly name: string } {
  const item = readItem(value);
  return { id: readNumber(item, 'id'), name: readString(item, 'name') };
}
