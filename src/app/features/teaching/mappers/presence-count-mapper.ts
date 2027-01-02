import { readItem, readList, readNumber } from '@core/http/services/response-reader';
import { PresenceCount } from '../models/presence-count';

/** Le serveur donne ici un simple tableau, et non une page avec un total. */
export function toPresenceCounts(value: unknown): readonly PresenceCount[] {
  return readList(value, toPresenceCount);
}

function toPresenceCount(value: unknown): PresenceCount {
  const item = readItem(value);
  const late = readNumber(item, 'late');
  return {
    sessionId: readNumber(item, 'sessionId'),
    expected: readNumber(item, 'expected'),
    attended: readNumber(item, 'present') + late,
    late,
  };
}
