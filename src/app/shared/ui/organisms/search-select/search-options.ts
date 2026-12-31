export interface SearchOption {
  readonly id: number;
  /** Texte affiché, déjà traduit. */
  readonly label: string;
}

/** « Béninoise » et « beninoise » doivent se trouver l'une l'autre. */
export function plain(text: string): string {
  return text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .trim();
}

/** Les options qui contiennent le texte. Celles qui commencent par lui viennent d'abord. */
export function matchingOptions(
  options: readonly SearchOption[],
  query: string,
): readonly SearchOption[] {
  const wanted = plain(query);
  const found = options.filter((one) => plain(one.label).includes(wanted));
  const starts = (one: SearchOption) => plain(one.label).startsWith(wanted);
  return [...found.filter(starts), ...found.filter((one) => !starts(one))];
}

/** La liste ne connaît que les options affichées : les autres choix sont gardés tels quels. */
export function mergeChoice(
  chosen: readonly number[],
  shown: readonly SearchOption[],
  chosenAmongShown: readonly number[],
): readonly number[] {
  const hidden = chosen.filter((id) => !shown.some((one) => one.id === id));
  return [...hidden, ...chosenAmongShown];
}
