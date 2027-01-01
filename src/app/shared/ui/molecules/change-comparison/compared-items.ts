export interface ComparedItem {
  readonly id: number;
  readonly label: string;
  /** Présent d'un seul côté : enlevé à gauche, ajouté à droite. */
  readonly changed: boolean;
}

export interface ComparedLists {
  readonly before: readonly ComparedItem[];
  readonly after: readonly ComparedItem[];
}

type Labelled = Omit<ComparedItem, 'changed'>;

/** Marque ce qui n'est que d'un côté. */
export function compareLists(
  before: readonly Labelled[],
  after: readonly Labelled[],
): ComparedLists {
  const mark = (items: readonly Labelled[], others: readonly Labelled[]) =>
    items.map((one) => ({
      id: one.id,
      label: one.label,
      changed: !others.some((other) => other.id === one.id),
    }));
  return { before: mark(before, after), after: mark(after, before) };
}
