import { Page } from '../models/page';
import { readItem, readList, readNumber } from '../services/response-reader';

/** Le nombre d'éléments demandés d'un coup : le plus grand que l'API accepte. */
export const PAGE_SIZE = 100;

/** Donne une fonction qui vérifie une page d'éléments : `toPage(toSite)`. */
export function toPage<T>(toOne: (value: unknown) => T): (response: unknown) => Page<T> {
  return (response) => {
    const item = readItem(response);
    return { items: readList(item['items'], toOne), total: readNumber(item, 'total') };
  };
}
