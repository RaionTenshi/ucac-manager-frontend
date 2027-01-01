import { readItem, readList, readNumber } from '@core/http/services/response-reader';
import { Child } from '../models/child';
import { readName } from './name-reader';

export function toChildren(value: unknown): readonly Child[] {
  return readList(value, (one) => {
    const item = readItem(one);
    return { personId: readNumber(item, 'personId'), ...readName(item) };
  });
}
