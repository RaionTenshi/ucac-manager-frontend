export interface Segment<T extends string> {
  readonly value: T;
  /** Texte affiché, déjà traduit. */
  readonly label: string;
  readonly count: number;
  /** Le nombre, écrit dans la langue affichée. */
  readonly countText: string;
  /** Faux pour une part qu'on montre, mais qui ne peut pas filtrer la liste. */
  readonly selectable: boolean;
}
