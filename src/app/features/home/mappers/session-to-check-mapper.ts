import { readItem, readList, readMoment } from '@core/http/services/response-reader';
import { toSession } from '@core/sessions/mappers/session-mapper';
import { SessionToCheck } from '../models/session-to-check';

export function toSessionsToCheck(value: unknown): readonly SessionToCheck[] {
  return readList(value, (one) => {
    const item = readItem(one);
    return { session: toSession(item['session']), finalAt: readMoment(item, 'finalAt') };
  });
}
