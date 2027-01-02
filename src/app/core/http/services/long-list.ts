import { httpResource, HttpResourceRef } from '@angular/common/http';
import { computed, Signal } from '@angular/core';
import { PAGE_SIZE, toPage } from '../mappers/page-mapper';
import { Page } from '../models/page';
import { valueOf } from './resource-reading';

/** Assez pour 500 éléments. Au-delà, une recherche par le serveur serait nécessaire. */
const MOST_PAGES = 5;

export interface LongListOptions {
  /** Où est la page dans la réponse, quand le serveur l'a rangée avec autre chose. */
  readonly pageOf?: (response: unknown) => unknown;
  readonly mostPages?: number;
}

export interface LongList<T> {
  /** `null` tant que tout n'est pas lu : une liste coupée ferait croire que le reste n'existe pas. */
  readonly items: Signal<readonly T[] | null>;
  readonly resources: readonly HttpResourceRef<Page<T> | undefined>[];
}

/**
 * Lit toutes les pages d'une liste fixe. La première donne le total ; les suivantes ne sont
 * demandées que s'il en reste. À appeler en créant la page.
 */
export function longList<T>(
  needed: () => boolean,
  url: string | (() => string),
  toOne: (value: unknown) => T,
  filters: () => Readonly<Record<string, string | number>> = () => ({}),
  { pageOf = (response: unknown) => response, mostPages = MOST_PAGES }: LongListOptions = {},
): LongList<T> {
  const resources: HttpResourceRef<Page<T> | undefined>[] = [];
  const isNeeded = (page: number) =>
    page === 0 ? needed() : (valueOf(resources[0] ?? null)?.total ?? 0) > page * PAGE_SIZE;
  for (let page = 0; page < mostPages; page++) {
    resources.push(
      httpResource(
        () =>
          isNeeded(page)
            ? {
                url: typeof url === 'string' ? url : url(),
                params: { ...filters(), page, size: PAGE_SIZE },
              }
            : undefined,
        { parse: (response: unknown) => toPage(toOne)(pageOf(response)) },
      ),
    );
  }
  const items = computed(() => {
    const pages = resources.filter((_one, page) => isNeeded(page)).map((one) => valueOf(one));
    return pages.length > 0 && pages.every((one) => one !== null)
      ? pages.flatMap((one) => one.items)
      : null;
  });
  return { items, resources };
}
