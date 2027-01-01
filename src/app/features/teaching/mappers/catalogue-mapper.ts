import {
  readItem,
  readList,
  readNumber,
  readOptional,
  readString,
} from '@core/http/services/response-reader';
import { CourseModule } from '../models/course-module';
import { TeachingUnit } from '../models/teaching-unit';

export function toCourseModule(value: unknown): CourseModule {
  const item = readItem(value);
  return {
    id: readNumber(item, 'id'),
    title: readString(item, 'title'),
    titleEn: readOptional(item, 'titleEn', readString),
    credits: readOptional(item, 'credits', readNumber),
  };
}

export function toTeachingUnit(value: unknown): TeachingUnit {
  const item = readItem(value);
  return {
    id: readNumber(item, 'id'),
    number: readString(item, 'number'),
    code: readOptional(item, 'code', readString),
    prerequisite: readOptional(item, 'prerequisite', readString),
    credits: readOptional(item, 'credits', readNumber),
    modules: readList(item['modules'], toCourseModule),
  };
}
