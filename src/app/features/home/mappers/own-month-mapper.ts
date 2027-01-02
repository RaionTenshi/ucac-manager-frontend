import { toPage } from '@core/http/mappers/page-mapper';
import { readItem, readNumber } from '@core/http/services/response-reader';
import { OwnMonth } from '../models/own-month';

/** Le serveur donne une ligne par activité : on les additionne. */
export function toOwnMonth(value: unknown): OwnMonth {
  const lines = toPage((line) => {
    const item = readItem(line);
    return { planned: readNumber(item, 'planned'), done: readNumber(item, 'done') };
  })(value).items;
  const sum = (read: (line: OwnMonth) => number) =>
    Math.round(lines.reduce((total, line) => total + read(line), 0) * 100) / 100;
  return { planned: sum((line) => line.planned), done: sum((line) => line.done) };
}
